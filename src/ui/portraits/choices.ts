// A face as the portrait studio names its choices, shared by the studio and the game's editor (spec
// docs/superpowers/specs/2026-12-17-portraits-in-game-design.md). A saved edit holds only what was changed
// (`FaceEdit`), each value an index into one of these lists, so every list is append-only: a saved look keeps its
// number.
import type { FaceEdit, StaffEdit } from '../../engine/types';
import { brows, eyeShapes } from './eyes';
import {
  cutsFor,
  EARRINGS,
  eyeSpacing,
  faceWidth,
  frameStyles,
  greyed,
  greyings,
  greyStage,
  hairColors,
  irises,
  LATER,
  leanJaw,
  METALS,
  PIERCINGS,
  piercingFor,
  piercingIds,
  STUD_SIZES,
  STUDS,
  TAPES,
  tones,
  type Cut,
  type Face,
} from './face';
import type { Mouth } from './look';
import type { Tailoring } from './office';
import type { Garment } from './staff';

/** Every choice of a face, the studio's meanings: see `LABELS` for each list. */
export type Choices = Required<Omit<FaceEdit, 'cut'>> & { cut: Cut };

// Append only: a saved look keeps its number (v40 added Easy). Grin stays for that reason; the game's editor never
// offers it.
export const MOUTHS = ['Auto', 'Calm', 'Focused', 'Wry', 'Smile', 'Grin', 'Easy'] as const;
/** The eye spacing's order on screen: the rarer closer pair sits first, saved last. */
export const SPACING_ORDER = [3, 0, 1, 2] as const;
const widths = ['Narrow', 'Medium', 'Wide'];

// Append only, every list: a saved look keeps its number.
export const LABELS: { readonly [K in Exclude<keyof Choices, 'cut'>]: readonly string[] } = {
  shape: ['Long', 'Oval', 'Tapered', 'Round', 'Square', 'Diamond', 'Broad oval', 'Angular jaw'],
  breadth: widths,
  cheek: ['Lean', 'Natural', 'Full'],
  chin: ['Short', 'Medium', 'Long'],
  jaw: widths,
  spacing: ['Close', 'Medium', 'Wide', 'Closer'],
  brow: brows,
  browHeight: ['Low', 'Medium', 'High'],
  tone: ['Fair', 'Light', 'Medium', 'Bronze', 'Deep', 'Dark', 'Tan'],
  iris: ['Brown', 'Amber', 'Blue', 'Hazel', 'Green', 'Dark brown', 'Bright blue', 'Chestnut'],
  eye: eyeShapes,
  tilt: ['Down', 'Level', 'Slight up', 'Up', 'Cat'],
  nose: widths,
  bridge: ['Low', 'Straight', 'High'],
  lipShape: ['Classic', 'Full lower lip', 'Cupid’s bow', 'Thin upper lip'],
  lips: widths,
  volume: ['Thin', 'Medium', 'Full'],
  mouth: MOUTHS,
  hair: ['Ink', 'Espresso', 'Brown', 'Copper', 'Blond', 'Mahogany'],
  grey: greyings,
  beard: ['Clean', 'Full beard', 'Goatee', 'Chin strap', 'Mustache', 'Short beard', 'Stubble'],
  stache: ['Full', 'Trimmed', 'With stubble'],
  detail: ['None', 'Freckles', 'Eye black', 'Nose strip', 'Brow scar', 'Mole'],
  tape: TAPES,
  earring: EARRINGS,
  // Read through `piercingIds`: a piercing is saved by its id, not its place in this list.
  piercing: PIERCINGS,
  stud: STUDS,
  studSize: STUD_SIZES,
  metal: METALS,
  specs: frameStyles,
  frame: ['Black', 'Tortoise', 'Gold', 'Silver'],
};

export const HAIR_NAMES: Record<Cut, string> = {
  crop: 'Cropped curls',
  waves: 'Short waves',
  part: 'Side part',
  fade: 'Close fade',
  curls: 'High curls',
  locs: 'Long locs',
  flat: 'High top',
  buzz: 'Buzz cut',
  braids: 'Long braids',
  twists: 'Short twists',
  quiff: 'Quiff',
  shaved: 'Shaved',
  receding: 'Receding',
  cornrows: 'Cornrows',
  fro: 'Afro',
  taper: 'Taper',
  sponge: 'Coil top fade',
  locfade: 'Short locs fade',
  burst: 'Burst fade',
  textured: 'Textured crop',
  crew: 'Crew cut',
  brushback: 'Brushed back',
  sweep: 'Side-swept bangs',
  middle: 'Center part',
  bob: 'Side-swept bob',
  bun: 'Bun',
  natural: 'Natural curls',
  ponytail: 'Ponytail',
  long: 'Long layers',
  pixie: 'Pixie',
  puff: 'High puff',
  lob: 'Long bob',
  fringe: 'Straight bangs',
  curtain: 'Curtain bangs',
  twa: 'Short natural',
};

