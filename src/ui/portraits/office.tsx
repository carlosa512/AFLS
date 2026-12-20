import type { ReactNode } from 'react';
import { shade, tint, type TeamColors } from '../color';
import { ink, METAL_FILL, METAL_SHADE, portraitPick, rim } from './face';
import { clothTone, HALL, HallCrest } from './hall';
import type { Garment } from './staff';

const mirror = 'translate(200 0) scale(-1 1)';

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

/**
 * The person's own tailoring with each saved choice laid over it where this
 * outfit has it: an unset field, or one this outfit can't wear (a burgundy
 * cloth after a switch to a man, a tie on a dress), stays the person's own.
 */
export function tailorFor(
  identity: string,
  woman: boolean,
  garment: Garment,
  over: Partial<Tailoring> = {},
): Tailoring {
  const own = tailoring(identity, woman, garment);
  const jacketed = JACKETED.includes(garment);
  const index = (v: number | undefined, n: number, from = 0) =>
    v !== undefined && Number.isInteger(v) && v >= from && v < n ? v : undefined;
  return {
    cloth: index(over.cloth, clothCount(garment, woman)) ?? own.cloth,
    tie: own.tie > 0 ? (index(over.tie, TIES.length, 1) ?? own.tie) : own.tie,
    necklace: woman && SKIN.includes(garment) ? (index(over.necklace, 4) ?? own.necklace) : own.necklace,
    pin: jacketed && typeof over.pin === 'boolean' ? over.pin : own.pin,
    pocket: jacketed ? (index(over.pocket, 3) ?? own.pocket) : own.pocket,
  };
}

/** The outfits that leave skin at the throat, where a necklace can show. */
export const showsSkin = (garment?: Garment) => !!garment && SKIN.includes(garment);

// A woman's jacket is cut to her: the shoulder ends further in and falls
// more steeply than a man's (`coat` in kits.tsx, out to x 8). His cut on her
// read as a suit too big for her (the owner, v35.3 marks W847327, W580430).
export const softCoat =
  'M70 110L64 115Q56 122 33 131Q18 137 15 155L9 215H191L185 155Q182 137 167 131Q144 122 136 115L130 110';
/** A dress has no pad: the same shoulder, rounder where the sleeve is set in. */
export const dressBody =
  'M70 110L65 114.5Q57 121.5 35 130.5Q19 136.5 16 156L10 215H190L184 156Q181 136.5 165 130.5Q143 121.5 135 114.5L130 110';

/** Each outline a GM's outfit is cut to; unset, the man's coat. */
export function cutFor(garment?: Garment): string | undefined {
  if (garment === 'dress') return dressBody;
  return garment === 'pantsuit' || garment === 'blazerdress' ? softCoat : undefined;
}

// The neckline starts where the skin at the throat does (`suitNeck` in
// staff.tsx, the same corner as `dressFold`), so no gap opens between them
// at any neck width.
export const throat = (open: number) => 100 - open - 1.5;

/** A fitted jacket with one button, over a cream blouse or a dress. */
export function Blazer({
  colors,
  garment,
  cloth,
  open,
  pin,
  pocket,
  under,
  hall = false,
}: {
  colors: TeamColors;
  garment: 'pantsuit' | 'blazerdress';
  cloth: number;
  open: number;
  pin: boolean;
  pocket: number;
  /** What hangs around the neck, under the blouse's collar and the lapels. */
  under?: ReactNode;
  /** The Hall of Fame's gold jacket over a white blouse, with its crest (`hall.tsx`). */
  hall?: boolean;
}) {
  const [jacket, blouse] = hall
    ? [HALL.gold, HALL.blouse]
    : garment === 'pantsuit'
      ? [WOMENS_CLOTH[cloth] ?? WOMENS_CLOTH[0], BLOUSE]
      : (BLAZER_DRESS[cloth] ?? BLAZER_DRESS[0]);
  const t = throat(open);
  const tone = clothTone(jacket, hall, 'blazer');
  const lapel = tone.lapel;
  // A blouse opens in a V to the breastbone; a dress under a jacket is cut
  // in a shallow scoop that stays on the skin of the throat.
  const neckline =
    garment === 'pantsuit'
      ? `L100 135.5L${200 - t} 108.6`
      : `Q${t + 8.5} 123 100 128Q${191.5 - t} 123 ${200 - t} 108.6`;
  return (
    <>
      <path data-part="coat" d={softCoat + 'L100 172Z'} fill={jacket} stroke={ink} strokeWidth="1.3" />
      <path d={`M70 110L${t} 108.6${neckline}L130 110L100 173.5Z`} fill={blouse} stroke={ink} />
      {garment === 'pantsuit' ? (
        <path d={`M${t + 2} 111L100 135.5L${198 - t} 111`} fill="none" stroke={shade(blouse, 0.12)} strokeWidth=".8" />
      ) : (
        <path d="M86 132Q100 140 114 132L112 150Q100 155 88 150Z" fill={tint(blouse, 0.1)} opacity=".6" />
      )}
      {under}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          {garment === 'pantsuit' && (
            // The blouse's collar lies open over the lapel.
            <path
              d={`M70 110L${t} 108.6L${t + 0.6 * (100 - t)} 124.8L80.5 131L66.5 117.5Z`}
              fill={blouse}
              stroke={ink}
            />
          )}
          <path d="M40 135L31 143L41 157L37 146L52 161L47 149L71 181Z" fill={tone.fold} />
          <path
            d="M70 110L50 126.5L58.5 131L52.5 137.5L97.5 172L100 172Z"
            fill={lapel}
            stroke={ink}
            strokeWidth="1.5"
          />
          <path d="M68 114L52 127L60 129.5L57.5 126.5L64 125.5Z" fill={tone.hi} />
          <path d="M54 140L59 137L89 166L74 157Z" fill={tone.under} />
          <path d="M69.5 114.5L97 168" fill="none" stroke={tone.line} strokeWidth=".6" />
          {/* A seam over the bust gives the jacket its fitted line. */}
          <path d="M57 150Q65 172 62 205" fill="none" stroke={tone.seam} strokeWidth=".9" />
        </g>
      ))}
      <path d="M100 172L103 215" fill="none" stroke={ink} strokeWidth="1.1" />
      <circle cx="100.6" cy="172.6" r="1.7" fill={shade(jacket, 0.4)} stroke={ink} strokeWidth=".6" />
      {pocket > 0 && (
        <path
          data-trim="pocket"
          d="M133 156L140 151.5L142 154L150 150L151 155Z"
          fill={pocket === 2 ? colors.secondary : rim}
          stroke={pocket === 2 ? ink : undefined}
          strokeWidth=".6"
        />
      )}
      <path d="M131 156.5L153 154L151.5 157.5L131 159.5Z" fill={lapel} stroke={ink} />
      {hall && <HallCrest x={142} y={167} />}
      {pin && (
        <path
          data-trim="pin"
          d="M136.5 125L143 127L141.5 132.5L137.5 134L135 131Z"
          fill={colors.secondary}
          stroke={rim}
        />
      )}
    </>
  );
}
const BLOUSE = '#F2ECDF';

