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
export const cuts = ['crop', 'waves', 'part', 'fade', 'curls', 'locs', 'flat', 'buzz'] as const;

export const womensCuts = ['bob', 'bun', 'natural', 'ponytail', 'long'] as const;
export type Cut = (typeof womensCuts)[number] | (typeof cuts)[number];
export function features(id: string, age: number, weight: number, woman = false) {
  const roll = (key: string, n: number) => pick(id, key, 10007) % n;
  const tone = roll('skin', tones.length);
  const [skin, shadow, light] = tones[tone];
  const options = woman ? womensCuts : cuts;
  const cut: Cut = options[roll('cut', options.length)];
  const color = hairColors[roll('hair', cut === 'locs' || roll('shade', 10) < 6 ? 2 : 5)];
  const hair = mix(color, '#A5A7AE', Math.min(0.9, Math.max(0, (age - 42 + roll('age', 10)) / 30)));
  const beard = woman ? 0 : roll('beard', 8);
  const iris = ['#995A33', '#72412D', '#678796', '#83804D', '#72412D'][roll('iris', 5)];
  const fullness = Math.max(-0.6, Math.min(1, (weight - 235) / 115));
  return {
    skin,
    shadow,
    light,
    hair,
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
    spacing: 14 + roll('eyes', 4),
    brow: roll('brows', 3),
  };
}
export type Face = ReturnType<typeof features>;

const curls =
  'M55 109Q42 108 47 94Q38 89 47 75Q41 65 51 58Q46 43 58 41Q57 27 68 27Q69 16 82 18Q88 9 100 14Q114 9 122 18Q135 16 136 28Q149 31 145 44Q155 48 151 58Q162 65 154 76Q164 85 155 94Q161 108 147 109Q144 119 133 116H68Q53 120 55 109Z';
