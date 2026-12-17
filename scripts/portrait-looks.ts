import type { CollarCut } from '../src/ui/portraits/kits';
import { TEAM_SEEDS } from '../src/engine/data/teams';
import { ORIGINS } from '../src/engine/data/origins';
import type { Role, PortraitProps } from '../src/ui/portraits/Portrait';
import type { Garment } from '../src/ui/portraits/staff';
import {
  irises,
  hairColors,
  tones,
  type Cut,
  faceWidth,
  features,
  portraitPick,
  piercingFor,
  eyeSpacing,
  greyed,
  greyStage,
  leanJaw,
  keepsScar,
} from '../src/ui/portraits/face';
import { expressionFor, type Mouth } from '../src/ui/portraits/look';
import { schoolColors } from '../src/ui/portraits/schools';
import { kitFor } from '../src/ui/color';
import { dressedIn } from '../src/ui/uniform';
import { UNIFORMS } from '../src/engine/data/uniforms';
import { ownGear } from '../src/ui/playerGear';
import type { Position } from '../src/engine/types';
import favorites from '../docs/portrait-review/v27/favorites.json';
import revisited from '../docs/portrait-review/v27/revisited.json';
import C1 from '../docs/portrait-review/C1.json';
import C2 from '../docs/portrait-review/C2.json';
import R402443 from '../docs/portrait-review/R402443.json';
import R241839 from '../docs/portrait-review/R241839.json';
import R186587 from '../docs/portrait-review/R186587.json';
import R941422 from '../docs/portrait-review/R941422.json';
import R746353 from '../docs/portrait-review/R746353.json';
import R889656 from '../docs/portrait-review/R889656.json';
import R873131 from '../docs/portrait-review/R873131.json';
import R124461 from '../docs/portrait-review/R124461.json';
import R202660 from '../docs/portrait-review/R202660.json';
import R110942 from '../docs/portrait-review/R110942.json';
import R861704 from '../docs/portrait-review/R861704.json';
import R309074 from '../docs/portrait-review/R309074.json';
import R090263 from '../docs/portrait-review/R090263.json';
import R201305 from '../docs/portrait-review/R201305.json';
import R767902 from '../docs/portrait-review/R767902.json';
import R197467 from '../docs/portrait-review/R197467.json';
import R146987 from '../docs/portrait-review/R146987.json';
import R060495 from '../docs/portrait-review/R060495.json';
import R367913 from '../docs/portrait-review/R367913.json';

export const names: Record<Role, string> = {
  pro: 'Player',
  coach: 'Coach',
  strength: 'Strength coach',
  scout: 'Scout',
  medic: 'Medic',
  gm: 'GM',
  college: 'College',
  combine: 'Combine',
  draft: 'Draft day',
};
export const staffs: Role[] = ['scout', 'medic', 'gm'];
export const allRoles: Role[] = ['pro', 'coach', 'strength', ...staffs];
export const stages: Role[] = ['college', 'combine', 'draft', 'pro'];
export const schools = ORIGINS.filter((o) => o.kind === 'college')
  .map((o) => o.name)
  .sort();
export const clubs = TEAM_SEEDS.map((t) => t.city + ' ' + t.name);
export const shapes = ['Long', 'Oval', 'Tapered', 'Round', 'Square'];

