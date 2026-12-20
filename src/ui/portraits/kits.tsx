import { useId, type ReactNode } from 'react';
import type { Gear, GearColor, NumberFont, SleeveLength, SleeveStyle } from '../../engine/types';
import { contrast, mix, shade, tint, type Kit, type TeamColors } from '../color';
import { portraitPick, frameShape, ink, rim, type Face } from './face';
import { clothTone, HallCrest } from './hall';
import { warpPath, type Warp } from './wrap';

// Block lettering as paths keeps the digits intact in exported SVGs and at thumbnail size.
const digits = [
  'M5 0H23L28 5V37L23 42H5L0 37V5ZM9 8V34H19V8Z',
  'M0 8L10 0H21V34H27V42H2V34H11V10L0 16Z',
  'M0 5L5 0H23L28 5V20L9 31V34H28V42H0V27L19 16V8H9V14H0Z',
  'M0 5L5 0H23L28 5V17L24 21L28 25V37L23 42H5L0 37V29H9V34H19V25H10V17H19V8H9V13H0Z',
  'M13 0H25V24H28V32H25V42H16V32H0V23ZM7 24H16V9Z',
  'M0 0H28V8H9V16H23L28 21V37L23 42H5L0 37V30H9V34H19V24H0Z',
  'M5 0H23L28 5V12H19V8H9V17H23L28 22V37L23 42H5L0 37V5ZM9 25V34H19V25Z',
  'M0 0H28V9L15 42H5L18 8H0Z',
  'M5 0H23L28 5V17L24 21L28 25V37L23 42H5L0 37V25L4 21L0 17V5ZM9 8V17H19V8ZM9 25V34H19V25Z',
  'M5 0H23L28 5V37L23 42H5L0 37V30H9V34H19V25H5L0 20V5ZM9 8V17H19V8Z',
];
const varsity = [
  'M14 0Q0 0 0 14V28Q0 42 14 42Q28 42 28 28V14Q28 0 14 0ZM14 10Q18 10 18 15V27Q18 32 14 32Q10 32 10 27V15Q10 10 14 10Z',
  'M2 5L9 0H19V33H26V42H2V33H6V9H2Z',
  'M0 15Q0 0 14 0Q28 0 28 15Q28 22 18 27L11 32H28V42H0V33Q0 29 9 23Q18 17 18 14Q18 9 14 9Q10 9 10 14V18H0Z',
  'M0 13Q0 0 14 0Q28 0 28 12Q28 19 23 21Q28 23 28 30Q28 42 14 42Q0 42 0 30H10Q10 34 14 34Q18 34 18 29Q18 25 10 25V17Q18 17 18 13Q18 9 14 9Q10 9 10 13Z',
  digits[4],
  'M1 0H28V9H10V16Q28 11 28 29Q28 42 14 42Q0 42 0 31H10Q10 34 14 34Q18 34 18 29Q18 22 10 24H1Z',
  'M28 16H18V12Q18 8 14 8Q10 8 10 12V21Q13 17 18 17Q28 17 28 29Q28 42 14 42Q0 42 0 28V14Q0 0 14 0Q28 0 28 12ZM14 24C9 24 9 34 14 34C19 34 19 24 14 24Z',
  'M0 0H28V8L16 42H5L17.4 9H0Z',
  'M14 0Q1 0 1 14Q1 19 5 21Q0 24 0 31Q0 42 14 42Q28 42 28 31Q28 24 23 21Q27 19 27 14Q27 0 14 0ZM14 10C9 10 9 19 14 19C19 19 19 10 14 10ZM14 25C9 25 9 34 14 34C19 34 19 25 14 25Z',
  'M14 0Q0 0 0 13Q0 30 18 24V28Q18 33 14 33Q10 33 10 30H0Q0 42 14 42Q28 42 28 28V14Q28 0 14 0ZM14 8C9 8 9 18 14 18C19 18 19 8 14 8Z',
];
// The front number sits on the chest between the arm seams, and the ring crops
// its lower third as a photo would. Larger, it ran into the arm openings and read
// as a cartoon (the owner, v28); whole inside the ring it read as a sticker.
// Two-thirds of the digit shows the 8's lower bowl and the 9's open foot.
/** The sleeves a portrait draws, and so the ones the card's gear editor offers. */
export const DRAWN_SLEEVES: readonly SleeveLength[] = ['full', 'threeQuarter', 'half', 'padded'];

// Digits a pitch of 35 apart: at 32 the outlines all but met, and a tall number read squeezed (the owner, 0.5.11).
export const NUMBER = { height: 1.5, top: 155, tallDrop: 2.5, span: 82, pitch: 35, stroke: 3.28 };
/**
 * The chest a number wraps round, in the portrait's units: a front this round (`radius`), seen from a face a little
 * above it (`tilt`, the sine of the angle down), so the digits draw in and turn away toward the arms. Flat, the number
 * read as a sticker on the shirt (the owner, 0.5.11).
 */
export const CHEST = { radius: 68, tilt: 0.135 };
/** Where a point of a number drawn flat (its own units, `width` and `height` to the portrait's) lands on the chest. */
export function chestWrap(width: number, height: number): Warp {
  return (x, y) => {
    const turn = (x * width) / CHEST.radius;
    return [
      +((CHEST.radius * Math.sin(turn)) / width).toFixed(4),
      +(y - (CHEST.radius * (1 - Math.cos(turn)) * CHEST.tilt) / height).toFixed(4),
    ];
  };
}
/**
 * A number sewn on, not printed: a soft sheen down the middle of the twill and a stitched edge (`sheen` the highlight's
 * strongest opacity). Smooth, it still read flat on the bent chest (the owner, 0.5.11). Raised edges read as stray lines
 * at a card's size, and a weave as noise, so neither is drawn.
 */
