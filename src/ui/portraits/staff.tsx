import { coat, dressFold } from './kits';
import { throat } from './office';
import { jacketShoulders, Whistle } from './sideline';
import { useId, type ReactNode } from 'react';
import { shade, tint, type TeamColors } from '../color';
import { ink, portraitPick, rim, type Face } from './face';
const mirror = 'translate(200 0) scale(-1 1)';
// The opening is measured to the lowest visible point of skin on each
// garment. Fit that point to the actual chin, independent of facial hair.
/** How much further under the chin a staff top sits than before v33.1. */
export const STAFF_NECK = 6;
/** How much higher a staff member's head sits in the frame than before v33.1. */
export const STAFF_RISE = 4;
const collars = {
  // The chin clears the collar's points by a short neck (the owner, v28).
  gm: { opening: 127.5, depth: 18.6 },
  // A shorter, fuller neck under scrubs, a polo and a jacket: a long one that
  // flared into the collar read as a pencil neck (the owner, v23).
  // `corner` is where the top's opening meets the neck, against `y`.
  // The originals show a short, straight neck above the collar's points; the
  // tops sit lower under the chin than they did (the owner, v33).
  medic: { y: 122, half: 29, opening: 148, depth: 20.5 + STAFF_NECK, corner: 1.5 },
  scout: { y: 121, half: 29, opening: 147, depth: 21.5 + STAFF_NECK, corner: -2.3 },
  coach: { y: 118, half: 33, opening: 146, depth: 22.5 + STAFF_NECK, corner: -4.1 },
};
type StaffRole = keyof typeof collars;
export function staffFit(role: StaffRole, f: Face, tall: number, chin: number) {
  const { opening, depth } = collars[role];
  const drop =
    depth + (f.woman ? 2 : 0) + (role === 'gm' ? tall * 1.1 - f.fullness * 1.6 : tall * 0.8 - f.fullness * 1.8);
  const offset = chin + drop - opening;
  // A straight neck carries its width from the jaw to the collar: about two
  // thirds of the face across, as in the originals. The flare used to add
  // the width at the base (the owner, v33).
  const neck =
    (role === 'gm' ? (f.woman ? 17.5 : 20.7) : f.woman ? 20.2 : 22.5) +
    (f.jaw - 20) * 0.22 +
    (role === 'gm' ? f.fullness * 2.8 - tall * 0.55 : f.fullness * 1.85 - tall * 0.4);
  // The shirt's collar stands open around the neck, not against it: closed in to
  // the neck, its points rose beside the jaw and the head sat down in the shirt
  // with no neck showing (the owner, v28). A woman's narrower neck opens further.
  const open = neck + (role === 'gm' ? (f.woman ? 4.5 : 2.5) : 0);
  return { offset, opening, neck, open };
}

const shirtShoulders = (c: number) =>
  `M${c} 122.9 Q62.58 132.9 32.58 142.9 Q20.32 147.74 18.06 161.29 L6.6 225 L193.4 225 L181.94 161.29 Q179.68 147.74 167.42 142.9 Q137.42 132.9 ${200 - c} 122.9`;

function suitNeck(x: number, open: number) {
  // The neck widens into the base of the open collar.
  const o = 100 - open - 2.5;
  return `M${x} 78 V100 Q${x} 106 ${o} 109 L${o} 114 L100 137 L${200 - o} 114 V109 Q${200 - x} 106 ${200 - x} 100 V78Z`;
}
function topNeck(role: Exclude<StaffRole, 'gm'>, w: number) {
  const { y, half, opening, corner } = collars[role];
  const x = 100 - w,
    left = 100 - half;
  // Turn into the trapezius in two short steps where the collar closes.
  const k = corner - 2.4;
  return `M${x} -36 V${k} L${x - 0.9} ${corner} Q${x - 1.6} ${corner + 2} ${left - 7} 9 L100 ${opening - y + 10}
    L${207 - left} 9 Q${201.6 - x} ${corner + 2} ${200.9 - x} ${corner} L${200 - x} ${k} V-36Z`;
}