const locks = 'M65 51Q50 62 51 90L47 128L54 127L59 92L58 129L64 126L70 83L68 123L75 119L79 65Z';
export function BackHair({ face: f }: { face: Face }) {
  const d =
    f.cut === 'natural'
      ? curls
      : f.cut === 'ponytail'
        ? 'M80 45Q51 42 50 77Q51 111 39 118L48 115L43 123Q73 118 70 81Z'
        : f.cut === 'bun'
          ? 'M80 32C77 5 121 5 120 32Z'
          : f.cut === 'bob' || f.cut === 'long'
            ? 'M58 55Q49 120 55 118Q70 132 100 120Q142 126 149 110L140 51Q137 17 99 19Q60 20 58 55Z'
            : null;
  if (f.cut === 'locs')
    return (
      <>
        {[0, 1].map((i) => (
          <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : undefined}>
            <path d={locks} fill={f.hair} stroke={rim} strokeWidth="3.6" />
            <path d={locks} fill={f.hair} stroke={ink} strokeWidth="1.3" />
            <path
              d="M61 59Q56 65 51 125M64 62L61 123M74 75L71 119"
              stroke={tint(f.hair, 0.2)}
              strokeDasharray="5 2"
              strokeWidth="1.4"
              fill="none"
            />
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

function Hair({ face: f }: { face: Face }) {
  const hi = tint(f.hair, 0.23);
  const base = 'M69 62 Q60 19 85 16 Q100 11 116 16 Q139 18 131 62 L123 42 Q100 33 77 42Z';
  const parted = 'M68 60C46 4 151 5 132 60L125 44Q113 31 102 32L94 39L93 36L85 40Q76 40 68 60Z';
  const bob = 'M56 102Q51 42 72 30Q96 13 123 27Q144 36 137 80L123 55L120 42Q62 69 56 102Z';
  const styles = {
    bob,
    long: bob,
    bun: parted,
    ponytail: parted,
    natural:
      'M68 65Q56 58 61 48Q58 36 70 34Q71 23 81 25Q90 15 100 21Q112 16 119 24Q131 21 133 34Q145 38 139 50Q145 59 133 66L127 55Q120 54 123 46Q112 47 111 40Q105 45 100 39Q93 46 85 41Q81 49 74 46L73 54Z',
    crop: 'M68 61L65 42Q58 37 63 31Q60 24 67 23Q66 16 75 17Q79 10 85 13Q93 6 100 11Q107 6 114 12Q124 9 127 17Q134 15 135 25Q143 31 135 41L132 61L124 36Q100 30 76 36Z',
    waves: 'M68 61Q57 38 66 24Q75 8 98 13Q111 7 122 15Q135 15 138 26L132 24Q139 34 132 61L124 40L118 34Q93 42 76 34Z',
    part: 'M68 60 Q58 41 65 31L60 33Q61 19 76 17Q87 6 104 12Q116 7 122 16Q135 13 139 27L132 24Q138 40 131 60L125 40L112 29 Q99 35 90 32L76 39Z',
    fade: base,
    curls:
      'M68 61L64 49Q54 45 58 36Q53 28 62 24Q62 15 71 17Q75 8 83 12Q91 4 100 11Q110 5 116 11Q128 8 130 18Q141 17 138 29Q146 34 140 42Q143 50 133 52L132 61L125 43Q120 47 116 40Q109 45 104 39Q97 46 91 40Q82 48 77 43Z',
    locs: base,
    flat: 'M68 60L65 24Q64 17 71 16Q99 8 129 16Q136 17 135 25L132 60L123 36Q101 32 77 36Z',
    buzz: 'M68 62Q58 19 100 20Q142 19 132 62L125 44L117 38Q99 34 82 38L75 44Z',
  };
  const d = styles[f.cut];
  return (
    <g strokeLinejoin="round">
      {!f.woman && <path d={d} stroke={rim} strokeWidth="3.3" fill={f.hair} />}
      <path d={d} stroke={ink} strokeWidth="1.1" fill={f.hair} />
      {f.woman ? (
        <path
          fill={hi}
          d={
            f.cut === 'natural'
              ? 'M65 48Q64 36 76 38Q69 40 65 48M74 32Q81 24 89 30Q78 29 74 32M97 30Q105 22 113 30Q106 27 97 30M116 34Q124 30 129 40Q121 34 116 34'
              : f.cut === 'bob' || f.cut === 'long'
                ? 'M56 81Q63 32 103 27Q73 38 68 60Q87 38 112 36Q85 48 56 81M124 31Q138 37 133 61Z'
                : 'M68 47Q68 30 91 26Q77 34 68 47M90 22Q96 14 110 19Q96 19 90 22M111 30Q125 27 132 44Q126 33 111 30'
          }
        />
      ) : f.cut === 'locs' ? (
        Array.from({ length: 11 }, (_, i) => {
          const x = (i - 5) * 7;
          const end = 43 + Math.cos(i * 1.9) * 5;
          const path =
            'M' +
            (100 + x * 0.43) +
            ' ' +
            (16 + Math.abs(x) * 0.22) +
            ' Q' +
            (98 + x * 0.93) +
            ' 25 ' +
            (97 + x) +
            ' ' +
            end;
          return (
            <g key={i} strokeLinecap="round" fill="none">
              <path d={path} stroke={ink} strokeWidth="9" />
              <path d={path} stroke={tint(f.hair, 0.06)} strokeWidth="7.4" />
              <path d={path} stroke={hi} strokeWidth="1.25" strokeDasharray="4 3" />
            </g>
          );
        })
      ) : f.cut === 'crop' || f.cut === 'curls' ? (
        <g fill={hi}>
          <path d="M67 31Q68 22 80 24Q73 25 67 31M76 21Q80 14 87 20Q81 18 76 21M87 17Q92 10 99 17Q91 14 87 17M105 22Q107 15 116 22Q110 20 105 22M122 29Q125 22 132 31Q126 27 122 29M79 34Q82 26 91 29Q85 29 79 34" />
        </g>
      ) : f.cut === 'part' || f.cut === 'waves' ? (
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

export function FaceArt({ face: f, mouth, uid }: { face: Face; mouth: Mouth; uid: string }) {
  const { skin, shadow, light, hair, iris, beard, jaw } = f;
  const corner = jaw + [0, 1.5, -1.5, 3][f.shape];
  const cheek = 71 - f.cheek * 1.4;
  const bottom = 111 + f.chin * 2;
  const head =
    'M68 59C66 21 80 21 100 21S134 21 132 59L131 76Q' +
    (200 - cheek) +
    ' 89 ' +
    (100 + corner) +
    ' 97L112 ' +
    (bottom - 4) +
    'Q108 ' +
    bottom +
    ' 100 ' +
    bottom +
    'T88 ' +
    (bottom - 4) +
    'L' +
    (100 - corner) +
    ' 97Q' +
    cheek +
    ' 89 69 76Z';
  const beardLine =
    beard === 1 || beard === 6
      ? 'M65 66L78 79L91 87L100 91L109 87L122 79L135 66V114H65Z'
      : 'M65 74L83 96L91 101L90 98L96 101H104L110 98L109 101L117 96L135 74V114H65Z';
  const brow = mouth === 'focused' ? 3 : mouth === 'grin' ? -1 : f.brow * 0.7;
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
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
          <path d="M71 65Q60 56 63 71Q64 85 72 84Z" fill={skin} stroke={rim} strokeWidth="3" />
          <path d="M71 65Q60 56 63 71Q64 85 72 84Z" fill={skin} stroke={ink} strokeWidth="1" />
          <path d="M69 67Q63 62 66 76L68 71L69 80Z" fill={shadow} />
        </g>
      ))}
      <path d={head} stroke={rim} strokeWidth="3" fill={skin} />
      <g clipPath={'url(#' + uid + 'jaw)'}>
        <path fill={light} d="M67 67L74 48L73 54L84 41L82 47L92 29H67ZM73 76Q80 71 87 73L81 77L76 78Z" />
        <path fill={shadow} d="M115 28L118 53L106 56L104 65L110 72Q119 79 126 76L120 91L111 104L99 111L136 114V26Z" />
        <path
          fill={shadow}
          opacity=".65"
          d="M68 63L73 80L72 77L77 85L81 94L94 108H88L69 90ZM94 97Q100 99 106 97L103 99H97Z"
        />
        <path fill={light} opacity=".6" d="M92 103Q98 100 106 102L102 104H95Z" />
        <path fill={'url(#' + uid + 'stubble)'} d="M119 33L120 46L132 59V32Z" />
        {f.age >= 35 && (
          <path
            d={
              f.age > 49
                ? 'M84 45Q101 42 116 45M88 49Q101 47 112 49M84 80Q78 85 79 91M116 80Q122 85 121 91'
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
            d="M71 77L78 94L85 99L83 95L95 102L91 98L105 101L101 104L118 94L114 99L127 82L119 94L126 88L111 104L101 107L88 103L74 92Z"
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
          <path d="M-9 1Q-1 -6.2 8 1Q2 5.6 -9 1" fill={rim} stroke={ink} strokeWidth=".7" />
          <circle r="3.1" fill={iris} stroke={ink} strokeWidth=".7" />
          <circle r="1.9" fill={ink} />
          <circle cx="-.9" cy="-1" r=".78" fill="white" />
          <path d="M-11 1Q-1 -8 9 1Q0 -3.9 -7 1L-11 1" fill={ink} />
          <path d="M-6 4Q0 7 6 3Q2 6 -6 4" fill={shade(shadow, 0.32)} />
          <path
            d={'M-11 -6Q-6 -13 -1 -11L7 ' + (-10 + brow) + 'L10 ' + (-6 + brow) + 'L-3 -8Z'}
            fill={shade(hair, 0.35)}
            transform={f.woman ? 'translate(0 -3) scale(1 .57)' : undefined}
          />
          {f.woman && <path d="M-6 -2L-12 -3L-8 1Z" fill={ink} />}
        </g>
      ))}
      <path d="M103 62L104 72L109 78L103 80L100 82L92 79L94 77L100 78L105 76L102 71Z" fill={shadow} />
      <path d="M99 68L97 75L94 77L98 76L97 78L101 75L99 75Z" fill={light} />
      <path d="M92 76Q91 79 95 78L100 80L105 78Q109 79 108 76Q111 81 105 81L100 82.5L95 81Q89 81 92 76" fill={ink} />
      {f.detail === 2 && <path d="M77 72L90 73L89 77L78 75ZM123 72L110 73L111 77L122 75Z" fill={ink} />}
      {f.detail === 3 && (
        <path d="M94 71L100 69L106 71L107 74L100 72L93 74Z" fill={rim} stroke={ink} strokeWidth=".55" />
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
