import { eyeSpacing, eyeGeometry, eyeTilts, eyeShapes } from './eyes';
export { eyeSpacing, eyeGeometry, eyeTilts } from './eyes';
import { Cornrows, Plaits, plaitsTop, rowsTop, FadeTop, Locs, locksTop, LongHair, scallop } from './texture';
import { contrast, mix, shade, tint } from '../color';
import { pick } from '../staffLook';
import type { Mouth } from './look';

export const ink = '#121E33';
export const rim = '#FFF2D9';

export const tones = [
  ['#F9C59F', '#C67759', '#FFE1AF'],
  ['#EDAA7C', '#B65F48', '#FFD195'],
  ['#BF784B', '#8D4834', '#F4A365'],
  ['#A5613F', '#713C30', '#E49054'],
  ['#834933', '#562F29', '#AC6442'],
  ['#663B30', '#472628', '#914E38'],
  ['#DB9664', '#AC5945', '#FFC67D'],
];
// Espresso was #362331, a purple that read wrong on every cut in review.
export const hairColors = ['#172137', '#35261F', '#51382F', '#A46332', '#B78344', '#492633'];
export const straightCuts = ['crew', 'brushback', 'sweep', 'middle'] as const;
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
  ...straightCuts,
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
  'curtain',
  'twa',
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
  'twa',
  'sponge',
  'locfade',
  'burst',
]);
// Swept straight hair: on the two darkest skins a side part, quiff, swept
// waves or textured fringe read as a wig (the owner, v22), so they get the
// textured cuts. A saved look keeps its cut.
const straight: ReadonlySet<Cut> = new Set(['waves', 'part', 'quiff', 'textured', ...straightCuts]);
// Keep braids, twists and locs less frequent on new faces. Saved cuts bypass this choice.
const plaited = new Set<Cut>(['braids', 'cornrows', 'locs', 'locfade', 'twists']);
// Short cuts are faded: below this height the cut's own sides are clipped to
// stubble that thins out toward the ears (a high fade near 45, a low taper
// near 56). A cut whose top hangs out over the sides fades below the overhang.
export const FADES: Partial<Record<Cut, number>> = {
  fade: 60,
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
  crew: 52,
  brushback: 58,
  sweep: 59,
};
// The newest women's cuts come from a roll of their own in `features`, so no
// face rolled before them changes its cut.
export const LATER: readonly Cut[] = ['curtain', 'twa'];
export function cutsFor(tone: number, woman = false): readonly Cut[] {
  const styles: readonly Cut[] = woman ? womensCuts : cuts;
  if (woman) return styles.filter((cut) => !LATER.includes(cut));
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
export const greyings = ['Auto', 'None', 'Salt & pepper', 'Gray'];
export function greyStage(id: string, age: number) {
  const g = pick(id, 'grey', 10007) % 100;
  if (g >= 86) return 0;
  if (age >= 66 + g * 0.2) return 3;
  if (age >= 58 + g * 0.16) return 2;
  return age >= 50 + g * 0.12 ? 1 : 0;
}
// Each step is a clean colour of its own: brown blended toward grey read
// washed out (the owner, v23). Salt and pepper is a dark steel on dark hair;
// grey is a mid steel, the original coach's, and goes no further: silver and
// white read pale on the oldest faces (the owner, v32).
export const greys = ['#53575F', '#8A8E96'];
const lightHair = (color: string) => color === hairColors[3] || color === hairColors[4];
export function greyed(color: string, stage: number) {
  if (stage <= 0) return color;
  return stage === 1 && !lightHair(color) ? greys[0] : greys[1];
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

// A brow scar is a player's mark: on the staff one face in three keeps it
// (the owner, v29).
// A scar he wore as a player stays on him in the Hall's jacket.
export const keepsScar = (id: string, role: string) =>
  role === 'pro' || role === 'college' || role === 'hall' || portraitPick(id, 'staff-scar', 3) === 0;

// Diamond, broad oval and angular jaw change the lower face. Keep the oval
// framing for the hair, temples, neck and chin height, as in the studio studies.
export const frameShape = (shape: number) => (shape >= 5 ? 1 : shape);

// Roundness comes from the cheek and jaw silhouette. Reserve space for
// the width selector even when a broad head and heavy build coincide.
export function faceWidth(shape: number, breadth: number, fullness: number, woman: boolean) {
  shape = frameShape(shape);
  // A round face at the broadest setting read as a melon (the owner, v24).
  if (woman)
    return Math.min(
      1.07,
      Math.max(0.94, [0.985, 1.003, 0.998, 1.014, 1.026][shape] + (breadth - 1) * 0.03 + fullness * 0.022),
    );
  // A heavy man's whole head fills out, crown to jaw: widening only the jaw
  // squeezed his features into the middle of a square face (the owner, v23).
  // Weight widens the cheekbone, cheek and jaw in `jawProfile` too, so the
  // head as a whole takes only part of it (stacked, it read too wide, v30).
  const base = [0.97, 0.972, 0.98, 0.986, 0.977][shape];
  return base + (breadth - 1) * 0.026 + fullness * 0.006 + Math.max(0, fullness) * 0.02;
}

export const leanJaw = (fullness: number) => fullness * 0.7;

// How strongly the years show, as opacities (0: not drawn). On an older woman
// a man's lines and the full far-side shadow read as ET in a wig on the two
// deepest skins and as a Sith lord on a light one (the owner, v29, v31, v38):
// hers come later and fainter, and her shadow is lighter.
export function ageMarks(f: { woman: boolean; age: number; skin: string }) {
  const { woman, age } = f;
  const bags = age >= 55 ? Math.min(1, (age - 43) / 27) : 0;
  if (!woman) return { shade: 0.88, forehead: age >= 55 ? 1 : 0, bags, crease: age >= 43 ? 0.85 : 0, fold: 0 };
  const deep = tones.slice(4, 6).some(([skin]) => skin === f.skin);
  return {
    shade: deep ? 0.45 : 0.7,
    forehead: age >= 62 ? 0.3 : 0,
    bags: bags * 0.35,
    crease: age >= 50 ? 0.4 : 0,
    fold: age >= 35 ? (age >= 55 ? 0.4 : 0.3) : 0,
  };
}

// The closer pair (index 3) comes only from the close roll, so every other
// face keeps its spacing.
const closeSet = (spacing: number, closer: number) => (spacing === 0 && closer === 0 ? 3 : spacing);
/** The rolls a person in the save uses: absent is the current ones (`PortraitGeneration`). */
export const portraitRolls = (person: { portraitVersion?: 1 }): 1 | 2 => person.portraitVersion ?? 2;
export function features(
  id: string,
  age: number,
  weight: number,
  woman = false,
  staff = false,
  portraitVersion: 1 | 2 = 1,
) {
  const roll = (key: string, n: number) => portraitPick(id, key, n);
  const tone = roll('skin', tones.length);
  const [skin, shadow, light] = tones[tone];
  // Keep the original pool and random draw intact for existing identities.
  // A separate draw introduces the four straight cuts on players.
  const options = cutsFor(tone, woman).filter((c) => !isStraightCut(c));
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
  let cut: Cut = candidate;
  // One woman in six wears one of the newer cuts (the owner asked for more, v29).
  if (woman && roll('later-cut', 6) === 0) cut = LATER[roll('later-which', LATER.length)];
  // Long straight hair on an older woman read as a wig (the owner, v29): past
  // fifty most wear it shorter, curtain bangs included.
  if (woman && (cut === 'long' || cut === 'curtain') && age >= 50 && roll('long-later', 3) > 0)
    cut = (['lob', 'bob', 'pixie', 'waves'] as const)[roll('shorter', 4)];
  // Braids, locs, a puff and a short natural on a woman with light skin read
  // wrong (the owner, v24). Kept for one in twelve, they still came up (v38,
  // W591175): she never rolls them now, as a man with light skin never does.
  const fair = tone <= 1 || tone === 6;
  const coily = (c: Cut) => woman && fair && (c === 'puff' || c === 'twa');
  const keepTexture = woman && fair && (plaited.has(cut) || coily(cut)) ? 0 : 42;
  if ((plaited.has(cut) || coily(cut)) && roll('texture', 100) >= keepTexture) {
    const alternatives = rest.filter((c) => !plaited.has(c) && !coily(c));
    cut = alternatives[roll('loose-cut', alternatives.length)];
  }
  if (
    !woman &&
    !staff &&
    tone !== 4 &&
    tone !== 5 &&
    cut !== 'shaved' &&
    cut !== 'receding' &&
    roll('straight-cut', 100) < (tone === 2 || tone === 3 ? 13 : 28)
  ) {
    cut = straightCuts[roll('straight-style', straightCuts.length)];
  }
  const hairIndex = plaited.has(cut)
    ? roll('hair', 4) === 3
      ? 1
      : 0
    : woman && roll('mahogany', 6) === 0
      ? 5
      : // Dark brown hair and beard on the deepest skin turned to mud (the owner, v38).
        !woman && tone === 5
        ? 0
        : roll('hair', textured.has(cut) || (tone >= 3 && tone <= 5) ? 2 : 5);
  const color = hairColors[hairIndex];
  const hair = greyed(color, greyStage(id, age));
  const drawn = woman ? 0 : [0, 0, 0, 1, 2, 3, 4, 5, 6, 6][roll('beard', 10)];
  // A moustache on its own read as a cop or a seventies film on the owner's
  // v24 marks: half of them grow stubble instead, and every one under 25, on
  // whom it read as a coach (v38, R441561).
  const beard = drawn === 4 && (age < 25 || roll('lone-stache', 2) === 0) ? 6 : drawn;
  const iris = rolledIris(tone, roll('iris', 12));
  const fullness = Math.max(-0.6, Math.min(1, (weight - 235) / 115));
  // The three new jaw contours share the oval frame. Roll them on one in four new faces.
  const shape =
    portraitVersion === 2 && roll('jaw-contour', 4) === 0
      ? 5 + roll('jaw-style', 3)
      : roll('outline', 6) === 0
        ? woman
          ? 3
          : 4
        : woman
          ? roll('soft', 3)
          : roll('shape', 4);
  const breadth = roll('breadth', 3);
  // The square head with the fullest cheek and the widest jaws drew a
  // lineman's face on a 226 lb quarterback (the owner, v39 in game, P3320): a
  // lean man on it keeps a lean cheek and a jaw no wider than the middle one.
  const leanSquare = !woman && shape === 4 && fullness <= 0;
  const rolledCheek = roll('cheek', 3) - 1;
  const rolledJaw = (woman ? 17 + roll('chin', 4) : 18 + roll('chin', 6)) + leanJaw(fullness);
  const eyeSize = [0.96, 1, 1, 1.04][roll('eye-size', 4)];
  const tilt = [1, 2, 2, 3, 0, 2, 4, 3, 1, 2][roll('tilt', 10)];
  return {
    skin,
    shadow,
    light,
    hair,
    hairIndex,
    eye: roll('eye-shape', portraitVersion === 2 ? eyeShapes.length : 6),
    // How big the eye is, how wide it opens and how heavy its liner: the
    // six drawings alone left faces looking alike (the owner, v23).
    // The ends of each range stacked into tiny or saucer eyes on the owner's v24
    // marks, and the lightest liner read generic.
    eyeSize,
    // A man's large eye opened wide read cartoonish, a waifu's (the owner, v30).
    open: Math.min(!woman && eyeSize > 1 ? 1 : 2, [0.88, 0.94, 1, 1, 1.06][roll('eye-open', 5)]),
    // The heaviest liner on a tilted eye drew a cat's eye on a man (v30).
    liner: Math.min(!woman && tilt >= 3 ? 1 : 2, [0.92, 1, 1, 1.16][roll('liner', 4)]),
    bridge: roll('bridge', 3),
    volume: roll('volume', 3),
    browHeight: roll('brow-height', 3),
    tilt,
    nose: roll('nose', 3),
    lipShape: portraitVersion === 2 ? roll('lip-shape', 4) : 0,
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
    cheek: leanSquare && rolledCheek === 1 ? -1 : rolledCheek,
    // 0 none, else a frame style (Glasses); only staff wear them.
    glasses: age > 30 && roll('specs', 6) === 0 ? 1 + roll('frame', 4) : 0,
    frame: roll('frame-colour', 4),
    shape,
    breadth,
    width: faceWidth(shape, breadth, fullness, woman),
    // A lean build narrows the jaw only a little: narrowed with the full
    // weight, a light player's jaw sat under a broad skull like a light bulb.
    jaw: leanSquare ? Math.min(rolledJaw, 20 + leanJaw(fullness)) : rolledJaw,
    // A third of the close-set pairs sit a little closer still.
    spacing: eyeSpacing[closeSet(roll('eyes', 3), roll('closer', 3))],
    brow: woman ? [0, 1, 4, 5][roll('brows', 4)] : roll('brows', 6),
    // What a few players wear on the face (the owner, v33.1), not overboard:
    // eye black as grease, stickers with a cross or one strip across the nose
    // (TAPES); earrings (EARRINGS); a nose stud or a brow bar
    // (PIERCINGS), never on the staff. Staff wear earrings, a woman often.
    tape: roll('eye-black', TAPES.length),
    earring: earringFor(roll, woman, staff),
    stud: [0, 0, 0, 1, 2][roll('stud-cut', 5)],
    studSize: [0, 0, 1, 1, 2][roll('stud-size', 5)],
    metal: roll('metal', METALS.length),
    piercing: !staff && !woman && roll('piercing', 100) < JEWELRY.piercing ? [1, 3][roll('piercing-style', 2)] : 0,
  };
}
export type Face = ReturnType<typeof features>;
export const TAPES = ['Grease', 'Crosses', 'Across the nose'] as const;
export const EARRINGS = ['None', 'Left stud', 'Both studs', 'Hoops', 'Right stud', 'Double studs'] as const;
export const STUDS = ['Round', 'Square', 'Diamond cut'] as const;
export const STUD_SIZES = ['Small', 'Medium', 'Large'] as const;
// Saved looks use 3 for the brow bar. Retire slot 2 without renumbering it.
export const PIERCINGS = ['None', 'Nose stud', 'Brow bar'] as const;
export const piercingIds = [0, 1, 3] as const;
export const piercingFor = (value?: number) => piercingIds.find((id) => id === value) ?? 0;
export const METALS = ['Silver', 'Gold', 'Diamond'] as const;
// Out of 100: players, men on the staff and women who wear earrings, and the
// players with a nose or brow piercing.
export const JEWELRY = { player: 14, staffMan: 4, woman: 55, piercing: 5 };
function earringFor(roll: (key: string, n: number) => number, woman: boolean, staff: boolean) {
  const chance = woman ? JEWELRY.woman : staff ? JEWELRY.staffMan : JEWELRY.player;
  if (roll('earring', 100) >= chance) return 0;
  // A man on the staff keeps to a stud; a player wears one stud, a pair or hoops.
  if (woman) return [2, 2, 3][roll('earring-style', 3)];
  return staff ? [1, 2][roll('earring-style', 2)] : [1, 4, 2, 2, 2, 3, 5][roll('earring-style', 7)];
}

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
// Ink the cream rim behind both sections so it only follows the silhouette.
const layeredCuts: Cut[] = ['bob', 'long', 'lob', 'fringe', 'puff', 'ponytail', 'curtain'];
// On a woman, waves are a short wavy bob off a side part: the men's close
// crop read as an older man (the owner, v28). Same roll, so no face reshuffles.
const wavyBob = (f: Pick<Face, 'woman' | 'cut'>) => f.woman && f.cut === 'waves';
const layered = (f: Pick<Face, 'woman' | 'cut'>) => layeredCuts.includes(f.cut) || wavyBob(f);
// Cuts whose hair hangs over the ears and down the sides of the face.
const framing = (f: Pick<Face, 'woman' | 'cut'>) =>
  ['natural', 'bob', 'long', 'lob', 'fringe', 'curtain'].includes(f.cut) || wavyBob(f);
// Locs and plaits sit behind the lobe. A stud shows, but a hanging hoop
// would cross the hair. Face-framing cuts cover the whole ear.
export const earsHidden = framing;
export const hoopsHidden = (cut: Cut) => cut === 'locs' || cut === 'braids';
const WAVY_FRONT =
  'M60 98Q54 90 57 80Q51 70 56 60Q52 44 62 33Q70 18 90 15Q110 10 126 19Q140 28 142 46Q148 58 143 70Q148 82 141 92Q138 97 134 99Q137 90 134 84Q139 72 133 62Q134 50 125 43Q118 36 110 34Q100 45 86 47Q76 49 71 58Q66 66 69 76Q64 84 67 92Z';
const WAVY_BACK =
  'M57 58Q50 74 55 86Q49 98 57 106Q64 112 72 108Q86 114 100 110Q114 114 128 108Q136 112 143 106Q151 98 145 86Q150 74 143 58Q136 16 100 17Q64 16 57 58Z';
// Shoulder length with curtain bangs off a centre part: the bangs arc away
// from the part and lie along the cheeks (the owner asked for more cuts, v29).
const CURTAIN_FRONT =
  'M55 113Q59 93 55 74C50 40 68 15 100 15C132 15 150 40 145 74Q141 93 145 113Q137 110 133 101Q130 88 132 72Q130 64 123 60Q122 47 103 39Q106 43 110 47Q101 43 100 38Q95 45 88 47L93 41Q79 49 77 60Q70 64 68 72Q70 88 67 101Q63 110 55 113Z';
const CURTAIN_BACK =
  'M57 54C53 86 55 106 46 120L56 117L53 124L72 119Q100 126 128 119L147 124L144 117L154 120C145 106 147 86 143 54Q136 15 100 17Q64 15 57 54Z';
// A short natural: close coils round the skull, the hairline coiled too (a
// smooth one read as a cap).
// A puff is a full round of coils on the crown: a small cloud there left the
// head looking small and pulled thin (the owner, v31).
const PUFF = `M68 36${scallop(100, 20, 35, 12.5, 160, 380, 14, 1.6)}L132 36Z`;
const TWA = `M68 64L65 46${scallop(100, 44, 36, 27, 175, 365, 12, 2.1)}L135 46L132 64${scallop(100, 63, 32, 23, 360, 180, 10, -0.75)}Z`;
export function BackHair({ face: f }: { face: Face }) {
  const d =
    f.cut === 'natural'
      ? curls
      : f.cut === 'puff'
        ? PUFF
        : f.cut === 'ponytail'
          ? 'M80 45Q51 42 50 77Q51 111 39 118L48 115L43 123Q73 118 70 81Z'
          : wavyBob(f)
            ? WAVY_BACK
            : f.cut === 'curtain'
              ? CURTAIN_BACK
              : f.cut === 'long' || f.cut === 'fringe'
                ? 'M58 53C55 83 62 114 41 141L52 137L48 149L85 140H134L154 147L148 137L159 141C142 114 149 82 142 55Q132 13 100 17Q64 14 58 53Z'
                : f.cut === 'bob' || f.cut === 'lob'
                  ? f.cut === 'bob'
                    ? 'M58 54C53 86 52 103 73 109L70 104Q81 111 90 107H120Q143 112 144 86L141 56Q135 15 96 18Q62 17 58 54Z'
                    : 'M58 55Q53 92 50 112Q58 122 73 121L69 117Q88 123 102 118Q139 129 149 111Q143 89 140 51Q137 17 99 19Q60 20 58 55Z'
                  : null;
  if (f.cut === 'locs' || f.cut === 'braids')
    return (
      <>
        <Hair face={f} outline />
        <LongHair face={f} />
      </>
    );
  if (!d) return null;
  return (
    <>
      {layered(f) && <Hair face={f} outline />}
      <path d={d} fill={f.hair} stroke={rim} strokeWidth="3.6" />
      <path d={d} fill={f.hair} stroke={ink} strokeWidth="1.15" />
      {f.cut === 'natural' && (
        <path
          d="M52 88.28 Q47.16 78.73 59.25 77.31 Q53.03 79.08 52 88.28Z M49.23 71.65 Q46.82 60.32 58.9 59.26 Q52.34 62.09 49.23 71.65Z M54.07 52.18 Q52.69 38.73 62.7 36.96 Q57.52 39.79 54.07 52.18Z M137.64 48.64 Q145.24 45.1 148 57.13 Q144.2 50.76 137.64 48.64Z M140.41 67.04 Q146.97 61.73 151.11 73.42 Q145.24 67.75 140.41 67.04Z M138.33 85.81 Q144.2 77.31 148 88.28 Q144.2 83.33 138.33 85.81Z"
          fill={hairGlint(f.hair)}
        />
      )}
      {(['bob', 'lob', 'long', 'curtain'].includes(f.cut) || wavyBob(f)) && <path d={d} fill={ink} opacity=".32" />}
      {f.cut === 'ponytail' && (
        <path d="M61 53Q50 65 54 83L56 75Q58 98 47 113Q63 99 60 70L62 74Z" fill={hairGlint(f.hair)} />
      )}
      {f.cut === 'puff' && (
        <path
          d="M70 22Q72 13 83 11Q75 15 70 22ZM89 8Q96 5 104 8Q96 7 89 8ZM109 9Q120 9 126 17Q118 12 109 9ZM78 19Q83 15 90 15Q84 16 78 19Z"
          fill={hairGlint(f.hair)}
        />
      )}
      {(f.cut === 'long' || f.cut === 'lob' || f.cut === 'fringe' || f.cut === 'curtain') && (
        <path
          d={
            f.cut === 'lob'
              ? 'M60 70Q57 101 63 114L63 105L68 115Z M133 86Q136 106 130 116L140 108Z'
              : f.cut === 'curtain'
                ? 'M59 80Q58 102 50 118L57 113L56 119L64 104Z M141 80Q142 102 150 118L143 113L144 119L136 104Z'
                : 'M61 77Q59 108 47 138L56 128L54 135L65 114Z M136 91Q137 107 150 139L141 130Z'
          }
          fill={hairGlint(f.hair)}
          opacity=".6"
        />
      )}
    </>
  );
}

// Keep the locks, shadow and broken highlights together. The temple points
// use the same ear line as the older cuts, even on a wide head.
type StraightCut = (typeof straightCuts)[number];
const isStraightCut = (cut: Cut): cut is StraightCut => straightCuts.some((c) => c === cut);
const smoothHair = {
  crew: {
    shape:
      'M69.1 63L66.4 40Q66 30 74 25L72.8 24.5L82 20.3L80.7 19.5Q89 16 99 17L98 16Q110 15.7 117 19.6L116 18Q132 24 133.7 37L130.9 63L126.7 47L123.7 41L117.4 37.7L111.8 37L112.7 36.3Q102 37.4 96.6 36.2L97.5 37L84.2 36.5L77.4 39.6L73.1 47Z',
    shade:
      'M68 36L75 33L73 37L79 34L74.1 42L69.3 56ZM121.3 27.8L128 33L126.6 30.1L132 36L130.8 56L124 39L115 34.4L121 34Z',
    light:
      'M70.5 33L77.8 26.1L77 28.1L86.5 22.7L83.6 26.2L92.7 22.8L90.1 25.3L102 22.2L98 25.1L104.4 24.4L91.4 28.3L92.7 26.4L81 31L83 28Z M108 22.4L116 24.2L114 24.8L119.8 27L111.6 25.8Z M87.8 32L95.4 29.4L93 31Z',
  },
  brushback: {
    shape:
      'M69.2 63L65.8 42Q62 32 69 25L65 26Q69.8 17.9 82.2 17.5L78.4 16.2Q87 11.2 97.4 13.2Q108 9.2 120 15.8L117.4 15.8Q132 17.4 134.4 31.6L132 29Q135.2 36.4 133.3 44L130.8 63L126.6 49L120.6 37.3L110.9 34L111.9 35.4L102.4 33.4L97.4 34L99 32.8Q90 32.7 80.3 37.1L74 48Z',
    shade:
      'M69 56L67 38Q73 39 79 32L75 40L80 36Z M77 34Q85 20 93 18Q87 22 85.1 28L88 26L83 32Z M100 30Q103.1 19 99.8 16Q106 19 104 30Z M109 16Q123 24 124 36L126 34L131 39L130.8 56L122 36L115 30L118 30.7Q116 22 109 16Z',
    light:
      'M67 33Q69 23 83.6 20Q76 24 75.3 27L81.1 24Q75.7 27.9 72.6 33L73 30Z M81.5 27.6Q87 16.7 96 16Q90.9 18.3 89.7 22L92 21L86.7 25.4L87.4 23Z M92 27.4Q96.1 21.4 96.4 17.4Q98 20.4 96.8 25L95.3 24.2Z M104 15.4Q111.2 17 114.5 26.5L110 21.6L111 25.2Q109 18.6 104 15.4Z M121 20Q130 23.6 131 31L128.8 28L129.3 30Z',
  },
  sweep: {
    shape:
      'M69.1 64L65 47L61 51Q62 41 66 34L61.7 36Q63.8 25 77 19L73 18.6Q92 9 109 15Q119.6 11 130 23L128.1 22.7Q138 31 135.7 46L133 42L130.7 63L126.7 51.5L123.6 54L124 46Q122 40 116.7 36Q108 46 93 47.8L98.2 43.8Q87.3 49 78 48L82.4 45.2Q75.1 47.4 71.7 55L71 52Z',
    shade:
      'M65 45Q71 36 84 33L77 38Q96 34 111 21Q105 33 81 41L84 41Q72 44 69 58Z M89 46Q109 37 116 23Q116.7 29 111 35L116 32Q110 40 98 44.8L103 40.6Z M121.5 28.3Q133 34 133 40.6L130.7 58L127 46L125.4 49Q125.9 40 120 34L124 36Z',
    light:
      'M66.8 32Q73 20 96 18Q85 20.7 78 27.4L84 25.1L71 33.4L73 30.5Z M75 35.2Q88 23 106 19Q94.3 24.5 92 28L101 24Q90 31 84 32.8L87.2 29.6Z M94 36.8L106 28.6L103 32Z M114.1 18.6Q127 19 132.7 33L126 26.4L127.2 29.6Z',
  },
  middle: {
    shape:
      'M69 67Q65 61 65.6 55L61.8 60Q59.8 52 62.9 41L60.5 44.6Q58 31 71 21L68.4 21.1Q81.5 9.7 98.5 16.6Q109 10.3 122 15.1L118 15.8Q138 19 140 41L136 37.3Q139.7 51 136 60L133.2 54Q134 61 130.8 67L127.2 53.8L128 57Q120 55 113.1 43L115.2 48.4Q105.4 43 99.4 33.4Q96 43 82.5 50.4L85.4 44.8Q81.6 52.6 72.2 57L74.8 51Z',
    shade:
      'M65 51Q74.4 29.5 94 23Q81 31 78 41L83 36L76 48L78 47Q73 50.6 69 61L68 52L66 55Z M83.8 45Q96.3 30.3 97.6 17.3Q102 33 88 42L91 37.7Z M101 18Q102 31 117 42L113 35L125.8 47L120 39L130 50L132 58L131.8 47L134.8 54L132 37.7L122 32.6L127 38Q110 29 101 18Z',
    light:
      'M64 39Q69.6 20.6 88 18.2Q76.7 21.8 73 30.3L77.7 26.8L68.4 38.7L69.8 32.3Z M73.6 42Q80.2 25.1 95.9 20Q88.6 25.3 84.5 33.4L85.2 29.9Z M103.8 19.8Q116 17.2 128 28.4L123 26.5L130 34.1L117.5 25.6L118.4 27.8Z M107 24.5L118 31.6L112.8 29.6Z M132 32L136 43L133.2 39.7Z',
  },
};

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
  const bob =
    'M65 102C52 97 53 75 58 53Q65 13 100 14Q136 11 140 50L144 83Q144 98 132 102L134 85L131 79L132 68L121 51L117 31Q84 43 61 80Q59 95 65 102Z';
  const styles = {
    crew: smoothHair.crew.shape,
    brushback: smoothHair.brushback.shape,
    sweep: smoothHair.sweep.shape,
    middle: smoothHair.middle.shape,
    bob,
    long: 'M52 123C63 94 41 48 72 24C81 16 97 13 105 17C135 10 148 41 144 79Q142 111 150 125Q139 120 136 106L136 113Q125 100 132 80Q137 55 107 35L111 41Q104 36 100 33Q95 42 77 50L81 45Q66 55 68 79Q74 93 65 111L65 103Q62 119 52 123Z',
    // Soft, piecey bangs that rest above the brows, longer toward the temples:
    // a flat bar to the glasses read as a wig (the owner, v28).
    fringe:
      'M56 104Q49 12 100 13Q146 12 142 98L133 66Q131 54 127 47Q121 41 115 41Q113 46 108 50Q107 43 99 40Q95 46 89 49Q88 43 82 42Q79 47 73 51Q72 47 71 46Q68 55 67 66Z',
    curtain: CURTAIN_FRONT,
    twa: TWA,
    lob: 'M55 105Q60 96 55 72C49 39 62 16 87 17C108 9 139 21 142 55Q141 94 146 110Q131 102 131 78L129 83Q135 58 116 48L119 52Q104 47 90 34Q69 45 69 64Q66 74 70 81L66 78Q69 99 55 105Z',
    puff: parted,
    // Close at the sides with a wisp before the ear and a fringe swept off a side
    // part: the old helmet with a notch read as a man's cut (the owner, v28).
    pixie:
      'M69 70Q63 60 64 48Q62 30 74 22Q86 12 104 14Q124 13 134 26Q141 38 136 52Q135 60 131 68Q129 56 127 50Q122 40 114 36Q106 46 90 49Q82 51 76 56L78 50Q73 53 72 58Q71 63 69 70Z',
    bun: 'M69.05 63.94 Q55.36 32.32 81.1 25.55 Q79.8 16.19 90.55 14.58 Q99.67 8.45 108.8 15.23 Q120.53 15.23 120.85 25.87 Q139.1 34.26 129.98 63.94 Q126.07 38.45 96.74 34.26 Q95.11 39.74 82.08 43.61 L85.66 39.74 Q74.58 42.32 69.05 63.94Z',
    ponytail: parted,
    natural:
      'M66.85 63.5 Q59.59 59.96 62.7 50.41 Q58.56 41.91 64.43 36.25 Q64.43 29.17 72.72 27.4 Q74.44 21.03 83.42 21.38 Q89.29 14.65 99.65 19.96 Q107.94 13.95 116.92 23.15 Q126.94 21.38 127.97 29.88 Q139.72 34.12 136.26 45.45 Q140.75 54.3 132.12 64.92 L128.66 54.65 Q123.48 52.53 124.52 47.58 Q116.23 48.28 114.16 41.56 Q109.32 44.74 104.49 38.37 Q97.24 45.81 88.95 40.14 Q84.11 48.64 77.21 45.45 Q76.86 52.53 71.34 54.3Z',
    crop: 'M69 63L66 44Q61 38 64 34Q62 27 69 26Q69 20 75 21Q77 14 85 17Q90 12 96 15Q102 10 107 15Q114 11 118 17Q126 15 128 22Q136 23 134 31Q138 36 133 43L131 63L123 39Q100 33 77 39Z',
    quiff:
      'M69.6 63L65 40L61 44Q59 28 74 23L66 22Q85 9 102 14L98 11Q119 10 126 24Q137 26 138 40L134 37L130.6 63L126.7 54L125.2 44Q119 38 117 33Q112 41 97 42L102 38Q91 43 79 40Q74 42 73 53Z',
    shaved: '',
    receding:
      'M66.97 65.08 L62.82 47.93 C62.45 6.05 136.64 6.95 137.18 47.21 L132.67 64.9 L127.8 51 Q125.09 27.17 116.97 27.53 L111.55 31.86 Q101.08 26.81 89.17 32.05 L85.38 26.63 Q75.09 27.35 72.38 52.62Z',
    taper:
      'M68 59L66 36Q65.8 25.6 76 21.4Q84.6 17 99.4 18Q114.2 16.9 123.3 22.2Q133 27 133.6 37L131 60L124 38Q101 33 78 38Z',
    twists: base,
    braids: plaitsTop,
    cornrows: rowsTop,
    // A round dome of small, even coils over a clean hairline: big lobes and a
    // scalloped fringe read as loose curls (the owner, v38, R515276).
    fro: `M68 61L64 56${scallop(100, 31, 47, 33, 155, 385, 23, 1.25)}L136 56L132 62L127 43Q100 35 73 43Z`,
    waves:
      'M69.5 64L66.5 55L65.2 39L61.5 42Q61.7 26 76.5 23L71 22Q81 14 95 17Q106 11 116 20Q128 16 136 30L132 28Q137 32 137.5 40L133.6 37Q135.7 47 130.4 64L127.2 54L126 56L124 44.7L121.7 46Q121 40 115.2 38Q113.5 44 107 46Q109.5 42.2 108 39Q102 43 90.3 43L94 40Q83.5 39.8 78 46L78.6 43Q74.3 46 73.3 55L72.4 53Z',
    part: 'M69.88 63.63 Q62.29 48.33 67.63 37 L62.29 39.48 Q62.29 26.73 74.39 25.32 Q80.79 14.35 91.11 18.95 Q105.69 11.16 114.59 20.01 Q131.31 16.82 134.86 34.88 L130.6 32.4 Q135.22 45.85 130.24 62.13 L124.9 49.04 Q120.63 36.65 111.03 32.4 L106.76 34.52 Q94.66 30.63 82.92 38.06 L85.77 34.52 Q75.2 41 73.2 54L72.4 52Z',
    // The skull's own curve a unit out: sides that leaned in under a wider top
    // sat on the head like a cap (the owner, v24).
    fade: 'M68.6 63L65.3 38C64 12 135 12 134.7 38L131.4 63L125.1 39.8L116.45 35.13H83.91L74.89 39.8Z',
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
  const d = wavyBob(f) ? WAVY_FRONT : styles[f.cut];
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
  if (outline) return f.cut === 'natural' ? null : <path d={d} stroke={rim} strokeWidth="3.6" fill={f.hair} />;
  return (
    <g strokeLinejoin="round">
      <path d={d} stroke={ink} strokeWidth="1.1" fill={f.hair} />
      {(f.cut === 'part' || f.cut === 'quiff' || f.cut === 'waves') && !f.woman && (
        <g fill={shade(f.hair, 0.54)}>
          {f.cut === 'waves' ? (
            <path d="M67 36Q66 44 69.5 52Q71.6 37.8 88 33Q73 39 69.5 58Z M77 45L80 40Q89 37 100 32L95 36Q111 31 112 25Q112 36 91 42L96 39Q83 39 77 45Z M109 44Q115 34 111 33L117 31Q126 32 130 43Q124 36 120 37L125 43L117 37L115 36Z M126 37Q133 44 132 52L130 59L127 46L129 48Z" />
          ) : f.cut === 'quiff' ? (
            <path d="M67 39L70 58Q73 40 86 35L76 38Q89 35 102 28Q82 34 74 34L75 37L71 46Z M94 39Q112 30 112 21Q118 30 101 40L105 36Z M118 31L125 42L130 57L132 42L130 47Q127 37 118 31Z" />
          ) : (
            <path d="M67 44L70 58Q73 38 84 32L80 33Q71 38 70 47Z M92 31L107 28L103 30Q110 28 114 31L106 33Z M122 35Q132 40 130 58L128 49Z" />
          )}
        </g>
      )}
      {isStraightCut(f.cut) ? (
        <>
          <path fill={shade(f.hair, 0.48)} d={smoothHair[f.cut].shade} />
          <path fill={hi} d={smoothHair[f.cut].light} />
        </>
      ) : f.cut === 'locs' ? (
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
          d="M66.32 46Q66.2 32.38 80.5 24.13Q70.8 30.76 66.32 46Z M86.3 27Q94 20 110.78 21.7L99.6 23.98L101.2 24.86Z M120.03 25.08Q134.37 31 133.18 46.46Z"
          fill={rim}
          opacity=".76"
        />
      ) : f.cut === 'puff' || f.cut === 'ponytail' ? (
        <path fill={hi} d="M67 48Q66 25 100 20Q80 24 74 37L91 27Q74 39 67 48Z M104 23Q126 23 131 45L119 32L121 37Z" />
      ) : f.cut === 'bob' ? (
        <g fill={hi}>
          <path d="M60 69Q63 26 101 18Q78 26 70 50Q86 30 112 24Q83 38 60 69ZM57.6 83Q60 98 67 102Q61 93 62 83Z" />
          <path opacity=".72" d="M119 21Q134 29 136 53Q131 38 119 21Z" />
        </g>
      ) : f.cut === 'long' || f.cut === 'lob' ? (
        <g fill={hi}>
          <path
            d={
              f.cut === 'long'
                ? 'M60 69Q56 31 96 20Q75 28 71 42Q83 27 99 26L81 39L83 34Q65 47 60 69ZM108 21Q132 23 139 52L126 34L129 42Q121 28 108 21Z'
                : 'M58 66Q56 30 87 21Q72 30 69 39L82 29Q63 51 58 66ZM92 23Q116 13 134 43Q125 32 109 29L119 36Q105 29 92 23Z'
            }
          />
          <path d="M60 73Q65 89 60 100Q67 94 64 83Z" opacity=".6" />
        </g>
      ) : f.cut === 'curtain' ? (
        <g fill={hi}>
          <path d="M72 58Q72 40 95 30Q81 38 78 48L86 40Q77 48 72 58ZM128 58Q128 40 105 30Q119 38 122 48L114 40Q123 48 128 58Z" />
          <path d="M100 38Q97 32 99 22Q98 32 100 34Z" fill={ink} opacity=".5" />
          <path d="M58 78Q56 96 60 106Q62 94 61 80ZM142 78Q144 96 140 106Q138 94 139 80Z" opacity=".6" />
        </g>
      ) : f.cut === 'twa' ? (
        <path
          fill={hi}
          d="M70 36Q71 29 79 30Q74 31 70 36M80 25Q86 18 93 23Q86 22 80 25M95 21Q101 15 107 21Q101 19 95 21M109 24Q116 19 121 26Q115 23 109 24M122 31Q129 30 130 37Q127 32 122 31M76 41Q82 35 88 37Q82 37 76 41"
        />
      ) : wavyBob(f) ? (
        <path
          fill={hi}
          d="M64 52Q62 34 80 24Q70 34 72 40Q66 44 64 52ZM90 22Q106 14 120 22Q108 20 100 26Q96 22 90 22ZM128 34Q140 44 138 58Q134 50 130 48Q132 40 128 34ZM58 74Q56 84 60 92Q60 84 62 80ZM140 74Q142 82 138 90Q138 84 136 80Z"
        />
      ) : f.woman && f.cut !== 'waves' ? (
        <path
          fill={hi}
          d={
            f.cut === 'natural'
              ? 'M66.16 45.45 Q65.81 33.42 77.9 34.48 Q70.3 35.54 66.16 45.45Z M75.48 30.58 Q79.97 22.09 90.68 26.69 Q83.08 25.27 75.48 30.58Z M87.57 38.02 Q88.26 28.81 97.58 31.29 Q90.68 32.71 87.57 38.02Z M96.89 26.34 Q104.14 19.61 111.4 27.75 Q104.49 23.86 96.89 26.34Z M114.85 33.42 Q120.38 28.11 126.94 39.43 Q121.07 33.06 114.85 33.42Z M129.35 42.97 Q135.23 46.16 130.74 54.65 Q131.43 47.22 129.35 42.97Z'
              : 'M68 47Q68 30 91 26Q77 34 68 47M90 22Q96 14 110 19Q96 19 90 22M111 30Q125 27 132 44Q126 33 111 30'
          }
        />
      ) : f.cut === 'curls' ? (
        <path
          fill={hi}
          d="M63.99 36.02 Q62.1 27.77 71.57 31.52 Q67.02 31.52 63.99 36.02Z M69.68 25.89 Q72.33 19.14 79.53 25.89 Q74.61 23.26 69.68 25.89Z M77.26 36.02 Q74.98 27.39 85.6 30.02 Q78.77 30.39 77.26 36.02Z M87.87 21.39 Q92.42 13.88 98.1 23.26 Q93.56 19.51 87.87 21.39Z M93.94 33.02 Q95.83 25.14 103.79 30.77 Q98.1 29.27 93.94 33.02Z M109.1 38.27 Q106.06 33.02 113.27 32.27 Q110.23 34.52 109.1 38.27Z M113.27 25.89 Q115.92 19.89 123.88 28.89 Q118.19 24.39 113.27 25.89Z M126.15 38.27 Q129.56 30.77 135.25 37.52 Q130.32 35.27 126.15 38.27Z M65.13 47.28 Q65.89 40.53 71.95 45.03 Q68.16 43.9 65.13 47.28Z"
        />
      ) : f.cut === 'fro' ? (
        <FadeTop face={f} />
      ) : f.cut === 'crop' ? (
        <g fill={hi}>
          <path
            d="M69 29Q72 24 77 27Q72 26 69 29M82 32Q85 27 89 30Q85 29 82 32M93 20Q98 16 102 19Q98 18 93 20"
            fill={rim}
          />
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
          d="M65 35Q69 25 83 25L78 27.6L83 26Q74 29 69 34L72 30Z M76 37Q89 22 106 23L99 25L104 25Q96 27 89 31L92 28L82 34L83 32Z M94 20Q104 15 111 20L105 19L106 20Z M108 31Q122 20 131 33L125 30L126 31Q120 28 112 31L115 29Z"
        />
      ) : f.cut === 'taper' ? (
        <path
          fill={hi}
          d="M69.6 34.7Q72.4 20.8 99.7 20.8L88.3 24.1L105.1 23Q81 27.2 77.7 29.8L81.6 26.9Z M113 21.7Q125 23.1 129 32.9L123.9 28.6L125.6 30.9Z"
        />
      ) : f.cut === 'quiff' ? (
        <path
          fill={hi}
          d="M66 37Q70 24 91 21Q82 23 78 29L89 24L86 27L106 20Q97 26 82 31L84 29Q75 33 71 37L74 31ZM111 16Q120 17 123 26L117 21L118 23Z M126 28Q132 30 133 39Z"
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

// A tapered seam and two separate planes. Leave skin at the corners of
// the lips. The whole mouth moves with expression, including the cheek.
const mouthInk = {
  calm: 'M85.62 89.88L95 90.27L100 90.7L105 90.27L114.38 89.88Q112 91.02 106 91.92L100 92.5L94 91.92Q88 91.02 85.62 89.88Z',
  focused: 'M85.11 90.83L95.11 89.22L100 89.77L104.91 89.22L114.89 90.83L106 91.34H94Z',
  wry: 'M85.64 90.13L95.54 89.81L100.1 90.2Q110.89 89.78 114.7 87.33L113.63 89.35Q101.2 94 85.64 90.13Z',
  smile: 'M84.48 88.04Q99.38 91.47 115.5 87.86C108.56 93.12 91.16 92.84 84.48 88.04Z',
  // A grin opens in the middle and stays closed at the corners: the open
  // crescent, white to the corners, read as forced or a grimace (v39, v40).
  grin: 'M84.6 87.9Q92 89.75 100 89.9Q108 89.75 115.4 87.7Q113.4 89.2 110.9 90.4Q108.6 94.85 100.2 95.05Q91.9 94.95 89.2 90.6Q86.4 89.4 84.6 87.9Z',
  // An easy look keeps the mouth shut, the corners just lifted (v40).
  easy: 'M85.3 89.2Q92.2 90.55 100 90.75Q107.8 90.55 114.7 89.05Q112.3 91.25 106 91.95L100 92.45L94 91.95Q87.7 91.3 85.3 89.2Z',
};
// Each pair follows the corners of its expression. The ink seam and the teeth
// stay with the expression, independent of lip shape, width and fullness.
const lipPaths = {
  neutral: [
    [
      'M86.5 90.55L95.42 87.2L100.22 88.02L104.73 87.02L113 89.68L104.05 90.2L95 90Z',
      'M89 90.2L100 89.68L111.7 89.6L104.6 93.15Q100.34 94.1 96.74 93.46Z',
    ],
    ['M85 90Q92 89 96 87.7L100 88.4L104 87.7L115 90L100 91Z', 'M86 90Q100 91 114 90Q109 96.6 100 96Q91 96 86 90'],
    [
      'M85 90Q91 89 96.5 85.9L100 87.9L103.5 85.9Q110 89 115 90L100 91Z',
      'M88 90L112 90Q106 94.6 100 94Q94 94.6 88 90Z',
    ],
    ['M85 90L96 88.8L100 89.2L104 88.8L115 90L100 91Z', 'M88 90L112 90Q100 96.2 88 90Z'],
  ],
  raised: [
    [
      'M84.9 88Q89.44 89.13 95.73 87.56L100 88.61L104.05 87.58Q109.43 89 115 87.76L106 91.55H94Z',
      'M86 88.9Q99 94.55 114.3 88.2Q107.9 94.71 99.12 94.23Q92.5 94.32 86 88.9Z',
    ],
    ['M85 88Q91 89 96 88L100 89L104 88Q109 89 115 88L104 91H96Z', 'M85 88Q100 93 115 88Q109 96 100 96Q91 96 85 88'],
    [
      'M85 88Q92 89 96 86.2L100 88.2L104 86.2Q108 89 115 88L104 91H96Z',
      'M86 88Q100 93 114 88Q110 94 100 94Q90 94 86 88',
    ],
    ['M85 88L96 89L100 89.6L104 89L115 88L104 91H96Z', 'M86 88Q100 93 114 88Q100 99 86 88'],
  ],
  wry: [
    [
      'M86.4 90.2L95.8 87.84L100.28 88.65L105.36 87.57Q111.7 88.3 115.4 86.95L110 89.3L100 91.03Z',
      'M87.5 90L102 91.1L113.7 88.46L105 93.42L97.54 93.98Z',
    ],
    ['M85 90L96 88.1L100 89L105 88L115 87L102 91Z', 'M86 90L102 91L114 87.5Q109 95 100 95.6Q92 96 86 90'],
    ['M85 90Q92 89 96 86.4L100 88.2L104 86Q109 88.3 115 87L102 91Z', 'M87 90L102 91L114 87.5Q108 94 99 94Q93 94 87 90'],
    ['M85 90L96 89L100 89.4L105 88.8L115 87L102 91Z', 'M87 90L102 91L114 87.5Q100 98 87 90'],
  ],
};
function Lips({ f, mouth }: { f: Face; mouth: Mouth }) {
  const grin = mouth === 'grin';
  const smile = mouth === 'smile' || grin;
  const wry = mouth === 'wry';
  const paths = smile ? lipPaths.raised : wry ? lipPaths.wry : lipPaths.neutral;
  const [upper, lower] = paths[f.lipShape] ?? paths[0];
  const lip = mix(f.shadow, '#AB2841', f.woman ? 0.46 : 0.12);
  const edge = mix(ink, '#2B0F17', 0.55);
  return (
    <>
      <path d={upper} fill={lip} opacity={f.woman ? 0.98 : 0.78} />
      <path d={lower} fill={lip} opacity={f.woman ? 0.77 : 0.5} />
      <path d={mouthInk[mouth]} fill={edge} />
      {grin ? (
        <>
          {/* The top teeth sit under the upper lip and stop short of the
              corners, in its shadow at the top; the dark below them is the
              mouth, so the white never reads as a strip (v40). */}
          <path
            data-teeth=""
            d="M89.7 88.95Q100 90.85 110.3 88.85L109.6 90.9Q100 92.95 90.4 91Z"
            fill={mix('#EFE5D6', f.skin, 0.24)}
          />
          <path d="M89.8 88.95Q100 90.85 110.2 88.85L110 89.65Q100 91.55 90 89.75Z" fill={f.shadow} opacity=".45" />
          <path
            data-gap=""
            d="M90.4 91Q100 92.95 109.6 90.9Q107.9 94.45 100.2 94.75Q92.7 94.6 90.4 91Z"
            fill={mix(edge, ink, 0.3)}
          />
          <path
            d="M94 94.15Q100 92.75 106.2 94.05Q103.2 94.85 100.1 94.9Q97 94.85 94 94.15Z"
            fill={lip}
            opacity=".55"
          />
          <path
            d="M89.8 94.05Q100 96.35 110.2 93.85Q107.4 97 100.2 97.1Q93 97 89.8 94.05Z"
            fill={lip}
            opacity={f.woman ? 0.8 : 0.5}
          />
        </>
      ) : (
        f.lipShape === 0 && (
          <path
            d="M89.93 92.15Q99.64 93.16 109.91 92.11L104.14 93.62Q100.27 94.24 95.9 93.65Z"
            fill={f.woman ? tint(f.skin, 0.43) : f.light}
            opacity=".83"
          />
        )
      )}
      {(smile || wry) && <path d="M114.38 86.34Q116.43 86.66 116.44 89.54L115.38 87.88Z" fill={lip} opacity=".68" />}
      {smile && <path d="M85 86.6Q82.91 87.53 83.2 89.62L84 88.2Z" fill={lip} opacity=".7" />}
    </>
  );
}

// A trimmed moustache is a level band that fills the upper lip and stops at
// the mouth's corners: the full one's drooping ends read as a seventies cop on
// a young player (the owner, v24), and a thin band under the nose read as a
// pencil line, too small for the face (v31).
function Mustache({ hair, aged, trim }: { hair: string; aged: boolean; trim: boolean }) {
  return (
    <g transform={aged ? 'translate(0 -0.85)' : trim ? 'translate(0 -0.65)' : undefined}>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
          {trim ? (
            <>
              <path
                d="M100 84.15 Q99.1 83.25 96.6 83.2 Q90.9 83.25 88.3 86.05 Q87.35 87.05 86.95 88.2 Q88.5 88.15 89.75 87.8 Q94.6 87.15 99.35 87.95 L100 87.65Z"
                fill={shade(hair, 0.1)}
                stroke={ink}
                strokeWidth=".5"
                strokeLinejoin="round"
              />
              <path
                d="M89.6 86.2 Q92.6 84.3 96.9 84 L95.4 84.7 Q92.4 85.1 89.6 86.2Z M92.5 86.6 Q95 85.6 98.4 85.55 L96.6 86.15 Q94.5 86.35 92.5 86.6Z"
                fill={tint(hair, 0.16)}
                opacity=".8"
              />
            </>
          ) : aged ? (
            <>
              <path
                d="M100 81.65Q86 80.32 82.19 90.12L82.44 96.15L85.81 89.34L88.14 90.05L90.16 88.66L99.62 86.82Z"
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
                d="M100 81.18Q87.65 80.49 84.91 88.66L88.27 87.22L87.21 88.06Q91.94 85.89 98.34 85.02Z"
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
function Eyes({
  face: f,
  mouth,
  uid,
  eye,
  bar = false,
}: {
  face: Face;
  mouth: Mouth;
  uid: string;
  eye: ReturnType<typeof eyeGeometry>;
  /** A bar through the outer end of his left brow. */
  bar?: boolean;
}) {
  const { hair, shadow, iris } = f;
  const { distance, half, irisRadius, irisY, top, fold, aperture, lid, lash, lower } = eye;
  const marks = ageMarks(f);
  // Expressions change the brow and lower lid. Moving the eye itself
  // along with them exaggerated the angle, particularly on narrow eyes.
  const intent = mouth === 'focused';
  const warm = mouth === 'smile' || mouth === 'grin';
  const easy = mouth === 'easy';
  const angle = eyeTilts[f.tilt] * (f.woman ? 0.49 : 0.33);
  const brow = [
    'M75.05 59.82Q81.37 51.82 93.13 55.03L95.5 58.47Q83.52 55.62 75.05 59.82Z',
    'M74.86 59.23Q79.15 54.12 84.58 54.22L94.16 54.91L95.92 57.91L83.7 57.28Q79.4 57.07 74.86 59.23Z',
    'M74.62 59Q79.2 51.8 85.6 53.41L94.2 55.42L95.96 59.07Q82.9 54.39 74.62 59Z',
    'M74.68 60.43Q79.54 53.58 84.58 53.83L94.1 54.86L95.76 58.42L93.52 59.13L84.76 57.77Q80.14 57.31 74.68 60.43Z',
    'M74.4 58.36Q78.89 54.25 83.52 54.4L94.8 54.8L95.72 57.8L83 57Q78 56.8 74.4 58.36Z',
    'M74.74 59.98Q77.15 54.86 82.25 52.92L93.72 54.88L95.92 58.12Q88 56.35 82.7 56.21Q78.8 56.7 74.74 59.98Z',
  ][f.brow];
  // An easy look lets the brows rest (v40).
  const browAngle = intent ? 1.08 : warm ? -1.6 : easy ? -0.5 : 0;
  const browY = (f.woman ? 0.67 : 1.63) + (1 - f.browHeight) * 1.12 + (f.eye === 4 ? 0.45 : f.eye === 2 ? -0.36 : 0);
  const eyeScale = eye.scale;
  // A grin reaches the eyes: the lower lid rises and the cheek pushes a
  // crease under it. Without it the open mouth read as forced (v39).
  const grin = mouth === 'grin';
  // Heavy upper lids on an easy look: the eye closes from the top, so the
  // lower lid stays where it was (v40).
  const lids = grin ? 0.85 : easy ? 0.8 : warm ? 0.93 : 1;
  const apertureScale = eye.height * lids;
  const settle = easy ? lower * eye.height * (1 - lids) : 0;
  const crease = mix(shadow, ink, 0.43);
  const sclera = mix('#F8EEE2', f.skin, 0.105);
  const browTransform = (side: number) =>
    `translate(0 ${browY}) rotate(${mouth === 'wry' && side ? -3.6 : browAngle + (side ? 0.46 : -0.46)} 85 57)`;
  const duct = 85.35 + half * eyeScale;
  // Anchor the inner edge of the socket to the brow and the lower
  // edge to the lid. Keep a strip of light above the upper crease.
  const inner = 65.7 + Math.sin((angle * Math.PI) / 180) * half;
  const socket = `M76.6 ${63.9 - browY}Q81 55.87 85.65 56.1L94.1 56.35L96.7 ${64.01 - browY}
      L${duct + 0.34} ${inner + 0.79 - browY}L${duct - 2.4} ${inner - 0.2 - browY}L87 ${60.8 - browY}
      Q82.1 ${58.7 - browY} 76.6 ${63.9 - browY}Z`;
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
          <path
            d={socket}
            transform={browTransform(side)}
            fill={side ? crease : shadow}
            opacity={side ? 0.26 : f.eye === 4 ? 0.75 : 0.58}
          />
          <g
            data-lids={easy ? 'heavy' : undefined}
            transform={`translate(85.35 ${65 + settle}) rotate(${angle}) scale(${eyeScale} ${apertureScale})`}
          >
            <path d={fold} fill={crease} opacity={f.eye === 3 ? 0.58 : 0.37} />
            <path d={lash} fill={ink} />
            <path d={aperture} fill={sclera} />
            <g clipPath={'url(#' + uid + 'eye)'} data-iris="">
              {/* Counter the lid scale so a squint still reveals a round iris. */}
              <g transform={`translate(0 ${irisY}) scale(1 ${eyeScale / apertureScale})`}>
                <circle r={irisRadius} fill={iris} stroke={ink} strokeWidth=".53" />
                <path d="M-2.08 .26Q.08 1.71 2.11 .1Q1.3 2.25 0 2.14Q-1.52 2.22 -2.08 .26Z" fill={tint(iris, 0.23)} />
                <circle cy="-.09" r="1.54" fill="#0B1321" />
              </g>
              <path d={top} stroke={ink} strokeWidth="1.36" opacity=".32" fill="none" />
              <circle cx={side ? 0.79 : -0.79} cy="-.81" r=".55" fill="#FFFCF3" />
            </g>
            <path d={lid} fill={ink} stroke={ink} strokeWidth=".14" strokeLinejoin="round" />
            {f.woman && (
              <path
                d={`M${-half + 4} -2.56 C${-half + 1.2} -2.06 ${-half} -.56 ${-half - 2.55} -2.05 Q${-half - 1.26} .23 ${-half + 0.36} .38 L${-half + 3.22} -1.65Z`}
                fill={ink}
              />
            )}
            <path
              d="M-6.03 1.05Q-1.28 3.66 4.27 1.08Q-.12 4.46 -6.03 1.05Z"
              transform={`translate(0 ${lower + 0.33})`}
              fill={crease}
              opacity={f.age < 35 ? 0.31 : 0.46}
            />
            {grin && (
              <path
                d="M-6.4 3.2Q-1 6.2 4.8 3.1Q-.9 5.3 -6.4 3.2Z"
                transform={`translate(0 ${lower + 0.33})`}
                fill={crease}
                opacity=".42"
              />
            )}
          </g>
          {marks.crease > 0 && (
            <path
              opacity={marks.crease}
              fill={shadow}
              d="M79.06 70.13 Q84.12 72.66 90.07 70.13 Q85.74 73.92 79.06 70.13Z M72.38 69.12L76.48 67.28L75.95 68.02Z"
            />
          )}
          <g transform={browTransform(side)}>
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
              transform={
                f.woman
                  ? 'translate(0 21.2) scale(1 .62)'
                  : `translate(0 ${58 * (1 - MAN_BROW[f.brow])}) scale(1 ${MAN_BROW[f.brow]})`
              }
            />
            {marks.forehead > 0 && (
              <path d="M96.21 51.54 L97.65 54.43 L97.11 56.05Z M95.67 59.66 L97.29 60.93 L97.11 61.65Z" fill={shadow} />
            )}
            {bar && side === 1 && (
              <g data-jewel="brow">
                <Stud x={80.45} y={BROW_BAR[f.brow][0] - 0.9} r={0.5} metal={f.metal} />
                <Stud x={79.95} y={BROW_BAR[f.brow][1] + 0.9} r={0.5} metal={f.metal} />
              </g>
            )}
          </g>
        </g>
      ))}
    </>
  );
}
const MAN_BROW = [1.11, 1, 0.95, 1, 1.06, 1];
// Each man's brow's top and bottom a third of the way in (x 80), as drawn: a
// brow bar's beads sit just clear of the hair, not down on the lid.
export const BROW_BAR = [
  [55.42, 58.02],
  [55.16, 57.52],
  [54.05, 57.11],
  [55.1, 58.18],
  [54.74, 56.98],
  [54.02, 56.86],
];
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
function Glasses({ face: f, distance }: { face: Face; distance: number }) {
  const colour = frameColours[f.frame] ?? ink;
  const round = f.glasses === 2;
  const bold = f.glasses === 4;
  const browline = f.glasses === 3;
  const width = round ? 9.96 : 10.08;
  const rim = bold ? 1.48 : browline ? 0.7 : 1.02;
  // Anchor the arms and bridge at the rims. A small gap to the brow
  // keeps the upper rim separate from the eye's own lash line.
  return (
    <g data-gear="glasses" fill="none" stroke={colour} strokeWidth={rim} strokeLinejoin="round">
      <path
        d={`M${100 - distance + width - 0.34} 64.75Q100 62.35 ${100 + distance - width + 0.34} 64.75`}
        strokeWidth={bold ? 1.29 : 0.94}
      />
      {[0, 1].map((side) => (
        <g key={side} transform={(side ? 'translate(200 0) scale(-1 1) ' : '') + `translate(${100 - distance} 66.27)`}>
          <path d={`M${-width + 0.48} -3.34L${distance - 31.5} -4.44`} strokeWidth={bold ? 1.56 : 0.97} />
          {round ? (
            <ellipse rx={width} ry="7.54" />
          ) : bold ? (
            <rect x={-width} y="-6.53" width={2 * width} height="12.84" rx="3.86" />
          ) : (
            <path d="M-10 -5.1Q0 -7.35 10 -5.1Q9.84 5.96 3.9 6.13Q-6.74 7.36 -8.31 3.25Q-9.9 -.1 -10 -5.1Z" />
          )}
          {browline && <path d="M-10.38 -4.29Q-4.8 -6.82 9.86 -5.05" strokeWidth="1.65" />}
          <path d="M-7.26 -2.8Q-5.25 -4.26 -1.8 -4.23L-6.72 -1.12Z" stroke="none" fill="#FFF" opacity=".24" />
        </g>
      ))}
    </g>
  );
}

// The bridge turns into a single cel on the far side. The broken ink
// under the nose leaves the tip in light, even at roster size.
const bridges = [
  {
    plane:
      'M102.09 66.7L103.72 71.34L106.83 75.82L108.54 76.2L109.15 78.6L105.83 79.22L101.43 81.5L97.42 80.27L92 79.51L91.25 78.73L93.46 76.47L93.02 78L97 77.21L100.48 78.73L104.76 76.23L101.24 69.24Z',
    light: 'M98.3 69.48L98.8 74.2L102.32 75.46L97.27 76.14L95.66 75.67L97.64 74.37Z',
    tip: 'M92.2 75.9Q90.75 78.66 94.11 77.94Q95.1 77.54 99.1 80.07Q95.58 79.41 93.41 79.53Q89.28 79.11 92.2 75.9Z M100.94 80.23Q104.26 77.86 106.48 78.02Q108.88 78.13 107.7 75.88Q111.48 79.43 106.92 79.68Q104.74 79.42 100.94 80.23Z',
  },
  {
    plane:
      'M101.44 64.09L103.25 62.28L106.26 76.93L107.28 78.1L104.72 80.47L100.36 81.34L93.14 79.06L95.67 74.28L95.47 77.33L97.47 77.37L100.46 78.74L105.39 77.19L101.99 70.67Z',
    light: 'M98.21 68.1L98.57 74.44L100.72 75.08L97.87 75.39L95.55 77.03L97.71 74.28Z',
    tip: 'M93.37 76.12Q92.53 78.95 94.96 77.87Q96 77.73 99.17 80.15L94.13 79.52Q90.27 79.38 93.37 76.12Z M100.8 80.19Q104.22 77.63 105.77 77.92Q107.78 78.22 106.73 76.01Q109.58 79.5 105.7 79.59Z',
  },
  {
    plane:
      'M102.23 59.5L103.53 63.16L102.59 70.78L106.84 77.93L101.03 82.13L97.28 80.09L94.08 79.05L95.08 77.87L98.66 78.82L103.76 76.83L100.96 70.49Z',
    light: 'M98.24 62.57L98.68 73.82L100.9 76L96.38 76.96L97.84 74.7Z',
    tip: 'M93.84 76.61Q93.27 78.87 95.55 78.23L99.08 80.45L94.57 79.72Q91.5 79.23 93.84 76.61Z M100.97 80.64Q104.36 77.81 105.89 78.27Q107.35 78.34 106.24 76.29Q109.26 79.39 105.63 79.65Z',
  },
];

function noseFrame(f: Face) {
  const width = (f.woman ? [0.83, 0.9, 1] : [0.87, 0.98, 1.1])[f.nose];
  const length = (f.woman ? 0.91 : 0.979) + (f.bridge - 1) * 0.026;
  return `translate(100 66) scale(${width} ${length}) translate(-100 -66)`;
}
function Nose({ face: f }: { face: Face }) {
  const { plane, light, tip } = bridges[f.bridge];
  return (
    <g transform={noseFrame(f)}>
      <path d={plane} fill={f.shadow} />
      <path d={light} fill={f.light} opacity=".83" />
      <path
        d="M92.58 77.7L96.39 77.59L100.45 79.01L105.86 77.36L107.36 78.09L105.6 80.16Q100 82.73 94.42 80.03Z"
        fill={mix(f.shadow, ink, 0.15)}
      />
      <path
        d="M93.76 79.12Q97.77 79.29 99.92 79.83Q102.43 79.22 106.23 79.19Q102.58 80.88 100.03 80.99Q96.76 80.75 93.76 79.12Z"
        fill={ink}
      />
      <path d={tip} data-nose="tip" fill={mix(ink, '#4B1922', 0.17)} />
    </g>
  );
}

// The cheekbone catches light just below the socket. Carry its lower
// edge into the shadow on the far cheek, then follow the angle of the jaw.
function cheekPlanes(
  f: Face,
  eye: ReturnType<typeof eyeGeometry>,
  { bone, cheek, corner, chinWidth }: ReturnType<typeof jawProfile>,
  turn: number,
  bottom: number,
  lift: number,
  raise = 0,
) {
  const lean = -f.cheek - f.fullness * 0.45;
  // Eye landmarks are relative to the moving eye line. The angle and
  // bottom of the jaw stay in head coordinates, even on a short chin.
  const ridge = 75.86 + (eye.lower - 1.8) - lean * 0.66;
  const outer = 100 + eye.distance + eye.half;
  const lip = 100 + bone - 4.8 - lean * 0.32;
  const temple = 100 + eye.distance + [3.1, 3.4, 2.5, 4.7, 4.25][frameShape(f.shape)];
  const under = 100 + eye.distance - eye.half;
  const jawX = 100 + corner - (f.woman ? 2.28 : 3.5) + lean * 0.7;
  const shade = `M${temple - 1} 19L${temple + 0.2} ${51.1 - raise}L${under - 2.05} ${59 - raise}
    L${under - 1.23} ${65.45 - raise}Q${outer - 5.8} ${ridge + 2.45} ${lip + 0.34} ${ridge + 0.16}
    L${lip - 0.7} ${ridge + 2.64}
    Q${100 + cheek - 4.3} ${ridge + 9.3} ${jawX} ${turn - 0.56 - lift}
    L${99 + chinWidth} ${bottom - 4.65 - lift}L100 ${bottom - 2.15 - lift}V122H145V16Z`;
  // A little broken reflection on the near cheek, short of the pupil.
  const start = 103.44 - bone;
  const end = 100 - eye.distance - 0.7 - lean;
  const light = `M${start} ${ridge}Q${start + 4} ${ridge - 3.47} ${end} ${ridge - 2.46}
    L${end - 3.8} ${ridge + 1.46}L${start + 2.14} ${ridge + 2.93}Z`;
  const glint = `M${start + 0.36} ${ridge}L${start + 6.05} ${ridge - 1.66}L${start + 2.3} ${ridge + 1.72}Z`;
  const jaw = `M65 62L${101.3 - bone} 77Q${102.3 - cheek} 86 ${102.55 - corner} ${turn - 1.8}
    L${101.3 - chinWidth} ${bottom - 5.1}Q99 ${bottom + 0.24} ${99 + chinWidth} ${bottom - 5.1}
    L${jawX} ${turn - 1.1}L${100 + bone} 75L139 122H62Z`;
  return { shade, light, glint, jaw };
}

// Half widths at the cheekbone, jaw angle and chin. A lean cheek and
// narrow chin can coincide, so keep the taper below the jaw angle.
// The originals' faces ran wider at the cheekbone the fuller the cheek: a lean
// face kept close to the eyes, a full one carried its width down to the jaw
// (measured against the owner's originals, v27). `bone` is the half width at
// the cheekbone; the lean face keeps the width every face had before.
const BONE = { man: [-0.3, 1.1, 2.3], woman: [0, 1.1, 2.2] };
const contours = [
  { bone: 33.4, cheek: 31.2, corner: 21.5, chinWidth: 10.45 },
  { bone: 32.6, cheek: 33, corner: 26.1, chinWidth: 13.8 },
  { bone: 31.9, cheek: 31.8, corner: 28.8, chinWidth: 16.5 },
];
export function jawProfile({ woman, shape, cheek, jaw, fullness }: Face) {
  const contour = contours[shape - 5];
  if (contour) {
    // Start from the medium jaw and natural cheek. Keep room for the cheek and
    // chin controls without letting a wide jaw overtake the cheekbone.
    const chin = jaw - (woman ? 19 : 20);
    const bone = contour.bone + cheek * 0.85 + fullness * 0.4 - (woman ? 0.5 : 0);
    return {
      bone,
      cheek: Math.min(bone + 1.4, contour.cheek + cheek * 1.15 + fullness * 0.7 - (woman ? 0.8 : 0)),
      corner: Math.min(bone - 2, contour.corner + chin * 0.57 + cheek * 0.65 - (woman ? 1 : 0)),
      chinWidth: Math.max(9.8, contour.chinWidth + chin * 0.43 + cheek * 0.25 - (woman ? 0.5 : 0)),
    };
  }
  const step = cheek + 1;
  // Long, oval, tapered, round and square. Carry the corner *down* on
  // the long and square heads, and *out* on the round head. The cheek
  // control governs how much of the silhouette stays full before it turns.
  if (woman) {
    const bone = 31 + BONE.woman[step] * (shape >= 3 ? 0.6 : 1);
    const chin = jaw - 19;
    return {
      bone,
      cheek: 29.6 + cheek * 1.35 + fullness + (bone - 31) * 1.2,
      corner: Math.max(bone - 10.5, [23.7, 24, 22.15, 25.45, 26.65][shape] + chin * 0.63 + cheek * 0.82),
      chinWidth: Math.max(10.25, [11.7, 12.2, 11.15, 13.1, 14.1][shape] + chin * 0.7 + cheek * 0.34),
    };
  }
  const heavy = Math.max(0, fullness);
  const bone = 31 + BONE.man[step] + heavy * 0.5 + [0.16, 0, 0, 0.6, 0.2][shape];
  const chin = jaw - 20;
  const width = [24.3, 24.05, 23.95, 26.9, 27.3][shape];
  return {
    bone,
    cheek: Math.min(bone + 1.4, bone + cheek * 0.74 + fullness * 0.7 + [-0.32, -0.52, -0.95, 0.48, 0.7][shape]),
    corner: Math.min(
      bone - 2.5,
      width +
        chin * (shape === 0 ? 0.34 : shape === 2 ? 0.43 : 0.78) +
        cheek * (shape === 0 ? 0.31 : 0.93) +
        heavy * 0.6,
    ),
    chinWidth:
      [11.96, 12.4, 12, 14.3, 15][shape] +
      chin * (shape === 0 ? 0.34 : shape === 2 ? 0.36 : 0.58) +
      cheek * 0.3 +
      heavy * 0.45,
  };
}

// The widest half width down the side of a face: the curve from the
// cheekbone through the cheek to the jaw's corner peaks where it turns in.
export function sideWidth(p: { bone: number; cheek: number; corner: number }) {
  const out = p.cheek - p.bone;
  const back = p.corner - p.cheek;
  const t = out > 0 && back < 0 ? out / (out - back) : 0;
  return Math.max(p.bone, (1 - t) ** 2 * p.bone + 2 * t * (1 - t) * p.cheek + t * t * p.corner);
}

// A wide skull, weight and full cheeks stacked past the widest original's
// face (R015816 is about 33.6) read too wide, and the head too large (the
// owner, v30). Past CROWN a man's skull gives back most of its width, and
// past WIDEST his face down the sides does.
const CROWN = 0.985;
const WIDEST = 32;
export const FACE_WIDE = 0.99;
export function settledWidth(f: Face) {
  if (f.woman) return f.width * 0.969;
  // Restore the span between the ears on long faces. A full cheek
  // already carries most of that width and needs less at the temples.
  const crown = taperPast(CROWN, 0.68, f.width + (f.shape === 0 ? 0.027 - f.cheek * 0.01 : 0));
  const w = crown * sideWidth(jawProfile(f));
  return FACE_WIDE * (w <= WIDEST ? crown : (crown * taperPast(WIDEST, 0.75, w)) / w);
}

// Past `from`, keep only part of the width.
const taperPast = (from: number, give: number, width: number) => width - give * Math.max(0, width - from);

// Give the beard its own silhouette while keeping a long chin clear of the collar.
export const fullBeardBottom = (bottom: number, shape: number) => Math.min(113.9, bottom + (shape === 0 ? 2.85 : 2.1));

// Trace the cheek into the jaw, then round the chin. The same landmarks
// set the beard silhouette, including its extra depth under the chin.
function outline(
  crown: string,
  { bone, cheek, corner, chinWidth }: ReturnType<typeof jawProfile>,
  turn: number,
  taper: number,
  bottom: number,
  shape: number,
  beard = false,
) {
  if (beard) {
    bone += 0.75;
    cheek += 0.75;
    corner += 0.85;
    turn += 0.85;
    taper += 0.9;
    chinWidth += 1.1;
    bottom = fullBeardBottom(bottom, shape);
  }
  // Let the jaw on a long face fall past the mouth before rounding
  // into the chin. The beard follows that taper all the way down.
  if (shape === 0) {
    chinWidth -= beard ? 2.02 : 1.12;
    const j = turn + 0.28;
    return `${crown}L${100 + bone} 72
      Q${100 + cheek} ${j - 7.1} ${100 + corner} ${j}
      Q${100 + taper} ${bottom - 8.31} ${100 + chinWidth} ${bottom - 2.21}
      Q${97 + chinWidth} ${bottom} 100 ${bottom}
      T${100 - chinWidth} ${bottom - 2.21}
      Q${100 - taper} ${bottom - 8.31} ${100 - corner} ${j}
      Q${100 - cheek} ${j - 7.1} ${100 - bone} 72Z`;
  }
  shape = frameShape(shape);
  const bend = [0.43, 0.43, 0.34, 0.45, 0.65][shape] * chinWidth;
  const side = [3.45, 3.8, 4.3, 3.25, 2.55][shape];
  const mid = (bottom + turn) / 2 - 0.8;
  const cheekY = CHEEK_Y[shape];
  // Ease the corner into the lower jaw. A square jaw has a short turn,
  // while a round cheek flows through nearly the entire bend.
  const ease = CHEEK_EASE[shape];
  const before = corner + (cheek - corner) * ease;
  const after = corner + (taper - corner) * ease;
  const y1 = turn + (cheekY - turn) * ease;
  const y2 = turn + (mid - turn) * ease;
  return `${crown} L${100 + bone} 73
    Q${100 + cheek} ${cheekY} ${100 + before} ${y1}
    Q${100 + corner} ${turn} ${100 + after} ${y2}
    Q${100 + taper} ${mid} ${100 + chinWidth} ${bottom - side}
    C${100 + chinWidth - 3.6} ${bottom - 0.8} ${100 + bend} ${bottom} 100 ${bottom}
    S${100 - chinWidth + 3.6} ${bottom - 0.8} ${100 - chinWidth} ${bottom - side}
    Q${100 - taper} ${mid} ${100 - after} ${y2}
    Q${100 - corner} ${turn} ${100 - before} ${y1}
    Q${100 - cheek} ${cheekY} ${100 - bone} 73Z`;
}

const CHEEK_Y = [86, 83.7, 82, 85.1, 89];
const CHEEK_EASE = [0.3, 0.52, 0.48, 0.78, 0.23];
const jawTurn = (f: Face, bottom: number) =>
  Math.min(bottom - 9.2, [94.8, 93, 90.8, 94.8, 96.15][frameShape(f.shape)] + f.cheek * 0.65);
const quad = (a: number, b: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
// x on a quadratic at height y, the curve running one way in y.
function quadX(p: number[], y: number) {
  let lo = 0;
  let hi = 1;
  const rising = p[5] > p[1];
  for (let i = 0; i < 30; i++) {
    const t = (lo + hi) / 2;
    if (quad(p[1], p[3], p[5], t) < y === rising) lo = t;
    else hi = t;
  }
  return quad(p[0], p[2], p[4], (lo + hi) / 2);
}
// The cheek's edge on the picture's left, from the cheekbone down to the
// jaw's turn, at height y: the ears hang behind it.
function cheekEdge(f: Face, staff: boolean, y: number) {
  const { bone, cheek, corner } = jawProfile(f);
  const bottom = jawBottom(f, staff);
  const turn = jawTurn(f, bottom);
  if (f.shape === 0) return quadX([100 - bone, 72, 100 - cheek, turn + 0.28 - 7.1, 100 - corner, turn + 0.28], y);
  const ease = CHEEK_EASE[frameShape(f.shape)];
  const before = corner + (cheek - corner) * ease;
  const y1 = turn + (CHEEK_Y[frameShape(f.shape)] - turn) * ease;
  return quadX([100 - bone, 73, 100 - cheek, CHEEK_Y[frameShape(f.shape)], 100 - before, y1], y);
}

// The ear's lobe, in the ear's own drawing: its outer edge runs down this curve
// into the cheek. A wider cheek hides more of it.
const LOBE = [63.4, 73.3, 65, 83.6, 71, 84];
const lobeX = (y: number) => quadX(LOBE, y);
// Where an earring goes through the lobe: low on the lobe and far enough in
// from its edge and from the cheek to sit on skin. A piece hung on the outline
// floated off the ear, and one past the cheek's edge vanished (the owner, v34).
export const EAR_JEWEL = {
  stud: { inset: 1.45, clear: 1.25, low: 81.1 },
  // A hoop hangs from the lowest of the lobe that shows; behind the cheek is fine.
  hoop: { inset: 1, clear: 0.45, low: 83.4 },
  high: 77.2,
};
export function lobeSpot(f: Face, staff: boolean, tuck: number, lift: number, hoop = false) {
  const { inset, clear, low } = hoop ? EAR_JEWEL.hoop : EAR_JEWEL.stud;
  const extra = hoop ? 0 : Math.max(0, studRadius(f) - 0.94);
  for (let y = low; y >= EAR_JEWEL.high; y -= 0.1) {
    const out = lobeX(y) + inset + extra;
    if (cheekEdge(f, staff, y + lift + 1) - tuck - clear - extra >= out)
      return { x: +out.toFixed(2), y: +y.toFixed(2) };
  }
  return { x: lobeX(EAR_JEWEL.high) + inset, y: EAR_JEWEL.high };
}
// A ring through the lobe: from the hole it shows on the front to the lobe's
// edge, hangs below and comes back up behind the lobe, where it is hidden.
function inLobe(x: number, y: number) {
  return y <= 84 && y >= 73.3 && x >= lobeX(y) && x <= 71;
}
export function hoopPath(x: number, y: number, r: number) {
  // It hangs straight down from the hole: hung square to the lobe's edge it
  // stuck out sideways like a ring through the rim of the ear.
  const cx = x;
  const cy = y + r - 0.7;
  const start = Math.atan2(y - cy, x - cx);
  const at = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  // Go the way that leaves the lobe soonest, then round to where it meets it again.
  let best = { sweep: 1, end: start + Math.PI * 1.5, out: 99 };
  for (const sweep of [1, -1]) {
    let out = -1;
    let a = start;
    for (let k = 1; k <= 180; k++) {
      a = start + (sweep * k * Math.PI) / 90;
      const [px, py] = at(a);
      const inside = inLobe(px, py);
      if (out < 0 && !inside) out = k;
      if (out >= 0 && inside) break;
    }
    if (out >= 0 && out < best.out) best = { sweep, end: a, out };
  }
  const [ex, ey] = at(best.end);
  const large = Math.abs(best.end - start) > Math.PI ? 1 : 0;
  const n = (v: number) => Math.round(v * 100) / 100;
  return `M${n(x)} ${n(y)}A${r} ${r} 0 ${large} ${best.sweep > 0 ? 1 : 0} ${n(ex)} ${n(ey)}`;
}

// Keep the long-head and long-chin controls from stacking extra length.
// The full beard adds its own outline below the jaw.
const CHIN_STEP = [-1.45, 0, 1.16];
export const LONG_LONG = 0.8;
export const EYE_RAISE = 1.2;
export const HEAD_SIZE = 1.012;
// Keep the long silhouette through a narrower jaw and temples, with
// only a small height increase over oval, even on wide builds.
export const LONG_HEAD = { tall: 1.025, wide: 0.975 };
export function profileHeight(f: Face) {
  // Long faces in the archive carry the extra height through the entire
  // face, including the distance from the hairline to the eyes.
  if (f.woman) return [1.034, 1.014, 1.01, 1, 1][frameShape(f.shape)];
  return [LONG_HEAD.tall, 1.021, 1.017, 1, 1][frameShape(f.shape)];
}
export const earInset = (f: Face) => (f.woman ? 1.24 : 1.21) - (jawProfile(f).bone - 31) * 0.65;

export function jawBottom(f: Face, staff: boolean) {
  if (f.woman) return 105.35 + 1.18 * f.chin + [0.52, 0, -0.12, -1.15, -0.65][frameShape(f.shape)];

  const chin = CHIN_STEP[f.chin + 1] ?? f.chin * 2;
  // A staff face sits a little longer, but not on top of the longest chin.
  const sit = staff ? (f.chin >= 1 ? 0.24 : 0.54) : 0;
  // The long head with the longest chin stacked both: on a heavy man it read as
  // a massive head (the owner, v33.1, R356008). No archive face has the pair.
  // A staff face already gives back some of its extra length on that chin.
  const stacked = !staff && f.shape === 0 && f.chin === 1 ? LONG_LONG : 0;
  // A round head lost too much: with a short chin it left a short jaw over a long neck.
  return 106.75 + chin + sit - stacked + [3.51, 0.67, 0.23, -1.95, -0.85][frameShape(f.shape)];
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
  if (beard === 1)
    return mirrored(
      [52, top],
      [
        ...cheek,
        [86.7, 87.6 + lift, 86.65, 90.8 + lift],
        [88, 90.43 + lift],
        [88.83, 94.58 + lift],
        [94.69, 96.28 + lift, 100, 95.72 + lift],
      ],
      tail,
    );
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
  const y = bottom - 8.95;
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

// Pin the temples to the ears. Set the crown independently of the jaw.
const crownScale: Partial<Record<Cut, number>> = {
  puff: 0.88,
  fro: 0.9,
  twists: 0.88,
  locfade: 0.86,
  burst: 0.84,
  curls: 0.916,
  flat: 0.89,
  quiff: 0.916,
  textured: 0.92,
  taper: 0.93,
  braids: 0.94,
  locs: 0.99,
  fade: 0.94,
  receding: 0.98,
  crop: 0.94,
  brushback: 0.915,
};
export function hairFrame(f: Pick<Face, 'woman' | 'cut'>) {
  const k = crownScale[f.cut] ?? (f.woman ? 0.97 : 0.94);
  return `translate(0 63) scale(1 ${k}) translate(0 -63)`;
}

// Eye black is painted or stuck on under each eye. It follows the cheekbone and
// catches a little sheen on the lit cheek, or it read as a flat sticker (the
// owner, v34). The image-left half: the right is its mirror, but for the band.
const EYE_BLACK = {
  grease: 'M76.7 71.9Q83 73.5 90.1 73.3Q90.8 75.3 89.3 77.1Q83.2 78 77.9 75.6Q76.3 74 76.7 71.9Z',
  // The grease thins at its edges where the fingers spread it.
  smudge: 'M76 71.4Q83 73 90.7 72.8Q91.6 75.4 89.8 77.75Q83.2 78.6 77.4 76.2Q75.5 74.1 76 71.4Z',
  greaseSheen: 'M78.3 72.85Q83.3 73.75 88.7 74',
  // Painted as a cross in the same grease, its long arm down the cheek, as some
  // players wear it: a finger's width with ragged ends and a smear dragged off
  // the bottom. Clean thin bars read as a pen line or a stamp (the owner, v34).
  cross: `M83.3 69.6Q84.6 69.5 85.1 70.4L84.9 71.6Q85 72.3 85.4 72.5L87.2 72.35Q88.6 72.5 89 73.3Q88.6 73.9 89.1 74.6
    Q88.4 75.6 86.9 75.5L85.5 75.75Q85 76.2 85 77.4L84.75 80.3Q84.4 81.6 83.7 82.2Q83.1 81.3 82.55 81.9Q82.15 80.9 82.2 79.6
    L82.05 76.4Q81.95 75.8 81.3 75.7L79.6 75.8Q78.2 75.6 77.9 74.8Q78.4 74.1 77.95 73.4Q78.4 72.5 79.8 72.5L81.4 72.4
    Q81.95 72.2 81.95 71.5L82 70.5Q82.2 69.65 83.3 69.6Z`,
  crossSheen: 'M79.4 73.4Q80.5 73.25 81.4 73.35M82.85 70.9V72.1',
  // One strip from cheekbone to cheekbone. It bows down round the face and
  // narrows only a little over the bridge: thinned to half, it read as a
  // thread across the nose (the owner, v38, R287978).
  band: `M76.3 70.9Q83.3 71.6 90 73.2Q94 74.2 96.4 74.15Q100 73.75 103.6 74.15Q106 74.2 110 73.2Q116.7 71.6 123.7 70.9
    L123.3 74.4Q116.9 76.6 110.2 77.15Q106.5 77.15 104 76.85Q100 76.5 96 76.85Q93.5 77.15 89.8 77.15Q83.1 76.6 76.7 74.4Z`,
  bandSheen: 'M77.8 72Q83.6 72.65 88.9 74',
};
// A shade lighter than ink, so the face's shadow can fall across it; the lit
// cheek's sheen shows only on the lit side.
const BLACK = mix(ink, '#5B6170', 0.2);
const SHEEN = { fill: 'none', stroke: '#FFFFFF', strokeWidth: 0.5, strokeLinecap: 'round' as const, opacity: 0.22 };
// These are radii in face coordinates. The small round stud is the original
// size for saved looks. Nose pins and secondary lobe studs stay smaller.
const studRadius = (f: Face) => [f.woman ? 0.6 : 0.68, 0.96, 1.26][f.studSize];
export const METAL_FILL = ['#D9DFE7', '#E2B24A', '#F3FAFF'];
export const METAL_SHADE = ['#6B819B', '#A56320', '#89BBD6'];
function Stud({ x, y, r, metal, cut = 0 }: { x: number; y: number; r: number; metal: number; cut?: number }) {
  const fill = METAL_FILL[metal];
  const dark = METAL_SHADE[metal];
  if (cut === 0)
    return (
      <g data-jewel="stud">
        <circle cx={x} cy={y} r={r + 0.3} fill={ink} />
        <circle cx={x} cy={y} r={r} fill={dark} />
        <circle cx={x - r * 0.09} cy={y - r * 0.12} r={r * 0.85} fill={fill} />
        <circle cx={x - r * 0.34} cy={y - r * 0.38} r={r * 0.34} fill="#FFFFFF" />
      </g>
    );
  return (
    <g data-jewel="stud" transform={`translate(${x} ${y}) scale(${r}) rotate(${cut === 2 ? 45 : 0})`}>
      <rect x="-1" y="-1" width="2" height="2" rx=".23" stroke={ink} strokeWidth={0.55 / r} fill={dark} />
      <path d="M-.92 -.92H.92L.5 -.48L-.43 .52L-.92 .92Z" fill="#fff" />
      <path d="M-.92 -.92L.92 .92H-.92L-.45 .45H.45L.92 -.92Z" fill={fill} />
      <rect x="-.5" y="-.5" width="1" height="1" fill={fill} />
    </g>
  );
}
function EarStuds({ face: f, x, y }: { face: Face; x: number; y: number }) {
  const r = studRadius(f);
  const upper = y - r - 1.58;
  return (
    <>
      <Stud x={x} y={y} r={r} metal={f.metal} cut={f.stud} />
      {f.earring === 5 && <Stud x={lobeX(upper) + 1.35} y={upper} r={0.59} metal={f.metal} />}
    </>
  );
}
function Hoop({ d, metal }: { d: string; metal: number }) {
  return (
    <g data-jewel="hoop" fill="none" strokeLinecap="round">
      <path d={d} stroke={ink} strokeWidth="1.05" />
      <path d={d} stroke={METAL_FILL[metal === 2 ? 0 : metal]} strokeWidth=".5" />
    </g>
  );
}

// How wide and how full the mouth is drawn, as scales on the drawing.
export function mouthSize(f: Pick<Face, 'woman' | 'fullness' | 'shape' | 'lips' | 'volume'>, mouth: Mouth) {
  const raised = mouth === 'wry' || mouth === 'smile' || mouth === 'grin';
  // A heavy or round man's mouth widens with his cheeks: on a broad face the
  // same mouth read small and pursed (the owner, v31).
  const broad = f.woman ? 1 : 1 + Math.max(0, f.fullness) * 0.07 + (f.shape === 3 ? 0.03 : 0);
  const width = 0.98 * broad * (raised ? [0.925, 1, 1.057][f.lips] : [0.89, 1, 1.09][f.lips]);
  // A woman's thinnest lips read as no lips at all (the owner, v24).
  const full = Math.max(f.woman ? 0.88 : 0, (raised ? [0.82, 0.95, 1.06] : [0.75, 1, 1.21])[f.volume]);
  // A man's narrowest mouth at full height read as a pout (the owner, v38, R165575).
  const height = !f.woman && f.lips === 0 ? Math.min(full, 0.85) : full;
  // A smile already pulls its corners out. Stretched again by a heavy man's
  // cheeks, and thin, it read as a titan's grin (the owner, v38, R634135).
  if (!raised) return { width, height };
  return { width: Math.min(width, 1), height: f.lips === 2 ? Math.max(height, 0.95) : height };
}

export function FaceArt({
  face: f,
  mouth: asked,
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
  const marks = ageMarks(f);
  // A woman's firm, level mouth in her red read as a pout (the owner's
  // "mouth?", v31): she keeps her calm one.
  const mouth = f.woman && asked === 'focused' ? 'calm' : asked;
  // Anchor the mouth to the face. Facial hair can cover its corners,
  // but changing the cut must leave the clean-shaven landmarks intact.
  const mustache = [1, 2, 4, 5].includes(beard);
  const { width: mouthWidth, height: mouthHeight } = mouthSize(f, mouth);
  const mouthY = f.woman ? 88.56 : 89.08;
  // The lower lip's lowest point, before the mouth is scaled about y 90.
  const lowerLip =
    mouth === 'grin' ? 96.95 : mouth === 'wry' ? 94.12 : mouth === 'smile' ? 94.14 : f.woman ? 95.75 : 94.3;
  const lipBottom = f.lipShape === 1 && mouth !== 'grin' ? 96 : lowerLip;
  const lipShadow = mouthY + (lipBottom - 90) * mouthHeight + 1.5;
  const profile = jawProfile(f);
  const { bone, cheek, corner, chinWidth } = profile;
  const bottom = jawBottom(f, staff);
  const turn = jawTurn(f, bottom);
  const slope = [0.51, 0.61, 0.51, 0.62, 0.58][frameShape(f.shape)];
  const taper = slope * corner + (1 - slope) * chinWidth;
  // Ears sat about two units further out than the originals' on a player.
  // A wider cheekbone carries the ears out with it, or it covers them.
  const tuck = earInset(f);
  // Tuck the skull under the higher hairline at both temples.
  const crown =
    f.cut === 'shaved'
      ? 'M68 59C66.5 35 79 24.6 100 24.6S133.5 35 132 59'
      : 'M68.45 59Q68.5 55 69.25 46C70.7 30 82 25 100 25S129.3 30 130.75 46Q131.5 55 131.55 59';
  const head = outline(crown, profile, turn, taper, bottom, f.shape);
  // Beards are clipped to the jaw, so each follows the chin it is drawn on. A
  // blond or copper beard is a shade darker than the hair: at the hair's own
  // tone it read as a pale patch of skin.
  const beardTone = beardColor(f.hairIndex >= 3 ? shade(hair, 0.14) : hair, skin);
  const stubble = mix(shadow, hair, 0.7);
  const sideburn = f.cut === 'shaved' || beard === 1 ? 67 : 60;
  // Shorter jaws also bring the features up. Keep eye-to-mouth spacing
  // stable and carry the cheek shadow, marks and glasses with the eyes.
  const lift = (bottom - 106) * 0.23 - 1.46;
  const lobe = lobeSpot(f, staff, tuck, lift, f.earring === 3);
  // Leave a gap between the lower lip shadow and the chin highlight even
  // when a short jaw and full lips coincide.
  const chinLight = Math.max(lift + lipShadow + 3, bottom - 5.82);
  const eye = eyeGeometry({ ...f, bone, open: f.woman && f.eye === 4 ? Math.max(0.99, f.open) : f.open });
  // A player's eyes sit a little higher than the lift alone puts them: with
  // the shorter chins the mouth crowded the eyes (the owner, v28). The shadow
  // down the far side follows the socket up.
  const raise = f.woman ? 0.45 : EYE_RAISE;
  const planes = cheekPlanes(f, eye, profile, turn, bottom, lift, raise);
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
  const longGoatee = beard === 2 && f.shape === 0;
  const bulk =
    beard === 1
      ? outline(crown, profile, turn, taper, bottom, f.shape, true)
      : longGoatee
        ? outline(crown, profile, turn, taper, bottom + 1.85, f.shape)
        : '';
  const fade = FADES[f.cut];
  const maneLight = mix(beardTone, hair === hairColors[0] || isGrey(hair) ? '#C6D3DE' : '#EFBB92', 0.27);
  // Cheek planes follow the fall of the beard and break under the lip.
  const plumes =
    beard === 1
      ? 'M71.8 74L77 83.1L76.23 79.68L85.37 90.46L85.71 94.27L82.76 91.18L84.67 96.26L77.28 87.66L79.1 92.06Z M87.65 95.22L92.22 97.64L90.74 95.57L98.7 100.09L94.69 99.26L98.09 102.63Z'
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
          {!layered(f) && !['locs', 'braids'].includes(f.cut) && <Hair face={f} outline />}
        </g>
      </g>
      <path
        d={head}
        fill={mix(shadow, ink, f.woman ? 0.64 : 0.84)}
        transform={`translate(100 ${f.woman ? 2.95 : 3.65}) scale(.925 1) translate(-100 0)`}
      />
      {!framing(f) && f.cut !== 'locs' && f.cut !== 'braids' && (
        <path
          d={
            crown +
            (f.woman
              ? `L131 64 M${100 - bone} 75Q${102 - bone} 84 ${102.3 - corner} ${turn}M${100 + bone} 75Q${98 + bone} 84 ${97.7 + corner} ${turn}`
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
          data-ear={side ? 'left' : 'right'}
          transform={(side ? 'translate(200 0) scale(-1 1) ' : '') + 'translate(' + tuck + ' ' + (lift + 1) + ')'}
        >
          <path
            d="M70 64C62 57.2 61 64 63.4 73.3Q65 83.6 71 84Z"
            fill={skin}
            stroke={framing(f) || f.cut === 'braids' ? ink : rim}
            strokeWidth={f.woman ? 1.45 : 3.2}
          />
          <path d="M70 64C62 57.2 61 64 63.4 73.3Q65 83.6 71 84Z" fill={skin} stroke={ink} strokeWidth="1" />
          <path d="M69 67Q63.4 59 64.52 69Q64.77 77 69.91 80Z" fill={shadow} />
          <path d="M67.42 66.3Q65.31 67 66.47 72.18L68.7 78.8Z" fill={ink} opacity=".7" />
          {/* A single stud goes in his left ear, the one on the right of the picture. */}
          {f.earring > 0 &&
            !earsHidden(f) &&
            (f.earring !== 1 || side === 1) &&
            (f.earring !== 4 || side === 0) &&
            (f.earring !== 3 || !hoopsHidden(f.cut)) &&
            (f.earring === 3 ? (
              <Hoop d={hoopPath(lobe.x, lobe.y, 1.6)} metal={f.metal} />
            ) : (
              <EarStuds face={f} {...lobe} />
            ))}
        </g>
      ))}
      <path d={head} fill={skin} />
      <g clipPath={'url(#' + uid + 'jaw)'}>
        <g transform={`translate(0 ${lift})`}>
          <path
            fill={light}
            d="M68.59 79 L70.43 62.37 L78.34 51 L84.48 36.38 L79.24 39.08 L82.31 23.38 L61.91 25.37Z"
          />
          <path fill={shadow} d={planes.shade} opacity={marks.shade} />
          <path d={planes.light} fill={light} opacity=".79" />
          <path d={planes.glint} fill={tint(light, 0.21)} />
        </g>
        <path d={planes.jaw} fill={shadow} opacity={f.woman ? 0.55 : 0.64} />
        {/* The shadow under the lower lip hangs from the lip, as wide as the
            mouth: at a fixed place it floated under a thin or raised lip. */}
        <path
          transform={`translate(100 ${lift + lipShadow - 96.05}) scale(${mouthWidth} 1) translate(-100 0)`}
          fill={shadow}
          d="M92.31 96.05Q99.46 97.48 107.69 95.95Q100.15 99.9 92.31 96.05Z"
        />
        <path
          fill={light}
          opacity=".48"
          transform={`translate(0 ${chinLight - 107.1})`}
          d="M92.35 107.1L96.8 104.94L103.25 105.69L100.62 106.43Z"
        />
        {f.cut === 'shaved' && <path fill={light} d="M75 37Q82 25 103 26L92 28L95 29Q83 29 75 37Z" />}
        {marks.forehead > 0 && (
          <path
            data-lines="deep"
            opacity={marks.forehead < 1 ? marks.forehead : undefined}
            d="M88.09 37.1 Q100 34.39 111.55 37.46 Q99.64 35.29 88.09 37.1 M82.85 42.33 Q97.65 38.18 115.16 42.33 Q98.92 39.63 82.85 42.33 M83.03 45.4 Q94.58 42.88 109.93 46.49 Q95.31 44.32 83.03 45.4Z"
            fill={shadow}
          />
        )}
        {f.age >= 35 && (
          <path
            data-lines="light"
            d={
              (marks.forehead === 0 && !f.woman ? 'M86 44Q100 42 114 44' : '') +
              (!f.woman && f.age >= 48 ? ' M88 82Q84 85 83 91M112 82Q116 85 117 91' : '')
            }
            fill="none"
            stroke={shadow}
            strokeWidth=".45"
          />
        )}
        {marks.bags > 0 && (
          <g fill={shadow} opacity={marks.bags}>
            <path d="M73 71L78 68L76 70L79 70L74 72L76 70Z M80 74Q85 77 90 73Q86 78 80 74Z" />
            <path fill={light} d="M80 74Q86 76 89 73Q87 75 80 74Z" />
          </g>
        )}
        {!['shaved', 'fade', 'burst', 'sponge', 'flat', 'buzz', 'locfade', 'twists'].includes(f.cut) && (
          <g transform={`translate(.65 2.05) ${hairFrame(f)}`}>
            <Hair face={f} fill={mix(shadow, ink, 0.4)} opacity={0.46} />
          </g>
        )}
        {['fade', 'taper', 'locs', 'crop', 'receding'].includes(f.cut) && (
          <path d="M122 33L119.7 49.3L131.8 61V33Z" fill={'url(#' + uid + 'stubble)'} opacity=".75" />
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
              <path d={planes.shade} transform={`translate(0 ${lift})`} fill={shade(beardTone, 0.4)} opacity=".7" />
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
              <path d={planes.shade} transform={`translate(0 ${lift})`} fill={shade(beardTone, 0.35)} opacity=".5" />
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
          <path d={bulk + head} fillRule="evenodd" fill={beardTone} />
          <path d={bulk} fill="none" stroke={ink} strokeWidth="1" />
        </g>
      )}
      <g mask={fade ? 'url(#' + uid + 'faded)' : undefined}>
        <g transform={hairFrame(f)}>
          <Hair face={f} />
        </g>
      </g>
      <g data-layer="features" transform={`translate(0 ${lift})`}>
        {(marks.fold > 0 || mouth === 'grin') && (
          <path
            transform={`translate(100 ${mouthY}) scale(${mouthWidth} 1) translate(-100 -90)`}
            d="M88.35 82.75Q83.95 85.72 83.5 91.64Q82.77 86.22 88.35 82.75Z M111.65 82.75Q116.05 85.72 116.5 91.64Q117.23 86.22 111.65 82.75Z"
            fill={shadow}
            opacity={mouth === 'grin' ? Math.max(marks.fold, 0.5) : marks.fold}
          />
        )}
        {f.detail === 1 && (
          <g fill={mix(shadow, ink, 0.36)}>
            {/* Break the symmetry across the bridge, with the densest marks
                just over the cheekbones. */}
            {[
              [77, 74, 0.5],
              [80, 72.4, 0.42],
              [84.7, 75.2, 0.61],
              [89.3, 73, 0.64],
              [81.1, 78, 0.5],
              [87, 77, 0.48],
              [85.6, 73.4, 0.4],
              [92.6, 75.1, 0.58],
              [82.6, 75.8, 0.35],
              [96, 74.2, 0.42],
              [99.8, 73.2, 0.32],
              [103.1, 75, 0.37],
              [106.9, 74.1, 0.57],
              [110, 76.2, 0.39],
              [112, 73.8, 0.52],
              [116.3, 74.7, 0.6],
              [118.5, 72.4, 0.38],
              [114.7, 77.1, 0.45],
              [120.3, 76.1, 0.63],
              [122.9, 73.8, 0.43],
              [118.2, 78.6, 0.34],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} opacity={i % 3 === 0 ? 0.58 : 0.86} />
            ))}
          </g>
        )}
        <g data-layer="eyes" transform={`translate(0 ${-raise})`}>
          <Eyes face={f} mouth={asked} uid={uid} eye={eye} bar={!staff && f.piercing === 3} />
        </g>
        <Nose face={f} />
        {padded && f.detail === 2 && (
          <g data-gear="eye-black" data-tape={TAPES[f.tape]} transform={`translate(0 ${-raise})`}>
            <defs>
              {/* The face's own shadow and the bridge's light fall across the black as across the skin. */}
              <clipPath id={uid + 'blackShade'}>
                <path d={planes.shade} transform={`translate(0 ${raise})`} />
                <path d={bridges[f.bridge].plane} transform={`translate(0 ${raise}) ${noseFrame(f)}`} />
              </clipPath>
              <clipPath id={uid + 'blackLight'}>
                <path d={bridges[f.bridge].light} transform={`translate(0 ${raise}) ${noseFrame(f)}`} />
              </clipPath>
            </defs>
            {(() => {
              const d = f.tape === 2 ? EYE_BLACK.band : f.tape === 1 ? EYE_BLACK.cross : EYE_BLACK.grease;
              const sides = f.tape === 2 ? [0] : [0, 1];
              const paint = (path: string) =>
                sides.map((side) => (
                  <path key={side} d={path} transform={side ? 'translate(200 0) scale(-1 1)' : undefined} />
                ));
              return (
                <>
                  {f.tape === 0 && (
                    <g fill={ink} opacity=".3">
                      {paint(EYE_BLACK.smudge)}
                    </g>
                  )}
                  {f.tape === 1 && (
                    // The grease spreads past the stroke and drags a little down the cheek.
                    <g
                      fill={ink}
                      stroke={ink}
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                      opacity=".26"
                      transform="translate(0 .35)"
                    >
                      {paint(EYE_BLACK.cross)}
                    </g>
                  )}
                  <g fill={BLACK}>{paint(d)}</g>
                  <g fill={ink} opacity=".72" clipPath={`url(#${uid}blackShade)`}>
                    {paint(d)}
                  </g>
                  <g fill="#FFFFFF" opacity=".17" clipPath={`url(#${uid}blackLight)`}>
                    {paint(d)}
                  </g>
                  <path
                    d={f.tape === 2 ? EYE_BLACK.bandSheen : f.tape === 1 ? EYE_BLACK.crossSheen : EYE_BLACK.greaseSheen}
                    {...SHEEN}
                  />
                </>
              );
            })()}
          </g>
        )}
        {!staff && f.piercing === 1 && (
          <g data-jewel="nose" transform={noseFrame(f)}>
            <Stud x={104.85} y={76.75} r={[0.5, 0.63, 0.78][f.studSize]} metal={f.metal} />
          </g>
        )}
        {padded && f.detail === 3 && (
          <g data-gear="nose-strip">
            <path
              d="M94.64 72.45Q94.55 71.18 95.62 70.98L99 69.95Q100 69.58 101 69.95L104.38 70.98Q105.45 71.18 105.36 72.45L105.15 73.68Q105 74.62 104 74.26L100.72 73.35Q100 73.14 99.28 73.35L96 74.26Q95 74.62 94.85 73.68Z"
              fill={rim}
              stroke={ink}
              strokeWidth=".49"
            />
            <path d="M101.04 70.24L104.66 71.36L104.84 74.19L101.98 73.34Z" fill={ink} opacity=".24" />
            <path d="M95.8 72.36Q100 70.65 104.24 72.36" fill="none" stroke={ink} opacity=".33" strokeWidth=".35" />
          </g>
        )}
        {f.detail === 4 && (
          <g data-mark="scar" transform={`translate(0 ${-raise})`}>
            <path d="M80.4 52.6L83.1 60.4" stroke={skin} strokeWidth="1.15" />
            <path d="M80.7 53.4L82.8 59.6" stroke={light} strokeWidth=".45" opacity=".8" />
          </g>
        )}
        {f.detail === 5 && <circle data-mark="mole" cx="111.6" cy="81.4" r=".75" fill={mix(shadow, ink, 0.45)} />}
        {staff && f.glasses > 0 && (
          <g transform={`translate(0 ${-raise})`}>
            <Glasses face={f} distance={eye.distance} />
          </g>
        )}
        <g
          data-mouth={mouth}
          transform={`translate(100 ${mouthY}) scale(${mouthWidth} ${mouthHeight}) translate(-100 -90)`}
        >
          <Lips f={f} mouth={mouth} />
        </g>
        {mustache && (
          <Mustache
            hair={beard === 4 ? hair : beardTone}
            aged={beard === 4 && f.age > 45 && f.stache === 0}
            trim={beard === 4 && f.stache > 0}
          />
        )}
        {(beard === 2 || beard === 5) && (
          <path d="M94.4 95.08Q99.3 95.48 105.6 95.08L102.97 97.84H97.11Z" fill={beardTone} />
        )}
      </g>
    </g>
  );
}