export const NUMBER_TEXTURE = { sheen: 0.2 };
export const NUMBER_WIDTH: Record<NumberFont, number> = {
  wide: 1.28,
  standard: 1.18,
  squared: 1.18,
  slab: 1.2,
  // Wider than its first 1.06, which read tight with the outline in its holes (the owner, 0.5.11).
  tall: 1.14,
};
function NumberPatch({
  number,
  color,
  edge,
  small,
  font = 'wide',
  top = NUMBER.top,
}: {
  number: number;
  color: string;
  edge?: string;
  small?: boolean;
  font?: NumberFont;
  top?: number;
}) {
  const label = String(number);
  const block = small || font === 'standard' || font === 'squared';
  // Give a trailing 1 a broad flag in the empty space beside the first digit.
  const trailingOne = 'M0 8Q7 7 14 0H18V33H24V42H0V33H8V14H0Z';
  const width = small ? 0.56 : NUMBER_WIDTH[font];
  const height = small ? 0.63 : NUMBER.height;
  const wrap = chestWrap(width, height);
  const id = useId();
  // Each digit laid out flat, then bent onto the chest.
  const paths = label.split('').map((c, i) => {
    const left =
      (i - (label.length - 1) / 2) * NUMBER.pitch -
      14 +
      // A leading 1 is narrow, so the pair closes up a little; pulled in
      // six, the next digit touched it and read squeezed (the owner, v38).
      (!block && label.length === 2 && label[0] === '1' ? (i ? -2 : 1) : 0);
    const d = block ? digits[Number(c)] : c === '1' && i ? trailingOne : varsity[Number(c)];
    return warpPath(d, (x, y) => wrap(x + left, y));
  });
  // The sides turn away from the light: the cloth, and the number on it, darken toward the arms.
  const reach = CHEST.radius / width;
  const stroke = small ? 3.6 : NUMBER.stroke;
  // The combine shirt's small number is printed, so it stays flat.
  const sewn = !small;
  const light = contrast(color, '#000000') > contrast(color, '#FFFFFF');
  const all = () => paths.map((d, i) => <path key={i} d={d} />);
  return (
    <g
      data-number={number}
      transform={'translate(100 ' + (small ? 151 : top) + ') scale(' + width + ' ' + height + ')'}
      fill={color}
      stroke={edge}
      strokeWidth={stroke}
      paintOrder="stroke"
      strokeLinejoin="round"
      fillRule="evenodd"
    >
      <defs>
        <linearGradient id={id + 's'} gradientUnits="userSpaceOnUse" x1={-reach} x2={reach} y1="0" y2="0">
          <stop offset="0" stopColor={ink} stopOpacity=".26" />
          <stop offset=".34" stopColor={ink} stopOpacity="0" />
          <stop offset=".6" stopColor={ink} stopOpacity="0" />
          <stop offset="1" stopColor={ink} stopOpacity=".34" />
        </linearGradient>
        {sewn && (
          <>
            <linearGradient id={id + 'h'} gradientUnits="userSpaceOnUse" x1={-reach} x2={reach} y1="0" y2="0">
              <stop offset=".25" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset=".47" stopColor="#FFFFFF" stopOpacity={NUMBER_TEXTURE.sheen} />
              <stop offset=".7" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            {/* Even-odd like the digits, so a 0's or 8's hole keeps the jersey's colour. */}
            <clipPath id={id + 'c'} clipRule="evenodd">
              {all()}
            </clipPath>
          </>
        )}
      </defs>
      {all()}
      {sewn && (
        <rect
          data-number-sheen=""
          clipPath={`url(#${id}c)`}
          x={-reach}
          y="-10"
          width={2 * reach}
          height="60"
          fill={`url(#${id}h)`}
          stroke="none"
        />
      )}
      {sewn && (
        <g
          data-number-stitch=""
          fill="none"
          stroke={light ? shade(color, 0.42) : tint(color, 0.45)}
          strokeWidth=".5"
          strokeDasharray="1.1 .9"
        >
          {all()}
        </g>
      )}
      <g data-number-shade="" fill={`url(#${id}s)`} stroke={`url(#${id}s)`}>
        {all()}
      </g>
    </g>
  );
}

const mirror = 'translate(200 0) scale(-1 1)';
// Frame a helmet-free head against the width of the pads. The lighter
// builds still fill the uniform. Stature mostly changes the eye line.
export function uniformFit(tall: number, bulk: number) {
  // A tall man carries his weight leaner. A short one is not made stockier:
  // the camera already makes him smaller, and thick arms read squished (v24).
  const build = Math.max(-0.7, Math.min(1, (bulk - Math.max(0, tall) * 0.15) * 1.21));
  // Past a mid-heavy build (about 270 lb) the arms, pads and shoulders grow
  // far slower: carried straight on to 360 lb they read as the Hulk, while the
  // lighter builds looked right (the owner, v31). Weight shows in the neck,
  // the jaw and the face from there.
  const heavy = Math.max(0, build - 0.35);
  // Keep the shoulders almost level. Larger builds fill more of the
  // frame, without carrying the whole width of the jaw into the neck.
  return {
    // A light build keeps a football neck: thinned with the rest of him it
    // read as a stick in the collar (the owner, v33.1).
    neck: 20.7 + build * (build < 0 ? 0.6 : 2.6) - heavy * 1.2,
    armWidth: 1 + build * 0.18 - heavy * 0.13,
    padWidth: 1 + build * 0.063 - heavy * 0.035,
    slope: build * 0.035 + Math.min(0, build) * 0.024,
    shoulders: 0.979 + build * 0.048 - heavy * 0.025,
    // A light build's narrow shoulders left his head looking large (v24), the
    // more so once heads ran longer (the owner, v29).
    // A heavy man's head grows with him a little: on the broadest pads a
    // lighter man's head read small, a bodybuilder's (the owner, v31).
    // Half as much again past 300 lb read massive (the owner, v33.1, R356008).
    // Still a lineman's head over his pads read massive (the owner, v40): past
    // a mid build it is drawn smaller, about 5% at 300 lb and never past 6%.
    head:
      (0.948 + build * 0.003 + Math.min(0, build) * 0.04 + heavy * 0.028 - tall * 0.013) *
      (1 - Math.min(0.06, Math.max(0, build - 0.15) * 0.095)),
    offset: 0.48 - tall * 1.85,
    // A tall man stands higher in the frame: his number sits a little lower on
    // the chest so the ring shows the same share of it at every height.
    numberTop: NUMBER.top + tall * NUMBER.tallDrop,
    // A heavy build's pads rose into the jaw and the head looked squeezed down into them.
    rise: -1.65 - build * 1.7 - tall * 1.75,
  };
}

