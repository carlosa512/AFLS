import { memo, useEffect, useRef, useState, type ReactElement } from 'react';
import { watchNear } from './nearScreen';
import { Portrait, type PortraitProps } from './Portrait';

/** The three sizes a screen may name; their pixels live in `styles.css` (`--face-row`…), phone and computer. */
export type FaceSize = 'row' | 'tile' | 'card';
/** Everything a portrait needs but its size, which the page sets. */
export type FaceLook = Omit<PortraitProps, 'size' | 'className'>;

/** Two portraits look the same when they're drawn from the same props: a list re-rendering redraws nothing. */
export const samePortrait = (a: PortraitProps, b: PortraitProps) => JSON.stringify(a) === JSON.stringify(b);

const Drawn = memo(Portrait, samePortrait);

/**
 * A face in the game. A card draws at once; a row or a tile holds its place with an empty ring until it nears the
 * screen (`watchNear`), and `look` is only worked out then, so a long list costs the rows on screen. Where nothing can
 * watch the screen (tests, rendering to a string) every face draws at once.
 */
export function GameFace({ size, look }: { size: FaceSize; look: () => FaceLook }): ReactElement {
  const [near, setNear] = useState(() => size === 'card' || typeof IntersectionObserver === 'undefined');
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (near || !ref.current) return;
    return watchNear(ref.current, () => setNear(true));
  }, [near]);
  if (!near) return <span ref={ref} className={'avatar face-' + size} data-wait="" aria-hidden="true" />;
  return <Drawn {...look()} className={'face-' + size} />;
}
