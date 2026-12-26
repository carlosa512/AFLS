/** Small words every letter, story and screen shares. A leaf: it imports nothing, so any module may load it first. */

/** A phrase with its first letter in capitals, for the start of a sentence ("the Voyageurs" opens as "The Voyageurs"). */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Reed's", "the Knights'". */
export const possessive = (s: string) => `${s}${s.endsWith('s') ? "'" : "'s"}`;

/** "A", "A and B", "A, B and C". */
export const andList = (xs: string[]) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

/** "1st", "11th", "22nd". */
export const ordinal = (n: number) =>
  `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** "11–6", or "10–6–1" with a tie. */
export const recordText = (r: { w: number; l: number; t?: number }) => `${r.w}–${r.l}${r.t ? `–${r.t}` : ''}`;

/** $K as "$46.8M". */
export const millions = (k: number) => `$${(k / 1000).toFixed(1)}M`;
