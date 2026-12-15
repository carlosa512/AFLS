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
      transform={'translate(100 ' + (small ? 151 : 161.25) + ') scale(' + width + ' ' + (small ? 0.63 : 1.78) + ')'}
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
  const build = Math.max(-0.7, Math.min(1, bulk - tall * 0.21));
  // The upper arm changes size more than the rigid pad. A little slope
  // on the lightest builds keeps the high point close to the neck.
  const drop = Math.max(-0.69, Math.min(1, -1.55 * build));
  return {
    armWidth: 1 - 0.165 * drop,
    padWidth: 1 - 0.085 * drop,
    slope: -0.047 * drop,
    shoulders: 1 + build * 0.04,
    head: 0.952 + build * 0.013 - tall * 0.009,
    offset: 1.78 - tall * 2.65,
    rise: -0.95 - build * 2.55 - tall * 1.42,
  };
}

// The yoke sits above the sleeve. Its outside corner casts a shadow
// across the crown of the pad, and the sleeve turns under at the arm.
const capTop = 'L25 104.2Q16 104.2 11.6 109.2Q8 113.1 7.5 120L6.5 137.5';
const capEdge = 'Q25 131.6 46 142.7';
const capShape = 'M46 104' + capTop + capEdge + 'Q52 120 46 104Z';

// On white jerseys show the turn below the highlight in half-tone.
function padLight(jersey: string, strength: number) {
  return contrast(jersey, '#FFFFFF') < 1.25 ? shade(jersey, 0.14) : tint(jersey, strength);
}

