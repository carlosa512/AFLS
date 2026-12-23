/** What differs when the game was added to a phone's Home Screen and runs as an app of its own. */

/** Opened from its icon: no browser around it, so nowhere for a download to go. */
export const installed = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

/**
 * Keeps the game on the device so it opens with no signal (`scripts/offline.ts` writes the worker, for the web build
 * only), and asks the phone not to clear the installed app's career when it runs short of space.
 */
export function keepOnDevice() {
  if (import.meta.env.MODE === 'production')
    // Refused (a private window, a page inside another): the game plays on, and needs a signal to open.
    navigator.serviceWorker?.register('./sw.js').catch(() => {});
  if (installed()) void navigator.storage?.persist?.().catch(() => {});
}
