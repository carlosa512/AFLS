import { useId } from 'react';
import type { Gear, GearColor, NumberFont, SleeveStyle } from '../../engine/types';
import { contrast, mix, shade, tint, type Kit, type TeamColors } from '../color';
import { ink, rim, type Face } from './face';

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
  'M3 5L10 0H19V33H26V42H2V33H7V8H3Z',
  'M0 15Q0 0 14 0Q28 0 28 15Q28 22 18 27L11 32H28V42H0V33Q0 29 9 23Q18 17 18 14Q18 9 14 9Q10 9 10 14V18H0Z',
  'M0 13Q0 0 14 0Q28 0 28 12Q28 19 23 21Q28 23 28 30Q28 42 14 42Q0 42 0 30H10Q10 34 14 34Q18 34 18 29Q18 25 10 25V17Q18 17 18 13Q18 9 14 9Q10 9 10 13Z',
  digits[4],
  'M1 0H28V9H10V16Q28 11 28 29Q28 42 14 42Q0 42 0 31H10Q10 34 14 34Q18 34 18 29Q18 22 10 24H1Z',
  'M28 16H18V12Q18 8 14 8Q10 8 10 12V21Q13 17 18 17Q28 17 28 29Q28 42 14 42Q0 42 0 28V14Q0 0 14 0Q28 0 28 12ZM14 24C9 24 9 34 14 34C19 34 19 24 14 24Z',
  'M0 0H28V7L16 42H5L17 9H0Z',
  'M14 0Q1 0 1 14Q1 19 5 21Q0 24 0 31Q0 42 14 42Q28 42 28 31Q28 24 23 21Q27 19 27 14Q27 0 14 0ZM14 10C9 10 9 19 14 19C19 19 19 10 14 10ZM14 25C9 25 9 34 14 34C19 34 19 25 14 25Z',
  'M14 0Q0 0 0 13Q0 30 18 24V28Q18 33 14 33Q10 33 10 30H0Q0 42 14 42Q28 42 28 28V14Q28 0 14 0ZM14 8C9 8 9 18 14 18C19 18 19 8 14 8Z',
];
function NumberPatch({
  number,
  color,
  edge,
  small,
  font = 'wide',
}: {
  number: number;
  color: string;
  edge?: string;
  small?: boolean;
  font?: NumberFont;
}) {
  const label = String(number);
  const block = small || font === 'standard' || font === 'squared';
  // Give a trailing 1 a broad flag in the empty space beside the first digit.
  const trailingOne = 'M0 8Q7 7 14 0H18V33H24V42H0V33H8V14H0Z';
  const width = small ? 0.56 : font === 'tall' ? 1.33 : font === 'wide' ? 1.595 : 1.46;
  return (
    <g
      transform={'translate(100 ' + (small ? 151 : 158.5) + ') scale(' + width + ' ' + (small ? 0.63 : 1.78) + ')'}
      fill={color}
      stroke={edge}
      strokeWidth="3.6"
      paintOrder="stroke"
      strokeLinejoin="round"
      fillRule="evenodd"
    >
      {label.split('').map((c, i) => (
        <path
          key={i}
          d={block ? digits[Number(c)] : c === '1' && i ? trailingOne : varsity[Number(c)]}
          transform={
            'translate(' +
            ((i - (label.length - 1) / 2) * 32 -
              14 +
              (!block && label.length === 2 && label[0] === '1' ? (i ? -7 : -1) : 0)) +
            ' 0)'
          }
        />
      ))}
    </g>
  );
}

const mirror = 'translate(200 0) scale(-1 1)';
export function Neck({ face: f, tall = 0 }: { face: Face; tall?: number }) {
  const d = 'M75 73Q75 106 72 111L62 132L100 144L138 132L128 111Q125 106 125 73Z';
  return (
    <g
      transform={
        'translate(100 0) scale(' + ((f.woman ? 0.8 : 1) + 0.09 * f.fullness - tall * 0.038) + ' 1) translate(-100 0)'
      }
    >
      <path d={d} stroke={rim} strokeWidth="4" fill={f.skin} />
      <path d={d} stroke={ink} strokeWidth="1.3" fill={f.skin} />
      <path d="M75 97L82 107L104 127L128 110L124 93Z" fill={f.shadow} />
      <path
        d="M75 98L81 111L90 119L85 109ZM125 98L119 111L110 119L115 109Z"
        fill={ink}
        opacity={0.045 + f.fullness * 0.07}
      />
      <path d="M74 100L84 120L73 112Z" fill={f.light} />
    </g>
  );
}

