/**
 * How the page scrolls on a phone. The app opened from its icon (`installed`) scrolls a box inside the page and never
 * the page: an iPhone moves a page on its own and tells it where it is afterwards, and when that word stops coming (seen
 * with the signal gone) everything pinned to the screen stays where the page last knew it was. The tabs and the action
 * bar scroll away, a card opens out of view and no face is drawn. In a browser the page scrolls as any page does.
 */
import { installed } from './install';

/** A finger, not a mouse. */
export const touch = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/** Turns the box on (`html.in-app` in styles.css), before the first screen is drawn. */
export function boxPage() {
  if (!installed() || !touch()) return;
  document.documentElement.classList.add('in-app');
  // The keyboard, and turning the phone, can still push the page itself, which no finger could then pull back.
  window.visualViewport?.addEventListener('resize', () => {
    if (!document.activeElement?.matches('input, textarea')) window.scrollTo(0, 0);
  });
}

/** What scrolls: read and set its `scrollTop`, or call its `scrollTo` and `scrollBy`, never the window's. */
export const pageBox = (): Element =>
  (document.documentElement.classList.contains('in-app') && document.getElementById('root')) ||
  document.scrollingElement!;