/** A rolled face as the studio's choices. A rolled detail past the list is none; greying and the mouth are Auto. */
export function choicesOf(f: Face): Choices {
  return {
    shape: f.shape,
    breadth: f.breadth,
    cheek: f.cheek + 1,
    chin: f.chin + 1,
    jaw: f.jaw < 19 ? 0 : f.jaw < 22 ? 1 : 2,
    spacing: eyeSpacing.indexOf(f.spacing),
    brow: f.brow,
    browHeight: f.browHeight,
    tone: tones.findIndex((t) => t[0] === f.skin),
    iris: irises.indexOf(f.iris),
    eye: f.eye,
    tilt: f.tilt,
    nose: f.nose,
    bridge: f.bridge,
    lipShape: f.lipShape,
    lips: f.lips,
    volume: f.volume,
    mouth: 0,
    cut: f.cut,
    hair: f.hairIndex,
    grey: 0,
    beard: f.beard,
    stache: f.stache,
    detail: f.detail < LABELS.detail.length ? f.detail : 0,
    tape: f.tape,
    earring: f.earring,
    piercing: f.piercing,
    stud: f.stud,
    studSize: f.studSize,
    metal: f.metal,
    specs: f.glasses,
    frame: f.frame,
  };
}

// The fields a choice sets as it is, unchanged.
const DIRECT = [
  'shape',
  'breadth',
  'brow',
  'browHeight',
  'eye',
  'tilt',
  'nose',
  'bridge',
  'lipShape',
  'lips',
  'volume',
  'beard',
  'stache',
  'detail',
  'tape',
  'earring',
  'stud',
  'studSize',
  'metal',
  'frame',
] as const;

/** The parts of a face an edit changes, over his own rolled face: only the keys the edit holds and what follows them. */
export function faceOf(edit: FaceEdit, own: Face, id: string): Partial<Face> {
  const face: Partial<Face> = {};
  for (const key of DIRECT) if (edit[key] !== undefined) face[key] = edit[key];
  if (edit.tone !== undefined) [face.skin, face.shadow, face.light] = tones[edit.tone];
  if (edit.hair !== undefined || edit.grey !== undefined) {
    const index = edit.hair ?? own.hairIndex;
    const grey = edit.grey ?? 0;
    face.hairIndex = index;
    face.hair = greyed(hairColors[index], grey ? grey - 1 : greyStage(id, own.age));
  }
  if (edit.cut !== undefined) face.cut = edit.cut as Cut;
  if (edit.iris !== undefined) face.iris = irises[edit.iris];
  if (edit.specs !== undefined) face.glasses = edit.specs;
  if (edit.piercing !== undefined) face.piercing = piercingFor(edit.piercing);
  if (edit.cheek !== undefined) face.cheek = edit.cheek - 1;
  if (edit.chin !== undefined) face.chin = edit.chin - 1;
  if (edit.shape !== undefined || edit.breadth !== undefined)
    face.width = faceWidth(edit.shape ?? own.shape, edit.breadth ?? own.breadth, own.fullness, own.woman);
  // A man's narrowest jaw under a broad skull read as a light bulb.
  if (edit.jaw !== undefined) face.jaw = (own.woman ? [16, 19, 21] : [18.2, 20, 22])[edit.jaw] + leanJaw(own.fullness);
  if (edit.spacing !== undefined) face.spacing = eyeSpacing[edit.spacing];
  return face;
}

/** The expression an edit picks, or none for Auto (the face follows the scouts' read). */
export function mouthOf(edit: FaceEdit): Mouth | undefined {
  return edit.mouth ? (MOUTHS[edit.mouth]?.toLowerCase() as Mouth | undefined) : undefined;
}

/** Who wears a face: the choices that make sense for them. */
export interface Wearer {
  woman: boolean;
  player: boolean;
}

const plaited: readonly Cut[] = ['braids', 'cornrows', 'locs', 'locfade', 'twists'];

/** The cuts offered for a skin tone (the owner's rules, as `features` keeps them). */
export function cutsOffered(tone: number, woman: boolean): readonly Cut[] {
  if (!woman) return cutsFor(tone);
  // Braids, locs, a puff and a short natural on a woman with light skin read wrong (the owner, v24 and v38).
  const fair = tone <= 1 || tone === 6;
  return [...cutsFor(tone, true), ...LATER].filter(
    (c) => !fair || (!plaited.includes(c) && c !== 'puff' && c !== 'twa'),
  );
}