// Frame a helmet-free head against the width of the pads. The lighter
// builds still fill the uniform. Stature mostly changes the eye line.
export function uniformFit(tall: number, bulk: number) {
  // A tall man carries his weight leaner. A short one is not made stockier:
  // the camera already makes him smaller, and thick arms read squished (v24).
  const build = Math.max(-0.7, Math.min(1, (bulk - Math.max(0, tall) * 0.15) * 1.21));
  // Keep the shoulders almost level. Larger builds fill more of the
  // frame, without carrying the whole width of the jaw into the neck.
  return {
    neck: 20.7 + build * 2.6,
    armWidth: 1 + build * 0.18,
    padWidth: 1 + build * 0.063,
    slope: build * 0.035 + Math.min(0, build) * 0.024,
    shoulders: 0.979 + build * 0.048,
    // A light build's narrow shoulders left his head looking large (v24).
    head: 0.953 + build * 0.003 + Math.min(0, build) * 0.016 - tall * 0.013,
    offset: 1.42 - tall * 2.1,
    // A heavy build's pads rose into the jaw and the head looked squeezed down into them.
    rise: -1.65 - build * 1.7 - tall * 1.75,
  };
}

function PlayerNeck({ face: f, neck }: { face: Face; neck: number }) {
  // Turn out into the traps only at the collar. Both ends of the neck
  // share the jersey's coordinate system, including the body scale.
  const w = neck + (f.width - 1) * 12 - (f.shape === 2 ? 1.15 : 0);
  const left = 100 - w,
    right = 100 + w;
  const d = `M${left} 80 C${left} 98 ${left - 0.4} 104 72 111L64 124L100 141L136 124L128 111C${right + 0.4} 104 ${right} 98 ${right} 80Z`;
  return (
    <g data-neck="player">
      <path d={d} fill={f.skin} stroke={rim} strokeWidth="3.6" />
      <path d={d} fill={f.skin} stroke={ink} strokeWidth="1.05" />
      <path
        d={`M${left + 0.64} 90Q${left + 0.53} 95 ${left + 0.21} 98L103 125L127.7 111Q${right} 105 ${right - 0.62} 91Z`}
        fill={f.shadow}
      />
      <path d={`M${left - 0.7} 103L85 119L73.2 111Q${left - 1.55} 107 ${left - 0.7} 103`} fill={f.light} />
    </g>
  );
}

// A single low contour over the collarbone and sleeve. Split at the
// seam so only the outer section has to stretch with the pad width.
const yoke = 'M72 111 Q61.5 107.1 46 107.1';
const capTop = 'M46 107.1 L26 107.4C12.6 107.5 7.8 112.6 6.9 124.6L6.5 134.8';
const capShape = capTop + 'L10.5 137.3Q24.5 134 46.8 143.75C50.3 132.25 52.1 116.6 46 107.1Z';

function ShoulderPad({ kit, sleeves, clip }: { kit: Kit; sleeves?: SleeveStyle; clip: string }) {
  const { jersey, ink: stripe, accent } = kit;
  const lightKit = contrast(jersey, '#FFFFFF') < 1.25;
  return (
    <g data-pad="cap">
      <path d={capTop} stroke={rim} strokeWidth="4" fill="none" />
      <g clipPath={`url(#${clip})`}>
        <path d={capShape} fill={jersey} />
        <path
          d="M16 112.8Q21 109.3 43 109.4L36.1 112.3L40 113L19.5 114.6Z"
          fill={lightKit ? shade(jersey, 0.12) : tint(jersey, 0.34)}
        />
        <path d="M6 123.8Q22 114.7 50.5 115.1L51 120.3Q24.2 119.6 6 129.5Z" fill={stripe} />
        <path d="M6 132.1Q24 122.3 51 123L51 127.4Q24.7 127.1 7.8 136.6Z" fill={accent} />
        {sleeves === 'three' && <path d="M6 120.8Q22 112 50 112.25" fill="none" stroke={stripe} strokeWidth="1.6" />}
        <path d="M6 115Q12 117 17 125L15.4 124.4L19 129.4L16.6 129L31 136L5 139Z" fill={ink} opacity=".19" />
        <path d="M8 135.8Q28 134.3 50 135.1L47.6 145Q26 135.6 10 138Z" fill={ink} opacity=".43" />
        <path
          d="M11 135.4Q27.5 132.8 46.4 141.2M47 110.6Q52 124 46.1 139.5"
          fill="none"
          stroke={lightKit ? shade(jersey, 0.36) : tint(jersey, 0.41)}
          strokeWidth=".54"
          strokeDasharray="1 1.72"
        />
      </g>
      <path d={capShape} stroke={ink} strokeWidth="1.45" fill="none" />
    </g>
  );
}