// Append only: a saved look keeps its number (v40 added Easy).
export const mouths = ['Auto', 'Calm', 'Focused', 'Wry', 'Smile', 'Grin', 'Easy'];
export const hairNames: Record<Cut, string> = {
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
  sweep: 'Side-swept fringe',
  middle: 'Centre part',
  bob: 'Side-swept bob',
  bun: 'Bun',
  natural: 'Natural curls',
  ponytail: 'Ponytail',
  long: 'Long layers',
  pixie: 'Pixie',
  puff: 'High puff',
  lob: 'Long bob',
  fringe: 'Fringe',
  curtain: 'Curtain bangs',
  twa: 'Short natural',
};
export const characters = [
  'Unscouted',
  'Born Leader',
  'Hothead',
  'Quiet Pro',
  'Driven',
  'Clutch',
  'Fiery Competitor',
  'Coaster',
  'Diva',
  'Easygoing',
  'Even-Keeled',
  'Jittery',
  'Dirty Player',
  'Volatile',
  'Mercenary',
  'Consummate Pro',
  'Locker-Room Lawyer',
  'Disciplinarian',
  'True Believer',
  'Player’s Coach',
  'Hired Gun',
  'Steady Hand',
  'Ring Chaser',
  'Climber',
  'Chameleon',
  'Company Man',
  'Loyal Lieutenant',
  'Lifer',
];
// The reads a player can carry (personality.ts) and a coach's (coachTraits.ts).
// A scout, a medic or a GM carries none, so his expression is his own roll.
export const playerReads = [
  'Locker-Room Lawyer',
  'Born Leader',
  'Dirty Player',
  'Volatile',
  'Diva',
  'Consummate Pro',
  'Clutch',
  'Jittery',
  'Mercenary',
  'Ring Chaser',
  'Company Man',
  'Hothead',
  'Driven',
  'Fiery Competitor',
  'Quiet Pro',
  'Coaster',
  'Easygoing',
  'Even-Keeled',
];
export const coachReads = [
  'Climber',
  'Lifer',
  'Loyal Lieutenant',
  'Hired Gun',
  'Chameleon',
  'True Believer',
  'Disciplinarian',
  'Player’s Coach',
  'Steady Hand',
];
/** The mouth a look is drawn with: its own pick, or the one its read rolls. A woman's focused mouth is drawn calm. */
export function drawnMouth(a: Pick<Look, 'id' | 'character' | 'mouth' | 'woman'>): Mouth {
  const m = a.mouth ? (mouths[a.mouth].toLowerCase() as Mouth) : expressionFor(a.id, a.character);
  return a.woman && m === 'focused' ? 'calm' : m;
}
export interface Look {
  id: string;
  club: string;
  role: Role;
  woman: boolean;
  age: number;
  weight: number;
  height: number;
  school: string;
  tone: number;
  hair: number;
  // 0 rolls greying from the age (greyStage); 1 to 4 pick none, salt and
  // pepper, grey or white.
  grey: number;
  cut: Cut;
  beard: number;
  // A moustache's look (full, trimmed, over stubble); older saves roll it.
  stache?: number;
  iris: number;
  eye: number;
  breadth: number;
  browHeight: number;
  bridge: number;
  volume: number;
  // Index into eyeTilts: Down, Level, Slight up, Up, Cat.
  tilt: number;
  nose: number;
  lips: number;
  shape: number;
  cheek: number;
  chin: number;
  jaw: number;
  spacing: number;
  brow: number;
  detail: number;
  // Eye black's style (TAPES), earrings (EARRINGS), a nose or brow piercing
  // (PIERCINGS) and their metal (METALS); a look saved before v34 wears none.
  tape?: number;
  earring?: number;
  stud?: number;
  studSize?: number;
  piercing?: number;
  metal?: number;
  // 0 none, else a frame style (frameStyles); only staff wear them.
  specs: number;
  frame: number;
  number: number;
  away: boolean;
  /** A special set from the club's own designs (the game's data); unset, the home or away kit. */
  uniform?: 'rush' | 'blackout' | 'classic';
  base: number;
  captain: number;
  sleeve: number;
  side: number;
  color: number;
  character: string;
  mouth: number;
  headset: boolean;
  /** A staff member's top; unset, his own pick from his job's wardrobe. */
  garment?: Garment;
  /** A GM's cloth, tie, necklace, lapel pin and pocket square (`Tailoring`); unset, the person's own. */
  cloth?: number;
  tie?: number;
  necklace?: number;
  pin?: boolean;
  pocket?: number;
  collar?: CollarCut;
}
// The v17 inputs stay fixed when New face probabilities change.
export const proportions = { breadth: 1, browHeight: 1, bridge: 1, volume: 1 };
export const reviewCases = [R889656, R873131, R124461, R202660, R110942].map((a) => ({
  ...proportions,
  ...a,
})) as Look[];

