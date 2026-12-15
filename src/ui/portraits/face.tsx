import { eyeSpacing, eyeGeometry, eyeTilts } from './eyes';
export { eyeSpacing, eyeGeometry, eyeTilts } from './eyes';
import { Cornrows, Plaits, plaitsTop, rowsTop, FadeTop, Locs, locksTop, LongHair, scallop } from './texture';
import { contrast, mix, shade, tint } from '../color';
import { pick } from '../staffLook';
import type { Mouth } from './look';

export const ink = '#121E33';
export const rim = '#FFF2D9';

export const tones = [
  ['#FFBF94', '#D27858', '#FFDBAA'],
  ['#EEA574', '#B65F43', '#FFCA8F'],
  ['#C97847', '#8D4834', '#F4A365'],
  ['#AD603A', '#783D2C', '#DB884F'],
  ['#834933', '#562F29', '#AC6442'],
  ['#663B30', '#472628', '#914E38'],
  ['#E79659', '#AC583F', '#FEBD72'],
];
// Espresso was #362331, a purple that read wrong on every cut in review.
export const hairColors = ['#172137', '#35261F', '#51382F', '#A46332', '#B78344', '#492633'];
export const cuts = [
  'crop',
  'waves',
  'part',
  'fade',
  'curls',
  'locs',
  'flat',
  'buzz',
  'braids',
  'twists',
  'quiff',
  'shaved',
  'receding',
  'cornrows',
  'fro',
  'taper',
  'sponge',
  'locfade',
  'burst',
  'textured',
] as const;

export const womensCuts = [
  'bob',
  'bun',
  'natural',
  'ponytail',
  'long',
  'pixie',
  'puff',
  'braids',
  'waves',
  'locs',
  'lob',
  'fringe',
] as const;
export type Cut = (typeof womensCuts)[number] | (typeof cuts)[number];
const textured: ReadonlySet<Cut> = new Set([
  'crop',
  'curls',
  'flat',
  'locs',
  'braids',
  'cornrows',
  'twists',
  'fro',
  'natural',
  'puff',
  'sponge',
  'locfade',
  'burst',
]);
// Swept straight hair: on the two darkest skins a side part, quiff, swept
// waves or textured fringe read as a wig (the owner, v22), so they get the
// textured cuts. A saved look keeps its cut.
const straight: ReadonlySet<Cut> = new Set(['waves', 'part', 'quiff', 'textured']);
// Keep braids, twists and locs less frequent on new faces. Saved cuts bypass this choice.
const plaited = new Set<Cut>(['braids', 'cornrows', 'locs', 'locfade', 'twists']);
// Short cuts are faded: below this height the cut's own sides are clipped to
// stubble that thins out toward the ears (a high fade near 45, a low taper
// near 56). A cut whose top hangs out over the sides fades below the overhang.
export const FADES: Partial<Record<Cut, number>> = {
  fade: 54,
  taper: 56,
  twists: 50,
  curls: 59,
  crop: 53,
  waves: 61,
  part: 62,
  quiff: 55,
  flat: 50,
  sponge: 47,
  locfade: 49,
  burst: 40,
  textured: 50,
};
export function cutsFor(tone: number, woman = false): readonly Cut[] {
  const styles: readonly Cut[] = woman ? womensCuts : cuts;
  if (woman) return styles;
  return styles.filter((cut) =>
    tone === 4 || tone === 5 ? !straight.has(cut) : (tone >= 2 && tone <= 3) || !textured.has(cut),
  );
}

export const irises = ['#72412D', '#995A33', '#577480', '#74603A', '#465C49', '#482B24', '#4C7AA0', '#5E3A22'];
// The automatic palette is weighted separately from the colour picker. Darker
// skins drew from two browns only and every eye looked the same.
export function rolledIris(tone: number, index: number) {
  const pool = tone >= 2 && tone <= 5 ? [5, 0, 5, 7, 5, 0, 1, 5, 7, 0, 5, 3] : [0, 0, 1, 3, 6, 2, 3, 2, 0, 4, 6, 7];
  return irises[pool[index % pool.length]];
}
// Hair greys late and not for everyone: nothing before 50, then by a seeded
// chance salt and pepper in the 50s, grey from the late 50s and white from
// the mid 60s. About one in seven never greys. Each step is a clear change of
// colour rather than a slow fade.
export const greyings = ['Auto', 'None', 'Salt & pepper', 'Grey', 'White'];
export function greyStage(id: string, age: number) {
  const g = pick(id, 'grey', 10007) % 100;
  if (g >= 86) return 0;
  if (age >= 66 + g * 0.2) return 3;
  if (age >= 58 + g * 0.16) return 2;
  return age >= 50 + g * 0.12 ? 1 : 0;
}
// Each step is a clean colour of its own: brown blended toward grey read
// washed out (the owner, v23). Salt and pepper is a dark steel on dark hair
// and a lighter one on blond or red, then silver, then white.
export const greys = ['#53575F', '#8A8E96', '#A3A7AF', '#DDDFE3'];
const lightHair = (color: string) => color === hairColors[3] || color === hairColors[4];
export function greyed(color: string, stage: number) {
  if (stage <= 0) return color;
  if (stage === 1) return lightHair(color) ? greys[1] : greys[0];
  return stage === 2 ? greys[2] : greys[3];
}
export const isGrey = (hair: string) => greys.includes(hair);
// The low bits of the FNV hash repeat on neighbouring roster IDs. Mix
// all 32 bits before picking a small index (MurmurHash3 fmix32).
export function portraitPick(id: string, key: string, count: number) {
  let h = pick(id, key, 0x100000000);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) % count;
}

// Roundness comes from the cheek and jaw silhouette. Reserve space for
// the width selector even when a broad head and heavy build coincide.
export function faceWidth(shape: number, breadth: number, fullness: number, woman: boolean) {
  // A round face at the broadest setting read as a melon (the owner, v24).
  if (woman)
    return Math.min(
      1.07,
      Math.max(0.94, [0.985, 1.018, 0.998, 1.022, 1.04][shape] + (breadth - 1) * 0.03 + fullness * 0.022),
    );
  // A heavy man's whole head fills out, crown to jaw: widening only the jaw
  // squeezed his features into the middle of a square face (the owner, v23).
  const base = [0.97, 0.981, 0.98, 0.99, 0.987][shape];
  return base + (breadth - 1) * 0.026 + fullness * 0.006 + Math.max(0, fullness) * 0.034;
}

export const leanJaw = (fullness: number) => fullness * 0.7;

export function features(id: string, age: number, weight: number, woman = false) {
  const roll = (key: string, n: number) => portraitPick(id, key, n);
  const tone = roll('skin', tones.length);
  const [skin, shadow, light] = tones[tone];
  const options = cutsFor(tone, woman);
  const chosen: Cut = options[roll('cut', options.length)];
  // Bald and receding heads belong to older men: past forty a man is more and
  // more likely to be thinning, while a young player only now and then shaves
  // his head and is almost never thinning. The high top is a throwback, rolled
  // rarely.
  const keep =
    chosen === 'receding'
      ? age >= 32
        ? 15
        : 0
      : chosen === 'shaved'
        ? age < 38
          ? 35
          : 100
        : chosen === 'flat'
          ? 20
          : 100;
  const rest = options.filter((c) => c !== 'receding' && c !== 'shaved' && c !== 'flat');
  const thinning = woman ? 0 : Math.min(55, Math.max(0, (age - 38) * 3));
  const candidate: Cut = woman
    ? chosen
    : roll('thin', 100) < thinning
      ? roll('bald', 3) === 0
        ? 'shaved'
        : 'receding'
      : roll('keep', 100) < keep
        ? chosen
        : rest[roll('cut-again', rest.length)];
  let cut = candidate;
  // Braids, locs and a puff on a woman with light skin are rare: they came up
  // as often as on darker skin and read wrong (the owner, v24).
  const fair = tone <= 1 || tone === 6;
  const keepTexture = woman && fair && (plaited.has(cut) || cut === 'puff') ? 8 : 42;
  if ((plaited.has(cut) || (woman && fair && cut === 'puff')) && roll('texture', 100) >= keepTexture) {
    const alternatives = rest.filter((c) => !plaited.has(c) && !(woman && fair && c === 'puff'));
    cut = alternatives[roll('loose-cut', alternatives.length)];
  }
  const hairIndex = plaited.has(cut)
    ? roll('hair', 4) === 3
      ? 1
      : 0
    : woman && roll('mahogany', 6) === 0
      ? 5
      : roll('hair', textured.has(cut) || (tone >= 3 && tone <= 5) ? 2 : 5);
  const color = hairColors[hairIndex];
  const hair = greyed(color, greyStage(id, age));
  const drawn = woman ? 0 : [0, 0, 0, 1, 2, 3, 4, 5, 6, 6][roll('beard', 10)];
  // A moustache on its own read as a cop or a seventies film on the owner's
  // v24 marks: half of them grow stubble instead.
  const beard = drawn === 4 && roll('lone-stache', 2) === 0 ? 6 : drawn;
  const iris = rolledIris(tone, roll('iris', 12));
  const fullness = Math.max(-0.6, Math.min(1, (weight - 235) / 115));
  const shape = roll('outline', 6) === 0 ? (woman ? 3 : 4) : woman ? roll('soft', 3) : roll('shape', 4);
  const breadth = roll('breadth', 3);
  return {
    skin,
    shadow,
    light,
    hair,
    hairIndex,
    eye: roll('eye-shape', 6),
    // How big the eye is, how wide it opens and how heavy its liner: the
    // six drawings alone left faces looking alike (the owner, v23).
    // The ends of each range stacked into tiny or saucer eyes on the owner's v24
    // marks, and the lightest liner read generic.
    eyeSize: [0.96, 1, 1, 1.04][roll('eye-size', 4)],
    open: [0.88, 0.94, 1, 1, 1.06][roll('eye-open', 5)],
    liner: [0.92, 1, 1, 1.16][roll('liner', 4)],
    bridge: roll('bridge', 3),
    volume: roll('volume', 3),
    browHeight: roll('brow-height', 3),
    tilt: [1, 2, 2, 3, 0, 2, 4, 3, 1, 2][roll('tilt', 10)],
    nose: roll('nose', 3),
    lips: roll('lips', 3),
    cut,
    beard,
    // A moustache's look: the full one, trimmed, or trimmed over stubble. A
    // young player never wears the full one.
    stache: age < 30 ? [1, 2, 2][roll('stache', 3)] : roll('stache', 3),
    iris,
    age,
    fullness,
    woman,
    // No brow scar on a woman unless it is set by hand (the owner, v24).
    detail: woman && roll('mark', 12) === 4 ? 0 : roll('mark', 12),
    chin: roll('length', 3) - 1,
    cheek: roll('cheek', 3) - 1,
    // 0 none, else a frame style (Glasses); only staff wear them.
    glasses: age > 30 && roll('specs', 6) === 0 ? 1 + roll('frame', 4) : 0,
    frame: roll('frame-colour', 4),
    shape,
    breadth,
    width: faceWidth(shape, breadth, fullness, woman),
    // A lean build narrows the jaw only a little: narrowed with the full
    // weight, a light player's jaw sat under a broad skull like a light bulb.
    jaw: (woman ? 17 + roll('chin', 4) : 18 + roll('chin', 6)) + leanJaw(fullness),
    spacing: eyeSpacing[roll('eyes', 3)],
    brow: woman ? [0, 1, 4, 5][roll('brows', 4)] : roll('brows', 6),
  };
}
export type Face = ReturnType<typeof features>;