// Where a player's neck stops running straight down and turns out (y), and
// how far its first, steep stage carries it (x, y). The originals' neck drops
// straight from under the jaw and turns into the traps in two short stages at
// the collar; one long curve out from the jaw read as a tree trunk, childlike
// (the owner, v33).
export const NECK_TURN = { knee: 105.2, step: [1.3, 3.2] };
export function playerNeckPath(left: number, right: number) {
  const { knee } = NECK_TURN;
  const [sx, sy] = NECK_TURN.step;
  const side = (x: number, dir: number) => [x, knee, x - dir * sx, knee + sy] as const;
  const [lx, ly, lx2, ly2] = side(left, 1);
  const [rx, ry, rx2, ry2] = side(right, -1);
  return (
    `M${lx} 80V${ly}L${lx2} ${ly2}Q${lx2 - 0.7} ${ly2 + 1.2} ${lx2 - 2.2} ${ly2 + 1.7}L72 111L64 124L100 141L136 124` +
    `L128 111L${rx2 + 2.2} ${ry2 + 1.7}Q${rx2 + 0.7} ${ry2 + 1.2} ${rx2} ${ry2}L${rx} ${ry}V80Z`
  );
}
// No player's neck is thinner than this at the collar, whatever his face.
export const NECK_FLOOR = 21.3;
const neckHalf = (f: Face, neck: number) =>
  Math.max(NECK_FLOOR, neck + (f.width - 1) * 12 + [3.34, 0.89, -0.84, 0.58, 0.95][frameShape(f.shape)]);
function PlayerNeck({ face: f, neck, base }: { face: Face; neck: number; base?: string }) {
  // Turn out into the traps only at the collar. Both ends of the neck
  // share the jersey's coordinate system, including the body scale.
  const clip = useId();
  const w = neckHalf(f, neck);
  const left = 100 - w,
    right = 100 + w;
  const d = playerNeckPath(left, right);
  return (
    <g data-neck="player">
      <path d={d} fill={f.skin} stroke={ink} strokeWidth="1.05" />
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <path d={`M${left - 2} 86V96L${left + 3.3} 100L105.4 125.5L135 111V82Z`} fill={f.shadow} />
        <path d={`M${left} 100Q${left + 0.9} 109 87 121L69 112Z`} fill={f.light} />
        <path d={`M${right - 0.8} 98Q${right - 1.75} 106 113 115L132 108Z`} fill={ink} opacity=".12" />
        {base && (
          <path data-gear="base" d="M69 107Q100 131 131 107V146H69Z" fill={base} stroke={ink} strokeWidth=".9" />
        )}
      </g>
    </g>
  );
}

// A single low contour over the collarbone and sleeve. Split at the
// seam so only the outer section has to stretch with the pad width.
const yoke = 'M72 111 Q61 106.7 46 106.7';
const shoulders = 'M73 111Q59 120 27 129Q11 134 8 152L0 215H200L192 152Q189 134 173 129Q141 120 127 111';
export const coat =
  'M70 110L63 115Q54 121 27 129Q11 134 8 152L0 215H200L192 152Q189 134 173 129Q146 121 137 115L130 110';
export const dressFold = (x: number) => `M70 110L${x - 1.5} 108.6`;
const padSlope = (slope: number) => `translate(72 0) matrix(1 ${slope} 0 1 0 0) translate(-72 0)`;

export function PlayerOutline({
  face,
  fit,
  padded,
}: {
  face: Face;
  fit: ReturnType<typeof uniformFit>;
  padded: boolean;
}) {
  const w = neckHalf(face, fit.neck);
  const n = 100 - w - 0.4;
  const slope = padSlope(fit.slope);
  // The combine band's top edge, so the keyline meets it where it ends.
  const [lx, ly] = combineEdge(n, COMBINE_BAND).end;
  return (
    <>
      <path d={playerNeckPath(100 - w, 100 + w)} strokeWidth="3.6" />
      {padded ? (
        <>
          <path d={yoke} transform={slope} />
          <path d={yoke} transform={mirror + ' ' + slope} />
        </>
      ) : (
        <>
          <path d={shoulders} />
          <path d={`M${n} 107.95L${lx} ${ly}M${200 - n} 107.95L${200 - lx} ${ly}`} />
        </>
      )}
    </>
  );
}

// The cap domes over the shoulder and rounds down to a hem that wraps the
// arm: a flat top with a tight corner and a short sleeve read as a plank with
// the arm hung under it, the shoulders paper thin (the owner, v32).
const capTop = 'M46 106.7C37 104.4 24.5 104 16.5 106.4C10.2 108.4 7.4 115 7 124.3L6.6 138.8';
const capShape = capTop + 'L10.5 141.5Q26 139 46.8 147.75C51 133.4 51.9 119 46 106.7Z';