// Six v19 New England rolls. Keep these exact selections for comparisons.
export const fitCases = [R861704, R309074, R090263, R201305, R767902, R197467] as Look[];

// Reproduce the tapered chin and the two wide profiles from v20.
export const contourCases = [R146987, R060495, R367913] as Look[];

// Recreated from the two close-ups. Neither crop included a generated ID.
export const collarCases = [C1, C2] as Look[];

// Freeze the five v25 player rolls for side-by-side facial and jersey review.
// Freeze inputs so later generator changes cannot alter the v27 comparisons.
export const strongCases = favorites as Look[];
export const revisitCases = revisited as Look[];
export const eyeCases = [R402443, R241839, R186587, R941422, R746353] as Look[];

const base: Look = {
  ...proportions,
  id: 'R465553',
  club: 'NE',
  role: 'pro',
  woman: false,
  age: 29,
  weight: 235,
  height: 74,
  school: 'Michigan',
  tone: 3,
  hair: 0,
  grey: 0,
  cut: 'crop',
  beard: 0,
  iris: 0,
  eye: 1,
  tilt: 2,
  nose: 1,
  lips: 1,
  shape: 0,
  cheek: 1,
  chin: 0,
  jaw: 1,
  spacing: 0,
  brow: 3,
  detail: 0,
  specs: 0,
  frame: 0,
  number: 87,
  away: false,
  base: 1,
  captain: 0,
  sleeve: 1,
  side: 0,
  color: 0,
  character: 'Unscouted',
  mouth: 1,
  headset: true,
};
// The samples keep the tops they were drawn to: a coach's jacket, a scout's
// polo, a medic's scrubs (generated staff pick from a wardrobe).
const tops = { coach: 'jacket', scout: 'polo', medic: 'scrubs' } as const;
const sample = (id: string, club: string, changes: Partial<Look>): Look => {
  const look: Look = { ...base, id, club, base: 0, sleeve: 0, spacing: 1, chin: 1, brow: 0, ...changes };
  return look.role in tops ? { ...look, garment: tops[look.role as keyof typeof tops] } : look;
};
const staff = (id: string, club: string, changes: Partial<Look>) =>
  sample(id, club, { woman: true, role: 'scout', tone: 2, shape: 1, hair: 2, age: 41, weight: 190, ...changes });