// Keep cool highlights in the ink, warm glints in the browns.
const hairGlint = (hair: string) =>
  hair === hairColors[5]
    ? '#965337'
    : hair === hairColors[0]
      ? '#45506B'
      : isGrey(hair)
        ? mix(hair, '#F4F7FB', 0.42)
        : mix(hair, '#FFD1A0', 0.38);
const curls =
  'M54.76 93.59 Q41.98 92.18 49.58 78.37 Q41.29 70.58 49.58 60.32 Q43.71 49.35 53.72 41.56 Q52.69 29.17 63.74 27.4 Q65.81 16.78 78.24 18.9 Q84.11 10.76 96.2 14.3 Q111.74 9.35 122.79 19.26 Q133.84 18.55 135.23 29.17 Q145.93 30.58 144.55 42.62 Q156.29 46.16 149.73 58.9 Q159.75 67.75 150.77 78.37 Q158.02 87.93 147.31 94.3 Q146.28 103.86 137.64 102.44 L129.01 101.73 L69.26 101.73 Q55.45 105.98 54.76 93.59Z';
export function BackHair({ face: f }: { face: Face }) {
  const d =
    f.cut === 'natural'
      ? curls
      : f.cut === 'puff'
        ? 'M71 32Q63 27 69 20Q67 12 80 12Q86 4 94 9Q103 3 110 10Q120 7 124 16Q136 19 128 33Z'
        : f.cut === 'ponytail'
          ? 'M80 45Q51 42 50 77Q51 111 39 118L48 115L43 123Q73 118 70 81Z'
          : f.cut === 'long' || f.cut === 'fringe'
            ? 'M58 53Q52 112 40 155L52 152L49 162L80 143L100 119L124 141L150 159L145 147L159 154Q147 113 142 55Q132 13 100 17Q64 14 58 53Z'
            : f.cut === 'bob' || f.cut === 'lob'
              ? 'M58 55Q49 120 55 118Q70 132 100 120Q142 126 149 110L140 51Q137 17 99 19Q60 20 58 55Z'
              : null;
  if (f.cut === 'locs' || f.cut === 'braids') return <LongHair face={f} />;
  if (!d) return null;
  return (
    <>
      <path d={d} fill={f.hair} stroke={rim} strokeWidth="3.6" />
      <path d={d} fill={f.hair} stroke={ink} strokeWidth="1.15" />
      {f.cut === 'natural' && (
        <path
          d="M52 88.28 Q47.16 78.73 59.25 77.31 Q53.03 79.08 52 88.28Z M49.23 71.65 Q46.82 60.32 58.9 59.26 Q52.34 62.09 49.23 71.65Z M54.07 52.18 Q52.69 38.73 62.7 36.96 Q57.52 39.79 54.07 52.18Z M137.64 48.64 Q145.24 45.1 148 57.13 Q144.2 50.76 137.64 48.64Z M140.41 67.04 Q146.97 61.73 151.11 73.42 Q145.24 67.75 140.41 67.04Z M138.33 85.81 Q144.2 77.31 148 88.28 Q144.2 83.33 138.33 85.81Z"
          fill={hairGlint(f.hair)}
        />
      )}
      {f.cut === 'bob' && <path d="M58 72Q53 120 76 119L66 112L70 99Z" fill={hairGlint(f.hair)} />}
      {f.cut === 'ponytail' && (
        <path d="M61 53Q50 65 54 83L56 75Q58 98 47 113Q63 99 60 70L62 74Z" fill={hairGlint(f.hair)} />
      )}
      {f.cut === 'puff' && (
        <path
          d="M73 23Q72 12 85 15Q77 16 73 23ZM87 14Q90 6 98 12Q91 10 87 14ZM100 12Q106 6 111 14Q107 11 100 12Z"
          fill={hairGlint(f.hair)}
        />
      )}
      {(f.cut === 'long' || f.cut === 'lob' || f.cut === 'fringe') && (
        <path
          d={
            f.cut === 'lob'
              ? 'M59 69Q57 101 63 114L63 105L68 115Z M133 86Q136 106 130 116L140 108Z'
              : 'M61 77Q59 108 47 138L56 128L54 135L65 114Z M136 91Q137 107 150 139L141 130Z'
          }
          fill={hairGlint(f.hair)}
          opacity=".6"
        />
      )}
    </>
  );
}