export function StaffOutline({
  role,
  neck,
  open,
  coat: cut = coat,
  edge: own,
}: {
  role: StaffRole;
  neck: number;
  open: number;
  /** A GM's shoulders: the man's coat unless her outfit is cut to her. */
  coat?: string;
  /** The top's own edge beside the neck (`garmentEdge`): null for none, else the role's collar. */
  edge?: string | null;
}) {
  const x = 100 - neck;
  const n = x - 0.3;
  const edge =
    own !== undefined
      ? own
      : role === 'gm'
        ? dressFold(100 - open)
        : role === 'coach'
          ? `M${n} 113.9 L49.64 125.99 V130`
          : role === 'scout'
            ? `M${n} 118.71L61.61 130.65`
            : undefined;
  const shoulders = role === 'gm' ? cut : role === 'coach' ? jacketShoulders(n) : shirtShoulders(x - 0.8);
  return (
    <>
      {role === 'gm' ? (
        <path d={suitNeck(x, open)} />
      ) : (
        <path d={topNeck(role, neck)} transform={`translate(0 ${collars[role].y})`} />
      )}
      <path d={shoulders} strokeWidth={role === 'gm' ? 4 : 4.4} />
      {edge && (
        <>
          <path d={edge} />
          <path d={edge} transform={mirror} />
        </>
      )}
    </>
  );
}

// All planes of light and shade end at the same silhouette, including
// when the wearer has a narrow jaw or the collar is standing up.
function NeckArt({ d, face, y, children }: { d: string; face: Face; y?: number; children: ReactNode }) {
  const clip = useId();
  return (
    <g data-layer="staff-neck" transform={y ? `translate(0 ${y})` : undefined}>
      <path d={d} stroke={ink} strokeWidth="1.25" fill={face.skin} />
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>{children}</g>
    </g>
  );
}

// The shirt sits against the sides of the neck and curves into the knot.
// Its outer corners stay on the jacket even when the collar size changes.
function DressNeck({ face: f, neck, open }: { face: Face; neck: number; open: number }) {
  const x = 100 - neck;
  const d = suitNeck(x, open);
  return (
    <NeckArt d={d} face={f}>
      <path
        d={`M${x + 0.65} 90 L${x + 0.65} 101 Q89.5 116 112 127 L${202 - x} 115 L${199.35 - x} 100 V90Z`}
        fill={f.shadow}
      />
      <path d={`M${x + 0.4} 105 L${x - 0.75} 113 L${x + 6} 119 Z`} fill={f.light} />
    </NeckArt>
  );
}

export function StaffNeck({
  face: f,
  role,
  neck: w,
  open = w,
}: {
  face: Face;
  role: StaffRole;
  neck: number;
  open?: number;
}) {
  if (role === 'gm') return <DressNeck face={f} neck={w} open={open} />;
  const { y, opening, corner } = collars[role];
  const x = 100 - w;
  const d = topNeck(role, w);
  return (
    <NeckArt d={d} face={f} y={y}>
      <path
        fill={f.shadow}
        d={`M${x - 2} -30 V-13 L${x + 3.3} -9 L106 ${opening - y - 2} L${208 - x} ${corner + 4} V-32Z`}
      />
      <path fill={f.light} d={`M${x} -10 Q${x + 0.9} -1 ${x + 8} ${corner + 10} L${x - 4} ${corner + 6}Z`} />
      <path fill={ink} opacity=".12" d={`M${201 - x} -11L${203 - x} ${corner + 4} L111 11Z`} />
    </NeckArt>
  );
}

// Like the game's staff (`staffLook.ts`), each person wears his own pick from
// his job's wardrobe, so one scout isn't every scout (the owner, v32). Each
// garment keeps the collar it was fitted with. A GM dresses for the office:
// not every one in a suit and tie, and a woman in clothes cut for her, not a
// man's suit made smaller (the owner, v36). Coaches, scouts and medics wear
// what the game dresses them in: a hoodie or the strength coach's tee on the
// sideline, a blazer on a scout, a lab coat on a doctor (the owner, v37).
export type Garment =
  | 'polo'
  | 'scrubs'
  | 'jacket'
  | 'suit'
  | 'opencollar'
  | 'pantsuit'
  | 'blazerdress'
  | 'dress'
  | 'hoodie'
  | 'tee'
  | 'labcoat';
