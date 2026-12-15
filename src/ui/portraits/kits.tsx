import type { Gear, GearColor, NumberFont, SleeveStyle } from '../../engine/types';
import { shade, tint, type Kit, type TeamColors } from '../color';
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
function NumberPatch({
  number,
  color,
  edge,
  small,
  font = 'standard',
}: {
  number: number;
  color: string;
  edge?: string;
  small?: boolean;
  font?: NumberFont;
}) {
  const label = String(number);
  const width = small ? 0.56 : font === 'tall' ? 1.33 : font === 'wide' ? 1.62 : 1.5;
  return (
    <g
      transform={'translate(100 ' + (small ? 151 : 154) + ') scale(' + width + ' ' + (small ? 0.63 : 1.42) + ')'}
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
          d={digits[Number(c)]}
          transform={'translate(' + ((i - (label.length - 1) / 2) * 34 - 14) + ' 0)'}
        />
      ))}
    </g>
  );
}

const mirror = 'translate(200 0) scale(-1 1)';
export function Neck({ face: f }: { face: Face }) {
  const d = 'M76 85Q76 108 68 116L62 133L100 153L138 133L132 116Q124 108 124 85Z';
  return (
    <g transform={'translate(100 0) scale(' + (f.woman ? 0.78 : 1 + 0.13 * f.fullness) + ' 1) translate(-100 0)'}>
      <path d={d} stroke={rim} strokeWidth="4" fill={f.skin} />
      <path d={d} stroke={ink} strokeWidth="1.3" fill={f.skin} />
      <path d="M76 93L85 110L113 137L129 118L123 93Z" fill={f.shadow} />
      <path d="M76 91L81 103L92 113Q100 116 108 113L119 103L124 92Z" fill={ink} />
      <path d="M76 101L84 119L75 113L73 122L72 112Z" fill={f.light} />
    </g>
  );
}

interface JerseyProps {
  face: Face;
  colors: TeamColors;
  kit: Kit;
  number: number;
  gear?: Gear;
  font?: NumberFont;
  sleeves?: SleeveStyle;
  captain?: number;
  base?: string;
}
export function Jersey({ face: f, colors, kit, number, gear, font, sleeves, captain = 0, base }: JerseyProps) {
  const { jersey, ink: colour, accent, trim } = kit;
  const textile = (c: GearColor) => (c === 'white' ? '#F1F4F9' : c === 'black' ? '#172131' : colors[c]);
  const cap = 'M48 108 Q40 108 26 109 Q10 109 9 125L8 140L12 143Q26 140 46 149Q55 127 48 108Z';
  return (
    <>
      {[0, 1].map((side) => {
        const sleeve = gear?.sleeve;
        const covered =
          sleeve &&
          ['full', 'half', 'threeQuarter', 'padded'].includes(sleeve.length) &&
          (sleeve.side === 'both' || sleeve.side === (side ? 'left' : 'right'));
        const fill = covered ? textile(sleeve.color) : f.skin;
        return (
          <g key={side} transform={side ? mirror : undefined}>
            <path d="M15 134Q9 162 12 183L20 210H54L49 138Z" fill={fill} stroke={ink} strokeWidth="1.8" />
            <path
              d="M40 145Q41 169 32 181L37 180L39 200L52 204L49 141Z M15 147L13 164L25 144Z"
              fill={covered ? shade(fill, 0.34) : f.shadow}
            />
            <path
              d="M21 144L15 164L25 152L29 153L27 145Z M37 149L39 157L36 152Z"
              fill={covered ? tint(fill, 0.3) : f.light}
              opacity=".8"
            />
            {gear?.undershirt && (
              <path d="M14 136L51 140L47 160Q28 151 11 154Z" fill={textile(gear.undershirt)} stroke={ink} />
            )}
            <path d="M13 141L48 143L46 156L26 149L12 150Z" fill={ink} opacity=".36" />
          </g>
        );
      })}
      <path
        d="M29 111Q58 104 73 111Q100 122 127 111Q142 104 171 111L153 146Q153 179 149 211H51Q47 179 47 146Z"
        fill={jersey}
        stroke={rim}
        strokeWidth="3.8"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            d="M47 136L54 128L51 143L58 139L48 152L53 164L49 177L54 172L51 187L55 207L44 191Z"
            fill={shade(jersey, 0.57)}
          />
          <path d="M48 146L62 132L59 138L75 145L60 142L66 147L54 144L59 145L48 154Z" fill={tint(jersey, 0.24)} />
          <path d="M47 109Q56 107 66 112L57 112L62 115L49 114Z" fill={tint(jersey, 0.29)} />
          <path d={cap} stroke={rim} strokeWidth="4" fill={jersey} />
          <path d={cap} stroke={ink} strokeWidth="1.45" fill={jersey} />
          <path d="M10 127Q25 118 50 117V122Q24 123 9 133Z" fill={colour} />
          <path d="M9 136Q26 126 50 125L49 130Q25 131 9 140Z" fill={accent} />
          {sleeves === 'three' && <path d="M11 124Q25 116 49 115" fill="none" stroke={colour} strokeWidth="1.5" />}
          <path d="M18 114Q24 110 45 110L37 113L42 114L23 116Z" fill={tint(jersey, 0.35)} />
          <path d="M10 140Q32 136 48 140L46 149Q28 141 10 142Z" fill={ink} opacity=".48" />
          <path
            d="M13 141Q26 138 45 146M47 112Q52 125 46 143"
            fill="none"
            stroke={tint(jersey, 0.4)}
            strokeDasharray="1 1.8"
            strokeWidth=".55"
          />
          <path d="M48 108Q54 121 46 148Q45 163 51 200" fill="none" stroke={ink} strokeWidth="1.6" />
        </g>
      ))}
      {base && <path d="M70 112Q100 127 130 112L100 140Z" fill={base} stroke={ink} />}
      <path d="M61 114Q61 136 93 149L100 146L107 149Q139 136 139 114Z" fill={shade(jersey, 0.45)} />
      <path
        d="M61 113L71 110Q82 120 100 128Q118 120 129 110L139 113Q137 132 100 145Q63 132 61 113Z"
        fill={colour}
        stroke={ink}
        strokeWidth="1.7"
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
      {captain > 0 && (
        <g transform="translate(128 134)">
          <rect width="15" height="17" rx="1" fill={captain > 4 ? '#EABD47' : jersey} stroke={colour} />
          <path d="M11 5V3H4V11H11V9" fill="none" stroke={colour} strokeWidth="2" />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={3 + i * 3} cy="14" r="1.2" fill={i < captain ? '#FADC77' : colour} />
          ))}
        </g>
      )}
    </>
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
      <path d="M71 112L100 135L129 112L116 210H84Z" fill="#FCFAF3" stroke={ink} />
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