function Hair({
  face: f,
  outline = false,
  fill,
  opacity,
}: {
  face: Face;
  outline?: boolean;
  // Only the cut's shape, in this fill: the stubble of a fade.
  fill?: string;
  opacity?: number;
}) {
  const hi = hairGlint(f.hair);
  const base = 'M69 61L67 35Q69 18 98 16Q127 16 133 35L131 61L124 39L116 35H84L76 39Z';
  const parted = 'M68 64C48 1 151 1 132 64L125 50Q114 38 97 36L92 42L82 46L85 41Q74 46 68 64Z';
  const bob = 'M55 97Q47 18 97 13Q147 8 137 72L124 48L120 30Q87 42 64 72Q56 81 55 97Z';
  const styles = {
    bob,
    long: 'M56 109Q44 8 100 15Q153 10 144 107L136 98Q135 52 101 34Q67 52 65 98Z',
    fringe: 'M56 104Q49 12 100 13Q146 12 142 98L131 56L124 48L122 52L106 50L101 43L101 51L72 52Z',
    lob: 'M55 98Q46 12 99 15Q146 13 142 99L133 83L130 57Q119 39 89 31Q71 43 67 72Z',
    puff: parted,
    pixie:
      'M68 65Q50 25 79 20Q93 10 109 17Q130 10 139 26L132 24Q145 39 132 62L123 41L112 32Q98 48 78 51L82 44Q72 50 68 65Z',
    bun: 'M69.05 63.94 Q55.36 32.32 81.1 25.55 Q79.8 16.19 90.55 14.58 Q99.67 8.45 108.8 15.23 Q120.53 15.23 120.85 25.87 Q139.1 34.26 129.98 63.94 Q126.07 38.45 96.74 34.26 Q95.11 39.74 82.08 43.61 L85.66 39.74 Q74.58 42.32 69.05 63.94Z',
    ponytail: parted,
    natural:
      'M66.85 63.5 Q59.59 59.96 62.7 50.41 Q58.56 41.91 64.43 36.25 Q64.43 29.17 72.72 27.4 Q74.44 21.03 83.42 21.38 Q89.29 14.65 99.65 19.96 Q107.94 13.95 116.92 23.15 Q126.94 21.38 127.97 29.88 Q139.72 34.12 136.26 45.45 Q140.75 54.3 132.12 64.92 L128.66 54.65 Q123.48 52.53 124.52 47.58 Q116.23 48.28 114.16 41.56 Q109.32 44.74 104.49 38.37 Q97.24 45.81 88.95 40.14 Q84.11 48.64 77.21 45.45 Q76.86 52.53 71.34 54.3Z',
    crop: 'M69 63L66 44Q61 38 64 34Q62 27 69 26Q69 20 75 21Q77 14 85 17Q90 12 96 15Q102 10 107 15Q114 11 118 17Q126 15 128 22Q136 23 134 31Q138 36 133 43L131 63L123 39Q100 33 77 39Z',
    quiff: 'M68 61L65 34Q61 21 77 19Q86 6 109 15Q132 10 138 29L132 25L132 61L123 36L117 32Q101 40 77 34Z',
    shaved: '',
    receding:
      'M66.97 65.08 L62.82 47.93 C62.45 6.05 136.64 6.95 137.18 47.21 L132.67 64.9 L127.8 51 Q125.09 27.17 116.97 27.53 L111.55 31.86 Q101.08 26.81 89.17 32.05 L85.38 26.63 Q75.09 27.35 72.38 52.62Z',
    taper:
      'M68 59L66 36Q65.8 25.6 76 21.4Q84.6 17 99.4 18Q114.2 16.9 123.3 22.2Q133 27 133.6 37L131 60L124 38Q101 33 78 38Z',
    twists: base,
    braids: plaitsTop,
    cornrows: rowsTop,
    fro: 'M68 61L65 57Q54 55 57 48Q48 42 55 34Q50 25 60 22Q60 13 71 14Q78 6 86 11Q92 4 101 9Q111 4 118 12Q131 9 133 19Q144 17 143 29Q151 34 144 45Q145 53 134 55L132 62L127 43Q120 46 115 40Q108 45 101 41Q92 47 88 40Q80 47 74 44Z',
    waves:
      'M70.07 62.73 L67.29 45.27 Q60.33 26.36 80.86 23.09 Q85.73 16.91 95.13 20.18 Q105.22 14 114.27 21.64 Q130.62 19.45 134.45 35.82 L130.27 34 L130.27 61.64 L126.1 51.45 L123.31 39.82 L114.62 38.36 L110.79 42 L108.35 39.09 Q98.26 43.09 86.43 39.82 L78.08 42.73Z',
    part: 'M70.83 62.13 Q62.29 48.33 67.63 37 L62.29 39.48 Q62.29 26.73 74.39 25.32 Q80.79 14.35 91.11 18.95 Q105.69 11.16 114.59 20.01 Q131.31 16.82 134.86 34.88 L130.6 32.4 Q135.22 45.85 130.24 62.13 L124.9 49.04 Q120.63 36.65 111.03 32.4 L106.76 34.52 Q94.66 30.63 82.92 38.06 L85.77 34.52 Q74.74 38.06 70.83 62.13Z',
    // The skull's own curve a unit out: sides that leaned in under a wider top
    // sat on the head like a cap (the owner, v24).
    fade: 'M66.9 61C65.2 18.5 79.3 18.5 100 18.5S134.8 18.5 133.1 61L124.31 37.88L116.45 33.63H83.91L75.69 38.23Z',
    curls:
      'M69.68 61.91 L63.99 51.78 Q54.9 48.41 60.2 40.53 Q54.9 32.65 63.61 28.89 Q59.82 21.01 70.82 21.76 Q71.95 15.01 80.67 16.89 Q83.32 9.38 92.42 14.26 Q99.24 7.88 107.2 13.51 Q117.06 9.76 120.09 17.64 Q128.81 14.63 130.32 24.02 Q140.18 24.02 137.14 33.4 Q144.35 38.27 138.28 45.03 Q140.93 54.41 130.32 55.91 L129.56 63.04 L125.02 51.03 Q119.71 49.91 121.6 44.65 Q115.92 48.41 113.64 40.9 Q108.34 45.78 103.41 40.15 Q97.73 46.53 91.28 40.9 Q84.84 49.16 80.29 44.28 Q79.15 51.03 73.85 49.53Z',
    locs: locksTop,
    flat: 'M68 60L65 24Q64 17 71 16Q99 8 129 16Q136 17 135 25L132 60L123 36Q101 32 77 36Z',
    buzz: 'M68 62Q58 19 100 20Q142 19 132 62L125 44L117 38Q99 34 82 38L75 44Z',
    sponge: `M69 62L67 44${scallop(100, 36, 33.5, 20.5, 188, 352, 11, 3.2)}L133 44L131 62L124 40Q100 34 76 40Z`,
    locfade: base,
    burst: `M75 44L73 36${scallop(100, 31, 26, 22, 192, 348, 9, 3.4)}L127 36L125 44L120 39Q100 34 80 39Z`,
    // A short, choppy fringe: a long pointed one hanging to the brows read emo.
    textured:
      'M68 60L65 36Q63 22 76 18Q88 10 101 13Q116 10 125 17Q136 22 135 36L132 60L126 41Q124 38.2 123.2 35.2Q120.4 38.2 116 38.6Q115 35.8 112.6 34.2Q109.6 37.4 104.4 37.8Q103.4 35 100.6 33.6Q97.4 36.6 92.4 36.8Q91.6 34.4 89 33Q85.6 36.2 80.6 37L74 41Z',
  };
  const d = styles[f.cut];
  if (!d) return null;
  // A burst fade's curls sit on a faded cap, so its stubble covers the cap.
  if (fill) return <path d={f.cut === 'burst' ? base : d} fill={fill} opacity={opacity} />;
  const topped = ['sponge', 'locfade', 'burst', 'textured', 'twists'].includes(f.cut);
  if (outline && (f.cut === 'locfade' || f.cut === 'twists'))
    return (
      <>
        <path d={d} stroke={rim} strokeWidth="3.6" fill={f.hair} />
        <FadeTop face={f} outline />
      </>
    );
  if (outline && f.cut === 'bob')
    return <path d="M55 97Q47 18 97 13Q147 8 137 72" stroke={rim} strokeWidth="3.5" fill={f.hair} />;
  if (outline)
    return ['natural', 'bob', 'long', 'lob', 'fringe'].includes(f.cut) ? null : (
      <path d={d} stroke={rim} strokeWidth="3.6" fill={f.hair} />
    );
  return (
    <g strokeLinejoin="round">
      <path d={d} stroke={ink} strokeWidth="1.1" fill={f.hair} />
      {f.cut === 'locs' ? (
        <Locs hair={f.hair} />
      ) : f.cut === 'bun' ? (
        <path
          fill={hi}
          d="M67.74 51.35Q67.74 32.65 89.9 29.42Q79.47 32.32 73.61 43.29 Q85.99 30.39 98.04 29.42Q76.54 40.39 67.74 51.35Z M86.97 23.94 Q92.18 13.94 105.54 17.81 Q93.81 17.48 86.97 23.94Z M101.96 30.71Q125.42 19.74 130.63 51.35Q125.09 42.32 115.64 36.52 L121.51 38.45Z"
        />
      ) : f.cut === 'braids' ? (
        <Plaits face={f} />
      ) : f.cut === 'cornrows' ? (
        <Cornrows face={f} />
      ) : topped ? (
        <FadeTop face={f} />
      ) : f.cut === 'receding' ? (
        <path
          d="M65.34 43.78 Q65.34 32.23 78.88 22.66 Q70.4 28.98 65.34 43.78 M83.75 25.37 Q90.43 18.33 106.86 19.59 L95.13 21.76 L96.75 22.66Z M121.84 23.56 Q134.84 29.52 132.31 45.58Z"
          fill={rim}
          opacity=".76"
        />
      ) : f.cut === 'puff' || f.cut === 'ponytail' ? (
        <path fill={hi} d="M67 48Q66 25 100 20Q80 24 74 37L91 27Q74 39 67 48Z M104 23Q126 23 131 45L119 32L121 37Z" />
      ) : f.woman && f.cut !== 'waves' ? (
        <path
          fill={hi}
          d={
            f.cut === 'natural'
              ? 'M66.16 45.45 Q65.81 33.42 77.9 34.48 Q70.3 35.54 66.16 45.45Z M75.48 30.58 Q79.97 22.09 90.68 26.69 Q83.08 25.27 75.48 30.58Z M87.57 38.02 Q88.26 28.81 97.58 31.29 Q90.68 32.71 87.57 38.02Z M96.89 26.34 Q104.14 19.61 111.4 27.75 Q104.49 23.86 96.89 26.34Z M114.85 33.42 Q120.38 28.11 126.94 39.43 Q121.07 33.06 114.85 33.42Z M129.35 42.97 Q135.23 46.16 130.74 54.65 Q131.43 47.22 129.35 42.97Z'
              : f.cut === 'bob' || f.cut === 'long'
                ? 'M55 73Q63 23 104 17Q74 26 63 59Q83 30 113 24Q86 35 55 73M124 20Q134 25 135 48Z'
                : 'M68 47Q68 30 91 26Q77 34 68 47M90 22Q96 14 110 19Q96 19 90 22M111 30Q125 27 132 44Q126 33 111 30'
          }
        />
      ) : f.cut === 'curls' ? (
        <path
          fill={hi}
          d="M63.99 36.02 Q62.1 27.77 71.57 31.52 Q67.02 31.52 63.99 36.02Z M69.68 25.89 Q72.33 19.14 79.53 25.89 Q74.61 23.26 69.68 25.89Z M77.26 36.02 Q74.98 27.39 85.6 30.02 Q78.77 30.39 77.26 36.02Z M87.87 21.39 Q92.42 13.88 98.1 23.26 Q93.56 19.51 87.87 21.39Z M93.94 33.02 Q95.83 25.14 103.79 30.77 Q98.1 29.27 93.94 33.02Z M109.1 38.27 Q106.06 33.02 113.27 32.27 Q110.23 34.52 109.1 38.27Z M113.27 25.89 Q115.92 19.89 123.88 28.89 Q118.19 24.39 113.27 25.89Z M126.15 38.27 Q129.56 30.77 135.25 37.52 Q130.32 35.27 126.15 38.27Z M65.13 47.28 Q65.89 40.53 71.95 45.03 Q68.16 43.9 65.13 47.28Z"
        />
      ) : f.cut === 'crop' || f.cut === 'fro' ? (
        <g fill={hi}>
          <path d="M68 33Q69 26 78 28Q73 28 68 33M78 24Q84 16 91 22Q84 20 78 24M91 20Q98 13 104 20Q97 18 91 20M105 26Q110 19 114 25Q110 23 105 26M77 34Q82 29 88 31Q82 31 77 34" />
        </g>
      ) : f.cut === 'part' ? (
        <path
          fill={hi}
          d="M67.63 41.96 Q66.91 22.84 108.18 20.72 Q93.6 21.78 83.63 30.98 L100.36 25.32 L74.74 38.42 Q76.88 30.98 86.13 25.67 Q72.25 30.63 67.63 41.96Z M95.02 29.92 Q119.92 18.24 128.11 33.11 Q117.79 23.9 95.02 29.92Z M117.08 31.69 Q128.46 33.46 128.82 49.74 Q122.41 35.94 117.08 31.69Z"
        />
      ) : f.cut === 'waves' ? (
        <path
          fill={hi}
          d="M70.42 38.36 Q69.38 27.09 88.17 26.36 L82.25 28.55 L92.34 26.73 Q75.99 30.73 70.42 38.36Z M87.82 36.18 Q96.87 21.27 114.27 25.64 Q100.7 26 87.82 36.18Z M108 33.64 Q122.62 24.55 128.53 35.82 L120.53 31.45Z"
        />
      ) : f.cut === 'taper' ? (
        <path
          fill={hi}
          d="M69.6 34.7Q72.4 20.8 99.7 20.8L88.3 24.1L105.1 23Q81 27.2 77.7 29.8L81.6 26.9Z M113 21.7Q125 23.1 129 32.9L123.9 28.6L125.6 30.9Z"
        />
      ) : f.cut === 'quiff' ? (
        <path
          fill={hi}
          d="M66 38Q69 15 99 16Q83 18 77 28Q86 21 103 20Q83 26 73 34L77 29ZM115 18Q131 21 131 38Q125 25 115 18"
        />
      ) : (
        <path
          fill={hi}
          d={
            f.cut === 'fade'
              ? 'M73.18 37.52 Q74.26 20.88 98.57 21.59 L88.92 24.78 L104.29 24.42 L86.41 27.96 L90.35 28.67Z'
              : f.cut === 'buzz'
                ? 'M72 38Q80 20 107 24Q93 24 87 29L94 29Q81 31 72 38'
                : 'M70 32L70 21Q93 14 118 19L86 22L94 23L76 26Z'
          }
        />
      )}
    </g>
  );
}

