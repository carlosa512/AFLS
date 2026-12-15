import { mix, shade, tint } from '../color';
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
];
export const hairColors = ['#172137', '#362331', '#51382F', '#A46332', '#B78344'];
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
]);
export function cutsFor(tone: number, woman = false): readonly Cut[] {
  const styles: readonly Cut[] = woman ? womensCuts : cuts;
  if (woman) return styles;
  return styles.filter((cut) => tone >= 2 || !textured.has(cut));
}
export function features(id: string, age: number, weight: number, woman = false) {
  const roll = (key: string, n: number) => pick(id, key, 10007) % n;
  const tone = roll('skin', tones.length);
  const [skin, shadow, light] = tones[tone];
  const options = cutsFor(tone, woman);
  const chosen: Cut = options[roll('cut', options.length)];
  const cut = chosen === 'receding' && age < 35 ? 'fade' : chosen;
  const hairIndex = roll('hair', textured.has(cut) || tone >= 3 ? 2 : 5);
  const color = hairColors[hairIndex];
  const hair = mix(color, '#A5A7AE', Math.min(0.9, Math.max(0, (age - 42 + roll('age', 10)) / 30)));
  const beard = woman ? 0 : [0, 0, 0, 1, 2, 3, 4, 5, 6, 6][roll('beard', 10)];
  const iris = ['#995A33', '#72412D', '#678796', '#83804D', '#72412D'][roll('iris', 5)];
  const fullness = Math.max(-0.6, Math.min(1, (weight - 235) / 115));
  return {
    skin,
    shadow,
    light,
    hair,
    hairIndex,
    cut,
    beard,
    iris,
    age,
    fullness,
    woman,
    detail: roll('mark', 12),
    chin: roll('length', 3) - 1,
    cheek: roll('cheek', 3) - 1,
    glasses: age > 32 && roll('specs', 7) === 0,
    shape: woman ? roll('soft', 3) : roll('shape', 4),
    width: 0.945 + roll('jaw', 11) / 100 + 0.022 * fullness,
    jaw: (woman ? 17 + roll('chin', 4) : 18 + roll('chin', 6)) + fullness * 1.4,
    spacing: [12.8, 14.5, 16][roll('eyes', 3)],
    brow: roll('brows', woman ? 2 : 4),
  };
}
export type Face = ReturnType<typeof features>;

const curls =
  'M55 109Q42 108 47 94Q38 89 47 75Q41 65 51 58Q46 43 58 41Q57 27 68 27Q69 16 82 18Q88 9 100 14Q114 9 122 18Q135 16 136 28Q149 31 145 44Q155 48 151 58Q162 65 154 76Q164 85 155 94Q161 108 147 109Q144 119 133 116H68Q53 120 55 109Z';