export type StaffJob = 'coach' | 'strength' | 'scout' | 'medic' | 'gm';
// As the game dresses them (`staffLook.ts`): a coach runs the game in a headset; the
// strength coach runs warm-ups and the weight room in a tee and a whistle (the owner, v38).
const WARDROBE: Record<'coach' | 'strength' | 'medic', Garment[]> = {
  coach: ['jacket', 'jacket', 'hoodie', 'polo'],
  strength: ['tee', 'tee', 'hoodie', 'jacket'],
  medic: ['scrubs', 'scrubs', 'labcoat', 'polo', 'jacket'],
};
// A scout's blazer is the GM's: the open collar on a man, the fitted suit on a woman.
const SCOUT: Record<'man' | 'woman', Garment[]> = {
  man: ['polo', 'polo', 'jacket', 'opencollar'],
  woman: ['polo', 'polo', 'jacket', 'pantsuit'],
};
const OFFICE: Record<'man' | 'woman', Garment[]> = {
  man: ['suit', 'suit', 'opencollar', 'jacket'],
  woman: ['pantsuit', 'pantsuit', 'blazerdress', 'dress', 'jacket'],
};
export const garmentFit = {
  polo: 'scout',
  scrubs: 'medic',
  jacket: 'coach',
  suit: 'gm',
  opencollar: 'gm',
  pantsuit: 'gm',
  blazerdress: 'gm',
  dress: 'gm',
  hoodie: 'scout',
  tee: 'scout',
  labcoat: 'medic',
} as const;
/** The tops a job's wardrobe holds; a GM's and a scout's depend on the wearer. */
export const wardrobeFor = (role: StaffJob, woman = false): Garment[] =>
  role === 'gm' ? OFFICE[woman ? 'woman' : 'man'] : role === 'scout' ? SCOUT[woman ? 'woman' : 'man'] : WARDROBE[role];
/** What he wears: `worn` if his wardrobe has it (a top kept on a saved look), else his own pick. */
export function staffGarment(role: StaffJob, identity: string, worn?: Garment, woman = false): Garment {
  const wardrobe = wardrobeFor(role, woman);
  return worn && wardrobe.includes(worn) ? worn : wardrobe[portraitPick(identity, 'wardrobe', wardrobe.length)];
}
export type StaffGear = 'none' | 'lanyard' | 'stethoscope' | 'whistle';
/**
 * What hangs around the neck, as the game has it (`staffLook.ts`): a scout's
 * credential, a medic's stethoscope (a credential on a polo), the strength
 * coach's whistle. A coach wears his headset instead. A rule, not a roll, and
 * one thing at most.
 */
export function staffGear(role: StaffJob, garment: Garment): StaffGear {
  if (role === 'scout') return 'lanyard';
  if (role === 'medic') return garment === 'polo' ? 'lanyard' : 'stethoscope';
  if (role === 'strength') return 'whistle';
  return 'none';
}

// Every top opens at the neck (`neck`, the x of its left side): the neck runs
// straight down into the collar, as in the originals. Opened wider than the
// neck, the neck flared out to fill the gap, a tree trunk (the owner, v33).
export function StaffTop({
  garment,
  colors,
  neck,
  under,
}: {
  garment: 'polo' | 'scrubs';
  colors: TeamColors;
  neck: number;
  /** What hangs around the neck on a polo: it runs under the collar's flaps. */
  under?: ReactNode;
}) {
  return garment === 'scrubs' ? <Scrubs neck={neck} /> : <Polo colors={colors} neck={neck} under={under} />;
}