interface JerseyProps {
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
}
export function Jersey({ face: f, fit, colors, kit, number, gear, font, sleeves, captain = 0, base }: JerseyProps) {
  const { jersey, ink: colour, accent, trim } = kit;
  const textile = (c: GearColor) => (c === 'white' ? '#F1F4F9' : c === 'black' ? '#172131' : colors[c]);
  const clip = useId();
  const { armWidth, padWidth } = fit;
  // The badge crops the outside of a large arm. Carry a little of the
  // change in girth into the inner seam so it is still visible.
  const inset = (armWidth - 1) * 13;
  // Pivot at the neck so the pad always meets the collar.
  const slope = `translate(72 0) matrix(1 ${fit.slope} 0 1 0 0) translate(-72 0)`;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={capShape} />
        </clipPath>
      </defs>
      {/* Lay the cream outline behind the neck so it stops at the collar. */}
      <g stroke={rim} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={yoke} transform={slope} />
        <path d={yoke} transform={mirror + ' ' + slope} />
      </g>
      <PlayerNeck face={f} neck={fit.neck} />
      {[0, 1].map((side) => {
        const sleeve = gear?.sleeve;
        const covered =
          sleeve &&
          ['full', 'half', 'threeQuarter', 'padded'].includes(sleeve.length) &&
          (sleeve.side === 'both' || sleeve.side === (side ? 'left' : 'right'));
        const fill = covered ? textile(sleeve.color) : f.skin;
        return (
          <g key={side} transform={side ? mirror : undefined}>
            <g
              data-arm={side ? 'left' : 'right'}
              transform={slope + ' translate(46 0) scale(' + armWidth + ' 1) translate(-46 0)'}
            >
              <path d="M10 132Q6 151 7 173" stroke={rim} strokeWidth="4" fill="none" />
              <path
                d="M10 132C7 150 5 168 9 192H46C48 178 48 159 46 140Z"
                fill={fill}
                stroke={ink}
                strokeWidth="1.25"
              />
              {/* The upper arm hangs from the sleeve. The cast shadow
                  follows the hem, separately from the inner arm plane. */}
              <path
                d="M46 140L39 139Q39.6 150 35.2 156L39.5 152.6Q40.2 165.5 32.8 182L41 186L47.4 178Z"
                fill={covered ? shade(fill, 0.32) : f.shadow}
              />
              <path d="M11 138L25 138L17.8 150L10 157Z" fill={covered ? tint(fill, 0.55) : f.light} opacity=".42" />
              {covered && (
                <>
                  <path
                    d="M38 142Q41 157 33.5 172L36 166L37.9 161L36.8 162.2Q39.5 153 38 142Z"
                    fill={tint(fill, 0.52)}
                    opacity=".62"
                  />
                  <path d="M17 144L28 147L25 145L30 146L22 142Z" fill={tint(fill, 0.4)} opacity=".48" />
                </>
              )}
              {gear?.undershirt && (
                <>
                  <path
                    d="M8.2 132L48 138L47 150.6Q27 142.9 7.9 144.8Z"
                    fill={textile(gear.undershirt)}
                    stroke={ink}
                    strokeWidth="1.08"
                  />
                  <path
                    d="M13 142.7Q29 141.4 46 148.9L35 144.6L26 143.2L32 143.4Q22 141.5 13 142.7Z"
                    fill={shade(textile(gear.undershirt), 0.29)}
                  />
                  <path d="M40 139L38.8 147.3L46 149.8L47 141Z" fill={ink} opacity=".23" />
                </>
              )}
              <path d="M8.5 133Q28 131 46 140L46 148.4Q24 138.2 8.5 141.2Z" fill={ink} opacity=".29" />
            </g>
            <path
              d={`M45.2 141C${46.4 + inset} 150 ${44.5 + inset} 171.6 ${41 + inset} 184L55 202L53 147Z`}
              fill={ink}
            />
          </g>
        );
      })}
      <path
        d={`M46 112L58 109L73 111Q85 122 100 130Q115 122 127 111L142 109L154 112L152.9 144Q${152.2 - inset} 173 144 210H56Q${47.8 + inset} 173 47.1 144Z`}
        fill={jersey}
        stroke={ink}
        strokeWidth="1.75"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <g transform={slope}>
            <path d={yoke + 'L43 115L54 124L64 118Z'} fill={jersey} />
            <path d={yoke} strokeLinecap="round" stroke={ink} strokeWidth="1.55" fill="none" />
            <path d="M46.4 108.1Q57 108.2 68.8 111.45L56.3 110.9L59.3 113.45L47.8 112.52Z" fill={tint(jersey, 0.29)} />
            <g transform={'translate(46 0) scale(' + padWidth + ' 1) translate(-46 0)'}>
              <ShoulderPad kit={kit} sleeves={sleeves} clip={clip} />
            </g>
          </g>
          <path
            d="M48 142L55.3 121.4L53.7 129.2L62.2 125L52.1 139.1L48.1 148.3L54.3 143.9L49.6 158.1L55 152L50.8 166L54 163L51.6 172Q49.3 167 48 142Z"
            fill={shade(jersey, 0.45)}
          />
          <path
            d="M49.7 139.4L63.5 127.7L60.3 133.5L73.1 139.2L59.8 136.9L62.7 140.3ZM48.1 144.6L58.3 139.9L55.4 144L63.1 141.8L48.3 152.3Z"
            fill={tint(jersey, 0.23)}
          />
          <path d="M61 117Q67 138 99 146L94 151Q66 144 61 117Z" fill={shade(jersey, 0.24)} opacity=".55" />
        </g>
      ))}
      {base && <path data-gear="base" d="M70 110Q100 129 130 110L100 140Z" fill={base} stroke={ink} strokeWidth=".9" />}
      <path d="M61 114Q61 136 93 149L100 146L107 149Q139 136 139 114L100 136Z" fill={shade(jersey, 0.45)} />
      <path
        d="M61 113L71 110Q82 120 100 129Q118 120 129 110L139 113Q137 132 100 145Q63 132 61 113Z"
        fill={colour}
        stroke={ink}
        strokeWidth="1.05"
      />
      <path d="M62 113L69 111Q80 124 100 132Q120 124 131 111L138 113Q133 128 100 140Q67 128 62 113Z" fill={accent} />
      <path d="M91 128L100 132Q121 124 131 111Q129 125 100 140Z" fill={ink} opacity=".24" />
      <path
        d="M66 113Q69 121 86 130M134 113Q131 121 114 130"
        fill="none"
        stroke="#FFFFFF"
        opacity=".55"
        strokeWidth=".7"
      />
      <NumberPatch number={number} color={colour} edge={trim} font={font} />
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

