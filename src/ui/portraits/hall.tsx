import { mix, shade, tint } from '../color';
import { ink } from './face';

/**
 * The Hall of Fame's gold jacket (spec `docs/superpowers/specs/2026-12-20-hall-of-fame-jacket-design.md`). The navy
 * suits' near-black shadows turned muddy on gold and "read like weird coloring" (the owner): the jacket's shadows mix
 * toward a warm brown and its lapels and highlights toward a pale gold. A woman's blouse under it is white, as the
 * cream one blended into the gold.
 */
export const HALL = { gold: '#C4983A', shadow: '#7B5414', glow: '#F6DE93', blouse: '#FCFAF3' };

export interface ClothTone {
  lapel: string;
  fold: string;
  under: string;
  hi: string;
  line: string;
  seam: string;
}

/**
 * The shades a jacket is drawn in. Off the Hall these are the suits' own, so no saved drawing moves; the blazer's
 * fold, the shadow under its lapel and its lapel line were drawn a touch lighter than the suit's.
 */
export function clothTone(jacket: string, hall: boolean, cut: 'suit' | 'blazer'): ClothTone {
  if (hall)
    return {
      lapel: mix(jacket, HALL.glow, 0.08),
      fold: mix(jacket, HALL.shadow, 0.22),
      under: mix(jacket, HALL.shadow, 0.15),
      hi: mix(jacket, HALL.glow, 0.25),
      line: mix(jacket, HALL.glow, 0.35),
      seam: mix(jacket, HALL.shadow, 0.2),
    };
  const blazer = cut === 'blazer';
  return {
    lapel: tint(jacket, 0.14),
    fold: shade(jacket, blazer ? 0.6 : 0.65),
    under: shade(jacket, blazer ? 0.3 : 0.31),
    hi: tint(jacket, 0.36),
    line: tint(jacket, blazer ? 0.45 : 0.48),
    seam: shade(jacket, 0.35),
  };
}

/** The Hall's crest on the breast pocket: an original navy shield with a gold rim. The owner dropped its football. */
export function HallCrest({ x, y }: { x: number; y: number }) {
  const shield = (w: number, h: number) =>
    `M${x - w} ${y - h}H${x + w}V${y + h * 0.15}Q${x + w} ${y + h * 0.78} ${x} ${y + h * 1.07}` +
    `Q${x - w} ${y + h * 0.78} ${x - w} ${y + h * 0.15}Z`;
  return (
    <g data-trim="crest">
      <path d={shield(6, 7)} fill="#1C2A44" stroke={ink} strokeWidth=".6" />
      <path d={shield(4.6, 5.6)} fill="none" stroke="#E9CB78" strokeWidth=".7" />
    </g>
  );
}
