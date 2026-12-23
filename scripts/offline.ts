/**
 * What lets the game open with no signal: a service worker written at the end of the web build, which keeps the build's
 * own files on the device. The page itself is asked for fresh each time there is a signal, so a new version shows the
 * next time the game is opened; the files it names carry their content in their name, so a kept one is never stale.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

/** How long the page is waited for before the kept one is shown instead (a train's one bar of signal). */
export const PAGE_WAIT_MS = 3000;

/** The worker. It runs in a scope of its own on the device: everything it needs is written into it. */
export function workerSource(files: Record<string, string>): string {
  const names = Object.keys(files).sort();
  const hash = createHash('sha256');
  for (const name of names) hash.update(`${name}\0${files[name]}\0`);
  const version = hash.digest('hex').slice(0, 12);
  return `// Written by scripts/offline.ts as the site is built.
const KEEP = 'afls-${version}';
const FONTS = 'afls-fonts';
const FILES = ${JSON.stringify(['./', ...names.filter((n) => n !== 'index.html')])};

// Each file is kept as it lands, so a save cut off by closing the game goes on from there at the next open. The code's
// names change with what is in them, so the copy the page just downloaded will do; cache: 'reload' goes past the
// browser's own copies for the rest, so the page kept is this build's.
const keep = async (cache, file) =>
  (await cache.match(file)) ?? cache.add(new Request(file, file.startsWith('assets/') ? {} : { cache: 'reload' }));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(KEEP)
      .then((cache) => Promise.all(FILES.map((file) => keep(cache, file))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('afls-') && k !== KEEP && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const page = async (request) => {
  const kept = () => caches.match('./', { cacheName: KEEP });
  const fresh = fetch(request);
  // Past the wait the kept page is shown; with none kept, the network is all there is.
  const late = new Promise((resolve) => setTimeout(resolve, ${PAGE_WAIT_MS})).then(kept);
  try {
    const first = await Promise.race([fresh, late]);
    return first && first.ok ? first : ((await kept()) ?? (await fresh));
  } catch {
    return (await kept()) ?? Response.error();
  }
};

const font = async (request) => {
  const cache = await caches.open(FONTS);
  const kept = await cache.match(request);
  if (kept) return kept;
  // Asked for in the open: a page's own request for a style sheet comes back sealed, and a sealed one can't be checked.
  const fresh = await fetch(request.url, { mode: 'cors', credentials: 'omit' });
  if (fresh.ok) await cache.put(request, fresh.clone());
  return fresh;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const { origin, hostname } = new URL(request.url);
  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (origin === self.location.origin)
    event.respondWith(caches.match(request, { cacheName: KEEP, ignoreSearch: true }).then((kept) => kept ?? fetch(request)));
  else if (hostname === 'fonts.googleapis.com' || hostname === 'fonts.gstatic.com') event.respondWith(font(request));
});
`;
}

const walk = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : join(dir, e.name),
      )
    : [];
const digest = (body: string | Uint8Array) => createHash('sha256').update(body).digest('hex');

/** Adds the worker (sw.js) to the web build, listing everything the build made and everything in public/. */
export function offline(): Plugin {
  let publicDir = '';
  return {
    name: 'afls-offline',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files: Record<string, string> = {};
        for (const [name, file] of Object.entries(bundle))
          files[name] = digest(file.type === 'chunk' ? file.code : file.source);
        for (const path of walk(publicDir))
          files[relative(publicDir, path).replaceAll('\\\\', '/')] = digest(readFileSync(path));
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: workerSource(files) });
      },
    },
  };
}