// Each binding is a nest of edges. The jersey starts halfway through the
// binding so even a narrow cut covers the join at both shoulders.
export const collarCuts = {
  classic: { depth: 126.8, width: 13.1, bend: 0.59, stripe: [2.5, 10.1] },
  cross: { depth: 124.6, width: 11.4, bend: 0.68, stripe: [1.4, 8.6] },
  flat: { depth: 122.4, width: 9.8, bend: 0.63, stripe: [5.7, 8.5] },
  insert: { depth: 128.3, width: 11.55, bend: 0.55, stripe: [2.3, 8.6] },
} as const;
export type CollarCut = keyof typeof collarCuts;
// The crossover is the owner's pick for pro and college jerseys (v35.2); a look
// with no cut of its own wears it.
export const COLLAR_DEFAULT: CollarCut = 'cross';
export function collarEdges(at: number, cut: CollarCut = COLLAR_DEFAULT) {
  const n = Math.max(71, at);
  const { depth, width, bend, stripe } = collarCuts[cut];
  const edge = (offset: number) => {
    const side = n - offset;
    const y = 107.95 + offset * 0.17;
    const low = depth + offset;
    // The flat collar has a short horizontal section between bevelled ends.
    const span = cut === 'flat' ? 7.8 + offset * 0.32 : 0;
    const control = side + (100 - span - side) * (cut === 'cross' ? 0.32 : 0.24);
    const drop = y + (low - y) * bend;
    const left = `Q${control} ${drop} ${100 - span} ${low}`;
    const right = `Q${200 - control} ${drop} ${100 + span} ${low}`;
    return {
      side,
      y,
      across: left + (span ? 'H' + (100 + span) : '') + `Q${200 - control} ${drop} ${200 - side} ${y}`,
      back: right + (span ? 'H' + (100 - span) : '') + `Q${control} ${drop} ${side} ${y}`,
    };
  };
  const strip = (inside: number, outside: number) => {
    const inner = edge(inside),
      outer = edge(outside);
    return `M${outer.side} ${outer.y}L${inner.side} ${inner.y}${inner.across}L${200 - outer.side} ${outer.y}${outer.back}Z`;
  };
  const stitch = edge(width - 1.4);
  return {
    collar: strip(0, width),
    accent: strip(stripe[0], stripe[1]),
    fold: strip(0, 0.9),
    seam: `M${stitch.side} ${stitch.y}${stitch.across}`,
    chest: edge(width / 2),
  };
}

// One continuous silhouette from sleeve to triceps. Inside the badge most
// of the outside edge is cropped, so the biceps also need a visible inner
// contour where the arm separates from the jersey.
const outerArm = 'M10 132Q11 139 9 144C3 154 5 173 11 191';
const arm = outerArm + 'H49Q52 168 46 140Z';
const cuff = 'M7 135L48 141L47 153.6Q27 145.9 6.4 147.8Z';

function ShoulderPad({ kit, sleeves, clip, far }: { kit: Kit; sleeves?: SleeveStyle; clip: string; far: boolean }) {
  const { jersey, ink: stripe, accent } = kit;
  const lightKit = contrast(jersey, '#FFFFFF') < 1.25;
  return (
    <g data-pad="cap">
      <path d={capTop} stroke={rim} strokeWidth="4" fill="none" />
      <g clipPath={`url(#${clip})`}>
        <path d={capShape} fill={jersey} />
        <path
          d="M12.4 112.3Q18.8 106.6 43.9 107.6L37.8 110.4L41.6 111.3Q27 110.6 15.8 113.9Z"
          fill={lightKit ? shade(jersey, 0.1) : tint(jersey, far ? 0.235 : 0.36)}
        />
        {/* The bands turn under the outside of the pad together. */}
        <path d="M6 124.3C14 117.6 31 114.35 51 114.8V119.95Q20 119.2 6 130Z" fill={stripe} />
        <path d="M6 132.3Q22.6 121.7 51 122.75V127Q25 126.2 8 136.7Z" fill={accent} />
        {sleeves === 'three' && <path d="M6 121Q22 111.9 50 112.25" fill="none" stroke={stripe} strokeWidth="1.6" />}
        {/* Illumination from the upper left crosses both stripes uninterrupted. */}
        <path
          d={far ? 'M4 105Q17 113 22.4 125L20.6 124.8L34 140H4Z' : 'M5 112Q13.1 116.2 17 125L15.7 124.5L26 140H5Z'}
          fill={ink}
          opacity={far ? 0.25 : 0.14}
        />
        <path d="M6 140Q18 138.1 27 138.6L50 136.6V150H6Z" fill={shade(jersey, lightKit ? 0.28 : 0.62)} opacity=".8" />
        <path d="M11.4 139.7Q20.5 137.8 29.9 139.7L25 140.4Z" fill={tint(jersey, far ? 0.16 : 0.33)} />
        <path
          d="M13 139.5Q28 138.1 46 145.5"
          fill="none"
          stroke={lightKit ? shade(jersey, 0.43) : tint(jersey, 0.46)}
          strokeWidth=".55"
          strokeDasharray="1 1.55"
        />
      </g>
      <path d={capShape} stroke={ink} strokeWidth="1.45" fill="none" />
    </g>
  );
}