const locks = 'M65 44Q53 52 53 78Q52 100 48 125L54 127L58 92L58 129L64 126L69 83L68 123L75 119L79 65Z';
export function BackHair({ face: f }: { face: Face }) {
  const d =
    f.cut === 'natural'
      ? curls
      : f.cut === 'puff'
        ? 'M71 32Q63 27 69 20Q67 12 80 12Q86 4 94 9Q103 3 110 10Q120 7 124 16Q136 19 128 33Z'
        : f.cut === 'ponytail'
          ? 'M80 45Q51 42 50 77Q51 111 39 118L48 115L43 123Q73 118 70 81Z'
          : f.cut === 'bun'
            ? 'M80 32C77 5 121 5 120 32Z'
            : f.cut === 'long' || f.cut === 'fringe'
              ? 'M58 53Q52 112 40 155L52 152L49 162L80 143L100 119L124 141L150 159L145 147L159 154Q147 113 142 55Q132 13 100 17Q64 14 58 53Z'
              : f.cut === 'bob' || f.cut === 'lob'
                ? 'M58 55Q49 120 55 118Q70 132 100 120Q142 126 149 110L140 51Q137 17 99 19Q60 20 58 55Z'
                : null;
  if (f.cut === 'locs' || f.cut === 'braids')
    return (
      <>
        {[0, 1].map((i) => (
          <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : undefined}>
            <path d={locks} fill={f.hair} stroke={rim} strokeWidth="3.6" />
            <path d={locks} fill={f.hair} stroke={ink} strokeWidth="1.3" />
            {[0, 1, 2].map((i) => (
              <g key={i} transform={'translate(' + i * 9 + ' 0)'}>
                <path d="M60 49 Q55 60 55 86L51 122" stroke={ink} strokeWidth="8" fill="none" strokeLinecap="round" />
                <path
                  d="M60 49 Q55 60 55 86L51 122"
                  stroke={tint(f.hair, 0.06)}
                  strokeWidth="6.8"
                  fill="none"
                  strokeDasharray={f.cut === 'braids' ? '1 2' : '7 2'}
                  strokeLinecap="round"
                />
                <path
                  d="M58 54Q54 65 54 86L50 121"
                  stroke={tint(f.hair, 0.24)}
                  strokeDasharray={f.cut === 'braids' ? '1.6 2' : '5 3'}
                  strokeWidth="1"
                  fill="none"
                />
              </g>
            ))}
          </g>
        ))}
      </>
    );
  if (!d) return null;
  return (
    <>
      <path d={d} fill={f.hair} stroke={rim} strokeWidth="3.6" />
      <path d={d} fill={f.hair} stroke={ink} strokeWidth="1.15" />
      {f.cut === 'natural' && (
        <path
          d="M48 84Q46 73 58 72Q51 75 48 84M54 58Q51 46 65 44Q57 50 54 58M52 104Q49 92 60 91Q53 95 52 104M140 55Q150 55 148 67Q146 59 140 55M142 72Q153 70 155 84Q150 75 142 72M138 101Q145 90 152 101Q144 97 138 101"
          fill={tint(f.hair, 0.24)}
        />
      )}
      {f.cut === 'bob' && <path d="M58 72Q53 120 76 119L66 112L70 99Z" fill={tint(f.hair, 0.25)} />}
    </>
  );
}