export const references: Look[] = [
  base,
  staff('R709314', 'MIA', { role: 'medic', age: 28, cut: 'bob', cheek: 2, chin: 2, mouth: 3 }),
  sample('S3', 'SF', {
    role: 'coach',
    tone: 6,
    nose: 2,
    age: 62,
    grey: 3,
    cut: 'receding',
    eye: 0,
    iris: 2,
    beard: 4,
    // The original's full grey moustache, whatever face was on screen before.
    stache: 0,
    brow: 1,
    spacing: 0,
    cheek: 0,
    mouth: 2,
  }),
  staff('R894404', 'DEN', { cut: 'bun', tone: 1, shape: 2, cheek: 2, brow: 1 }),
  staff('R852162', 'BUF', { cut: 'natural', age: 34, shape: 3, hair: 5, chin: 0, spacing: 2 }),
  staff('R609748', 'BUF', { cut: 'natural', tone: 1, hair: 5, brow: 1, spacing: 2 }),
  sample('R802396', 'MIA', {
    number: 6,
    height: 70,
    age: 25,
    cut: 'part',
    nose: 2,
    hair: 2,
    tone: 0,
    iris: 3,
    // The original editor's screenshot has this face on Natural cheeks.
    cheek: 1,
    sleeve: 2,
    side: 1,
    color: 2,
    mouth: 2,
  }),
  sample('R068061', 'CLE', {
    number: 81,
    age: 26,
    cut: 'locs',
    eye: 0,
    mouth: 2,
    beard: 2,
    jaw: 2,
    brow: 3,
    cheek: 0,
    sleeve: 2,
    side: 1,
  }),
  sample('R846544', 'IND', {
    number: 53,
    age: 31,
    height: 81,
    weight: 241,
    cut: 'curls',
    nose: 0,
    eye: 2,
    beard: 6,
    brow: 2,
    detail: 3,
    cheek: 0,
  }),
  sample('R015816', 'BUF', {
    number: 25,
    shape: 3,
    cheek: 2,
    cut: 'waves',
    nose: 0,
    tone: 0,
    hair: 2,
    beard: 2,
    detail: 1,
    sleeve: 2,
  }),
  sample('R554561', 'BUF', { number: 17, height: 81, weight: 273, cut: 'fade', tone: 2, eye: 0, beard: 1, jaw: 2 }),
  sample('#1265', 'IND', { number: 53, cut: 'braids', tone: 4, chin: 0, sleeve: 2, color: 1 }),
  sample('#925', 'NYK', { number: 83, cut: 'flat', hair: 1, jaw: 2, sleeve: 1, color: 1 }),
];
// Give the seven starts different bone structures as well as cuts and kits.
// S3 remains the direct comparison with the original sideline portrait.
export const samples: Look[] = [
  sample('S1', 'BUF', {
    number: 17,
    age: 26,
    height: 77,
    weight: 248,
    tone: 3,
    cut: 'locs',
    beard: 2,
    shape: 0,
    jaw: 2,
    cheek: 0,
    brow: 3,
    eye: 0,
    tilt: 1,
    nose: 1,
    bridge: 1,
    volume: 2,
    mouth: 2,
  }),
  sample('S2', 'MIA', {
    number: 84,
    age: 30,
    height: 75,
    weight: 292,
    cut: 'waves',
    tone: 0,
    hair: 2,
    beard: 5,
    iris: 4,
    shape: 3,
    cheek: 2,
    eye: 3,
    spacing: 1,
    brow: 0,
    browHeight: 1,
    nose: 0,
    bridge: 2,
    lips: 1,
    mouth: 4,
    detail: 1,
  }),
  references[2],
  staff('S4', 'BUF', {
    age: 38,
    height: 69,
    weight: 176,
    cut: 'natural',
    tone: 1,
    hair: 5,
    shape: 3,
    cheek: 1,
    chin: 0,
    spacing: 2,
    brow: 1,
    eye: 1,
    iris: 5,
    tilt: 2,
    nose: 1,
    bridge: 1,
    mouth: 4,
  }),
  staff('S5', 'MIA', {
    role: 'medic',
    age: 28,
    height: 71,
    weight: 165,
    cut: 'bob',
    tone: 2,
    shape: 1,
    cheek: 2,
    chin: 2,
    breadth: 0,
    eye: 1,
    brow: 0,
    browHeight: 2,
    bridge: 1,
    tilt: 1,
    mouth: 3,
    volume: 2,
  }),
  sample('S6', 'SF', {
    role: 'gm',
    age: 56,
    height: 73,
    weight: 226,
    tone: 4,
    cut: 'taper',
    hair: 0,
    grey: 2,
    beard: 1,
    shape: 4,
    chin: 1,
    jaw: 2,
    eye: 3,
    spacing: 0,
    brow: 4,
    browHeight: 0,
    nose: 2,
    bridge: 0,
    specs: 3,
    frame: 2,
    mouth: 1,
  }),
  sample('S7', 'IND', {
    number: 53,
    age: 24,
    height: 79,
    weight: 215,
    tone: 3,
    cut: 'curls',
    beard: 6,
    shape: 1,
    cheek: 0,
    chin: 1,
    jaw: 0,
    eye: 1,
    brow: 2,
    tilt: 1,
    nose: 0,
    bridge: 0,
    lips: 1,
    mouth: 4,
    detail: 3,
  }),
];
// A generated player dresses the way the game dresses him: the gear on his arms
// at the game's rates for a position on a 53-man roster (`playerGear.ts`), so
// linemen rarely wear sleeves and receivers often do. Only what shows above the
// elbow is drawn: a sleeve that covers the upper arm or an undershirt's cuff.
const ROSTER: [Position, number][] = [
  ['QB', 3],
  ['RB', 4],
  ['WR', 6],
  ['TE', 3],
  ['OL', 9],
  ['DT', 5],
  ['EDGE', 5],
  ['LB', 6],
  ['CB', 6],
  ['S', 4],
  ['K', 1],
  ['P', 1],
];
const SPOTS = ROSTER.flatMap(([position, n]) => Array.from({ length: n }, () => position));
const GEAR_COLORS = ['white', 'black', 'primary', 'secondary'] as const;
export function armsFor(id: string): Pick<Look, 'sleeve' | 'side' | 'color'> {
  const gear = ownGear({
    id: Number(id.replace(/\D/g, '')) || 0,
    position: SPOTS[portraitPick(id, 'spot', SPOTS.length)],
  });
  const s = gear.sleeve;
  if (s && ['full', 'half', 'threeQuarter', 'padded'].includes(s.length))
    return { sleeve: 2, side: ['both', 'right', 'left'].indexOf(s.side), color: GEAR_COLORS.indexOf(s.color) };
  if (gear.undershirt) return { sleeve: 1, side: 0, color: GEAR_COLORS.indexOf(gear.undershirt) };
  return { sleeve: 0, side: 0, color: 0 };
}