// Below the pads, the badge crops the outside of the arm. Shape the inside
// too, with a separate upper-arm sweep and a crease under the deltoid.
function armProfile(id: string, width: number) {
  const mass = Math.max(-1, Math.min(1, (width - 1) * 9.7));
  const definition = Math.max(
    0,
    Math.min(1, 0.45 + portraitPick(id, 'definition', 100) / 145 - Math.max(0, mass) * 0.68),
  );
  const flex = (portraitPick(id, 'arm-flex', 100) - 50) / 45;
  const bulk = 3.8 * mass + flex;
  const inside = 43.3 + bulk;
  const peak = 163 + flex * 2;
  return {
    definition,
    mass,
    peak,
    inside,
    seam: `M46.5 144 Q${inside - 1.5} 150 ${inside - 1.25} 155 C${inside + 2.35} ${peak} ${inside + 0.5} 174 ${inside - 4} 187 L58 207 L55 147Z`,
  };
}
type ArmProfile = ReturnType<typeof armProfile>;
// Full shading read as a juiced-up bodybuilder (the owner, 0.5.13). Between main's soft arm and the defined one: the
// shape still follows the build and the person, but each layer is lighter and the definition is capped, so the crease
// under the biceps is never drawn.
const ARM_TONE = { shading: 0.58, definition: 0.45, inside: 0.78 };
function BareArm({ profile: p, face: f, far }: { profile: ArmProfile; face: Face; far: boolean }) {
  const d = p.definition * ARM_TONE.definition;
  const k = ARM_TONE.shading;
  const end = p.inside;
  const ridge = 20 + p.mass * 2;
  const high = 151 + p.mass * 1.5;
  const sun = mix(f.light, '#ffd49d', 0.14);
  return (
    <g data-layer="biceps">
      {/* The cap casts a broad wedge of shadow. On a heavy build the
        crease softens into one rounded plane. */}
      <path
        d={`M9 140L44 144 Q30 ${high - 3} ${ridge} ${158 + 3 * d} Q17 155 9 154Z`}
        fill={f.shadow}
        opacity={(0.39 + 0.32 * d) * k}
      />
      <path d={`M12 148Q19 146 29 148L23 149Q21 151 18 155Z`} fill={sun} opacity={(far ? 0.1 : 0.24) * k} />
      <path
        d={`M${end - 1} 144 Q${end - 5} 151 ${end - 5} ${p.peak - 6} Q${end - 2} 166 ${end - 12} 178 L${end - 6} 188H51V144Z`}
        fill={f.shadow}
        opacity={(far ? 0.94 : 0.82) * ARM_TONE.inside}
      />
      <path
        d={`M${end} 148Q${end - 5} 154 ${end - 2} 163 Q${end - 1} 171 ${end - 7} 181 L50 183V146Z`}
        fill={ink}
        opacity={(far ? 0.45 : 0.32) * k}
      />
      <path
        d={`M${ridge} 161 Q${ridge + 4} ${high - 1} ${end - 7} ${high - 1} Q${end - 13} ${high + 2} ${ridge + 4} 163Z`}
        fill={sun}
        opacity={(far ? 0.2 : 0.42) * (0.65 + d * 0.6) * k}
      />
      <path
        d={`M${ridge + 6} 163Q${ridge + 9} 156 ${end - 7} 154L${end - 11} 158L${end - 10} 158L${ridge + 8} 165Z`}
        fill={sun}
        opacity={d * (far ? 0.15 : 0.31) * k}
      />
      <path
        d={`M15 162L22 162 Q29 177 ${end - 8} 168 Q${end - 11} 174 30 175L32 185Z`}
        fill={f.shadow}
        opacity={(0.4 + 0.28 * d) * k}
      />
      {far && <path d="M9 142L23 145L27 155L26 154L32 165L29 164L39 182H9Z" fill={ink} opacity=".13" />}
    </g>
  );
}
// For matching colours, separate the two materials with a change in value.
// Keep the pad's cast shadow and use a single soft gleam over the muscle.
function sleeveTone(fill: string, jersey: string) {
  if (contrast(fill, jersey) >= 1.3) return fill;
  if (contrast(fill, '#000000') < 1.65) return mix(fill, '#778596', 0.32);
  return contrast(fill, '#000000') > 4.4 ? shade(fill, 0.2) : tint(fill, 0.155);
}
function Compression({ profile, fill, far }: { profile: ArmProfile; fill: string; far: boolean }) {
  const x = profile.inside;
  return (
    <g data-layer="compression">
      <path
        d={`M${x - 2} 144 Q${x - 7} 153 ${x - 5} 159 Q${x - 3} 168 ${x - 13} 179L52 186V144Z`}
        fill={shade(fill, 0.41)}
        opacity={far ? 0.95 : 0.82}
      />
      <path d={`M18 158 Q23 148 ${x - 7} 148 Q27 152 24 164Z`} fill={tint(fill, 0.23)} opacity={far ? 0.29 : 0.57} />
    </g>
  );
}

