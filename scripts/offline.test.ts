import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { workerSource } from './offline';

const build = { 'index.html': 'a', 'assets/index-1.js': 'b', 'icons/icon-192.png': 'c' };
const keep = (source: string) => /const KEEP = '([^']+)'/.exec(source)![1];
const listed = (source: string): string[] => JSON.parse(/const FILES = (\[.*\]);/.exec(source)![1]);

/** Runs the worker on a pretend device: what it keeps, what the network answers. */
function device(source: string, network: (url: string) => Promise<Response>) {
  const kept = new Map<string, Map<string, Response>>();
  const url = (r: Request | string) =>
    new URL(typeof r === 'string' ? r : r.url, 'https://afls.test/').href.split('?')[0];
  const open = (name: string) => {
    const files = kept.get(name) ?? kept.set(name, new Map()).get(name)!;
    return {
      addAll: async (rs: Request[]) =>
        void (await Promise.all(rs.map(async (r) => files.set(url(r), await network(url(r)))))),
      match: async (r: Request | string) => files.get(url(r))?.clone(),
      put: async (r: Request, body: Response) => void files.set(url(r), body),
    };
  };
  const caches = {
    open: async (name: string) => open(name),
    keys: async () => [...kept.keys()],
    delete: async (name: string) => kept.delete(name),
    match: async (r: Request | string, o: { cacheName: string }) => open(o.cacheName).match(r),
  };
  const on: Record<string, (e: unknown) => void> = {};
  const self = {
    addEventListener: (type: string, fn: (e: unknown) => void) => (on[type] = fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    location: { origin: 'https://afls.test' },
  };
  class Req {
    url: string;
    method = 'GET';
    constructor(u: string) {
      this.url = url(u);
    }
  }
  new Function('self', 'caches', 'fetch', 'Request', source)(self, caches, (r: Request) => network(url(r)), Req);
  const run = async (type: string, event: object = {}) => {
    let wait: Promise<unknown> | undefined;
    on[type]({
      ...event,
      waitUntil: (p: Promise<unknown>) => (wait = p),
      respondWith: (p: Promise<unknown>) => (wait = p),
    });
    return wait;
  };
  return {
    kept,
    install: async () => void (await run('install'), await run('activate')),
    get: async (u: string, mode = 'no-cors') =>
      (await run('fetch', { request: { url: url(u), method: 'GET', mode } })) as Response | undefined,
  };
}
const says = (body: string) => async () => new Response(body);
const down = async () => Promise.reject(new TypeError('offline'));

describe('the offline worker', () => {
  it('keeps every file of the build, the page under its own address', () => {
    expect(listed(workerSource(build))).toEqual(['./', 'assets/index-1.js', 'icons/icon-192.png']);
  });

  it('is a new version when any file changes, and the same one when none does', () => {
    expect(keep(workerSource(build))).toBe(keep(workerSource({ ...build })));
    expect(keep(workerSource({ ...build, 'icons/icon-192.png': 'new' }))).not.toBe(keep(workerSource(build)));
  });

  it('opens the game with no signal, and the newest page when there is one', async () => {
    let network: (url: string) => Promise<Response> = says('first');
    const phone = device(workerSource(build), (u) => network(u));
    await phone.install();
    network = down;
    expect(await (await phone.get('./', 'navigate'))!.text()).toBe('first');
    expect(await (await phone.get('assets/index-1.js'))!.text()).toBe('first');
    network = says('second');
    expect(await (await phone.get('./', 'navigate'))!.text()).toBe('second');
  });

  it('shows the kept page when the site answers with an error', async () => {
    let network: (url: string) => Promise<Response> = says('kept');
    const phone = device(workerSource(build), (u) => network(u));
    await phone.install();
    network = async () => new Response('sorry', { status: 503 });
    expect(await (await phone.get('./', 'navigate'))!.text()).toBe('kept');
  });

  it('lets go of the last version, and keeps the fonts', async () => {
    const phone = device(workerSource(build), says('x'));
    phone.kept.set('afls-old', new Map());
    phone.kept.set('afls-fonts', new Map());
    phone.kept.set('someone-else', new Map());
    await phone.install();
    expect([...phone.kept.keys()].sort()).toEqual([keep(workerSource(build)), 'afls-fonts', 'someone-else'].sort());
  });
});

describe('what an iPhone reads to add it to the Home Screen', () => {
  const html = readFileSync('index.html', 'utf8');
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));

  it('has a manifest that opens full screen and turns freely, with icons that exist', () => {
    expect(manifest).toMatchObject({ short_name: 'AFLS', display: 'standalone', orientation: 'any', start_url: './' });
    for (const i of manifest.icons) expect(existsSync(`public/${i.src}`), i.src).toBe(true);
    expect(html).toContain('rel="manifest"');
    expect(/rel="apple-touch-icon" href="\/([^"]+)"/.exec(html)?.[1]).toBe('icons/apple-touch-icon.png');
    expect(existsSync('public/icons/apple-touch-icon.png')).toBe(true);
  });
});