function Shirt({
  color,
  trim,
  neck,
  collar,
  body,
}: {
  color: string;
  trim: string;
  neck: number;
  collar?: boolean;
  /** The garment's own silhouette, in place of the shirt's shoulders and opening. */
  body?: string;
}) {
  const c = neck - 0.8;
  // Only the outer shoulder gets a cream keyline. The rest of the opening
  // is hidden under the folded collar or the scrub binding.
  const v = collar ? `Q${199 - c} 144 100 152 Q${c + 1} 144 ${c} 122.9Z` : 'L100 156Z';
  const shoulder = shirtShoulders(c);
  return (
    <>
      <path d={body ?? shoulder + v} stroke={ink} fill={color} strokeWidth="1.65" />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            fill={shade(color, 0.31)}
            d="M21.94 160.32L29.68 152.26L43.23 165.81L34.84 153.87L46.13 165.81L46.13 173.87L52.26 166.45L58.06 182.9L50.65 175.81L54.19 191.29L30.97 177.42L35.16 164.84L24.19 161.29Z"
          />
          <path
            fill={ink}
            opacity=".28"
            d="M29.35 152.58L38.71 163.55L43.55 179.03L38.06 168.39L39.03 174.52Z M57.42 155.48L68.06 133.87L82.9 140L95.81 167.74L84.84 158.06L87.1 163.87L75.48 151.94L69.03 154.52Z"
          />
          <path
            fill={tint(color, 0.32)}
            d="M21.29 156.45Q25.16 149.03 34.84 145.81L45.16 143.23L40.32 146.77L50.65 144.84L39.03 149.68L30.65 148.39Z M41.94 150.32L59.68 143.23L55.48 147.1L62.58 149.68L50.97 147.74L66.13 157.1L60 156.13L65.81 163.23L46.45 152.9L50.65 152.58Z"
          />
          <path d="M38.06 144.84Q50.65 154.19 50.97 188.06" stroke={ink} strokeWidth="1.1" fill="none" opacity=".68" />
          <path d="M39.68 145.81Q46.77 150.65 50 163.87" stroke={tint(color, 0.82)} strokeWidth=".94" fill="none" />
          <path d="M33.87 145.16Q50.65 139.68 66.13 130.65" stroke={trim} strokeWidth="2.3" fill="none" />
        </g>
      ))}
    </>
  );
}

function Polo({ colors, neck, under }: { colors: TeamColors; neck: number; under?: ReactNode }) {
  const { primary, secondary } = colors;
  // The flap's point sits at the neck and its inner edge runs down beside it.
  const n = neck - 0.3;
  return (
    <>
      <Shirt color={primary} trim={secondary} neck={neck} collar />
      <path
        d="M95.16 147.1L104.19 147.1L104.52 189.68L95.48 189.68Z"
        fill={shade(primary, 0.23)}
        stroke={ink}
        strokeWidth="1"
      />
      <path d="M95.81 160.97L96.77 163.23L96.77 188.06" fill="none" stroke={secondary} />
      {[168.5, 181].map((y) => (
        <circle key={y} cx="100" cy={y} r="1.53" fill={rim} stroke={ink} strokeWidth=".82" />
      ))}
      {under}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            d={`M${n} 118.71 L61.61 130.65 L57.42 152.58 L73.55 142.58 L98.06 158.2 L100 147 Q${n + 1.5} 138 ${n} 118.71Z`}
            stroke={ink}
            strokeWidth="1.6"
            fill={primary}
          />
          <path
            d={`M${n - 1.3} 122.26L63.87 131.94L60.97 146.45L73.87 137.74L${n - 3.4} 130.97Z`}
            fill={tint(primary, 0.34)}
          />
          <path d="M73.23 136.13L93.87 151.94L86.77 147.74L77.74 143.87Z" fill={shade(primary, 0.33)} />
          <path d="M59.03 149.35L73.55 140.97L96.1 155.3" fill="none" stroke={secondary} strokeWidth="1.9" />
          <path
            d="M60 146.13L72.9 138.71M75.16 139.03L96.15 152.95"
            fill="none"
            stroke={tint(secondary, 0.35)}
            strokeWidth=".6"
          />
          <path
            d={`M${n - 1.6} 122 Q${n} 140 97.7 147.8`}
            stroke={tint(primary, 0.5)}
            strokeWidth=".58"
            opacity=".58"
            fill="none"
          />
        </g>
      ))}
    </>
  );
}
function Scrubs({ neck }: { neck: number }) {
  // The V's top corners move in to the neck; its point stays.
  const n = neck - 0.3;
  const binding = `M${n} 123.54L100 149.73L${200 - n} 123.54L${206 - n} 130.3L100 165.3L${n - 6} 130.3Z`;
  return (
    <>
      <Shirt color="#68B6B5" trim="#B3D8D5" neck={neck} />
      <path d={binding} transform="translate(.3 2.1)" fill="#397D81" />
      <path d={binding} fill="#418F92" stroke={ink} strokeWidth="1.15" />
      <path
        d={`M${200 - n} 123.54L${206 - n} 130.3L100 165.3L93.55 157.2Z`}
        fill="#306F77"
        stroke={ink}
        strokeWidth=".95"
      />
      <path
        fill="#99D4CF"
        d={`M${n - 1.6} 125.2L94 146.5L${n - 4} 128.45Z M96.5 157.7L${201.65 - n} 125.5L${198 - n} 132L${198.5 - n} 130Z`}
      />
      <path d={`M${n - 4} 130L100 163L${204 - n} 130`} fill="none" stroke="#B4E4DE" strokeWidth=".48" opacity=".5" />
      <path
        d="M118.76 166.37L147.43 166.37L147.43 191.5L118.76 191.5Z"
        fill="#54A5A5"
        stroke="#236978"
        strokeWidth=".85"
      />
      <path d="M118.05 164.96L148.14 164.96L148.14 169.2L118.05 169.2Z" fill="#277379" />
      <path
        d="M124.07 155.4L126.55 155.4L126.55 164.6L124.07 164.6Z M129.38 158.23L131.86 158.23L131.86 164.6L129.38 164.6Z"
        fill={rim}
        stroke={ink}
        strokeWidth=".8"
      />
    </>
  );
}