const lips = {
  // A firm, level mouth: an arched one with a pointed bow read as a pout.
  focused: 'M86 90.6L95.5 88L100 88.9L104.5 88L114 90.6L105 91.6L100 92.2L95 91.6Z',
  calm: 'M86 90L96 87.7L100 89L104 87.7L114 90L105 92L100 93L94 92Z',
  wry: 'M86 90.45L96.5 88.26L100 89.02L103.8 88.14Q110 89.37 114 88.28L108.7 91.17L99.4 92.18L92.12 91.46Z',
  smile: 'M85.25 88.8Q89 89.92 95.82 88.49L100 89.31L104.18 88.49Q111 89.92 114.75 88.8L106 91.96H94Z',
  grin: 'M88 88Q100 90.6 112 88Q100 101.5 88 88',
};
const lines = {
  focused: 'M86 90.6Q100 89.4 114 90.6Q100 92 86 90.6',
  calm: 'M86 90Q100 90.8 114 90Q100 93.75 86 90',
  wry: 'M85.55 90.18Q102.2 91.19 114.36 88.05Q106.42 93.58 85.55 90.18Z',
  smile: 'M84.9 88.58C93.27 90.99 106.73 90.99 115.1 88.58C108.19 93.23 91.81 93.23 84.9 88.58Z',
  grin: 'M88 88Q100 91 112 88Q100 100 88 88',
};

// A trimmed moustache is a short, level band that follows the upper lip and
// stops before the mouth's corners: the full one's drooping ends read as a
// seventies cop on a young player (the owner, v24).
function Mustache({ hair, aged, trim }: { hair: string; aged: boolean; trim: boolean }) {
  return (
    <g>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
          {trim ? (
            <>
              <path
                d="M100 83.7 Q93.4 82.3 89.3 85.1 Q88.5 85.8 88.4 87.1 Q93.4 85.9 99.3 86.3Z"
                fill={shade(hair, 0.1)}
                stroke={ink}
                strokeWidth=".45"
              />
              <path d="M90.6 85.3 Q94 83.6 97.6 83.7 L94.2 84.5Z" fill={tint(hair, 0.16)} />
            </>
          ) : aged ? (
            <>
              <path
                d="M100 83.49 Q85.2 81.5 81.59 90.71 L82.31 98.47 L85.56 90.53 L88.63 91.43 L90.25 89.99 L99.46 88.72Z"
                stroke={ink}
                strokeWidth=".7"
                fill={shade(hair, 0.25)}
              />
              <path
                d="M86.64 89.27 L91.34 84.93 L97.29 84.21 L93.68 85.84 L95.67 85.47 L88.81 88 L90.61 86.38Z"
                fill={rim}
                opacity=".45"
              />
            </>
          ) : (
            <>
              <path
                d="M100 81.75 Q88.1 80.33 84.65 88.44 L87.45 87.8 L86.8 88.8 L92.31 86.54 L98.56 85.29Z"
                fill={shade(hair, 0.15)}
                stroke={ink}
                strokeWidth=".65"
              />
              <path
                d="M87.36 87 L90.79 83.49 L96.57 82.94 L92.42 84.93 L94.04 84.93 L90.07 86.56 L91.16 85.47Z"
                fill={tint(hair, 0.16)}
              />
            </>
          )}
        </g>
      ))}
    </g>
  );
}

// Eyelids move independently of the pupil. All six openings share the
// same optical centre. Both lids overlap the iris even at the widest setting.
// Mirrored facial geometry, but one light source on the viewer's left.
function Eyes({ face: f, mouth, uid }: { face: Face; mouth: Mouth; uid: string }) {
  const { hair, shadow, iris } = f;
  const { distance, half, radius, irisY, top, fold, aperture, lid, lash } = eyeGeometry(f);
  const angle = f.woman ? eyeTilts[f.tilt] : [-2.8, -0.75, 0.7, 1.65, 2.7][f.tilt];
  const brow = [
    'M75.45 60Q81.2 50.5 93.38 55.22L95.91 58.92Q83.77 54.93 75.45 60Z',
    'M75.58 59.58Q80.25 53.61 84.94 53.9L94.44 54.82L96.18 58.02L82.7 57.08Z',
    'M75.12 60.15Q79.68 52.15 86.38 53.68L93.8 55.18L95.96 59.34Q83.2 55.22 75.12 60.15Z',
    'M74.87 60.49Q79.21 52.62 85.55 53.83L94.1 55.05L95.81 59.02L93.52 59.7Q83.23 56.17 74.87 60.49Z',
    'M74.96 58.55Q78.5 54.88 83.12 54.68L94.71 54.81L95.68 57.84L82.53 57.14Z',
    'M75.56 60.48Q77.77 55.08 82.84 53.57L93.53 54.8L95.82 58.25Q87 56.53 83.18 56.84Q80.24 57.21 75.56 60.48Z',
  ][f.brow];
  const browAngle = mouth === 'focused' ? 4 : mouth === 'grin' ? -1.5 : 0;
  const browY =
    (f.woman ? 0.91 : 1.12) +
    (1 - f.browHeight) * (f.woman ? 1.32 : 1.04) +
    (f.eye === 4 ? 0.76 : f.eye === 2 ? -0.18 : 0);
  const eyeScale = f.eye === 2 ? Math.min(1, f.eyeSize) : f.eyeSize;
  const crease = mix(shadow, ink, 0.44);
  return (
    <>
      <defs>
        <clipPath id={uid + 'eye'}>
          <path d={aperture} />
        </clipPath>
      </defs>
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={(side ? 'translate(200 0) scale(-1 1) ' : '') + 'translate(' + (14.65 - distance) + ' 0)'}
        >
          {/* A small plane under the brow turns down beside the bridge.
              Keep the lower corner of the socket close to the tear duct. */}
          <path
            d={`M75.55 64.5Q80 ${54.35 + browY} 86.7 ${55.45 + browY}L94.41 ${56.55 + browY}L97.04 64.4L93.6 67.17L89.1 65.98L82.22 62.5Z`}
            fill={shadow}
            opacity={side ? 0.43 : f.eye === 4 ? 0.84 : 0.64}
          />
          <g transform={'translate(85.35 65) rotate(' + angle + ') scale(' + eyeScale + ')'}>
            <path d={fold} fill={crease} opacity={f.eye === 3 ? 0.62 : 0.36} />
            <path d={lash} fill={ink} />
            <path d={aperture} fill="#FFF4E4" />
            <g clipPath={'url(#' + uid + 'eye)'} data-iris="">
              <g transform={`translate(0 ${irisY}) scale(${radius / 2.65})`}>
                <circle r="2.65" fill={iris} stroke={ink} strokeWidth=".45" />
                <path d="M-2.24 .42Q-.38 2.13 2.22 .13Q2 2.29 .01 2.38Q-1.75 2.18 -2.24 .42Z" fill={tint(iris, 0.24)} />
                <circle cy="-.09" r="1.55" fill="#0C1528" />
              </g>
              <path d={top} stroke={ink} strokeWidth="1.32" opacity=".31" fill="none" />
              <circle cx={side ? 0.73 : -0.73} cy="-.89" r=".56" fill="#FFFCF3" />
            </g>
            <path d={lid} fill={ink} stroke={ink} strokeWidth=".16" strokeLinejoin="round" />
            {f.woman && (
              <path
                d={`M${-half + 4} -2.88 C${-half + 1.41} -2.24 ${-half + 0.14} -.53 ${-half - 3.63} -2.61 Q${-half - 2.32} .42 ${-half + 0.36} .41 L${-half + 3.22} -1.65Z`}
                fill={ink}
              />
            )}
          </g>
          <path
            d={
              f.eye === 4 || f.eye === 0
                ? 'M78.62 67.43 Q84.65 70.67 90.61 67.9 Q84.79 71.59 78.62 67.43Z'
                : 'M79.65 67.88 Q85.44 70.66 91.07 67.82 Q85.34 71.64 79.65 67.88Z'
            }
            fill={crease}
            opacity={f.age < 35 ? 0.36 : 0.58}
          />
          {f.age >= 35 && (
            <path
              fill={shadow}
              d="M79.06 70.13 Q84.12 72.66 90.07 70.13 Q85.74 73.92 79.06 70.13Z M72.38 69.12L76.48 67.28L75.95 68.02Z"
            />
          )}
          <g
            transform={'translate(0 ' + browY + ') rotate(' + (mouth === 'wry' && side ? -1.5 : browAngle) + ' 85 57)'}
          >
            <path
              d={brow}
              fill={browColor(
                isGrey(hair) && hair !== greys[0]
                  ? mix(hair, '#3A3D44', 0.5)
                  : f.age >= 55
                    ? mix(hair, '#49312D', 0.72)
                    : shade(hair, 0.14),
                f.skin,
                f.woman,
              )}
              transform={f.woman ? 'translate(0 20.4) scale(1 .62)' : undefined}
            />
            {f.age >= 55 && (
              <path d="M96.21 51.54 L97.65 54.43 L97.11 56.05Z M95.67 59.66 L97.29 60.93 L97.11 61.65Z" fill={shadow} />
            )}
          </g>
        </g>
      ))}
    </>
  );
}
// Brows darken toward ink until they stand clear of the skin: a blond or
// copper brow on tan skin, or a dark brown one on dark skin, all but vanished.
// A beard darkens toward ink only as far as it needs to stand off the skin.
// Brown hair darkens toward a warm black: toward ink it turned navy.
function beardColor(color: string, skin: string) {
  const warm = parseInt(color.slice(1, 3), 16) > parseInt(color.slice(5, 7), 16);
  const black = warm ? '#1E1512' : ink;
  for (let t = 0; t <= 0.6; t += 0.05) {
    const c = mix(color, black, t);
    if (contrast(c, skin) >= 1.9) return c;
  }
  return mix(color, black, 0.6);
}
// A man's brow stands further off his skin: a pale copper or sandy brow
// left a light face without a frown.
function browColor(color: string, skin: string, woman = false) {
  const goal = Math.min(woman ? 2.6 : 4.2, contrast(ink, skin) * 0.92);
  for (let t = 0; t <= 1; t += 0.1) {
    const c = mix(color, ink, t);
    if (contrast(c, skin) >= goal) return c;
  }
  return ink;
}
export const frameStyles = ['None', 'Frames', 'Round', 'Browline', 'Bold'];
export const frameColours = ['#121E33', '#5B3A24', '#B48A45', '#8D97A6'];
// Glasses sit on the eyes wherever the face's spacing puts them; the arms run
// back to the ears.
function Glasses({ face: f }: { face: Face }) {
  const x = eyeGeometry(f).distance;
  const colour = frameColours[f.frame] ?? ink;
  const lens = (cx: number) =>
    f.glasses === 2 ? (
      <circle cx={cx} cy="65.4" r="7.2" />
    ) : f.glasses === 3 ? (
      <>
        <path d={`M${cx - 8} 60.9Q${cx} 58.6 ${cx + 8} 60.9`} strokeWidth="2.5" />
        <path d={`M${cx - 7.8} 62Q${cx - 7.4} 71.4 ${cx} 71.4Q${cx + 7.4} 71.4 ${cx + 7.8} 62`} strokeWidth=".8" />
      </>
    ) : f.glasses === 4 ? (
      <rect x={cx - 8.4} y="59.6" width="16.8" height="11.4" rx="3.2" strokeWidth="2.2" />
    ) : (
      <path d={`M${cx - 8} 61.4Q${cx} 59.2 ${cx + 8} 61.4L${cx + 7} 69.4Q${cx} 72.6 ${cx - 7} 69.4Z`} />
    );
  return (
    <g data-gear="glasses" fill="none" stroke={colour} strokeWidth="1.3" strokeLinejoin="round">
      {lens(100 - x)}
      {lens(100 + x)}
      <path d={`M${100 - x + 7.4} 63.2Q100 60.8 ${100 + x - 7.4} 63.2`} strokeWidth="1.1" />
      <path d={`M${100 - x - 8} 62.4L68.5 61.6M${100 + x + 8} 62.4L131.5 61.6`} strokeWidth="1.1" />
      <path
        d={`M${100 - x - 3.6} 69Q${100 - x - 5.2} 64 ${100 - x - 2.6} 61.6M${100 + x + 3.6} 69Q${100 + x + 2} 64 ${100 + x + 4.6} 61.6`}
        stroke="#FFFFFF"
        strokeWidth=".7"
        opacity=".3"
      />
    </g>
  );
}

