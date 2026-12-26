// A list of a few hundred players can't draw a few hundred portraits at once on a phone (about 2.4 ms each), so a row's
// face waits until it scrolls near the screen. One observer watches them all: hundreds of observers would each cost
// the page their own bookkeeping.

/** How far ahead of the screen a face is drawn, so a quick scroll rarely meets an empty ring. */
export const NEAR = '300px 0px';
/** `scrollMargin` is the same reach inside a box that scrolls (`phone.ts`). Older phones skip it: a face is drawn as it
 *  comes into view. */
const REACH: IntersectionObserverInit & { scrollMargin: string } = { rootMargin: NEAR, scrollMargin: NEAR };

let observer: IntersectionObserver | null = null;
const waiting = new Map<Element, () => void>();

/** Calls `onNear` once, when `el` comes within `NEAR` of the screen, then stops watching it. */
export function watchNear(el: Element, onNear: () => void): () => void {
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const near = waiting.get(e.target);
      stop(e.target);
      near?.();
    }
  }, REACH);
  waiting.set(el, onNear);
  observer.observe(el);
  return () => stop(el);
}

function stop(el: Element) {
  waiting.delete(el);
  observer?.unobserve(el);
}