interface JerseyProps {
  identity: string;
  face: Face;
  fit: ReturnType<typeof uniformFit>;
  colors: TeamColors;
  kit: Kit;
  number: number;
  gear?: Gear;
  font?: NumberFont;
  sleeves?: SleeveStyle;
  captain?: number;
  base?: string;
  collarCut?: CollarCut;
}
export function Jersey({
  identity,
  face: f,
  fit,
  colors,
  kit,
  number,
  gear,
  font,
  sleeves,
  captain = 0,
  base,
  collarCut = COLLAR_DEFAULT,
}: JerseyProps) {
  const { jersey, ink: colour, accent, trim } = kit;
  const textile = (c: GearColor) => (c === 'white' ? '#F1F4F9' : c === 'black' ? '#172131' : colors[c]);
  const clip = useId();
  const lightKit = contrast(jersey, '#FFFFFF') < 1.25;
  const foldLight = lightKit ? shade(jersey, 0.1) : tint(jersey, 0.22);
  const foldShade = shade(jersey, lightKit ? 0.22 : 0.46);
  const { armWidth, padWidth } = fit;
  // The badge crops the outside of a large arm. Carry a little of the
  // change in girth into the inner seam so it is still visible.
  const profile = armProfile(identity, armWidth);
  const armhole = profile.seam;
  const inset = (profile.inside - 43.3) * 0.9;
  // Pivot at the neck so the pad always meets the collar.
  const slope = padSlope(fit.slope);
  const armScale = `translate(46 0) scale(${armWidth} 1) translate(-46 0)`;
  const padScale = `translate(46 0) scale(${padWidth} 1) translate(-46 0)`;
  const armClip = useId();
  const band = collarEdges(100 - neckHalf(f, fit.neck) - 0.4, collarCut);
  return (
    <>
      <defs>
        <clipPath id={armClip}>
          <path d={arm} transform={armScale} />
          {gear?.undershirt && <path d={cuff} transform={armScale} />}
        </clipPath>
        <clipPath id={clip}>
          <path d={capShape} />
        </clipPath>
      </defs>
      <PlayerNeck face={f} neck={fit.neck} base={base} />
      {[0, 1].map((side) => {
        const sleeve = gear?.sleeve;
        const covered =
          sleeve &&
          DRAWN_SLEEVES.includes(sleeve.length) &&
          (sleeve.side === 'both' || sleeve.side === (side ? 'left' : 'right'));
        const fill = covered ? sleeveTone(textile(sleeve.color), jersey) : f.skin;
        return (
          <g key={side} transform={side ? mirror : undefined}>
            <g data-arm={side ? 'left' : 'right'} transform={slope + ' ' + armScale}>
              <path d={outerArm} stroke={rim} strokeWidth="4" fill="none" />
              <path d={arm} fill={fill} stroke={ink} strokeWidth="1.25" />
              {covered ? (
                <Compression profile={profile} fill={fill} far={!!side} />
              ) : (
                <BareArm profile={profile} face={f} far={!!side} />
              )}
              {gear?.undershirt && (
                <>
                  <path d={cuff} fill={textile(gear.undershirt)} stroke={ink} strokeWidth="1.08" />
                  <path
                    d="M13 145.7Q29 144.4 46 151.9L35 147.6L26 146.2L32 146.4Q22 144.5 13 145.7Z"
                    fill={shade(textile(gear.undershirt), 0.29)}
                  />
                  <path
                    d="M11 146Q29 144 45 151.25"
                    fill="none"
                    stroke={tint(textile(gear.undershirt), 0.4)}
                    strokeWidth=".85"
                  />
                  <path d="M40 142L38.8 150.3L46 152.8L47 144Z" fill={ink} opacity=".23" />
                </>
              )}
            </g>
            {/* The cap and arm have different width scales. Project the actual
                hem onto the arm after scaling both about the sleeve seam. */}
            <g transform={slope}>
              <g clipPath={`url(#${armClip})`} data-shadow="sleeve">
                <path
                  d={capShape}
                  transform={`translate(${side ? -1 : 1} ${side ? 5.5 : 4.3}) ${padScale}`}
                  fill={ink}
                  opacity={side ? 0.31 : 0.24}
                />
                <path d={capShape} transform={`translate(0 1.85) ${padScale}`} fill={ink} opacity=".24" />
              </g>
            </g>
            <path d={armhole} transform={slope} fill={ink} />
          </g>
        );
      })}
      <path
        d={`M46 112L58 109L${band.chest.side} ${band.chest.y}${band.chest.across}L142 109L154 112L152.9 144Q${152.2 - inset} 173 144 210H56Q${47.8 + inset} 173 47.1 144Z`}
        fill={jersey}
        stroke={ink}
        strokeWidth="1.75"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <g transform={slope}>
            <path d={yoke + 'L43 115L54 124L64 118Z'} fill={jersey} />
            <path d={yoke} strokeLinecap="round" stroke={ink} strokeWidth="1.55" fill="none" />
            <path
              d="M46 108Q57 107.9 69.4 111.6L56.5 110.7L60 113.6L48 112.2Z"
              fill={lightKit ? foldLight : tint(jersey, side ? 0.2 : 0.32)}
            />
            <g transform={padScale}>
              {/* Pull the creases out of the armhole. Their light and dark
                  edges meet on the same fold, even when the cap tilts. */}
              <path d="M46 107Q53.2 115 52.1 126.4L54.3 122.7L50.6 140L46.8 148L42 125Z" fill={foldShade} />
              {!(side && captain > 0) && (
                <>
                  <path d="M47 134Q52.7 132.3 63.6 125.3L59.5 132.8L47.2 141Z" fill={foldShade} />
                  <path
                    d="M47.2 141L59.5 132.8L72.9 138.3L57 135.8L60.4 139.5L50.8 138.6Z"
                    fill={foldLight}
                    opacity={side ? 0.75 : 1}
                  />
                </>
              )}
              <ShoulderPad kit={kit} sleeves={sleeves} clip={clip} far={!!side} />
              {/* Topstitch on the yoke side of the seam, following the cap's curve. */}
              <path
                d="M48.5 108.4C54 120 52.1 134 48.9 146.2"
                fill="none"
                stroke={lightKit ? shade(jersey, 0.43) : tint(jersey, 0.47)}
                strokeWidth=".55"
                strokeDasharray=".96 1.46"
              />
            </g>
          </g>
          <path
            transform="translate(0 3)"
            d={`M47.1 143.7L55 138.1L49.5 151.3L55.6 147.3L49.9 160.3L54.3 157L${51.3 + inset * 0.35} 170Q${48.1 + inset * 0.44} 159 47.1 143.7Z`}
            fill={foldShade}
          />
          <path
            transform="translate(0 3)"
            d={
              side && captain > 0
                ? 'M48.25 147.7L53.9 143.5L52.6 147.3L59.3 146.6L48.85 153Z'
                : 'M48.1 144.4L56.2 138.5L54 142.7L62.5 141.3L48.75 152Z'
            }
            fill={foldLight}
            opacity={side ? 0.74 : 1}
          />
        </g>
      ))}
      <g data-layer="collar">
        {/* A tighter shadow at the binding and a wider cast to the right,
            both cut from the exact neckline. */}
        {/* The crossover's cast is shorter and lighter: two stacked shadows under
            its V and a third at the fold read as a dark bib (the owner, v35.2). */}
        <path
          d={band.collar}
          transform={collarCut === 'cross' ? 'translate(.45 1.4)' : 'translate(.65 2.2)'}
          fill={foldShade}
          opacity={collarCut === 'cross' ? 0.7 : 1}
        />
        <path
          d={band.collar}
          transform={collarCut === 'cross' ? 'translate(.18 .65)' : 'translate(.26 1.1)'}
          fill={shade(jersey, 0.76)}
          opacity={collarCut === 'cross' ? 0.38 : 0.56}
        />
        <path
          d={band.collar}
          data-cut={collarCut}
          fill={collarCut === 'flat' ? jersey : colour}
          stroke={ink}
          strokeWidth="1.12"
        />
        <path d={band.accent} fill={collarCut === 'flat' ? colour : accent} />
        <path d={band.fold} fill={ink} opacity=".33" />
        <path d={band.seam} stroke={ink} strokeDasharray=".7 1" strokeWidth=".42" fill="none" opacity=".48" />
        {collarCut === 'classic' && (
          <>
            <path d="M100 127L101.7 138.5L100 139.4Z" fill={ink} opacity=".2" />
            <path d="M99.65 128V138" stroke="#fff" strokeWidth=".4" opacity=".4" />
          </>
        )}
        {collarCut === 'cross' && (
          <>
            {/* A diagonal fold and its cast shadow turn over the other end. */}
            <path d="M100 124.6L109.9 131.15L108 132.3Z" fill={ink} opacity=".22" />
            <path d="M100 124.6L108 132.3L106.5 132.95L98.55 125Z" fill={colour} />
            <path d="M100 124.6L108 132.3" fill="none" stroke={ink} strokeWidth=".66" />
            <path
              d="M98.25 125.45L105.9 132.95"
              fill="none"
              stroke={ink}
              opacity=".52"
              strokeDasharray=".7 .8"
              strokeWidth=".4"
            />
          </>
        )}
        {collarCut === 'flat' && (
          <>
            <path d="M92.2 122.6H107.8L101.7 127H98.3Z" fill={foldShade} />
            <path d="M92.2 122.6L89.1 132M107.8 122.6L110.9 132" stroke={ink} opacity=".6" strokeWidth=".57" />
          </>
        )}
        {collarCut === 'insert' && (
          <>
            {/* Stretch insert spanning the mitre, sewn into the centre of the V. */}
            <path
              d="M94.45 125.14Q100 125.91 105.55 125.14L104.1 136.97L100 139.3L95.9 136.97Z"
              fill={jersey}
              stroke={ink}
              strokeWidth=".64"
            />
            <path d="M95.1 125.7Q100 126.4 104.9 125.7L104.6 127.15Q100 127.68 95.4 127.15Z" fill={foldShade} />
            <path
              d="M95.56 126.2L96.64 136.45L100 138.37L103.36 136.45L104.44 126.2"
              fill="none"
              stroke={foldLight}
              strokeWidth=".43"
              strokeDasharray=".65 .7"
            />
          </>
        )}
      </g>
      <NumberPatch number={number} color={colour} edge={trim} font={font} top={fit.numberTop} />
      {captain > 0 && <CaptainPatch years={captain} jersey={jersey} colour={colour} trim={trim} />}
    </>
  );
}