/** A wrap dress: set-in sleeves, the left side crossing over to a V. */
export function Dress({ colors, cloth, open }: { colors: TeamColors; cloth: number; open: number }) {
  const pick = DRESS_CLOTH[cloth] ?? DRESS_CLOTH[0];
  const fill = pick === 'club' ? colors.primary : pick;
  const t = throat(open);
  return (
    <>
      <path
        data-part="dress"
        d={dressBody + `L${200 - t} 108.6L100 136L${t} 108.6Z`}
        fill={fill}
        stroke={ink}
        strokeWidth="1.3"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined} fill="none">
          <path d="M37 130Q29.5 152 36 180L16 180L20 142Q24 133 37 130Z" fill={shade(fill, 0.22)} stroke="none" />
          <path d="M37 130Q29.5 152 36 180" stroke={shade(fill, 0.5)} strokeWidth=".9" />
          <path d={`M${t + 1.6} 110.6L98.6 136.5`} stroke={tint(fill, 0.28)} strokeWidth=".7" />
        </g>
      ))}
      {/* The wrap: the left panel crosses to the right hip. */}
      <path d="M100 136Q107 150 113 162Q120 177 131 200L140 200Q125 174 100 136Z" fill={shade(fill, 0.3)} />
      <path d="M100 136Q110 156 120 175T133 205" fill="none" stroke={ink} strokeWidth="1.1" />
      <path d="M64 125Q79 131 94 141L96 146Q80 139 66 130Z" fill={tint(fill, 0.14)} opacity=".6" />
    </>
  );
}

/**
 * A necklace on the skin at the throat: drawn under the outfit, so the
 * neckline cuts it where the cloth starts. `dip` is how low it hangs.
 */
export function Necklace({ kind, neck, dip, metal }: { kind: number; neck: number; dip: number; metal: number }) {
  const x = 100 - neck;
  const fill = METAL_FILL[metal] ?? METAL_FILL[0];
  if (kind === 3) {
    // Pearls sit higher, close around the throat.
    const low = dip - 4;
    const pts = bezier([x + 1, 104], [x + 2.5, low - 5], [93, low], [100, low], 7);
    const beads = [...pts, ...pts.slice(0, -1).map(([px, py]) => [200 - px, py] as [number, number])];
    return (
      <g data-trim="necklace" data-kind="pearls">
        {beads.map(([px, py], i) => (
          <g key={i}>
            <circle cx={px} cy={py} r="1.35" fill="#F4F0E6" stroke={ink} strokeWidth=".45" />
            <circle cx={px - 0.4} cy={py - 0.45} r=".45" fill="#FFFFFF" />
          </g>
        ))}
      </g>
    );
  }
  const d = `M${x + 0.6} 103C${x + 2} ${dip - 6} 93 ${dip} 100 ${dip}C107 ${dip} ${198 - x} ${dip - 6} ${199.4 - x} 103`;
  return (
    <g data-trim="necklace" data-kind={kind === 2 ? 'pendant' : 'chain'} fill="none" strokeLinecap="round">
      <path d={d} stroke={ink} strokeWidth="1.15" opacity=".75" />
      <path d={d} stroke={fill} strokeWidth=".55" />
      {kind === 2 && (
        <path
          d={`M100 ${dip - 0.3}Q102.3 ${dip + 2.6} 100 ${dip + 4.6}Q97.7 ${dip + 2.6} 100 ${dip - 0.3}Z`}
          fill={fill}
          stroke={METAL_SHADE[metal] ?? ink}
          strokeWidth=".6"
        />
      )}
    </g>
  );
}

// Points along a cubic, end included, for beads strung on it.
function bezier(a: number[], b: number[], c: number[], d: number[], n: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const s = i / (n - 1),
      u = 1 - s;
    const at = (k: number) => u * u * u * a[k] + 3 * u * u * s * b[k] + 3 * u * s * s * c[k] + s * s * s * d[k];
    return [at(0), at(1)];
  });
}
