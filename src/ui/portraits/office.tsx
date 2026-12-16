import { portraitPick } from './face';
import type { Garment } from './staff';

// What a GM wears inside an outfit: the cloth's color, the tie, a necklace,
// a lapel pin, a pocket square. Each is the person's own (seeded by id) and
// shows on some people only, so a front office is not one outfit copied
// (the owner, v36).
export interface Tailoring {
  /** An index into the outfit's palette (`clothFor`). */
  cloth: number;
  /** 0 none (an open collar or no suit), else an index into TIES. */
  tie: number;
  /** 0 none, 1 a fine chain, 2 a chain with a pendant, 3 pearls. */
  necklace: number;
  pin: boolean;
  /** 0 none, 1 white, 2 the club's color. */
  pocket: number;
}

/** A man's suit: navy, charcoal, grey, black. */
export const SUIT_CLOTH = ['#172842', '#353943', '#5A616C', '#17191E'];
/** A woman's suit adds burgundy. */
export const WOMENS_CLOTH = [...SUIT_CLOTH, '#4A1F2B'];
/** A dress on its own: black, navy, burgundy, emerald, or the club's own color. */
export const DRESS_CLOTH = ['#1A1B20', '#1C2B48', '#5E1F30', '#1E5546', 'club'];
/** A blazer and the dress under it. */
export const BLAZER_DRESS: [string, string][] = [
  ['#17191E', '#17191E'],
  ['#172842', '#E9E1D3'],
  ['#353943', '#5E1F30'],
  ['#5A616C', '#1A1B20'],
  ['#4A1F2B', '#1A1B20'],
];
/** Index 0 is no tie. The club stripe is the draft-day tie. */
export const TIES = ['none', 'club', 'solid', 'navy', 'burgundy'] as const;

const JACKETED: Garment[] = ['suit', 'opencollar', 'pantsuit', 'blazerdress'];
const SKIN: Garment[] = ['pantsuit', 'blazerdress', 'dress'];

/** How many cloths an outfit comes in. */
export function clothCount(garment: Garment, woman: boolean): number {
  if (garment === 'dress') return DRESS_CLOTH.length;
  if (garment === 'blazerdress') return BLAZER_DRESS.length;
  if (garment === 'pantsuit') return WOMENS_CLOTH.length;
  return garment === 'suit' || garment === 'opencollar' ? (woman ? WOMENS_CLOTH : SUIT_CLOTH).length : 1;
}

export function tailoring(identity: string, woman: boolean, garment: Garment): Tailoring {
  const pick = (key: string, n: number) => portraitPick(identity, key, n);
  const jacketed = JACKETED.includes(garment);
  // Three in ten wear no necklace; a chain is the most common, pearls the rarest.
  const necklace = woman && SKIN.includes(garment) ? [0, 0, 0, 1, 1, 1, 2, 2, 3, 3][pick('necklace', 10)] : 0;
  // Half the men in a jacket show a pocket square, a third of those in the club's color.
  const pocket = !jacketed ? 0 : woman ? (pick('pocket', 4) === 0 ? 1 : 0) : [0, 0, 0, 1, 1, 2][pick('pocket', 6)];
  return {
    cloth: pick('cloth', clothCount(garment, woman)),
    tie: !woman && garment === 'suit' ? 1 + pick('tie', TIES.length - 1) : 0,
    necklace,
    pin: jacketed && pick('pin', 2) === 0,
    pocket,
  };
}
