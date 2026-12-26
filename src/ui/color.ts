/** Colour helpers for "#RRGGBB" strings: WCAG 2.x contrast, blends, and the jersey kits avatars draw. */
const LIGHT = '#F8FAFC';
const DARK = '#0F172A';
/** WCAG's bar for text under 24px: the avatar's number is that small in every list it appears in. */
const MIN_CONTRAST = 4.5;

const channels = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

const linear = (hex: string) =>
  channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

function luminance(hex: string): number {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `preferred` if it reads on `bg`, otherwise light or dark, whichever reads better. */
export function readableOn(bg: string, preferred: string): string {
  if (contrast(bg, preferred) >= MIN_CONTRAST) return preferred;
  return contrast(bg, LIGHT) >= contrast(bg, DARK) ? LIGHT : DARK;
}

/** Black or white text on a team colour (chips and banners). */
export const inkOn = (hex: string) => (luminance(hex) > 0.4 ? '#121915' : '#ffffff');

/** Blend a toward b; t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [channels(a), channels(b)];
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export const tint = (hex: string, t: number) => mix(hex, '#FFFFFF', t);
export const shade = (hex: string, t: number) => mix(hex, DARK, t);

/** A team-coloured badge with readable initials: the colour itself, or a shade darker when neither ink reads on it. */
export function badgeOn(hex: string): { bg: string; ink: string } {
  for (let t = 0; t < 1; t += 0.1) {
    const bg = t ? shade(hex, t) : hex;
    const ink = readableOn(bg, '#ffffff');
    if (contrast(bg, ink) >= MIN_CONTRAST) return { bg, ink };
  }
  return { bg: DARK, ink: LIGHT };
}

export interface TeamColors {
  primary: string;
  secondary: string;
}

/** Free agents, prospects and staff on the market: the app's grey-green. */
export const FREE_AGENT: TeamColors = { primary: '#4a554e', secondary: '#9aa59e' };

export interface Kit {
  jersey: string;
  /** Number, nameplate, collar and the upper sleeve band. */
  ink: string;
  /** The number's outline, like tackle twill. */
  trim: string;
  /** The outline's width, in viewBox units. */
  outline: number;
  /** The lower sleeve band: the team's other colour, even when it can't carry the number. */
  accent: string;
  /** The pants, their wide and thin side stripes, and the belt. */
  pants: string;
  stripe: string;
  stripeThin: string;
  belt: string;
}

const PANTS_WHITE = '#EEF1F4';
const PANTS_SILVER = '#B9C2CC';

/**
 * Every number's outline: the club's second colour, a little heavier, where it stands off both the jersey and the
 * number; otherwise a dark or light edge, whichever stands off the number more, so the number always reads.
 */
export function numberOutline(jersey: string, ink: string, secondary: string): { color: string; width: number } {
  if (contrast(secondary, jersey) >= 1.5 && contrast(secondary, ink) >= 1.5) return { color: secondary, width: 2.4 };
  const edge = contrast(ink, DARK) >= contrast(ink, LIGHT) ? DARK : LIGHT;
  // an edge that vanishes into the jersey (dark lettering on white) gives way to a shade of the jersey, which also
  // keeps the field view's dots edged (`TopDownField` draws them with the kit's trim)
  return { color: contrast(edge, jersey) >= 1.5 ? edge : shade(jersey, 0.45), width: 2 };
}

/**
 * Home is the primary jersey lettered in the secondary; away is white lettered in the primary. Lettering
 * that doesn't read swaps to light or dark, and the colour it replaced stays on as the twill and a stripe.
 * Pants: white at home (silver under a jersey too light to stand off white), the primary away, so a white
 * jersey never meets white pants; striped down the side in the team's colours, like the sleeves.
 */
export function kitFor({ primary, secondary }: TeamColors, away = false): Kit {
  const jersey = away ? '#FFFFFF' : primary;
  const ink = readableOn(jersey, away ? primary : secondary);
  const { color: trim, width: outline } = numberOutline(jersey, ink, secondary);
  const pants = away ? primary : contrast(jersey, PANTS_WHITE) >= 1.6 ? PANTS_WHITE : PANTS_SILVER;
  const stripe = away ? LIGHT : contrast(pants, primary) >= 1.5 ? primary : DARK;
  const stripeThin = secondary !== stripe && contrast(pants, secondary) >= 1.3 ? secondary : stripe;
  const belt = shade(primary, away ? 0.55 : 0.3);
  return { jersey, ink, trim, outline, accent: secondary, pants, stripe, stripeThin, belt };
}