/** An edit with what this person never wears, and any retired value, taken out. */
export function allowedEdit(edit: FaceEdit, who: Wearer, ownTone: number): FaceEdit {
  const kept: FaceEdit = {};
  for (const [key, value] of Object.entries(edit) as [keyof FaceEdit, FaceEdit[keyof FaceEdit]][]) {
    if (value === undefined) continue;
    if (key === 'cut') {
      if (cutsOffered(edit.tone ?? ownTone, who.woman).includes(value as Cut)) kept.cut = value as string;
      continue;
    }
    // A staff look's outfit (and anything a hand-edited save adds) is not the face's: `outfitOf` reads the outfit.
    if (!Object.hasOwn(LABELS, key)) continue;
    const n = value as number;
    const known =
      key === 'piercing'
        ? (piercingIds as readonly number[]).includes(n)
        : Number.isInteger(n) && n >= 0 && n < LABELS[key].length;
    if (!known) continue;
    if (who.woman && (key === 'beard' || key === 'stache')) continue;
    // Eye black, a nose strip and a piercing are for players in uniform; glasses for the staff.
    if (!who.player && ((key === 'detail' && (n === 2 || n === 3)) || key === 'tape' || key === 'piercing')) continue;
    if (who.player && (key === 'specs' || key === 'frame')) continue;
    // A man on the staff keeps to studs (none, his left, both, his right), as the generator dresses him.
    if (!who.player && !who.woman && key === 'earring' && ![0, 1, 2, 4].includes(n)) continue;
    // No Grin, ever (the owner): its number stays in `MOUTHS` only so saved looks keep theirs.
    if (key === 'mouth' && MOUTHS[n] === 'Grin') continue;
    kept[key] = n;
  }
  return kept;
}

/**
 * An edit as it is drawn: what `allowedEdit` keeps, and a cut the drawn skin tone rolls. A saved tone whose cut (saved
 * or his own) that tone doesn't roll draws his own cut if it rolls it, else its first: the cut the editor sets.
 */
export function drawnEdit(edit: FaceEdit, who: Wearer, own: Choices): FaceEdit {
  const kept = allowedEdit(edit, who, own.tone);
  const offered = cutsOffered(kept.tone ?? own.tone, who.woman);
  const cut = (kept.cut ?? own.cut) as Cut;
  if (!offered.includes(cut)) kept.cut = offered.includes(own.cut) ? own.cut : offered[0];
  return kept;
}

/** The choices that differ from his own: all a saved look holds. */
export function onlyChanges(choices: Choices, own: Choices): FaceEdit {
  const edit: FaceEdit = {};
  for (const key of Object.keys(choices) as (keyof Choices)[])
    if (choices[key] !== own[key]) (edit as Record<string, unknown>)[key] = choices[key];
  return edit;
}

// A staff member's and GM's outfit, as the studio names it. Each list is in the order of its palette in `office.tsx`,
// so a saved number keeps its meaning: append only.
export const GARMENT_NAMES: Record<Garment, string> = {
  jacket: 'Quarter zip',
  polo: 'Team polo',
  scrubs: 'Scrubs',
  suit: 'Suit and tie',
  opencollar: 'Open collar',
  pantsuit: 'Suit',
  blazerdress: 'Dress and blazer',
  dress: 'Dress',
  hoodie: 'Hoodie',
  tee: 'Tee and whistle',
  labcoat: 'Lab coat',
};
const SUIT_NAMES = ['Navy', 'Charcoal', 'Gray', 'Black'];
export const CLOTH_NAMES: Partial<Record<Garment, readonly string[]>> = {
  suit: SUIT_NAMES,
  opencollar: SUIT_NAMES,
  pantsuit: [...SUIT_NAMES, 'Burgundy'],
  blazerdress: [
    'Black on black',
    'Navy over cream',
    'Charcoal over burgundy',
    'Gray over black',
    'Burgundy over black',
  ],
  dress: ['Black', 'Navy', 'Burgundy', 'Emerald', 'Team color'],
};
export const TIE_NAMES = ['None', 'Team stripe', 'Team', 'Navy', 'Burgundy'] as const;
export const NECKLACE_NAMES = ['None', 'Chain', 'Pendant', 'Pearls'] as const;
export const POCKET_NAMES = ['None', 'White', 'Team'] as const;

const TAILORING = ['cloth', 'tie', 'necklace', 'pin', 'pocket'] as const;

/**
 * The outfit a saved look picks: the top and, in a GM's suit or dress, what goes with it. Whether he may wear them is
 * the portrait's to say (`staffGarment`, `tailorFor`): a top his job has not, or a tie on a dress, is drawn as his own.
 */
export function outfitOf(edit: StaffEdit): { garment?: Garment; tailoring?: Partial<Tailoring> } {
  const out: { garment?: Garment; tailoring?: Partial<Tailoring> } = {};
  if (edit.garment !== undefined) out.garment = edit.garment as Garment;
  const tailoring: Partial<Tailoring> = {};
  for (const key of TAILORING) if (edit[key] !== undefined) (tailoring as Record<string, unknown>)[key] = edit[key];
  if (Object.keys(tailoring).length) out.tailoring = tailoring;
  return out;
}