function Hair({ face: f, outline = false }: { face: Face; outline?: boolean }) {
  const hi = mix(f.hair, f.hair === '#172137' ? '#ACB8DF' : '#FFD1A0', f.hair === '#172137' ? 0.3 : 0.38);
  const base = 'M69 61L67 35Q69 18 98 16Q127 16 133 35L131 61L124 39L116 35H84L76 39Z';
  const parted = 'M68 64C46 9 151 9 132 64L125 50Q114 38 97 36L92 42L82 46L85 41Q74 46 68 64Z';
  const bob = 'M55 97Q47 18 97 13Q147 8 137 72L124 48L120 30Q87 42 64 72Q56 81 55 97Z';
  const styles = {
    bob,
    long: 'M56 109Q44 8 100 15Q153 10 144 107L136 98Q135 52 101 34Q67 52 65 98Z',
    fringe: 'M56 104Q49 12 100 13Q146 12 142 98L131 56L124 48L122 52L106 50L101 43L101 51L72 52Z',
    lob: 'M55 98Q46 12 99 15Q146 13 142 99L133 83L130 57Q119 39 89 31Q71 43 67 72Z',
    puff: parted,
    pixie:
      'M68 65Q50 25 79 20Q93 10 109 17Q130 10 139 26L132 24Q145 39 132 62L123 41L112 32Q98 48 78 51L82 44Q72 50 68 65Z',
    bun: parted,
    ponytail: parted,
    natural:
      'M68 65Q56 58 61 48Q58 36 70 34Q71 23 81 25Q90 15 100 21Q112 16 119 24Q131 21 133 34Q145 38 139 50Q145 59 133 66L127 55Q120 54 123 46Q112 47 111 40Q105 45 100 39Q93 46 85 41Q81 49 74 46L73 54Z',
    crop: 'M69 63L66 44Q61 38 64 34Q62 27 69 26Q69 20 75 21Q77 14 85 17Q90 12 96 15Q102 10 107 15Q114 11 118 17Q126 15 128 22Q136 23 134 31Q138 36 133 43L131 63L123 39Q100 33 77 39Z',
    quiff: 'M68 61L65 34Q61 21 77 19Q86 6 109 15Q132 10 138 29L132 25L132 61L123 36L117 32Q101 40 77 34Z',
    shaved: '',
    receding:
      'M68 62L64 47Q61 17 97 16Q141 15 136 47L132 62L126 37Q123 27 117 27L112 31Q101 26 89 31L85 26Q75 26 73 47Z',
    taper: 'M68 59L65 35L70 24Q84 15 100 18Q119 14 131 29L134 39L131 60L124 38Q101 33 78 38Z',
    twists: 'M69 61L65 45Q57 39 62 31Q61 18 73 18Q84 10 98 12Q122 9 128 22Q141 28 135 43L132 61L125 40L77 38Z',
    braids: base,
    cornrows: base,
    fro: 'M68 61L63 58Q52 57 54 48Q43 41 52 33Q46 22 57 21Q58 10 70 13Q77 4 85 10Q92 3 101 8Q114 3 118 11Q133 7 135 18Q147 15 146 29Q156 32 147 45Q148 54 135 55L132 62L127 43Q120 46 115 40Q108 45 101 41Q92 47 88 40Q80 47 74 44Z',
    waves:
      'M68 61L65 41Q56 19 81 19Q88 13 96 16Q106 10 115 17Q132 15 136 34L132 33L131 61L124 37L115 35L111 39L109 35Q97 38 85 36L77 39Z',
    part: 'M68 60 Q58 41 65 31L60 33Q61 19 76 17Q87 6 104 12Q116 7 122 16Q135 13 139 27L132 24Q138 40 131 60L125 40L112 29 Q99 35 90 32L76 39Z',
    fade: base,
    curls:
      'M68 61L64 49Q54 45 58 36Q53 28 62 24Q62 15 71 17Q75 8 83 12Q91 4 100 11Q110 5 116 11Q128 8 130 18Q141 17 138 29Q146 34 140 42Q143 50 133 52L132 61L125 43Q120 47 116 40Q109 45 104 39Q97 46 91 40Q82 48 77 43Z',
    locs: base,
    flat: 'M68 60L65 24Q64 17 71 16Q99 8 129 16Q136 17 135 25L132 60L123 36Q101 32 77 36Z',
    buzz: 'M68 62Q58 19 100 20Q142 19 132 62L125 44L117 38Q99 34 82 38L75 44Z',
  };
  const d = styles[f.cut];
  if (!d) return null;
  if (outline)
    return ['natural', 'bob', 'long', 'lob', 'fringe'].includes(f.cut) ? null : (
      <path d={d} stroke={rim} strokeWidth="3.6" fill={f.hair} />
    );
  return (
    <g strokeLinejoin="round">
      <path d={d} stroke={ink} strokeWidth="1.1" fill={f.hair} />
      {f.cut === 'braids' || f.cut === 'cornrows' || f.cut === 'twists' || f.cut === 'locs' ? (
        <Plaits face={f} hi={hi} />
      ) : f.cut === 'receding' ? (
        <path d="M65 47Q64 17 99 19L91 21L97 22Q74 22 65 47M121 23Q137 27 134 46Z" fill={rim} opacity=".76" />
      ) : f.woman ? (
        <path
          fill={hi}
          d={
            f.cut === 'natural'
              ? 'M65 48Q64 36 76 38Q69 40 65 48M74 32Q81 24 89 30Q78 29 74 32M97 30Q105 22 113 30Q106 27 97 30M116 34Q124 30 129 40Q121 34 116 34'
              : f.cut === 'bob' || f.cut === 'long'
                ? 'M55 73Q63 23 104 17Q74 26 63 59Q83 30 113 24Q86 35 55 73M124 20Q134 25 135 48Z'
                : 'M68 47Q68 30 91 26Q77 34 68 47M90 22Q96 14 110 19Q96 19 90 22M111 30Q125 27 132 44Q126 33 111 30'
          }
        />
      ) : f.cut === 'crop' || f.cut === 'curls' || f.cut === 'fro' ? (
        <g fill={hi}>
          <path d="M68 33Q69 26 78 28Q73 28 68 33M78 24Q84 16 91 22Q84 20 78 24M91 20Q98 13 104 20Q97 18 91 20M105 26Q110 19 114 25Q110 23 105 26M77 34Q82 29 88 31Q82 31 77 34" />
        </g>
      ) : f.cut === 'part' || f.cut === 'waves' || f.cut === 'quiff' ? (
        <path
          fill={hi}
          d="M66 38Q69 15 99 16Q83 18 77 28Q86 21 103 20Q83 26 73 34L77 29ZM115 18Q131 21 131 38Q125 25 115 18"
        />
      ) : (
        <path
          fill={hi}
          d={
            f.cut === 'buzz' || f.cut === 'fade'
              ? 'M72 38Q80 20 107 24Q93 24 87 29L94 29Q81 31 72 38'
              : 'M70 32L70 21Q93 14 118 19L86 22L94 23L76 26Z'
          }
        />
      )}
    </g>
  );
}