// What hangs around the neck (v37). On a polo the cord runs under the collar's
// flaps and on scrubs the stethoscope lies on the binding, as they always have.
// Over any other top a stethoscope or a whistle comes from behind the neck at
// `nape`, where the top's collar meets the neck: `BehindNeck` hides it where it
// would cross the neck. A credential's cord is tucked under the collar (`TUCKED`).
const NAPE: Partial<Record<Garment, number>> = {
  jacket: 113.9,
  tee: 117.4,
  hoodie: 109,
  labcoat: 119.5,
};
function BehindNeck({ neck, nape, children }: { neck: number; nape: number; children: ReactNode }) {
  const clip = useId();
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path clipRule="evenodd" d={`M-60 -100H260V320H-60Z M${neck - 0.6} -100V${nape}H${200.6 - neck}V-100Z`} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>{children}</g>
    </>
  );
}
// A blazer sits lower in the frame: at the cord's full drop its badge hung under
// the ring and the bare cord read as a stethoscope (the owner, v38). On a blouse
// it hangs higher still, so both cords reach it between the lapels (v40).
const BADGE_LIFT: Partial<Record<Garment, number>> = { opencollar: 20, pantsuit: 43.55, jacket: 6 };
// Draped from behind the neck, a credential's cord stood off the neck or cut
// into it (the owner, v39). On a quarter zip and a blazer it starts under the
// collar, as on a polo, and comes out on the front: from the stand collar's
// lower edge, or from the shirt's collar onto the shirt between the lapels (v40).
// Each starts well inside the piece that covers it, at any neck width.
const TUCKED = {
  jacket: (neck: number, _: number, end: number) => `M${neck - 4.3} 123.5 Q${neck + 2.7} 165 92.58 ${end}`,
  opencollar: (_: number, __: number, end: number) => `M80 128 C83 140 89 150 92.58 ${end}`,
  // The blouse's collar runs down the V from the throat.
  pantsuit: (_: number, open: number, end: number) =>
    `M${throat(open) + 0.3 * (100 - throat(open))} 121.5 C84 130 90 138 92.58 ${end}`,
} as const;
const tucksCord = (garment: Garment): garment is keyof typeof TUCKED => garment in TUCKED;
const POLO_CORD = 'M64.52 143.23 Q77.1 169.68 92.58 193.55';
/** A credential's cord, both sides: `d` is the left one. */
function Cord({ d, colors }: { d: string; colors: TeamColors }) {
  return (
    <g data-trim="lanyard">
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path d={d} stroke={ink} strokeWidth="6.4" fill="none" />
          <path d={d} stroke={colors.secondary} strokeWidth="4.4" fill="none" />
          <path d={d} stroke={rim} opacity=".68" strokeWidth=".52" fill="none" />
        </g>
      ))}
    </g>
  );
}
/** The clips at the cords' ends and the badge they hold, `lift` above the polo's. */
function Badge({ colors, lift = 0 }: { colors: TeamColors; lift?: number }) {
  const up = lift ? `translate(0 ${-lift})` : undefined;
  return (
    <g data-trim="badge">
      {[0, 1].map((side) => (
        <path
          key={side}
          transform={side ? [mirror, up].join(' ') : up}
          d="M85.16 185.81L90 183.23L95.48 192.9L89.03 192.9Z"
          fill="#B3C8D8"
          stroke={ink}
          strokeWidth=".84"
        />
      ))}
      <g transform={up}>
        <path d="M81.29 192.1L118.71 192.1L118.71 222L81.29 222Z" fill="#EEECE4" stroke={ink} strokeWidth="1.6" />
        <path d="M83.23 194.3L116.77 194.3L116.77 209L83.23 209Z" fill={colors.primary} />
        <path d="M92 196H108V201H92Z" fill={colors.secondary} />
        <path d="M95 190.5H105V194H95Z" stroke={ink} fill="#B3C8D8" strokeWidth=".7" />
      </g>
    </g>
  );
}
/** A credential on a cord: the polo's, run under its flaps. */
function Lanyard({ colors }: { colors: TeamColors }) {
  return (
    <>
      <Cord d={POLO_CORD} colors={colors} />
      <Badge colors={colors} />
    </>
  );
}
/** A stethoscope: on the scrubs' binding, or draped from behind the neck at `nape`. */
export function Stethoscope({ neck, nape }: { neck: number; nape?: number }) {
  const n = neck - 0.3;
  if (nape === undefined) {
    const hose = `M${n - 3.7} 128.7 C49.38 137.35 42.3 172.04 61.42 180.18 Q72.6 184.7 73.4 200T85 221 M${203.7 - n} 128.7 C143.89 137.35 152.39 155.75 137.17 168.85`;
    return (
      <g data-trim="stethoscope">
        <path d={hose} fill="none" stroke={ink} strokeWidth="4.2" />
        <path d={hose} fill="none" stroke="#294659" strokeWidth="2.5" />
        <path
          d="M62.48 133.45Q47.61 147.96 52.21 163.54 M135.04 132.39Q150.62 152.92 137.52 165.66"
          fill="none"
          stroke="#98ADBE"
          strokeWidth=".65"
        />
        <path d="M53.98 170.27L59.29 167.43L60.35 169.91L55.4 172.74Z" fill="#BBC9D5" />
        <Chestpiece />
      </g>
    );
  }
  // Draped over a collar: it drops from behind the neck steeply enough to lie on the
  // collar, never over the background beside it; the highlight and the metal
  // fitting ride the tube itself.
  const left = `M${n + 3} ${nape - 4} C${n - 12} ${nape + 9} 42.3 172.04 61.42 180.18 Q72.6 184.7 73.4 200T85 221`;
  const right = `M${197 - n} ${nape - 4} C${212 - n} ${nape + 9} 152.39 155.75 137.17 168.85`;
  return (
    <g data-trim="stethoscope">
      {[left, right].map((d) => (
        <g key={d}>
          <path d={d} fill="none" stroke={ink} strokeWidth="4.2" />
          <path d={d} fill="none" stroke="#294659" strokeWidth="2.5" />
          <path
            d={d}
            pathLength={100}
            strokeDasharray={d === left ? '0 16 22 100' : '0 22 50 100'}
            transform="translate(-.55 -.45)"
            fill="none"
            stroke="#98ADBE"
            strokeWidth=".65"
          />
        </g>
      ))}
      <path d={left} pathLength={100} strokeDasharray="0 46 3 100" fill="none" stroke="#BBC9D5" strokeWidth="2.6" />
      <Chestpiece />
    </g>
  );
}
function Chestpiece() {
  return (
    <>
      <ellipse cx="132.55" cy="172.5" rx="7.8" ry="8.2" fill="#D0E2E7" stroke={ink} strokeWidth="1.65" />
      <ellipse cx="132.55" cy="172.5" rx="4.7" ry="4.95" fill="#E1EFF1" stroke="#267986" strokeWidth="1.44" />
    </>
  );
}
/**
 * The gear a top wears, drawn in the body frame: `under` goes under the top's
 * collar (a polo's credential, a tucked cord), `over` on top of the top.
 */