function Nose({ face: f }: { face: Face }) {
  return (
    <g
      transform={`translate(100 66) scale(${[0.83, 0.96, 1.11][f.nose]} ${f.woman ? 0.89 : f.bridge === 2 ? 0.91 : f.nose === 0 ? 0.94 : 0.975}) translate(-100 -66)`}
    >
      {f.bridge === 0 ? (
        <>
          <path
            fill={f.shadow}
            d="M102.1 63.2L104 71.2Q105.9 75.1 108 77.3L108.29 80.64L100 83.41L91.55 80.4L92 77L95.1 74.66L94.37 77.69L97.9 77.16L100 78.51L105.1 77.55L101.36 69.74Z"
          />
          <path fill={f.light} d="M98 70L98.65 74.25L100.9 74.6L98.17 76.36L95.32 76.07L97.76 74.13Z" />
          <path
            fill={ink}
            d="M91.9 76.7Q90.8 80.18 95.15 78.97Q100 81.85 104.72 78.97Q109.17 80.12 108 76.7Q111 81.93 104.44 81.12Q100 83.8 95.56 81.12Q89 81.88 91.9 76.7Z"
          />
        </>
      ) : f.bridge === 2 ? (
        <>
          <path
            fill={f.shadow}
            d="M102.25 60.49L103.88 69L107.84 79.21L105.12 82.2L100 84.93L92.87 81.7L92.14 79.46L96.05 75.34L94.3 78.86L97.37 78.58L99.83 80.23L105.23 79.17L101.4 68.33L101.18 61.89Z"
          />
          <path fill={f.light} d="M97.28 64.1L98.66 75.41H100L97.94 77.86L95.43 77.7L97.48 75.5Z" />
          <path
            fill={ink}
            d="M92.9 77.16Q91.8 80.97 96.38 79.9L100 81.68L103.63 79.9Q108.19 80.97 107.1 77.16Q110.62 82.33 104.42 81.98Q100 85.24 95.58 81.98Q89.38 82.33 92.9 77.16Z"
          />
        </>
      ) : (
        <>
          <path
            d="M103.1 61.8 L104.5 70.7 L108 79.7 L104.1 82.2 L100 84.85 L92.35 81.37 L92.75 78.6 L96.03 74.15 L94.8 78.3 L97.55 78.1 L100.7 80 L106.28 78.28 L101.99 70.67 L101.44 63.09Z"
            fill={f.shadow}
          />
          <path d="M97.65 67.06 L97.47 75.01 L95.13 77.53 L98.19 76.81 L100 75.19 L98.74 75.19Z" fill={f.light} />
          <path
            d="M92.78 76.85 Q91.42 80.54 95.65 79.55 Q100 82.89 104.17 79.55 Q108.66 80.6 107.4 76.83 Q110.55 82.32 104.7 81.67 L100 83.85 L95.28 81.67 Q89.81 82.25 92.78 76.85Z"
            fill={ink}
          />
        </>
      )}
    </g>
  );
}

// The cheekbone catches light just below the socket. Carry its lower
// edge into the shadow on the far cheek, then follow the angle of the jaw.
function cheekPlanes(f: Face, bone: number, corner: number, turn: number, bottom: number) {
  const lean = -f.cheek - f.fullness * 0.45;
  const ridge = 76.35 - lean * 1.48;
  // The shadow meets the outline where the cheekbone does, however wide it is.
  const out = bone - 31;
  const edge = 127.1 - lean * 1.6 + out;
  const temple = [115.8, 116.6, 117.85, 118.3, 117][f.shape];
  const shade = `M${temple - 1.9} 19L${temple} 53.6L106.86 62.21L111.4 ${ridge - 4.4}
    Q119.9 ${ridge + 2.85} ${edge} ${ridge} L${edge - 2.5} ${ridge + 7.33}
    L${100 + corner - 4.2} ${turn - 1} Q111.3 ${bottom - 2.4} 100 ${bottom - 1.8}V122H145V16Z`;
  const light = `M${71.72 - out} ${ridge - 0.63} Q${77.45 - out * 0.5} ${ridge - 3.93} ${85.42 - lean * 1.4} ${ridge - 3.08} L${80.9 - lean} ${ridge + 0.95}L${74.25 - out} ${ridge + 2.65}Z`;
  return { shade, light, ridge, edge };
}

// Half widths at the cheekbone, jaw angle and chin. A lean cheek and
// narrow chin can coincide, so keep the taper below the jaw angle.
// The originals' faces ran wider at the cheekbone the fuller the cheek: a lean
// face kept close to the eyes, a full one carried its width down to the jaw
// (measured against the owner's originals, v27). `bone` is the half width at
// the cheekbone; the lean face keeps the width every face had before.
const BONE = { man: [-0.3, 1.1, 2.3], woman: [0, 1.1, 2.2] };
export function jawProfile({ woman, shape, cheek, jaw, fullness }: Face) {
  const step = cheek + 1;
  if (woman) {
    // A round or square woman's full cheek stops short: all of it read as a
    // melon (the owner, v24).
    const bone = 31 + BONE.woman[step] * (shape >= 3 ? 0.6 : 1);
    return {
      bone,
      cheek: 29 + cheek * 1.3 + fullness * 1.2 + (bone - 31) * 1.15,
      corner: jaw + [1.2, 2.5, -0.5, 4.3, 4.75][shape] + Math.max(0, cheek) * 0.6,
      chinWidth: jaw * 0.52,
    };
  }
  const tapered = shape === 2;
  const round = shape === 3;
  // A long head reads long by being a little narrower, not by a longer chin
  // (long chins drew the owner's complaints from v15 on).
  const bone = 31 + BONE.man[step] + Math.max(0, fullness) * 0.5 + [-0.5, 0, 0, 0.6, 0.2][shape];
  return {
    bone,
    // Weight fills the cheeks before the jaw, so the widest point stays at the
    // cheekbone and a heavy face rounds out rather than squaring off.
    cheek:
      bone +
      0.05 +
      cheek * 0.95 +
      fullness * 0.6 +
      Math.max(0, fullness) * 0.8 +
      (tapered ? 1.55 : 0) +
      (round ? 0.9 : 0),
    // A round man's jaw is full and wide (a narrow one under round cheeks
    // read as a light bulb), and a heavy man's jaw widens a little with his neck.
    // A fuller cheek carries the jaw's corner out with it.
    corner: Math.min(
      27.5,
      [23.95, 22.8, 23.55, 25.6, 25.52][shape] +
        (jaw - 20) * (tapered ? 0.32 : 0.68) +
        Math.max(0, fullness) * 0.55 +
        [-0.2, 0.75, 1.5][step] * (tapered ? 0.4 : 1),
    ),
    chinWidth:
      [12.13, 11.6, 12.55, 14.3, 13.52][shape] + (jaw - 20) * 0.43 + Math.max(0, fullness) * 0.7 + [0, 0.35, 0.7][step],
  };
}