function Plaits({ face: f, hi }: { face: Face; hi: string }) {
  const twists = f.cut === 'twists',
    rows = f.cut === 'braids' || f.cut === 'cornrows';
  const count = twists ? 10 : rows ? 9 : 8;
  return (
    <g strokeLinecap="round" fill="none">
      {Array.from({ length: count }, (_, i) => {
        const x = (i - (count - 1) / 2) * (twists ? 7 : rows ? 7.25 : 8.6);
        const y = 13 + Math.abs(x) * 0.23;
        const end = twists ? 41 + ((i * 7) % 9) : rows ? 31 + Math.abs(x) * 0.22 : 36 + Math.abs(x) * 0.38;
        const path = rows
          ? `M${100 + x * 0.87} ${y} Q${100 + x * 1.1} 24 ${100 + x} ${end}`
          : `M${100 + x * 0.36} ${y} Q${100 + x * 0.73} 29 ${100 + x} ${end}`;
        return (
          <g key={i}>
            <path d={path} stroke="#0A1323" strokeWidth={rows ? 6.9 : 9.2} />
            <path d={path} stroke={tint(f.hair, 0.07)} strokeWidth={rows ? 5.8 : 7.6} />
            <path
              d={path}
              stroke={hi}
              strokeWidth="1.3"
              strokeDasharray={rows ? '1 2' : '3 3'}
              transform="translate(-1.4 0)"
            />
            <path
              d={path}
              stroke={ink}
              strokeWidth="1.6"
              strokeDasharray={rows ? '1 2' : '2 4'}
              transform="translate(1.6 1)"
            />
          </g>
        );
      })}
    </g>
  );
}

const lips = {
  focused: 'M86 92L95 88.5L100 89.4L105 88.5L114 92L105 91.3L100 92.5L95 91.3Z',
  calm: 'M86 90L96 87.7L100 89L104 87.7L114 90L105 92L100 93L94 92Z',
  wry: 'M86 90L96 88.5L100 89.6L104 88.5L114 87L110 91L101 93L94 92Z',
  smile: 'M85 88Q92 90 96 88.5L100 90L104 88.5Q110 90 115 88Q100 101 85 88',
  grin: 'M85 87Q100 90.7 115 87 Q100 106 85 87',
};
const lines = {
  focused: 'M86 92 Q100 88.5 114 92 Q100 91 86 92',
  calm: 'M86 90Q100 91 114 90Q100 93.5 86 90',
  wry: 'M86 90Q104 92 114 87Q108 94 86 90',
  smile: 'M85 88Q100 94 115 88Q100 97 85 88',
  grin: 'M85 87Q100 91 115 87Q100 103 85 87',
};