/** A generated player's own number, collar layer and arms; the set stays the one the editor shows. */
export const kitted = (a: Look, id: string): Look =>
  stages.includes(a.role)
    ? { ...a, ...armsFor(id), number: 1 + portraitPick(id, 'number', 98), base: portraitPick(id, 'base', 4) }
    : a;

export function roll(
  a: Look,
  keepBuild = false,
  id = 'R' + String(Math.floor(Math.random() * 1000000)).padStart(6, '0'),
): Look {
  const player = stages.includes(a.role);
  const height = keepBuild
    ? a.height
    : (player ? 68 : a.woman ? 65 : 67) + portraitPick(id, 'stature', 7) + portraitPick(id, 'reach', player ? 8 : 6);
  const build = player ? [184, 205, 224, 247, 270, 305, 325] : a.woman ? [166, 184, 203] : [181, 214, 251, 278];
  const weight = keepBuild
    ? a.weight
    : Math.min(
        360,
        Math.max(
          160,
          build[portraitPick(id, 'build', build.length)] + (height - 74) * 3 + portraitPick(id, 'mass', 17) - 8,
        ),
      );
  const f = features(
    id,
    a.age,
    weight,
    a.woman,
    staffs.includes(a.role) || a.role === 'coach' || a.role === 'strength',
  );
  return {
    ...a,
    garment: undefined,
    cloth: undefined,
    tie: undefined,
    necklace: undefined,
    pin: undefined,
    pocket: undefined,
    id,
    height,
    weight,
    eye: f.eye,
    breadth: f.breadth,
    browHeight: f.browHeight,
    bridge: f.bridge,
    volume: f.volume,
    tilt: f.tilt,
    nose: f.nose,
    lips: f.lips,
    cut: f.cut,
    hair: f.hairIndex,
    tone: tones.findIndex((t) => t[0] === f.skin),
    beard: f.beard,
    stache: f.stache,
    iris: irises.indexOf(f.iris),
    shape: f.shape,
    cheek: f.cheek + 1,
    chin: f.chin + 1,
    jaw: f.jaw < 19 ? 0 : f.jaw < 22 ? 1 : 2,
    spacing: eyeSpacing.indexOf(f.spacing),
    brow: f.brow,
    // Eye black and nose strips are for players in uniform, glasses for staff.
    detail:
      f.detail <= 5 &&
      (a.role === 'pro' || a.role === 'college' || f.detail < 2 || f.detail > 3) &&
      (f.detail !== 4 || keepsScar(id, a.role))
        ? f.detail
        : 0,
    specs: staffs.includes(a.role) || a.role === 'coach' || a.role === 'strength' ? f.glasses : 0,
    frame: f.frame,
    tape: f.tape,
    earring: f.earring,
    stud: f.stud,
    studSize: f.studSize,
    piercing: f.piercing,
    metal: f.metal,
    mouth: 0,
  };
}
// The Michigan #17 used to compare the jersey and compression shirt.
export const collarExample: Look = {
  ...roll({ ...samples[0], role: 'college' }, false, 'R247212'),
  earring: 2,
  stud: 2,
  studSize: 1,
  metal: 2,
};

