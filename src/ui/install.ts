/** What differs when the game was added to a phone's Home Screen and runs as an app of its own. */
import { useSyncExternalStore } from 'react';

/** Opened from its icon: no browser around it, so nowhere for a download to go. */
export const installed = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

/** Whether the game opens with no signal: on its way, saved, not saved this time, or never on this browser. */
export type Kept = 'coming' | 'ready' | 'failed' | 'refused';
let kept: Kept | null = null;
const watching = new Set<() => void>();
const say = (now: Kept) => {
  kept = now;
  for (const tell of watching) tell();
};
/** For the title screen, so nobody closes the game before it is saved. Null in a build with nothing to save. */
export const useKept = (): Kept | null =>
  useSyncExternalStore(
    (tell) => {
      watching.add(tell);
      return () => watching.delete(tell);
    },
    () => kept,
    () => kept,
  );

const settled = (worker: ServiceWorker) =>
  new Promise<void>((done) => {
    const look = () => (worker.state === 'activated' || worker.state === 'redundant') && done();
    worker.addEventListener('statechange', look);
    look();
  });

/** Ready only once the newest version is in: an older one opening in its place may not read the career. */
async function follow(registration: ServiceWorkerRegistration) {
  const coming = registration.installing ?? registration.waiting;
  if (coming) {
    say('coming');
    await settled(coming);
  }
  const page = registration.active && (await caches.match('./'));
  if (!registration.installing) say(page ? 'ready' : 'failed');
}

/**
 * Keeps the game on the device so it opens with no signal (`scripts/offline.ts` writes the worker, for the web build
 * only), and asks the phone not to clear the installed app's career when it runs short of space.
 */
export function keepOnDevice() {
  if (installed()) void navigator.storage?.persist?.().catch(() => {});
  if (import.meta.env.MODE !== 'production') return;
  // Refused (a private window, a page inside another): the game plays on, and needs a signal to open.
  if (!navigator.serviceWorker) return say('refused');
  say('coming');
  navigator.serviceWorker.register('./sw.js').then(
    (registration) => {
      const go = () => void follow(registration).catch(() => say('failed'));
      registration.addEventListener('updatefound', go);
      go();
    },
    () => say('refused'),
  );
}