export function FaceArt({ face: f, mouth, uid, padded }: { face: Face; mouth: Mouth; uid: string; padded: boolean }) {
  const { skin, shadow, light, hair, iris, beard, jaw } = f;
  const corner = jaw + [1, 2.5, -0.5, 3.5, 4][f.shape];
  const chinWidth = jaw * 0.53;
  const fullness = f.fullness;
  const cheek = 29 + f.cheek * 1.3 + fullness * 1.2;
  const bottom = 111.5 + f.chin * 2.5;
  const squared = f.shape === 4;
  const turn = squared ? 102 : f.shape === 3 ? 98 : 96;
  const head = `M68 59C66 21 80 21 100 21S134 21 132 59 L131 77
  Q${100 + cheek} 89 ${100 + corner} ${turn}
  Q${squared ? 100 + corner : 117} ${squared ? 106 : 102} ${100 + chinWidth} ${bottom - 2.7}
  Q${100 + chinWidth - 3} ${bottom} 100 ${bottom} T${100 - chinWidth} ${bottom - 2.7}
  Q${squared ? 100 - corner : 83} ${squared ? 106 : 102} ${100 - corner} ${turn}
  Q${100 - cheek} 89 69 77Z`;
  const beardLine =
    beard === 1 || beard === 6
      ? 'M65 63L72 71Q76 79 85 85L90 91Q100 95 110 91L115 85Q124 79 128 71L135 63V115H65Z'
      : beard === 3
        ? 'M66 72L74 85L88 100L92 102Q100 99 108 102L112 100L126 85L134 72V115H66Z'
        : 'M65 74L83 96L88 101L87 98L92 101L92 99L96 101H104L108 99L108 101L113 98L112 101L117 96L135 74V115H65Z';
  const brow = (mouth === 'focused' ? 2 : mouth === 'grin' ? -1 : 0) + (f.brow === 2 ? 2 : 0);
  return (
    <g transform={'translate(100 0) scale(' + f.width + ' 1) translate(-100 0)'}>
      <defs>
        <clipPath id={uid + 'jaw'}>
          <path d={head} />
        </clipPath>
        <pattern id={uid + 'stubble'} width="2" height="2" patternUnits="userSpaceOnUse">
          <circle cx=".5" cy=".5" r=".53" fill={ink} />
          <circle cx="1.5" cy="1.5" r=".53" fill={ink} />
        </pattern>
      </defs>
      <Hair face={f} outline />
      <path d={head} fill={ink} transform="translate(0 3.3)" />
      {!['natural', 'bob', 'long', 'lob', 'fringe'].includes(f.cut) && (
        <path
          d="M69 64L68 60Q65 20 100 21Q135 20 132 60L131 64M69 75Q69 85 76 94M131 75Q131 85 124 94"
          stroke={rim}
          strokeWidth="3.5"
          fill="none"
        />
      )}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
          <path d="M71 65Q60 56 63 71Q64 85 72 84Z" fill={skin} stroke={rim} strokeWidth="3" />
          <path d="M71 65Q60 56 63 71Q64 85 72 84Z" fill={skin} stroke={ink} strokeWidth="1" />
          <path d="M69 67Q63 62 66 76L68 71L69 80Z" fill={shadow} />
        </g>
      ))}
      <path d={head} fill={skin} />
      <g clipPath={'url(#' + uid + 'jaw)'}>
        <path fill={light} d="M68 75L70 62L79 51L85 39L80 42L85 25H67ZM74 75Q79 72 86 73L82 77L77 78Z" />
        <path
          fill={shadow}
          d="M115 28L117 54L108 56L105 65L111 72Q119 78 125 76L120 94Q117 101 106 106L100 108L100 118H136V26Z"
        />
        <path
          fill={shadow}
          opacity=".65"
          d="M68 63L72 81Q76 95 88 102Q96 108 112 103L110 115H68ZM93 95Q100 97 107 95Q102 99 93 95"
        />
        <path fill={light} opacity=".6" d="M92 102Q98 99 105 100L102 101.5H95Z" />
        <path fill={'url(#' + uid + 'stubble)'} d="M121 30L120 48L132 61V32Z" />
        {f.age >= 35 && (
          <path
            d={
              f.age >= 55
                ? 'M86 38Q101 35 114 38M83 42Q100 39 116 42M84 46Q99 43 110 46M84 80Q78 85 79 91M116 80Q122 85 121 91M75 67L71 66M75 68L71 70M125 68L129 70'
                : 'M86 47Q100 44 114 47'
            }
            fill="none"
            stroke={shadow}
            strokeWidth=".65"
          />
        )}
        {beard !== 0 && beard !== 4 && beard !== 7 && (
          <path d={beardLine} fill={beard === 6 ? 'url(#' + uid + 'stubble)' : hair} />
        )}
        {beard === 1 && (
          <path
            d="M74 79L78 91L88 99L86 93L94 98L84 87L84 91L79 85L80 90ZM126 79L122 91L112 99L114 93L106 98L116 87L116 91L121 85L120 90Z"
            fill={tint(hair, 0.17)}
          />
        )}
      </g>
      <path d={head} fill="none" stroke={ink} strokeWidth="1" />
      <Hair face={f} />
      {f.detail === 1 && (
        <g fill={shadow}>
          {[0, 1].map((i) => (
            <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : undefined}>
              <circle cx="77" cy="74" r=".6" />
              <circle cx="80" cy="72" r=".5" />
              <circle cx="84" cy="75" r=".65" />
              <circle cx="89" cy="73" r=".7" />
              <circle cx="81" cy="78" r=".5" />
              <circle cx="87" cy="77" r=".45" />
            </g>
          ))}
        </g>
      )}
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={'translate(' + (100 + (side ? 1 : -1) * f.spacing) + ' 65) scale(' + (side ? -1 : 1) + ' 1)'}
        >
          <path d="M-11 1L-7 -5L4 -7L8 -4L10 0L7 2L2 -1Z" fill={shade(shadow, 0.22)} opacity=".7" />
          <path d="M-8 1Q-1 -5.8 7.5 1Q0 4.5 -8 1" fill={rim} stroke={ink} strokeWidth=".7" />
          <circle r="2.75" fill={iris} stroke={ink} strokeWidth=".7" />
          <circle r="1.7" fill={ink} />
          <circle cx="-.9" cy="-1" r=".78" fill="white" />
          <path d="M-9 1Q-1 -7 8 1Q0 -4 -6 1L-9 1" fill={ink} />
          <path d="M-6 4Q0 7 6 3Q2 6 -6 4" fill={shade(shadow, 0.32)} />
          <path
            d={
              f.brow === 1
                ? `M-11 -6L-6 -10L7 ${-10 + brow}L9 ${-7 + brow}L-6 -7Z`
                : `M-11 -4Q-7 -11 -2 -10L8 ${-9 + brow}L10 ${(f.brow === 3 ? -5 : -6) + brow}L7 ${(f.brow === 3 ? -4 : -6) + brow}L-4 -7Z`
            }
            fill={shade(hair, 0.15)}
            transform={f.woman ? 'translate(0 -3) scale(1 .57)' : undefined}
          />
          {f.woman && <path d="M-6 -2L-12 -3L-8 1Z" fill={ink} />}
        </g>
      ))}
      <path d="M103 62L104 72L109 78L103 80L100 82L92 79L94 77L100 78L105 76L102 71Z" fill={shadow} />
      <path d="M99 68L97 75L94 77L98 76L97 78L101 75L99 75Z" fill={light} />
      <path d="M93 76Q92 79 96 78L100 80L104 78Q108 79 107 76Q109 80 105 80L100 81.4L95 80Q91 80 93 76" fill={ink} />
      {padded && f.detail === 2 && (
        <path data-gear="eye-black" d="M77 72L90 73L89 77L78 75ZM123 72L110 73L111 77L122 75Z" fill={ink} />
      )}
      {padded && f.detail === 3 && (
        <path
          data-gear="nose-strip"
          d="M94 71L100 69L106 71L107 74L100 72L93 74Z"
          fill={rim}
          stroke={ink}
          strokeWidth=".55"
        />
      )}
      {f.glasses && (
        <g fill="none" stroke={ink} strokeWidth="1.45">
          <path d="M68 62H72Q81 58 96 62L94 70Q86 75 75 71L72 62M96 64Q100 62 104 64M132 62H128Q119 58 104 62L106 70Q114 75 125 71L128 62" />
        </g>
      )}
      <path
        d={lips[mouth]}
        fill={mix(shadow, f.woman ? '#AB263D' : '#832E31', 0.52)}
        transform={f.woman ? 'translate(-5 -27) scale(1.05 1.3)' : undefined}
      />
      <path d={lines[mouth]} fill={ink} />
      {mouth !== 'grin' && <path d="M91 91.8Q100 95 109 91.8L104 94H96Z" fill={shadow} />}
      {mouth === 'grin' && <path d="M87 88Q100 91 113 88Q100 97 87 88" fill="#FFFDF6" />}
      {(beard === 1 || beard === 2 || beard === 4) && (
        <g fill={hair}>
          {beard === 4 && f.age > 45 && (
            <path d="M100 82Q78 80 82 98L88 88L100 86L112 88L118 98Q122 80 100 82Z" fill={hair} stroke={ink} />
          )}
          <path d="M99.6 83L98 85L90 87L83 90Q86 82 99.6 83M100.4 83L102 85L110 87L117 90Q114 82 100.4 83" />
          {beard !== 4 && <path d="M94 97H106L103 99H97Z" />}
        </g>
      )}
    </g>
  );
}