function ShoulderPad({ kit, sleeves, clip }: { kit: Kit; sleeves?: SleeveStyle; clip: string }) {
  const { jersey, ink: stripe, accent } = kit;
  return (
    <g data-pad="cap">
      <path d={'M40.25 104' + capTop} stroke={rim} strokeWidth="4" fill="none" />
      <g clipPath={`url(#${clip})`}>
        <path d={capShape} fill={jersey} />
        <path d="M7 125L7 105H45L47 111Q23 109 15.5 115Z" fill={padLight(jersey, 0.115)} />
        <path d="M11.5 115Q15 106.4 25.5 106.4H41L34.5 108.8L38 109.5L22 110.4Z" fill={tint(jersey, 0.43)} />
        {/* The bands bend down as the sleeve turns away from the viewer. */}
        <path d="M5 124.7C14 113.3 30 112.1 50 114.6L51 120Q18 115.6 5 131.2Z" fill={stripe} />
        <path d="M5.2 134.2Q17 119.1 51 123L51 127.8Q22 123.5 5.2 139Z" fill={accent} />
        {sleeves === 'three' && (
          <path d="M5 120C13 111 30 109 49 111.6" fill="none" stroke={stripe} strokeWidth="1.6" />
        )}
        <path d="M3 117L18 108Q12 114 12 125L15 122L14 129L23 135L4 140Z" fill={ink} opacity=".24" />
        <path d="M40 103L49 102L53 143L38 141L43.7 129L42.7 131Q46 116 40 103Z" fill={ink} opacity=".24" />
        <path d="M6 134.4Q25 126.7 47 138.6V145H6Z" fill={shade(jersey, 0.52)} />
        <path
          d="M8 134.2Q25 128.3 45 138.7M43.8 106Q49.3 120 44.6 138"
          fill="none"
          stroke={tint(jersey, 0.46)}
          strokeWidth=".55"
          strokeDasharray="1 1.5"
        />
      </g>
      <path d={capShape} stroke={ink} strokeWidth="1.5" fill="none" />
      <path d={'M6.5 137.5' + capEdge} stroke={ink} strokeWidth="2.1" fill="none" />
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
  // Pivot at the neck so the pad always meets the collar.
  const slope = `translate(72 0) matrix(1 ${fit.slope} 0 1 0 0) translate(-72 0)`;
  const ridge = 'M39.5 104.3L42.3 101.4Q43.9 100.35 47 100.5L54 101Q63.3 102 72 111';
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={capShape} />
        </clipPath>
      </defs>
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
              <path d="M8.5 132Q7 147 8 165" stroke={rim} strokeWidth="4" fill="none" />
              <path
                d="M9 132C8 150 7 160 10 183L16 199H43C48 184 46 179 47 166L47 140Z"
                fill={fill}
                stroke={ink}
                strokeWidth="1.35"
              />
              {/* The shadow hooks around the deltoid under the hem, then
                  narrows into the space between arm and torso. */}
              <path
                d="M47 138L38.7 136Q40.5 147 36 156L39.6 152Q40 165 34 178L38 176L34 190H44Q48 174 46 155Z"
                fill={covered ? shade(fill, 0.32) : f.shadow}
              />
              <path
                d="M13 143Q10 152 12 168L17 156L23 147L27 144Z"
                fill={covered ? tint(fill, 0.55) : f.light}
                opacity=".42"
              />
              <path d="M8.6 135L46 138L46 150Q27 141 8.6 142Z" fill={ink} opacity=".33" />
              {covered && (
                <>
                  <path
                    d="M38 144Q39.6 158 34.2 172L36 169L32 184Q38 174 39.2 161L38 164Q40 157 38 144Z"
                    fill={tint(fill, 0.52)}
                    opacity=".62"
                  />
                  <path d="M20 148L28 151L25 149L30 150L24 146Z" fill={tint(fill, 0.4)} opacity=".48" />
                </>
              )}
              {gear?.undershirt && (
                <>
                  <path
                    d="M7.2 132L48 138L47 153.5Q26 145.4 7 148.5Z"
                    fill={textile(gear.undershirt)}
                    stroke={ink}
                    strokeWidth="1.15"
                  />
                  <path
                    transform="translate(0 -2.5)"
                    d="M12 148Q29 147 46 154L36 150L28 149L36 149Q25 146 12 148Z"
                    fill={shade(textile(gear.undershirt), 0.3)}
                  />
                  <path d="M40 139L39 150L46 152L47 141Z" fill={ink} opacity=".29" />
                </>
              )}
              <path d="M7.7 133Q25 129 46 140L46 147Q27 137 7.7 140Z" fill={ink} opacity=".28" />
            </g>
            <path d="M44 143C44 156 45.5 166 41 184L54 201L52 155Z" fill={ink} />
          </g>
        );
      })}
      <path
        d="M45 113L56 108L73 111Q85 122 100 130Q115 122 127 111L144 108L155 113L154 146C153 165 151 179 146 211H54C49 179 47 165 46 146Z"
        fill={jersey}
        stroke={ink}
        strokeWidth="1.8"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <g transform={slope}>
            <path d={ridge} stroke={rim} strokeWidth="4" fill="none" />
            <path d={ridge + 'L60 120L51 126L41 111Z'} fill={jersey} />
            <path d={ridge} stroke={ink} strokeWidth="1.6" fill="none" />
            <path d="M43.4 104Q52 99 67 108.6L57.6 107L61 109L46 108.4Z" fill={padLight(jersey, 0.33)} />
            <path d="M46 110L62 111.2L53 113.1L56 114L48 119Z" fill={shade(jersey, 0.45)} />
            <g transform={'translate(46 0) scale(' + padWidth + ' 1) translate(-46 0)'}>
              <ShoulderPad kit={kit} sleeves={sleeves} clip={clip} />
            </g>
          </g>
          {/* The armhole tucks behind the chest. Folds fan out from
              this join toward the high points of the pads. */}
          <path
            d="M47.3 138L51 124L59 118L54 131L65 127L51 141L48 151L56 145L49 161L54 155L50 168L55 165L50 174Q47 166 46 147Z"
            fill={shade(jersey, 0.46)}
          />
          <path
            d="M48 139L60 125L58 130Q65 136 78 140L56.4 134.8L53 138.2L62 136.9L48 147Z"
            fill={tint(jersey, 0.23)}
          />
          <path d="M48.8 150L62 139Q72 143 82 151L61 142L55 146L57 143Z" fill={tint(jersey, 0.12)} />
          <path d="M61 117Q67 138 99 146L94 151Q66 144 61 117Z" fill={shade(jersey, 0.24)} opacity=".55" />
          <path d="M63.3 123Q70 135 96 146L89 144Q70 136 63.3 123Z" fill={tint(jersey, 0.28)} opacity=".7" />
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
  gm,
}: {
  colors: TeamColors;
  jacket: string;
  woman: boolean;
  gm: boolean;
}) {
  const { primary, secondary } = colors;
  const lapel = tint(jacket, 0.14);
  return (
    <>
      <path d={shoulders} fill={jacket} stroke={rim} strokeWidth="4" />
      <path d={shoulders} fill={jacket} stroke={ink} strokeWidth="1.3" />
      <path d="M71 112L100 135L129 112L104 210H96Z" fill="#FCFAF3" stroke={ink} />
      {!woman && (
        <g stroke={ink} strokeWidth="1.2">
          <path d="M95 148H105L112 202H88Z" fill={primary} />
          <path
            d="M95 154L106 149L107 155L94 161ZM92 174L108 165L109 172L91 181ZM90 194L110 183L111 190L90 201Z"
            fill={secondary}
          />
          <path d="M90 137L100 135L110 137L105 149H95Z" fill={primary} />
          <path d="M94 139L103 137L97 146Z" fill="white" opacity=".24" stroke="none" />
        </g>
      )}
      {woman && <path d="M100 134L106 142L100 151L94 142Z" fill={secondary} stroke={ink} />}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path d="M70 109L100 135L88 148L68 123Z" fill="#F9FBFF" stroke={ink} strokeWidth="1.3" />
          <path d="M71 116L89 146L78 139L92 180Z" fill="#CBD4DC" />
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