function maleHead(
  crown: string,
  bone: number,
  cheek: number,
  corner: number,
  turn: number,
  taper: number,
  chinWidth: number,
  bottom: number,
) {
  const mid = (bottom + turn) / 2 - 1;
  // Round into the underside continuously. A hard corner and a horizontal
  // segment made a short chin look like a long, jutting one.
  const bend = chinWidth * 0.58;
  return `${crown} L${100 + bone} 77
  Q${100 + cheek} 85 ${100 + corner} ${turn}
  Q${100 + taper} ${mid} ${100 + chinWidth} ${bottom - 3.35}
  C${100 + chinWidth - 3.1} ${bottom - 1.05} ${100 + bend} ${bottom} 100 ${bottom}
  S${100 - chinWidth + 3.1} ${bottom - 1.05} ${100 - chinWidth} ${bottom - 3.35}
  Q${100 - taper} ${mid} ${100 - corner} ${turn}
  Q${100 - cheek} 85 ${100 - bone} 77Z`;
}

// Keep the long-head and long-chin controls from stacking extra length.
// The full beard adds its own outline below the jaw.
const CHIN_STEP = [-1.15, 0, 1.15];
export function jawBottom(f: Face, staff: boolean) {
  if (f.woman) return 111.5 + f.chin * 2.5 - (f.shape === 3 ? 2 : 0);
  const chin = CHIN_STEP[f.chin + 1] ?? f.chin * 2;
  // A chin strap traces the jaw, so a long one under it read sour (the owner's
  // "grouch", v24): it takes a little off the chin, as the full beard does.
  const beard = f.beard === 1 ? 2 : f.beard === 3 ? 1 : 0;
  // A staff face sits a little longer, but not on top of the longest chin.
  const sit = staff ? (f.chin >= 1 ? 0.6 : 1.35) : 0;
  // A round head lost too much: with a short chin it left a short jaw over a long neck.
  return 110.35 + chin + sit - beard + [0.35, 0, -0.35, -0.95, -0.25][f.shape];
}

// A symmetrical outline from its left half: the start, then lines [x, y] and
// curves [cx, cy, x, y] to the centre line; the right half is the same run
// mirrored and reversed, and the tail closes it.
function mirrored(start: number[], segs: number[][], tail: string) {
  const at = (x: number, y: number) => x + ' ' + y;
  let d = 'M' + at(start[0], start[1]);
  for (const s of segs) d += s.length === 2 ? 'L' + at(s[0], s[1]) : 'Q' + at(s[0], s[1]) + ' ' + at(s[2], s[3]);
  const ends = [start, ...segs.map((s) => s.slice(-2))];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const to = ends[i];
    d += s.length === 2 ? 'L' + at(200 - to[0], to[1]) : 'Q' + at(200 - s[0], s[1]) + ' ' + at(200 - to[0], to[1]);
  }
  return d + tail;
}

// Each beard is the face below its own edge, clipped to the jaw, so it follows
// whatever chin it is drawn on. Every one meets the hair at the sideburn: an
// edge that began below the ear read as a mask hung from it.
function beardEdge(beard: number, bottom: number, top: number, lift: number) {
  const low = bottom + 8;
  const tail = 'V' + low + 'H52Z';
  // Cheeks: the full beard climbs to the cheekbone, the short one stays low.
  const cheek =
    beard === 1
      ? [
          [67.85, top],
          [69.3, 66, 71.6, 70.9],
          [71.25, 69],
          [75, 79.2, 83.4, 83.5 + lift],
          [82.6, 82.15 + lift],
          [85.85, 85.2 + lift],
          [88.1, 84.4 + lift],
        ]
      : // A short beard keeps to the jaw and chin, its cheek line low and
        // close-trimmed, rising to the moustache at the mouth's corners.
        [
          [67.6, top],
          [69, 69, 71.7, 77.6],
          [71.2, 74.5],
          [75.1, 86.8, 81.95, 89.9 + lift],
          [85.5, 85.8 + lift, 88.25, 85.6 + lift],
        ];
  if (beard === 6)
    // Stubble covers the upper lip too: a bare lip under a shadowed jaw looked
    // pasted on.
    return mirrored(
      [52, top],
      [
        [69, top],
        [69, 67],
        [72, 78, 83.7, 87.35 + lift],
        [87, 90.85 + lift],
        [94, 95.6 + lift, 100, 95.6 + lift],
      ],
      tail,
    );
  // Each side runs in under the moustache, so the two meet with no skin
  // between them, then round under the lower lip.
  return mirrored(
    [52, top],
    [
      ...cheek,
      [85.9, 87 + lift, 85.25, 90.85 + lift],
      [86, 94.2 + lift, 93.2, 96.25 + lift],
      [90.4, 96 + lift],
      [94.1, 98.45 + lift, 97.8, 98.55 + lift],
      [95.4, 96.4 + lift],
      [100, 96.95 + lift],
    ],
    tail,
  );
}
// The goatee covers the chin from under the lip to the jaw, a little wider
// than the chin itself.
function goateeEdge(chinWidth: number, bottom: number) {
  const w = chinWidth + 4;
  const y = bottom - 7.15;
  return mirrored(
    [100 - w - 3, bottom + 8],
    [
      [100 - w, y - 0.65],
      [100 - 0.62 * w, y + 2.25],
      [100 - 0.67 * w, y + 0.1],
      [100 - 0.29 * w, y + 1.75],
      [100 - 0.32 * w, y + 1.11],
      [100, y + 1.25],
    ],
    'Z',
  );
}
// A strap grows from narrow points at the temples and widens at the
// chin. Inset each control point from the live jaw, then clip to that jaw.
function strapEdge(
  cheek: number,
  corner: number,
  turn: number,
  taper: number,
  mid: number,
  chinWidth: number,
  bottom: number,
  top: number,
) {
  return mirrored(
    [61, top],
    [
      [67.55, top],
      [70.05, 72, 72, 77.25],
      [71.7, 76.6],
      [103.95 - cheek, 84, 103.45 - corner, turn - 1.65],
      [102.2 - taper, mid - 2.25, 101.2 - chinWidth, bottom - 7.1],
      [104.7 - chinWidth, bottom - 5, 100, bottom - 5],
    ],
    'V125H61Z',
  );
}

// A burst's curls stood a head taller than any other cut and touched the ring.
const HAIR_FLAT: Partial<Record<Cut, number>> = { quiff: 0.9, crop: 0.97, burst: 0.88 };
export function hairFrame(f: Pick<Face, 'woman' | 'cut'>) {
  const k = f.woman ? 1 : (HAIR_FLAT[f.cut] ?? 1);
  return k === 1 ? undefined : 'translate(0 46) scale(1 ' + k + ') translate(0 -46)';
}