// The captain's patch is sewn onto the chest: a small crest in the jersey's
// own colours, turned with the chest and shaded with it, an embroidered C and
// a star for each year as captain. A long-serving captain's C is gold; a gold
// patch read as a sticker on the shirt.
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
  const thread = years > 4 ? '#E3B54A' : colour;
  return (
    <g transform="translate(117.5 135.5) rotate(-7) skewY(-4)" data-gear="captain">
      <path d={crest} fill={mix(jersey, colour, 0.12)} stroke={trim === jersey ? colour : trim} strokeWidth=".8" />
      <path
        d="M.9 .9H10.1V8.3Q10.1 11.8 5.5 12.7Q.9 11.8 .9 8.3Z"
        fill="none"
        stroke={tint(jersey, 0.45)}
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
          fill={i < years ? '#E3B54A' : colour}
          opacity={i < years ? 1 : 0.35}
        />
      ))}
      <path d="M6.2 0H11V8.4Q11 12.3 6.2 13.5Z" fill={ink} opacity=".14" />
    </g>
  );
}

export const shoulders =
  'M73 111Q59 120 27 129Q11 134 8 152L0 215H200L192 152Q189 134 173 129Q141 120 127 111L100 136Z';

export function Combine({ number, stripe }: { number: number; stripe: string }) {
  return (
    <>
      <path d={shoulders} fill="#253346" stroke={rim} strokeWidth="3.6" />
      <path d={shoulders} fill="#202C3C" stroke={ink} strokeWidth="1.5" />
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
      <path d="M68 114L73 108Q100 132 127 108L132 114Q100 150 68 114Z" fill="#10192B" stroke={ink} />
      <path d="M71 114Q100 145 129 114" fill="none" stroke={stripe} strokeWidth="1.6" />
      <path d="M94 138H106L103 143L100 141L97 143Z" fill={stripe} />
      <NumberPatch number={number} color="#F8FAFD" small />
    </>
  );
}