export function StaffGearArt({
  gear,
  garment,
  colors,
  neck,
  open,
  layer,
}: {
  gear: StaffGear;
  garment: Garment;
  colors: TeamColors;
  neck: number;
  /** The collar's opening (`staffFit`), where a blouse starts at the throat. */
  open: number;
  layer: 'under' | 'over';
}) {
  if (gear === 'none') return null;
  if (gear === 'lanyard') {
    if (garment === 'polo') return layer === 'under' ? <Lanyard colors={colors} /> : null;
    if (tucksCord(garment)) {
      const lift = BADGE_LIFT[garment] ?? 0;
      return layer === 'under' ? (
        <Cord d={TUCKED[garment](neck, open, 193.55 - lift)} colors={colors} />
      ) : (
        <Badge colors={colors} lift={lift} />
      );
    }
  }
  if (layer === 'under') return null;
  const nape = NAPE[garment];
  const art =
    gear === 'stethoscope' ? (
      <Stethoscope neck={neck} nape={nape} />
    ) : gear === 'whistle' ? (
      <Whistle colors={colors} neck={neck} nape={nape ?? 114} />
    ) : (
      <Lanyard colors={colors} />
    );
  return nape === undefined ? (
    art
  ) : (
    <BehindNeck neck={neck} nape={nape}>
      {art}
    </BehindNeck>
  );
}