// A five-pointed star of radius r, centred on the origin.
const star = (r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    return (i ? 'L' : 'M') + (k * Math.cos(a)).toFixed(2) + ' ' + (k * Math.sin(a)).toFixed(2);
  }).join('') + 'Z';

// The crest sits on the player's left shoulder between the collar and
// the sleeve seam. Anchor it in yoke coordinates so all three move together.
function CaptainPatch({
  years,
  jersey,
  colour,
  trim,
}: {
  years: number;
  jersey: string;
  colour: string;
  trim: string;
}) {
  const crest = 'M0 0H11V8.4Q11 12.6 5.5 13.6Q0 12.6 0 8.4Z';
  const gold = contrast(jersey, '#E3B54A') < 2 ? '#A36B0F' : '#E3B54A';
  const thread = years > 4 ? gold : colour;
  const border = contrast(jersey, trim) < 1.6 ? colour : trim;
  return (
    <g transform="translate(134.5 131) rotate(-5)" data-gear="captain">
      <path d={crest} transform="translate(.35 .95)" fill={ink} opacity=".34" />
      <path d={crest} fill={mix(jersey, colour, 0.08)} stroke={border} strokeWidth=".76" />
      <path
        d="M.9 .9H10.1V8.3Q10.1 11.8 5.5 12.7Q.9 11.8 .9 8.3Z"
        fill="none"
        stroke={mix(jersey, colour, 0.5)}
        strokeWidth=".3"
        strokeDasharray=".6 .5"
        opacity=".8"
      />
      <path
        d="M7.9 3.3Q7.2 2.1 5.6 2.1Q3 2.1 3 4.9Q3 7.7 5.6 7.7Q7.2 7.7 7.9 6.5"
        fill="none"
        stroke={thread}
        strokeWidth="1.35"
      />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={star(0.85)}
          transform={'translate(' + (2.3 + i * 2.13) + ' 10)'}
          fill={i < years ? gold : colour}
          opacity={i < years ? 1 : 0.35}
        />
      ))}
      <path d="M10.6 .5V8.4Q10.6 12 5.5 13.1L2.8 12.3Q8.8 11.7 10.6 .5Z" fill={ink} opacity=".12" />
    </g>
  );
}

// Keep the shirt and the neck on the same axis. Only the outside of the
// shoulders gets a cream keyline. The front panel ends inside the ribbing.
// The ribbed band's depth, the same at the centre and the sides: 6 at the
// centre and 10 at the sides read as a fat ring sitting on the shirt (the
// owner, v35.3). The opening at the neck never moves.
export const COMBINE_BAND = 4.2;
const COMBINE_TOP = 107.95,
  COMBINE_DIP = 132.05;
// An edge `depth` below the band's opening: it leaves the neck along the
// opening's normal, follows it round and meets the shoulder seam, so a thin
// neck's band is no wider at the sides than a thick one's.
export function combineEdge(n: number, depth: number) {
  const run = 100 - n,
    rise = COMBINE_DIP - COMBINE_TOP,
    len = Math.hypot(run, rise);
  const tx = run / len,
    ty = rise / len;
  const share = depth / COMBINE_BAND;
  const x = n + (Math.min(71.2, n - 3.2) - n) * share,
    y = COMBINE_TOP + (111.8 - COMBINE_TOP) * share;
  const hx = n - ty * depth + tx * 4.5 * share,
    hy = COMBINE_TOP + tx * depth + ty * 4.5 * share;
  const mid = 120 + depth;
  return {
    end: [x, y] as const,
    // From the right end to the left one.
    d: `${200 - x} ${y}C${200 - hx} ${hy} 114 ${mid} 100 ${mid}C86 ${mid} ${hx} ${hy} ${x} ${y}`,
  };
}
export function Combine({ number, stripe, face, neck }: { number: number; stripe: string; face: Face; neck: number }) {
  const n = 100 - neckHalf(face, neck) - 0.4;
  const low = combineEdge(n, COMBINE_BAND);
  const [lx, ly] = low.end;
  const band = `M${lx} ${ly}L${n} ${COMBINE_TOP}Q100 ${COMBINE_DIP} ${200 - n} ${COMBINE_TOP}L${low.d}Z`;
  return (
    <>
      <PlayerNeck face={face} neck={neck} />
      <path d={shoulders + 'Q100 135 73 111Z'} fill="#202C3C" stroke={ink} strokeWidth="1.5" />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path d="M72 112Q38 131 36 169L28 155L10 155Q14 134 29 129L60 118Z" fill="#40516A" />
          <path d="M24 133L57 122Q33 137 26 149L31 141L13 148Z" fill="#617288" />
          <path d="M70 115Q46 126 36 173L29 163L12 162L14 156L31 158L35 162Q42 129 66 115Z" fill={stripe} />
          <path
            d="M67 122Q48 131 39 168M14 152L28 153"
            stroke="#ABBAC6"
            fill="none"
            strokeWidth=".65"
            strokeDasharray="1 1.1"
          />
          <path d="M45 155L54 139L76 139L56 143L66 144Z M34 190Q36 159 26 139L28 161L21 153L22 187Z" fill="#36475B" />
          <path d="M36 158L45 174L45 161L54 183L81 191L56 190L70 198L38 196Z" fill="#121F2F" />
        </g>
      ))}
      <g data-layer="compression-collar">
        <path d={band} fill={ink} transform="translate(.3 1.2)" opacity=".5" />
        <path d={band} fill="#10192B" stroke={ink} strokeWidth="1" />
        <path d={`M${n} 108 Q100 135 ${200 - n} 108 Q100 132 ${n} 108Z`} fill="#374459" />
        <path d={'M' + combineEdge(n, 2.1).d} fill="none" stroke={stripe} strokeWidth="1.05" />
      </g>
      <NumberPatch number={number} color="#F8FAFD" small />
    </>
  );
}