export function FaceArt({
  face: f,
  mouth,
  uid,
  padded,
  staff,
}: {
  face: Face;
  mouth: Mouth;
  uid: string;
  padded: boolean;
  staff: boolean;
}) {
  const { skin, shadow, light, hair, beard } = f;
  // Keep the corners under a moustache and soften the stretched smile
  // that a wide, full mouth used to produce.
  const raised = mouth === 'wry' || mouth === 'smile';
  const mouthWidth = raised ? [0.925, 1, beard === 1 || beard === 5 ? 1.01 : 1.057][f.lips] : [0.89, 1, 1.09][f.lips];
  // A woman's thinnest lips read as no lips at all (the owner, v24).
  const mouthHeight = Math.max(f.woman ? 0.92 : 0, (raised ? [0.82, 0.95, 1.06] : [0.75, 1, 1.21])[f.volume]);
  const mustache = [1, 2, 4, 5].includes(beard);
  const mouthY = beard === 4 && f.age > 45 ? 93 : raised && mustache ? 90.65 : 90;
  // The lower lip's lowest point, before the mouth is scaled about y 90.
  const lowerLip =
    mouth === 'grin' ? 94.75 : mouth === 'wry' ? 94.12 : mouth === 'smile' ? 94.14 : f.woman ? 95.75 : 94.3;
  const lipShadow = mouthY + (lowerLip - 90) * mouthHeight + 1.75;
  const { bone, cheek, corner, chinWidth } = jawProfile(f);
  const bottom = jawBottom(f, staff);
  const squared = f.shape === 4;
  const turn = f.woman
    ? [97, 94, 93, 93, 97.35][f.shape]
    : Math.min(bottom - 8, [97.1, 94.75, 94.28, 95.25, 98.5][f.shape] + (staff ? 1.35 : 0));
  const planes = cheekPlanes(f, bone, corner, turn, bottom);
  const slope = squared ? 0.54 : f.shape === 2 ? 0.5 : f.shape === 3 ? 0.68 : 0.59;
  const taper = slope * corner + (1 - slope) * chinWidth;
  // Ears sat about two units further out than the originals' on a player.
  // A wider cheekbone carries the ears out with it, or it covers them.
  const tuck = (staff || f.woman ? 0 : 1.8) - (bone - 31) * 0.85;
  // A shaved skull is broad and rounded, widest above the ears, never a
  // pointed dome. Under hair the skull sits low enough for the cut to cover it.
  const crown =
    f.cut === 'shaved'
      ? 'M68 59C66.5 33 75 22.5 100 22.5S133.5 33 132 59'
      : f.woman
        ? 'M68 59C66 25 80 24 100 24S134 25 132 59'
        : 'M68 59C66 25 80 25 100 25S134 25 132 59';
  const head = f.woman
    ? `${crown} L${100 + bone} 77
  C${101 + cheek} 87 ${103 + corner} ${turn + 4} ${100 + chinWidth} ${bottom - 2.7}
  Q${100 + chinWidth - 3.3} ${bottom} 100 ${bottom} T${100 - chinWidth} ${bottom - 2.7}
  C${97 - corner} ${turn + 4} ${99 - cheek} 87 ${100 - bone} 77Z`
    : maleHead(crown, bone, cheek, corner, turn, taper, chinWidth, bottom);
  // Beards are clipped to the jaw, so each follows the chin it is drawn on. A
  // blond or copper beard is a shade darker than the hair: at the hair's own
  // tone it read as a pale patch of skin.
  const beardTone = beardColor(f.hairIndex >= 3 ? shade(hair, 0.14) : hair, skin);
  const stubble = mix(shadow, hair, 0.7);
  const sideburn = f.cut === 'shaved' ? 68 : 60;
  // Shorter jaws also bring the features up. Keep eye-to-mouth spacing
  // stable and carry the cheek shadow, marks and glasses with the eyes.
  const lift = f.woman ? -0.95 : staff ? -0.85 : (bottom - 110.35) * 0.4 - 0.48;
  const mid = (bottom + turn) / 2 - 1;
  const edge =
    beard === 2
      ? goateeEdge(chinWidth, bottom)
      : beard === 3
        ? strapEdge(cheek, corner, turn, taper, mid, chinWidth, bottom, sideburn)
        : beardEdge(beard, bottom, sideburn, lift);
  // A full beard has bulk: it hangs a little past the jaw, with its own outline.
  const stacheStubble = beard === 4 && f.stache === 2;
  const stubbleEdge = stacheStubble ? beardEdge(6, bottom, sideburn, lift) : edge;
  const bulk =
    beard === 1
      ? maleHead(
          crown,
          bone + 0.75,
          cheek + 0.75,
          corner + 0.85,
          turn + 0.85,
          taper + 0.9,
          chinWidth + 1.1,
          bottom + 2.6,
        ) + head
      : '';
  const fade = FADES[f.cut];
  const maneLight = mix(beardTone, hair === hairColors[0] || isGrey(hair) ? '#C6D3DE' : '#EFBB92', 0.27);
  // Cheek planes follow the fall of the beard and break under the lip.
  const plumes =
    beard === 1
      ? 'M72.5 74L76.5 82.6L76.1 79L81.3 87L81 83.2L85 93L79.3 88.6L81.6 92.9L75.4 87.4Z M84.4 93.3L92.1 99.5L89 96L98.5 102.3L94.8 101.3L97.8 104L88 99L90.4 100.7Z'
      : 'M73 81L79 93L78 89L87 100L82 97L84 101L76 95Z M88 94L97 98L95 98L97 101Z';
  return (
    <g transform={'translate(100 0) scale(' + f.width + ' 1) translate(-100 0)'}>
      <defs>
        <clipPath id={uid + 'jaw'}>
          <path d={head} />
        </clipPath>
        {/* Stubble is fine dots in a tone between the skin's shadow and the
            hair, fading in from the cheeks: ink dots read as a hard screen. A
            beard's edge is the same dots in its own tone, so it grows out of
            the skin rather than ending on a cut line. */}
        <pattern id={uid + 'stubble'} width="2.08" height="2.08" patternUnits="userSpaceOnUse">
          <circle cx=".52" cy=".52" r=".45" fill={stubble} />
          <circle cx="1.56" cy="1.56" r=".4" fill={stubble} />
        </pattern>
        <pattern id={uid + 'bristle'} width="1.6" height="1.6" patternUnits="userSpaceOnUse">
          <circle cx=".4" cy=".4" r=".45" fill={beardTone} />
          <circle cx="1.2" cy="1.2" r=".45" fill={beardTone} />
        </pattern>
        <clipPath id={uid + 'beard'}>
          <path d={edge} />
        </clipPath>
        {fade && (
          <>
            {/* The cut's own sides stop at the fade line; below it the scalp
                shows through stubble that thins out toward the ears. */}
            <linearGradient
              id={uid + 'cutoff'}
              x1="0"
              y1={fade - 4.5}
              x2="0"
              y2={fade + 8}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={uid + 'faded'}>
              <rect x="0" y="0" width="200" height="200" fill={'url(#' + uid + 'cutoff)'} />
            </mask>
            <linearGradient id={uid + 'thin'} x1="0" y1={fade - 5} x2="0" y2={fade + 11} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".45" stopColor="#fff" stopOpacity=".55" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={uid + 'sides'}>
              <rect x="0" y="0" width="200" height="200" fill={'url(#' + uid + 'thin)'} />
            </mask>
            <pattern id={uid + 'clipper'} width="1.3" height="1.3" patternUnits="userSpaceOnUse">
              <circle cx=".33" cy=".33" r=".36" fill={f.hair} />
              <circle cx=".98" cy=".98" r=".36" fill={f.hair} />
            </pattern>
          </>
        )}
        <linearGradient id={uid + 'fade'} x1="0" y1="64" x2="0" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={uid + 'soft'}>
          <rect x="40" y="40" width="120" height="100" fill={'url(#' + uid + 'fade)'} />
        </mask>
      </defs>
      <g mask={fade ? 'url(#' + uid + 'faded)' : undefined}>
        <g transform={hairFrame(f)}>
          <Hair face={f} outline />
        </g>
      </g>
      <path
        d={head}
        fill={mix(shadow, ink, f.woman ? 0.53 : beard === 3 || beard === 1 ? 0.53 : 0.65)}
        transform={`translate(100 ${f.woman ? 2.75 : beard === 3 ? 1.3 : beard === 1 ? 3.35 : 1.85}) scale(.948 1) translate(-100 0)`}
      />
      {!['natural', 'bob', 'long', 'lob', 'fringe', 'locs', 'braids'].includes(f.cut) && (
        <path
          d={
            crown +
            (f.woman
              ? `L131 64 M${100 - bone} 75Q${100.7 - bone} 84 74 90M${100 + bone} 75Q${99.3 + bone} 84 126 90`
              : `L131 64 M${100 - bone} 77 Q${100 - cheek} 85 ${102 - corner} ${turn} M${100 + bone} 77 Q${100 + cheek} 85 ${98 + corner} ${turn}`)
          }
          stroke={rim}
          strokeWidth="3.5"
          fill="none"
        />
      )}
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={(side ? 'translate(200 0) scale(-1 1) ' : '') + 'translate(' + tuck + ' ' + (lift - 0.85) + ')'}
        >
          <path
            d="M71 65Q60 56 63 71Q64 85 72 84Z"
            fill={skin}
            stroke={['natural', 'bob', 'long', 'lob', 'fringe'].includes(f.cut) ? ink : rim}
            strokeWidth={f.woman ? 1.45 : 3.2}
          />
          <path d="M71 65Q60 56 63 71Q64 85 72 84Z" fill={skin} stroke={ink} strokeWidth="1" />
          <path d="M69 67Q63 61 65.5 76L67 70L69.6 82Z" fill={shadow} />
        </g>
      ))}
      <path d={head} fill={skin} />
      <g clipPath={'url(#' + uid + 'jaw)'}>
        <g transform={`translate(0 ${lift})`}>
          <path
            fill={light}
            d="M68.59 79 L70.43 62.37 L78.34 51 L84.48 36.38 L79.24 39.08 L82.31 23.38 L61.91 25.37Z"
          />
          <path fill={shadow} d={planes.shade} />
          <path d={planes.light} fill={light} />
          <path
            transform={`translate(0 ${planes.ridge - 76.35})`}
            d="M71.94 75.91L78.52 74.1L74.19 77.53Z"
            fill={tint(light, 0.32)}
          />
          {!f.woman && (
            <>
              <path
                d={`M${100.4 - bone} 76L${104.4 - bone} ${planes.ridge + 4.6}L${80 - f.cheek * 2} ${planes.ridge + 3.6}L${105.28 - bone} ${planes.ridge + 7}L${104 - corner} ${turn + 0.5}L${98 - bone} 88Z`}
                fill={shadow}
                opacity={0.33 - f.cheek * 0.13}
              />
              <path
                d={`M${planes.edge} ${planes.ridge}L119.8 ${planes.ridge + 7.1}L${planes.edge - 4.1} ${planes.ridge + 6.5}L${98 + corner} ${turn - 1}L137 91L137 66Z`}
                fill={shadow}
                opacity=".47"
              />
              <path
                d="M96.7 59.6L98.43 63.3L97.64 62.92Z M104.36 60.69L103.78 62.96L105.83 60Z"
                fill={shadow}
                opacity=".8"
              />
            </>
          )}
        </g>
        <path
          fill={shadow}
          opacity=".58"
          d={`M69 58L${101.5 - bone} 80L${103 - corner} ${turn - 2.6}L${101 - chinWidth} ${bottom - 6}Q98 ${bottom - 1.8} ${99 + chinWidth} ${bottom - 5.5}L${98 + corner} ${turn - 3.6}L${97 + bone} 79L136 124H65Z`}
        />
        {/* The shadow under the lower lip hangs from the lip, as wide as the
            mouth: at a fixed place it floated under a thin or raised lip. */}
        <path
          transform={`translate(100 ${lift + lipShadow - 96.05}) scale(${mouthWidth} 1) translate(-100 0)`}
          fill={shadow}
          d="M92.6 96.05 Q99.1 98.22 107.4 96.05 Q100 100.02 92.6 96.05Z"
        />
        <path
          fill={light}
          opacity=".7"
          transform={'translate(0 ' + Math.max(bottom - 115, f.woman ? -4.65 : -7.3) + ')'}
          d="M92.52 107.14 Q96.05 104.29 105.23 105.33 L101.62 107.14Z"
        />
        {f.cut !== 'shaved' && (
          <path fill={'url(#' + uid + 'stubble)'} d="M122.95 33.49 L119.5 50.64 L130.9 60.56 L132.49 32.23Z" />
        )}
        {f.cut === 'shaved' && <path fill={light} d="M75 33Q82 18 103 20L92 23L95 24Q83 24 75 33Z" />}
        {f.age >= 55 && (
          <path
            data-lines="deep"
            d="M88.09 37.1 Q100 34.39 111.55 37.46 Q99.64 35.29 88.09 37.1 M82.85 42.33 Q97.65 38.18 115.16 42.33 Q98.92 39.63 82.85 42.33 M83.03 45.4 Q94.58 42.88 109.93 46.49 Q95.31 44.32 83.03 45.4Z"
            fill={shadow}
          />
        )}
        {f.age >= 35 && (
          <path
            data-lines="light"
            d={
              (f.age < 55 ? 'M86 44Q100 42 114 44' : '') +
              (f.woman || (f.age >= 48 && beard !== 4) ? ' M88 82Q84 85 83 91M112 82Q116 85 117 91' : '')
            }
            fill="none"
            stroke={shadow}
            strokeWidth=".45"
          />
        )}
        {f.age >= 55 && (
          <g fill={shadow} opacity={Math.min(1, (f.age - 43) / 27)}>
            <path d="M73 71L78 68L76 70L79 70L74 72L76 70Z M80 74Q85 77 90 73Q86 78 80 74Z M82 86Q81 92 84 95L81 93Z" />
            <path fill={light} d="M80 74Q86 76 89 73Q87 75 80 74ZM77 79L71 76L74 81Z M88 82L84 92L85 85Z" />
          </g>
        )}
        {fade && (
          // The stubble covers what the cut covered, so it keeps the cut's own
          // hairline at the temples.
          <g mask={'url(#' + uid + 'sides)'}>
            <g transform={hairFrame(f)}>
              <Hair face={f} fill={f.hair} opacity={0.22} />
              <Hair face={f} fill={'url(#' + uid + 'clipper)'} />
            </g>
          </g>
        )}
        {beard === 3 && (
          <g data-beard="strap">
            <path d={edge} stroke={'url(#' + uid + 'bristle)'} strokeWidth="1.45" fill="none" opacity=".6" />
            <path d={edge} fill={beardTone} />
            <g clipPath={'url(#' + uid + 'beard)'}>
              <path d={planes.shade} fill={shade(beardTone, 0.4)} opacity=".7" />
              {[0, 1].map((side) => (
                <path
                  key={side}
                  transform={side ? 'translate(200 0) scale(-1 1)' : undefined}
                  d={`M70.75 78 Q73 ${turn - 5} ${103 - corner} ${turn - 1} L${101 - corner} ${turn - 2} L${104 - chinWidth} ${bottom - 4} Q${100 - corner} ${turn + 2} 70.75 78Z`}
                  fill={maneLight}
                  opacity={side ? 0.39 : 0.88}
                />
              ))}
              <path
                d={`M93 ${bottom - 4.5}L102 ${bottom - 3.2}L99 ${bottom - 3.1}L104 ${bottom - 1.9}L96 ${bottom - 2.35}Z`}
                fill={maneLight}
                opacity=".7"
              />
            </g>
          </g>
        )}
        {(beard === 6 || stacheStubble) && (
          <g data-beard="stubble" mask={'url(#' + uid + 'soft)'}>
            <path
              d="M86 88Q88 83 97 83L100 84L103 83Q112 83 114 88Q107 85 100 87Q94 85 86 88Z"
              opacity=".39"
              fill={'url(#' + uid + 'stubble)'}
            />
            <path d={stubbleEdge} fill={stubble} opacity=".145" />
            <path d={stubbleEdge} fill={'url(#' + uid + 'stubble)'} opacity=".72" />
          </g>
        )}
        {(beard === 1 || beard === 2 || beard === 5) && (
          <>
            <path
              d={edge}
              fill="none"
              stroke={'url(#' + uid + 'bristle)'}
              strokeWidth={beard === 2 ? 0 : 0.75}
              opacity=".62"
            />
            <path d={edge} fill={beardTone} />
            <g clipPath={'url(#' + uid + 'beard)'}>
              <path d={planes.shade} fill={shade(beardTone, 0.35)} opacity=".5" />
              {beard !== 2 && (
                <g fill={maneLight} transform={`translate(0 ${lift})`}>
                  <path d={plumes} />
                  <path d={plumes} transform="translate(200 0) scale(-1 1)" />
                  <path
                    d={`M69 82L82 96L80 93L94 ${bottom - 3.8}L103 ${bottom - 3}L114 ${bottom - 6.5}L127 88L124 95L133 78L128 119H70Z`}
                    fill={shade(beardTone, 0.49)}
                    opacity=".74"
                  />
                  <path
                    transform={`translate(0 ${bottom - lift})`}
                    opacity=".64"
                    d="M88 -7L95 -5L93 -7L99 -4.9L98 -6L106 -5.5L100 -4.2L102 -3.5L96 -3.8Z"
                  />
                </g>
              )}
            </g>
          </>
        )}
      </g>
      <path d={head} fill="none" stroke={mix(ink, shadow, 0.22)} strokeWidth=".75" />
      {bulk && (
        // The jaw's line is hidden under the beard, so only the beard's own
        // outline shows: both read as a double chin.
        <g clipPath={'url(#' + uid + 'beard)'}>
          <path d={head} fill="none" stroke={beardTone} strokeWidth="1.8" />
          <path d={bulk} fillRule="evenodd" fill={beardTone} />
          <path d={bulk.slice(0, bulk.length - head.length)} fill="none" stroke={ink} strokeWidth="1" />
        </g>
      )}
      <g mask={fade ? 'url(#' + uid + 'faded)' : undefined}>
        <g transform={hairFrame(f)}>
          <Hair face={f} />
        </g>
      </g>
      <g transform={`translate(0 ${lift})`}>
        {f.woman && f.age >= 35 && f.cheek > 0 && (
          <path
            d="M83 87L81 90L82.7 93L82.5 91L83.7 89Z M117 87L119 90L117.3 93L117.5 91L116.3 89Z"
            fill={shadow}
            opacity=".76"
          />
        )}
        {f.detail === 1 && (
          <g fill={mix(shadow, ink, 0.32)} opacity=".87">
            {[0, 1].map((i) => (
              <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : undefined}>
                <circle cx="77" cy="74" r=".6" />
                <circle cx="80" cy="72" r=".5" />
                <circle cx="84" cy="75" r=".65" />
                <circle cx="89" cy="73" r=".7" />
                <circle cx="81" cy="78" r=".5" />
                <circle cx="87" cy="77" r=".48" />
                <circle cx="86" cy="73" r=".57" />
                <circle cx="93" cy="74.5" r=".7" />
                <circle cx="82.5" cy="76" r=".44" />
              </g>
            ))}
          </g>
        )}
        <Eyes face={f} mouth={mouth} uid={uid} />
        <Nose face={f} />
        {padded && f.detail === 2 && (
          <path data-gear="eye-black" d="M77 72L90 73L89 77L78 75ZM123 72L110 73L111 77L122 75Z" fill={ink} />
        )}
        {padded && f.detail === 3 && (
          <path
            data-gear="nose-strip"
            d="M95.4 71L100 69.2L104.6 71L105.5 74.6L100 73.1L94.5 74.6Z"
            fill={rim}
            stroke={ink}
            strokeWidth=".55"
          />
        )}
        {padded && f.detail === 3 && (
          <path d="M100 69.55L104.42 71.15L105.14 74.18L100 72.8Z" fill={ink} opacity=".32" />
        )}
        {f.detail === 4 && (
          <g data-mark="scar">
            <path d="M80.4 52.6L83.1 60.4" stroke={skin} strokeWidth="1.15" />
            <path d="M80.7 53.4L82.8 59.6" stroke={light} strokeWidth=".45" opacity=".8" />
          </g>
        )}
        {f.detail === 5 && <circle data-mark="mole" cx="111.6" cy="81.4" r=".75" fill={mix(shadow, ink, 0.45)} />}
        {staff && f.glasses > 0 && <Glasses face={f} />}
        <g
          data-mouth={mouth}
          transform={`translate(100 ${mouthY}) scale(${mouthWidth} ${mouthHeight}) translate(-100 -90)`}
        >
          <path
            d={lips[mouth]}
            fill={mix(shadow, f.woman ? '#AB263D' : '#832E31', f.woman ? 0.47 : 0.31)}
            transform={f.woman ? 'translate(0 -16.2) scale(1 1.18)' : undefined}
          />
          {mouth !== 'grin' && (
            <>
              <path
                d={
                  mouth === 'wry'
                    ? 'M86 90.45L95.23 94.12L103.18 93.95Q109.07 92.4 114 88.28L102 90.51Z'
                    : mouth === 'smile'
                      ? 'M85.25 88.8Q90.45 93.33 96.21 94.14H103.79Q109.55 93.33 114.75 88.8Q100 92.72 85.25 88.8Z'
                      : f.woman
                        ? 'M86 90Q100 101.5 114 90L105 91H95Z'
                        : 'M86 90Q94.3 94.3 98.1 94.3H101.9Q105.7 94.3 114 90L104 91H96Z'
                }
                fill={f.woman ? mix(shadow, '#AB263D', 0.4) : shadow}
              />
              <path
                d={
                  mouth === 'wry'
                    ? 'M93.22 92.09Q100.07 92.78 106.65 91.37L103.13 92.93L97.3 93.21Z'
                    : mouth === 'smile'
                      ? 'M93.18 91.88Q100 92.65 106.82 91.88L102.9 93.22H97.1Z'
                      : 'M92 91.9Q100 92.55 108 91.9Q100.6 94.93 92 91.9Z'
                }
                fill={f.woman ? mix(skin, '#C33C47', 0.48) : light}
              />
            </>
          )}
          <path d={lines[mouth]} fill={ink} />
          {mouth === 'grin' && (
            <>
              <path d="M90 88.9Q100 91.1 110 88.9Q100 94 90 88.9" fill="#F7F0E4" />
              <path d="M92.5 94.6Q100 98.6 107.5 94.6Q100 96.1 92.5 94.6" fill={mix(shadow, '#832E31', 0.4)} />
              <path d="M94 100.6Q100 101.8 106 100.6L103.5 102.2H96.5Z" fill={light} />
              <path
                d="M87.6 86.2Q85.6 88.6 87.4 91.6M112.4 86.2Q114.4 88.6 112.6 91.6"
                stroke={shadow}
                strokeWidth=".9"
                fill="none"
              />
            </>
          )}
        </g>
        {mustache && (
          <Mustache
            hair={beard === 4 ? hair : beardTone}
            aged={beard === 4 && f.age > 45 && f.stache === 0}
            trim={beard === 4 && f.stache > 0}
          />
        )}
        {(beard === 2 || beard === 5) && <path d="M94 95.6H106L102.8 98.25H97.2Z" fill={beardTone} />}
      </g>
    </g>
  );
}