// A crew neck: from the side of the neck over the trapezius to the shirt's
// shoulder, so the neck's turn into the shoulders sits under the fabric (v37:
// the hoodie and the strength coach's tee). `n` is the neck's side.
const crewSide = (n: number) => `M${n} 117.4 Q64 129.1 52 134.3`;
const crewBody = (n: number) =>
  `${crewSide(n)} Q45.48 138.6 32.58 142.9 Q20.32 147.74 18.06 161.29 L6.6 225 L193.4 225 L181.94 161.29 Q179.68 147.74 167.42 142.9 Q154.52 138.6 148 134.3 Q136 129.1 ${200 - n} 117.4 Q${199 - n} 131 100 133.5 Q${n + 1} 131 ${n} 117.4Z`;
// The hood lies bunched round the back of the neck and stands above the shoulders.
const hoodSide = (n: number) =>
  `M${n} 109 C${n - 11} 108.5 ${n - 21} 115 ${n - 21} 123.5 C${n - 21} 130 ${n - 15} 133.5 ${n - 8} 134`;
/** A top's own edge beside the neck for the keyline, where it isn't its fit's collar. */
export function garmentEdge(garment: Garment | undefined, neck: number): string | undefined {
  const n = 100 - neck - 0.3;
  return garment === 'tee' ? crewSide(n) : garment === 'hoodie' ? hoodSide(n) : undefined;
}
function ClubMark({ x, y, color, ground }: { x: number; y: number; color: string; ground: string }) {
  // A small club crest on the left chest.
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-5.2 -5.6H5.2V0.4Q5.2 4.6 0 6.8Q-5.2 4.6 -5.2 0.4Z" fill={color} stroke={ink} strokeWidth=".9" />
      <path d="M-2.6 -3.2H2.6V0.2Q2.6 2.6 0 3.9Q-2.6 2.6 -2.6 0.2Z" fill={ground} opacity=".85" />
    </g>
  );
}
/** The strength coach's tee: a crew neck in the club's first or second color. */
export function Tee({ colors, neck, second = false }: { colors: TeamColors; neck: number; second?: boolean }) {
  const color = second ? colors.secondary : colors.primary;
  const other = second ? colors.primary : colors.secondary;
  const n = neck - 0.3;
  return (
    <g data-part="tee">
      <Shirt color={color} trim={shade(color, 0.16)} neck={neck} body={crewBody(n)} />
      <path
        d={`M${n} 117.4 Q${n + 1} 131 100 133.5 Q${199 - n} 131 ${200 - n} 117.4 L${202.6 - n} 119.2 Q${201.4 - n} 134.6 100 137.2 Q${n - 1.4} 134.6 ${n - 2.6} 119.2Z`}
        fill={shade(color, 0.12)}
        stroke={ink}
        strokeWidth="1.25"
      />
      <path
        d={`M${n - 1.3} 118.6 Q${n - 0.2} 133 100 135.4 Q${200.2 - n} 133 ${201.3 - n} 118.6`}
        fill="none"
        stroke={tint(color, 0.3)}
        strokeWidth=".55"
        opacity=".7"
      />
      <ClubMark x={125} y={152} color={other} ground={color} />
    </g>
  );
}
/** A pullover hoodie in the club's color: the hood bunched round the neck, drawstrings, a crest. */
export function Hoodie({ colors, neck }: { colors: TeamColors; neck: number }) {
  const { primary, secondary } = colors;
  const n = neck - 0.3;
  return (
    <g data-part="hoodie">
      <Shirt color={primary} trim={shade(primary, 0.16)} neck={neck} body={crewBody(n)} />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            d={`${hoodSide(n)} Q${n + 8} 135.5 100 142.5 L100 137 Q${n + 6} 130.5 ${n} 119.5Z`}
            fill={primary}
            stroke={ink}
            strokeWidth="1.6"
          />
          <path
            d={`M${n} 119.5 Q${n + 6} 130.5 100 137 L100 139.6 Q${n + 4.6} 133 ${n - 1.4} 122.6Z`}
            fill={shade(primary, 0.34)}
          />
          <path
            d={`M${n - 4} 110.8 C${n - 12.5} 111.6 ${n - 18} 116.6 ${n - 18.6} 123`}
            fill="none"
            stroke={tint(primary, 0.32)}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d={`M${n - 8.5} 133.4 Q${n - 2.4} 128.6 ${n - 1.6} 123`}
            fill="none"
            stroke={shade(primary, 0.3)}
            strokeWidth=".9"
          />
          <path d="M93.2 138.6 Q91.8 149 92.4 158.4" fill="none" stroke={ink} strokeWidth="2.9" strokeLinecap="round" />
          <path
            d="M93.2 138.6 Q91.8 149 92.4 158.4"
            fill="none"
            stroke="#ECE7DC"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path d="M91.1 158.1H93.7L93.5 162.6H91.3Z" fill="#C9D3DC" stroke={ink} strokeWidth=".75" />
          <circle cx="93.2" cy="138.6" r="1.5" fill={shade(primary, 0.4)} stroke={ink} strokeWidth=".6" />
        </g>
      ))}
      <ClubMark x={126} y={156} color={secondary} ground={primary} />
    </g>
  );
}
/** A doctor's white coat open over scrubs: the scrubs' V and binding show between its lapels. */
export function LabCoat({ neck }: { neck: number }) {
  const n = neck - 0.3;
  const c = neck - 0.8;
  const white = '#F2F3EF';
  const front = `M${c} 122.9 Q62.58 132.9 32.58 142.9 Q20.32 147.74 18.06 161.29 L6.6 225 L86.6 225 L88.6 171 L${n + 1.5} 124Z`;
  const lapel = `M${n - 1.2} 117.6 L${n - 13} 127.2 L${n - 10.4} 131 L${n - 15.4} 136.6 L88.6 171 L${n + 1.5} 124Z`;
  return (
    <g data-part="labcoat">
      <Scrubs neck={neck} />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path d={front} fill={white} stroke={ink} strokeWidth="1.65" />
          <path
            d="M24 160 Q36 150 47 147 L44 152 Q33 156 26 166Z M30 190 Q40 176 52 170 L47 178 Q39 184 33 196Z"
            fill="#D6DDE2"
          />
          <path d="M38.06 144.84Q50.65 154.19 50.97 188.06" stroke={ink} strokeWidth="1" fill="none" opacity=".5" />
          <path d={`M${n - 15.4} 136.6 L88.6 171 L86.8 176 Q${n - 10} 152 ${n - 19} 139Z`} fill="#C7D1D8" />
          <path d={lapel} fill={white} stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
          <path d={`M${n - 1.6} 121 L${n - 10} 127.6`} stroke="#C7D1D8" strokeWidth="1.1" fill="none" />
        </g>
      ))}
      {[178, 202].map((y) => (
        <circle key={y} cx="88.9" cy={y} r="1.6" fill="#E4E8EA" stroke={ink} strokeWidth=".8" />
      ))}
      <path d="M118.5 163.5H146V168H118.5Z" fill="none" stroke="#9FAEB9" strokeWidth="1" />
      <path d="M122.6 158.6H124.8V166.4H122.6Z" fill="#2E5A86" stroke={ink} strokeWidth=".6" />
    </g>
  );
}