export function art(a: Look, role: Role, size: number): PortraitProps {
  const club = TEAM_SEEDS.find((t) => t.abbrev === a.club) ?? TEAM_SEEDS[0];
  const [primary, secondary] = club.colors;
  const colors = (role !== 'pro' && stages.includes(role) && schoolColors(a.school)) || { primary, secondary };
  // A pro wears his club's real uniform: its kit, sleeve stripes and number font, as the game dresses it.
  const dressed =
    role === 'pro'
      ? dressedIn({ ...club, uniforms: UNIFORMS[club.abbrev] }, a.uniform ?? (a.away ? 'away' : 'home'))
      : undefined;
  const kit = dressed?.kit ?? kitFor(colors);
  const gearColor = (['white', 'black', 'primary', 'secondary'] as const)[a.color];
  const [skin, shadow, light] = tones[a.tone];
  const bulk = Math.max(-0.6, Math.min(1, (a.weight - 235) / 115));
  const hair = greyed(hairColors[a.hair], a.grey ? a.grey - 1 : greyStage(a.id, a.age));
  return {
    role,
    size,
    colors,
    kit,
    font: dressed?.font,
    sleeves: dressed?.sleeves,
    identity: a.id,
    woman: a.woman,
    age: a.age,
    weight: a.weight,
    height: a.height,
    character: a.character,
    mouth: a.mouth ? (mouths[a.mouth].toLowerCase() as Mouth) : undefined,
    number: a.number,
    headset: a.headset,
    garment: a.garment,
    tailoring: { cloth: a.cloth, tie: a.tie, necklace: a.necklace, pin: a.pin, pocket: a.pocket },
    collarCut: a.collar,
    captain: a.captain,
    base: [undefined, '#F8FAFC', '#101827', primary][a.base],
    gear:
      a.sleeve === 1
        ? { undershirt: gearColor }
        : a.sleeve === 2
          ? { sleeve: { length: 'full', color: gearColor, side: (['both', 'right', 'left'] as const)[a.side] } }
          : {},
    face: {
      eye: a.eye,
      breadth: a.breadth,
      browHeight: a.browHeight,
      bridge: a.bridge,
      volume: a.volume,
      tilt: a.tilt,
      nose: a.nose,
      lips: a.lips,
      skin,
      shadow,
      light,
      hair,
      hairIndex: a.hair,
      cut: a.cut,
      iris: irises[a.iris],
      beard: a.woman ? 0 : a.beard,
      stache: a.stache ?? 0,
      glasses: a.specs,
      frame: a.frame,
      detail: a.detail,
      tape: a.tape ?? 0,
      earring: a.earring ?? 0,
      stud: a.stud ?? 0,
      studSize: a.studSize ?? 0,
      piercing: piercingFor(a.piercing),
      metal: a.metal ?? 0,
      chin: a.chin - 1,
      cheek: a.cheek - 1,
      shape: a.shape,
      width: faceWidth(a.shape, a.breadth, bulk, a.woman),
      // A man's narrowest jaw under a broad skull read as a light bulb.
      jaw: (a.woman ? [16, 19, 21] : [18.2, 20, 22])[a.jaw] + leanJaw(bulk),
      spacing: eyeSpacing[a.spacing],
      brow: a.brow,
    },
  };
}
