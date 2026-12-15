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
  const width = small ? 0.56 : font === 'tall' ? 1.33 : font === 'wide' ? 1.62 : 1.47;
  return (
    <g
      transform={'translate(100 ' + (small ? 151 : 160) + ') scale(' + width + ' ' + (small ? 0.63 : 1.87) + ')'}
      fill={color}
      stroke={edge}
      strokeWidth={small ? 3.6 : 3.28}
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
              (!block && label.length === 2 && label[0] === '1' ? (i ? -5.5 : 0.5) : 0)) +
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
const yoke = 'M72 111 Q61 106.7 46 106.7';
const capTop = 'M46 106.7L26 107C13.2 107.2 8.1 112.3 7 124.3L6.6 134.8';
const capShape = capTop + 'L10.5 137.5Q26 135 46.8 143.75C50.8 130.2 51.7 117.9 46 106.7Z';

function ShoulderPad({ kit, sleeves, clip }: { kit: Kit; sleeves?: SleeveStyle; clip: string }) {
  const { jersey, ink: stripe, accent } = kit;
  const lightKit = contrast(jersey, '#FFFFFF') < 1.25;
  return (
    <g data-pad="cap">
      <path d={capTop} stroke={rim} strokeWidth="4" fill="none" />
      <g clipPath={`url(#${clip})`}>
        <path d={capShape} fill={jersey} />
        <path
          d="M12.7 113.4Q19 108 43.9 108.5L37.8 111.2L41.6 112.1Q27 111.8 16 114.9Z"
          fill={lightKit ? shade(jersey, 0.1) : tint(jersey, 0.34)}
        />
        {/* The bands turn under the outside of the pad together. */}
        <path d="M6 124.3C14 117.6 31 114.35 51 114.8V119.95Q20 119.2 6 130Z" fill={stripe} />
        <path d="M6 132.3Q22.6 121.7 51 122.75V127Q25 126.2 8 136.7Z" fill={accent} />
        {sleeves === 'three' && <path d="M6 121Q22 111.9 50 112.25" fill="none" stroke={stripe} strokeWidth="1.6" />}
        <path d="M6 115Q15 117 20 126.5L18.3 126L29.8 134.3L9 138L6 136Z" fill={ink} opacity=".18" />
        <path d="M8 136L31 134L50 134.8L47 145Q26 136.4 10 138Z" fill={shade(jersey, 0.56)} opacity=".77" />
        <path d="M11.4 135.7Q20.5 133.8 29.9 135.7L25 136.4Z" fill={tint(jersey, 0.3)} />
        <path
          d="M13 135.5Q28 134.1 46 141.5"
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
  const lightKit = contrast(jersey, '#FFFFFF') < 1.25;
  const foldLight = lightKit ? shade(jersey, 0.1) : tint(jersey, 0.22);
  const foldShade = shade(jersey, lightKit ? 0.22 : 0.46);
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
              <path d="M8.5 133Q28 131 46 140L46 148.4L26 141.6Q15.6 140.8 8.5 142.3Z" fill={ink} opacity=".29" />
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
            <path
              d="M46 108Q57 107.9 69.4 111.6L56.5 110.7L60 113.6L48 112.2Z"
              fill={lightKit ? foldLight : tint(jersey, 0.29)}
            />
            <g transform={'translate(46 0) scale(' + padWidth + ' 1) translate(-46 0)'}>
              <path
                d={
                  side && captain > 0
                    ? 'M46 107.3Q52 114.7 52.4 126.3L54.4 122.6L50.6 139L46 149Z'
                    : 'M46 107.3Q52 114.7 52.4 126.3L54.4 122.6L52.4 131L62.4 125L50.6 139L46 149Z'
                }
                fill={foldShade}
              />
              <ShoulderPad kit={kit} sleeves={sleeves} clip={clip} />
              {/* Topstitch on the yoke side of the seam, following the cap's curve. */}
              <path
                d="M48.5 108.4C53.7 119.6 51.9 131.7 48.85 142.2"
                fill="none"
                stroke={lightKit ? shade(jersey, 0.43) : tint(jersey, 0.47)}
                strokeWidth=".55"
                strokeDasharray=".96 1.46"
              />
            </g>
          </g>
          <path
            d="M47.9 144.1L55.8 136.3L50.3 149.8L54.3 146.7L49 161.4L54.5 155.8L50.2 167L55.3 163L52.6 175Q48.9 163.6 47.9 144.1Z"
            fill={foldShade}
          />
          {/* Leave an uninterrupted panel of cloth below the captain's insignia. */}
          <path
            d={
              side && captain > 0
                ? 'M48.7 147.6L54 144L53.3 147.6L59.3 146.7L49.3 153Z'
                : 'M50.2 139.5L62.4 127.5L59.6 133.3L72.2 139.2L57.5 136.5L61 140.2ZM48.5 144.9L57.2 139.2L54.5 143.6L62.1 141.6L48.9 152.6Z'
            }
            fill={foldLight}
          />
        </g>
      ))}
      {base && <path data-gear="base" d="M70 110Q100 129 130 110L100 140Z" fill={base} stroke={ink} strokeWidth=".9" />}
      <g data-layer="collar">
        <path d="M60.5 113Q61 140 93.8 149L100 146.8L106.2 149Q139 140 139.5 113L100 136Z" fill={foldShade} />
        <path
          d="M60.8 112.1L71 109.6Q82 119.7 100 128.1Q118 119.7 129 109.6L139.2 112.1Q137 131.6 100 144.1Q63 131.6 60.8 112.1Z"
          fill={colour}
          stroke={ink}
          strokeWidth="1.35"
        />
        <path
          d="M61.7 112.6L69.1 110.6Q80.8 124.2 100 131.6Q119.2 124.2 130.9 110.6L138.3 112.6Q133.8 127 100 139.4Q66.2 127 61.7 112.6Z"
          fill={accent}
        />
        <path
          d="M100 131.6Q119.2 124.2 130.9 110.6Q126.5 117.9 116.5 124.5L121.3 122L100 139.4L91.6 128.1Z"
          fill={ink}
          opacity=".22"
        />
        <path
          d="M65.2 112.7Q69.4 121.1 87.9 130.3Q70.1 122.6 65.2 112.7ZM134.8 112.7Q130.6 121.1 112.1 130.3Q129.9 122.6 134.8 112.7Z"
          fill="#FFFFFF"
          opacity=".7"
        />
      </g>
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