// A tie: its blade, stripes for the club's own, a knot. Index 0 is an open
// collar. The club stripe is the draft-day tie.
const TIE_INK: Record<'solid' | 'navy' | 'burgundy', (c: TeamColors) => string> = {
  solid: (c) => c.secondary,
  navy: () => '#1F2C4A',
  burgundy: () => '#6A1E2E',
};
const TIE_KINDS = ['none', 'club', 'solid', 'navy', 'burgundy'] as const;

export function Suit({
  colors,
  jacket,
  open,
  gm,
  tie = 1,
  pin = gm,
  pocket = 1,
  under,
  hall = false,
}: {
  colors: TeamColors;
  jacket: string;
  open: number;
  gm: boolean;
  /** The Hall of Fame's gold jacket: its own warm shading and the crest on the pocket (`hall.tsx`). */
  hall?: boolean;
  /** What hangs around the neck, under the shirt's collar and the lapels. */
  under?: ReactNode;
  /** 0 an open collar, 1 the club stripe, 2 the club's solid, 3 navy, 4 burgundy. */
  tie?: number;
  pin?: boolean;
  /** 0 none, 1 white, 2 the club's color. */
  pocket?: number;
}) {
  const { primary, secondary } = colors;
  const tone = clothTone(jacket, hall, 'suit');
  const lapel = tone.lapel;
  const x = 100 - open;
  // The collar's points stand a little lower, clear of the jaw.
  const fold = dressFold(x);
  const kind = TIE_KINDS[tie] ?? 'club';
  const blade = kind === 'club' || kind === 'none' ? primary : TIE_INK[kind](colors);
  return (
    <>
      <path data-part="coat" d={coat + 'L100 145Z'} fill={jacket} stroke={ink} strokeWidth="1.3" />
      {kind === 'none' ? (
        // Unbuttoned at the throat: the shirt parts in a short V over the
        // skin, a button below it (the owner, v36).
        <>
          <path d="M71 117L92.5 127.5L100 135.5L107.5 127.5L129 117L104 210H96Z" fill="#FCFAF3" stroke={ink} />
          <path d="M100 135.5V205" stroke="#D9DCE0" strokeWidth=".7" />
          <circle cx="100.9" cy="147" r=".95" fill="#C9CED6" stroke={ink} strokeWidth=".5" />
        </>
      ) : (
        <>
          <path d="M71 117L94 127.5H106L129 117L104 210H96Z" fill="#FCFAF3" stroke={ink} />
          <g data-tie={kind} stroke={ink} strokeWidth="1.2">
            <path d="M95 139H105L112 202H88Z" fill={blade} />
            {kind === 'club' && (
              <path
                d="M95 154L106 149L107 155L94 161ZM92 174L108 165L109 172L91 181ZM90 194L110 183L111 190L90 201Z"
                fill={secondary}
              />
            )}
            <path d="M92 128Q100 126.6 108 128L105 140H95Z" fill={blade} />
            <path d="M94 129H102L96.6 137Z" fill="white" opacity=".24" stroke="none" />
          </g>
        </>
      )}
      {under}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            d={fold + ` Q${x + 1} 118.5 95 127.6 L87.5 142 L68 123Z`}
            fill="#F9FBFF"
            stroke={ink}
            strokeWidth="1.3"
          />
          <path d={`M71.6 110L${x - 1.85} 109.55Q${x + 0.1} 117.6 88.5 124Q81.5 119 71.6 110Z`} fill="#B7C7D6" />
          <path d="M71 116L86 141L79 136L92 180Z" fill="#CBD4DC" />
          <path d="M66 115L22 133L41 130L31 136L63 125Z" fill={lapel} />
          <path d="M36 133L24 142L35 157L31 143L48 161L42 147L70 185Z" fill={tone.fold} />
          <path d="M70 110L43 130L54 135L44 141L95 204L99 204Z" fill={lapel} stroke={ink} strokeWidth="1.6" />
          <path d="M68 114L48 129L60 132L56 128L64 127Z" fill={tone.hi} />
          <path d="M49 142L57 137L87 184L68 162Z" fill={tone.under} />
          <path d="M69 114L96 199M48 142L90 193" fill="none" stroke={tone.line} strokeWidth=".65" />
        </g>
      ))}
      {pocket > 0 && (
        <path
          data-trim="pocket"
          d="M131 158L139 152L141 155L151 150L152 156Z"
          fill={pocket === 2 ? secondary : rim}
          stroke={pocket === 2 ? ink : undefined}
          strokeWidth=".6"
        />
      )}
      <path d="M129 158L156 155L154 159L129 161Z" fill={lapel} stroke={ink} />
      {pin && <path data-trim="pin" d="M135 126L143 128L141 135L136 137L133 133Z" fill={secondary} stroke={rim} />}
      {hall && <HallCrest x={142} y={170} />}
    </>
  );
}