export function Suit({
  colors,
  jacket,
  woman,
  gmNeck,
}: {
  colors: TeamColors;
  jacket: string;
  woman: boolean;
  gmNeck?: number;
}) {
  const { primary, secondary } = colors;
  const lapel = tint(jacket, 0.14);
  const gm = gmNeck !== undefined;
  const x = 100 - (gmNeck ?? 0);
  const fold = `M70 110L${x - 1.5} 105.7`;
  // Keep the inner edge behind the shirt so its cream rim stays hidden.
  const coat = gm
    ? 'M70 110L63 115Q54 121 27 129Q11 134 8 152L0 215H200L192 152Q189 134 173 129Q146 121 137 115L130 110L100 150Z'
    : shoulders;
  return (
    <>
      {gm &&
        [0, 1].map((side) => (
          <path key={side} transform={side ? mirror : undefined} d={fold} stroke={rim} strokeWidth="4" fill="none" />
        ))}
      <path d={coat} fill={jacket} stroke={rim} strokeWidth="4" />
      <path d={coat} fill={jacket} stroke={ink} strokeWidth="1.3" />
      <path
        d={gm ? 'M71 117L94 127.5H106L129 117L104 210H96Z' : 'M71 112L100 135L129 112L104 210H96Z'}
        fill="#FCFAF3"
        stroke={ink}
      />
      {!woman && (
        <g stroke={ink} strokeWidth="1.2">
          <path d={gm ? 'M95 139H105L112 202H88Z' : 'M95 148H105L112 202H88Z'} fill={primary} />
          <path
            d="M95 154L106 149L107 155L94 161ZM92 174L108 165L109 172L91 181ZM90 194L110 183L111 190L90 201Z"
            fill={secondary}
          />
          <path
            d={gm ? 'M92 128Q100 126.6 108 128L105 140H95Z' : 'M90 137L100 135L110 137L105 149H95Z'}
            fill={primary}
          />
          <path d={gm ? 'M94 129H102L96.6 137Z' : 'M94 139L103 137L97 146Z'} fill="white" opacity=".24" stroke="none" />
        </g>
      )}
      {woman && (
        <path
          transform={gm ? 'translate(0 -7)' : undefined}
          d="M100 134L106 142L100 151L94 142Z"
          fill={secondary}
          stroke={ink}
        />
      )}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            d={gm ? fold + ` Q${x + 1} 118.5 95 127.6 L87.5 142 L68 123Z` : 'M70 109L100 135L88 148L68 123Z'}
            fill="#F9FBFF"
            stroke={ink}
            strokeWidth="1.3"
          />
          {gm && <path d={`M71.6 110L${x - 1.85} 106.65Q${x + 0.1} 116 88.5 124Q81.5 119 71.6 110Z`} fill="#B7C7D6" />}
          <path d={gm ? 'M71 116L86 141L79 136L92 180Z' : 'M71 116L89 146L78 139L92 180Z'} fill="#CBD4DC" />
          <path d="M66 115L22 133L41 130L31 136L63 125Z" fill={lapel} />
          <path d="M36 133L24 142L35 157L31 143L48 161L42 147L70 185Z" fill={shade(jacket, 0.65)} />
          <path d="M70 110L43 130L54 135L44 141L95 204L99 204Z" fill={lapel} stroke={ink} strokeWidth="1.6" />
          <path d="M68 114L48 129L60 132L56 128L64 127Z" fill={tint(jacket, 0.36)} />
          <path d="M49 142L57 137L87 184L68 162Z" fill={shade(jacket, 0.31)} />
          <path d="M69 114L96 199M48 142L90 193" fill="none" stroke={tint(jacket, 0.48)} strokeWidth=".65" />
        </g>
      ))}
      <path d="M131 158L139 152L141 155L151 150L152 156Z" fill={rim} />
      <path d="M129 158L156 155L154 159L129 161Z" fill={lapel} stroke={ink} />
      {gm && <path d="M135 126L143 128L141 135L136 137L133 133Z" fill={secondary} stroke={rim} />}
    </>
  );
}
