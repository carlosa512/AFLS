import { Cornrows, FadeTop, Locs, locksTop, LongHair, scallop } from './texture';
import { contrast, mix, shade, tint } from '../color';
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
  ['#E79659', '#AC583F', '#FEBD72'],
];
// Espresso was #362331, a purple that read wrong on every cut in review.
export const hairColors = ['#172137', '#35261F', '#51382F', '#A46332', '#B78344'];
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
  'sponge',
  'locfade',
  'burst',
  'textured',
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
  'sponge',
  'locfade',
  'burst',
]);
// Short cuts are faded: below this height the cut's own sides are clipped to
// stubble that thins out toward the ears (a high fade near 45, a low taper
// near 56). A cut whose top hangs out over the sides fades below the overhang.
export const FADES: Partial<Record<Cut, number>> = {
  fade: 47,
  taper: 56,
  twists: 50,
  curls: 53,
  crop: 53,
  waves: 56,
  part: 56,
  quiff: 55,
  flat: 50,
  sponge: 47,
  locfade: 49,
  burst: 40,
  textured: 50,
};
export function cutsFor(tone: number, woman = false): readonly Cut[] {
  const styles: readonly Cut[] = woman ? womensCuts : cuts;
  if (woman) return styles;
  return styles.filter((cut) => (tone >= 2 && tone <= 5) || !textured.has(cut));
}
export const eyeSpacing = [13.25, 13.95, 14.7];
export const irises = ['#72412D', '#995A33', '#577480', '#74603A', '#465C49', '#482B24'];
// The automatic palette is weighted separately from the colour picker.
export function rolledIris(tone: number, index: number) {
  const pool = tone >= 2 && tone <= 5 ? [5, 0, 5, 0, 5, 0, 0, 5, 0, 5] : [0, 0, 1, 3, 0, 2, 3, 2, 0, 4];
  return irises[pool[index % pool.length]];
}
// Hair greys late and not for everyone: nothing before 50, then by a seeded
// chance salt and pepper in the 50s, grey from the late 50s and white from
// the mid 60s. About one in seven never greys. Each step is a clear change of
// colour rather than a slow fade.
export const greyings = ['Auto', 'None', 'Salt & pepper', 'Grey', 'White'];
export function greyStage(id: string, age: number) {
  const g = pick(id, 'grey', 10007) % 100;
  if (g >= 86) return 0;
  if (age >= 66 + g * 0.2) return 3;
  if (age >= 58 + g * 0.16) return 2;
  return age >= 50 + g * 0.12 ? 1 : 0;
}
export function greyed(color: string, stage: number) {
  return stage <= 0
    ? color
    : stage === 3
      ? mix(color, '#E6E7EA', 0.86)
      : mix(color, '#A5A7AE', stage === 1 ? 0.36 : 0.8);
}
export function features(id: string, age: number, weight: number, woman = false) {
  const roll = (key: string, n: number) => pick(id, key, 10007) % n;
  const tone = roll('skin', tones.length);
  const [skin, shadow, light] = tones[tone];
  const options = cutsFor(tone, woman);
  const chosen: Cut = options[roll('cut', options.length)];
  // Bald and receding heads belong to older men: past forty a man is more and
  // more likely to be thinning, while a young player only now and then shaves
  // his head and is almost never thinning. The high top is a throwback, rolled
  // rarely.
  const keep =
    chosen === 'receding'
      ? age >= 32
        ? 15
        : 0
      : chosen === 'shaved'
        ? age < 38
          ? 35
          : 100
        : chosen === 'flat'
          ? 20
          : 100;
  const rest = options.filter((c) => c !== 'receding' && c !== 'shaved' && c !== 'flat');
  const thinning = woman ? 0 : Math.min(55, Math.max(0, (age - 38) * 3));
  const cut: Cut = woman
    ? chosen
    : roll('thin', 100) < thinning
      ? roll('bald', 3) === 0
        ? 'shaved'
        : 'receding'
      : roll('keep', 100) < keep
        ? chosen
        : rest[roll('cut-again', rest.length)];
  const hairIndex = roll('hair', textured.has(cut) || (tone >= 3 && tone <= 5) ? 2 : 5);
  const color = hairColors[hairIndex];
  const hair = greyed(color, greyStage(id, age));
  const beard = woman ? 0 : [0, 0, 0, 1, 2, 3, 4, 5, 6, 6][roll('beard', 10)];
  const iris = rolledIris(tone, roll('iris', 10));
  const fullness = Math.max(-0.6, Math.min(1, (weight - 235) / 115));
  return {
    skin,
    shadow,
    light,
    hair,
    hairIndex,
    eye: roll('eye-shape', 3),
    tilt: [1, 2, 2, 3, 0, 2, 4, 3, 1, 2][roll('tilt', 10)],
    nose: roll('nose', 3),
    lips: roll('lips', 3),
    cut,
    beard,
    iris,
    age,
    fullness,
    woman,
    detail: roll('mark', 12),
    chin: roll('length', 3) - 1,
    cheek: roll('cheek', 3) - 1,
    // 0 none, else a frame style (Glasses); only staff wear them.
    glasses: age > 30 && roll('specs', 6) === 0 ? 1 + roll('frame', 4) : 0,
    frame: roll('frame-colour', 4),
    shape: woman ? roll('soft', 3) : roll('shape', 4),
    width: 0.945 + roll('jaw', 11) / 100 + 0.014 * fullness,
    jaw: (woman ? 17 + roll('chin', 4) : 18 + roll('chin', 6)) + fullness * 1.4,
    spacing: eyeSpacing[roll('eyes', 3)],
    brow: roll('brows', woman ? 2 : 4),
  };
}
export type Face = ReturnType<typeof features>;

const curls =
  'M55 109Q42 108 47 94Q38 89 47 75Q41 65 51 58Q46 43 58 41Q57 27 68 27Q69 16 82 18Q88 9 100 14Q114 9 122 18Q135 16 136 28Q149 31 145 44Q155 48 151 58Q162 65 154 76Q164 85 155 94Q161 108 147 109Q144 119 133 116H68Q53 120 55 109Z';
export function BackHair({ face: f }: { face: Face }) {
  const d =
    f.cut === 'natural'
      ? curls
      : f.cut === 'puff'
        ? 'M71 32Q63 27 69 20Q67 12 80 12Q86 4 94 9Q103 3 110 10Q120 7 124 16Q136 19 128 33Z'
        : f.cut === 'ponytail'
          ? 'M80 45Q51 42 50 77Q51 111 39 118L48 115L43 123Q73 118 70 81Z'
          : f.cut === 'long' || f.cut === 'fringe'
            ? 'M58 53Q52 112 40 155L52 152L49 162L80 143L100 119L124 141L150 159L145 147L159 154Q147 113 142 55Q132 13 100 17Q64 14 58 53Z'
            : f.cut === 'bob' || f.cut === 'lob'
              ? 'M58 55Q49 120 55 118Q70 132 100 120Q142 126 149 110L140 51Q137 17 99 19Q60 20 58 55Z'
              : null;
  if (f.cut === 'locs' || f.cut === 'braids') return <LongHair face={f} />;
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

function Hair({
  face: f,
  outline = false,
  fill,
  opacity,
}: {
  face: Face;
  outline?: boolean;
  // Only the cut's shape, in this fill: the stubble of a fade.
  fill?: string;
  opacity?: number;
}) {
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
    bun: 'M69.05 63.94 Q55.36 32.32 81.1 25.55 Q79.8 16.19 90.55 14.58 Q99.67 8.45 108.8 15.23 Q120.53 15.23 120.85 25.87 Q139.1 34.26 129.98 63.94 Q126.07 38.45 96.74 34.26 Q95.11 39.74 82.08 43.61 L85.66 39.74 Q74.58 42.32 69.05 63.94Z',
    ponytail: parted,
    natural:
      'M68 65Q56 58 61 48Q58 36 70 34Q71 23 81 25Q90 15 100 21Q112 16 119 24Q131 21 133 34Q145 38 139 50Q145 59 133 66L127 55Q120 54 123 46Q112 47 111 40Q105 45 100 39Q93 46 85 41Q81 49 74 46L73 54Z',
    crop: 'M69 63L66 44Q61 38 64 34Q62 27 69 26Q69 20 75 21Q77 14 85 17Q90 12 96 15Q102 10 107 15Q114 11 118 17Q126 15 128 22Q136 23 134 31Q138 36 133 43L131 63L123 39Q100 33 77 39Z',
    quiff: 'M68 61L65 34Q61 21 77 19Q86 6 109 15Q132 10 138 29L132 25L132 61L123 36L117 32Q101 40 77 34Z',
    shaved: '',
    receding:
      'M66.97 65.08 L62.82 47.93 C62.45 6.05 136.64 6.95 137.18 47.21 L132.67 64.9 L127.8 51 Q125.09 27.17 116.97 27.53 L111.55 31.86 Q101.08 26.81 89.17 32.05 L85.38 26.63 Q75.09 27.35 72.38 52.62Z',
    taper: 'M68 59L65 35L70 24Q84 15 100 18Q119 14 131 29L134 39L131 60L124 38Q101 33 78 38Z',
    twists: base,
    braids: base,
    cornrows: base,
    fro: 'M68 61L63 58Q52 57 54 48Q43 41 52 33Q46 22 57 21Q58 10 70 13Q77 4 85 10Q92 3 101 8Q114 3 118 11Q133 7 135 18Q147 15 146 29Q156 32 147 45Q148 54 135 55L132 62L127 43Q120 46 115 40Q108 45 101 41Q92 47 88 40Q80 47 74 44Z',
    waves:
      'M68 61L65 41Q56 19 81 19Q88 13 96 16Q106 10 115 17Q132 15 136 34L132 33L131 61L124 37L115 35L111 39L109 35Q97 38 85 36L77 39Z',
    part: 'M68 60 Q58 41 65 31L60 33Q61 19 76 17Q87 6 104 12Q116 7 122 16Q135 13 139 27L132 24Q138 40 131 60L125 40L112 29 Q99 35 90 32L76 39Z',
    fade: base,
    curls:
      'M68 61L64 49Q54 45 58 36Q53 28 62 24Q62 15 71 17Q75 8 83 12Q91 4 100 11Q110 5 116 11Q128 8 130 18Q141 17 138 29Q146 34 140 42Q143 50 133 52L132 61L125 43Q120 47 116 40Q109 45 104 39Q97 46 91 40Q82 48 77 43Z',
    locs: locksTop,
    flat: 'M68 60L65 24Q64 17 71 16Q99 8 129 16Q136 17 135 25L132 60L123 36Q101 32 77 36Z',
    buzz: 'M68 62Q58 19 100 20Q142 19 132 62L125 44L117 38Q99 34 82 38L75 44Z',
    sponge: `M69 62L67 44${scallop(100, 36, 33.5, 20.5, 188, 352, 11, 3.2)}L133 44L131 62L124 40Q100 34 76 40Z`,
    locfade: base,
    burst: `M75 44L73 36${scallop(100, 31, 26, 22, 192, 348, 9, 3.4)}L127 36L125 44L120 39Q100 34 80 39Z`,
    textured:
      'M68 60L65 36Q63 22 76 18Q88 10 101 13Q116 10 125 17Q136 22 135 36L132 60L126 43Q123.5 40.5 122.5 36.5Q119.5 40.8 114.5 41.6Q113.4 38 110.6 35.6Q107.6 40.2 101.8 41.4Q100.8 37.4 97.6 35.2Q94.4 39.6 88.8 40.2Q88.4 36.8 85.6 34.8Q82.4 38.8 77.4 39.6L74 43Z',
  };
  const d = styles[f.cut];
  if (!d) return null;
  // A burst fade's curls sit on a faded cap, so its stubble covers the cap.
  if (fill) return <path d={f.cut === 'burst' ? base : d} fill={fill} opacity={opacity} />;
  const rowed = f.cut === 'cornrows' || f.cut === 'braids';
  const topped = ['sponge', 'locfade', 'burst', 'textured', 'twists'].includes(f.cut);
  if (outline && (f.cut === 'locfade' || f.cut === 'twists'))
    return (
      <>
        <path d={d} stroke={rim} strokeWidth="3.6" fill={f.hair} />
        <FadeTop face={f} outline />
      </>
    );
  if (outline && f.cut === 'bob')
    return <path d="M55 97Q47 18 97 13Q147 8 137 72" stroke={rim} strokeWidth="3.5" fill={f.hair} />;
  if (outline)
    return ['natural', 'bob', 'long', 'lob', 'fringe'].includes(f.cut) ? null : (
      <path d={d} stroke={rim} strokeWidth="3.6" fill={f.hair} />
    );
  return (
    <g strokeLinejoin="round">
      <path d={d} stroke={ink} strokeWidth="1.1" fill={f.hair} />
      {f.cut === 'locs' ? (
        <Locs hair={f.hair} />
      ) : f.cut === 'bun' ? (
        <path
          fill={hi}
          d="M67.74 51.35Q67.74 32.65 89.9 29.42Q79.47 32.32 73.61 43.29 Q85.99 30.39 98.04 29.42Q76.54 40.39 67.74 51.35Z M86.97 23.94 Q92.18 13.94 105.54 17.81 Q93.81 17.48 86.97 23.94Z M101.96 30.71Q125.42 19.74 130.63 51.35Q125.09 42.32 115.64 36.52 L121.51 38.45Z"
        />
      ) : rowed ? (
        <Cornrows face={f} />
      ) : topped ? (
        <FadeTop face={f} />
      ) : f.cut === 'receding' ? (
        <path
          d="M65.34 43.78 Q65.34 32.23 78.88 22.66 Q70.4 28.98 65.34 43.78 M83.75 25.37 Q90.43 18.33 106.86 19.59 L95.13 21.76 L96.75 22.66Z M121.84 23.56 Q134.84 29.52 132.31 45.58Z"
          fill={rim}
          opacity=".76"
        />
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

const lips = {
  focused: 'M85 91L95 87L100 88L105 87L115 91L105 91L100 92L95 91Z',
  calm: 'M86 90L96 87.7L100 89L104 87.7L114 90L105 92L100 93L94 92Z',
  wry: 'M86 90L96 88.5L100 89.6L104 88.5L114 87L110 91L101 93L94 92Z',
  smile: 'M85 88Q92 90 96 88.5L100 90L104 88.5Q110 90 115 88Q100 101 85 88',
  grin: 'M88 88Q100 90.6 112 88Q100 101.5 88 88',
};
const lines = {
  focused: 'M85 91 Q100 85 115 91 Q100 90 85 91',
  calm: 'M86 90Q100 91 114 90Q100 93.5 86 90',
  wry: 'M86 90Q104 92 114 87Q108 94 86 90',
  smile: 'M85 88Q100 94 115 88Q100 97 85 88',
  grin: 'M88 88Q100 91 112 88Q100 100 88 88',
};

function Mustache({ hair, aged }: { hair: string; aged: boolean }) {
  return (
    <>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
          {aged ? (
            <>
              <path
                d="M100 83.49 Q85.2 81.5 81.59 90.71 L82.31 98.47 L85.56 90.53 L88.63 91.43 L90.25 89.99 L99.46 88.72Z"
                stroke={ink}
                strokeWidth=".7"
                fill={shade(hair, 0.25)}
              />
              <path
                d="M86.64 89.27 L91.34 84.93 L97.29 84.21 L93.68 85.84 L95.67 85.47 L88.81 88 L90.61 86.38Z"
                fill={rim}
                opacity=".45"
              />
            </>
          ) : (
            <>
              <path
                d="M100 82.95 Q86.1 81.14 84.48 90.89 L88.27 88.36 L90.97 86.92 L93.32 87.1 L98.56 85.29Z"
                fill={hair}
                stroke={ink}
                strokeWidth=".55"
              />
              <path
                d="M87.36 88 L90.79 84.39 L96.57 83.67 L92.42 84.93 L94.04 84.93 L90.07 86.56 L91.16 85.47Z"
                fill={tint(hair, 0.18)}
              />
            </>
          )}
        </g>
      ))}
    </>
  );
}

// Eyelids move independently of the pupil. The three apertures have the
// same optical centre. Both lids overlap the iris even at the widest setting.
// Measured on the originals: an almond about 13.5 wide and 5 tall, its arch
// peaking at the middle, a large iris that both lids just cut, the inner
// corner a little lower than the outer.
export function eyeGeometry(f: Pick<Face, 'eye' | 'spacing' | 'cut' | 'woman'>) {
  const distance = Math.min(f.cut === 'shaved' ? 14.05 : 14.7, Math.max(13.25, f.spacing));
  const half = [6.5, 6.8, 6.9][f.eye];
  const lift = [2.1, 2.5, 2.85][f.eye] + (f.woman ? 0.07 : 0);
  const lower = [1.5, 1.85, 2.2][f.eye];
  const radius = 2.75;
  const top = `M${-half} 0 C${-half + 2.2} ${-lift * 0.95} -2 ${-lift * 1.12} .3 ${-lift} C2.8 ${-lift * 0.92} ${half - 1.3} ${-lift * 0.45} ${half} .45`;
  const bottom = ` C${half - 2} ${lower * 1.05} ${-half + 3} ${lower * 1.1} ${-half} 0`;
  return { distance, half, lift, lower, radius, top, aperture: top + bottom + 'Z' };
}
// How far the outer corner turns up, by the face's tilt: Down, Level, Slight
// up, Up, Cat. It is a rotation of the whole eye about its centre.
export const eyeTilts = [-3.5, 0, 2.5, 5, 7.5];
// A man's eye turns up at most this far, and its lid stops short of a flick:
// a steep tilt with a winged lid read as eyeliner.
const MAN_TILT = 3.5;
function Eyes({ face: f, mouth, uid }: { face: Face; mouth: Mouth; uid: string }) {
  const { hair, shadow, iris } = f;
  const { distance, half, lift, lower, radius, top, aperture } = eyeGeometry(f);
  // The upper lid is a heavy line, thickest over the middle and outer half,
  // ending in a short flick past the outer corner; the lower lid is a fine line.
  const lid =
    top +
    ` C${half - 1.3} ${-lift * 0.45 - 0.55} 2.8 ${-lift * 0.92 - 1.3} .3 ${-lift - 1.35}` +
    ` C-2 ${-lift * 1.12 - 1.35} ${-half + 2} ${-lift * 0.95 - 1.15} ${-half - (f.woman ? 0.8 : 0.35)} .35Z`;
  const lash =
    `M${-half} 0 C${-half + 3} ${lower * 1.1} ${half - 2} ${lower * 1.05} ${half} .45` +
    ` C${half - 2} ${lower * 1.05 + 0.6} ${-half + 3} ${lower * 1.1 + 0.65} ${-half - 0.3} .15Z`;
  const furrow = mouth === 'focused' ? 1 : mouth === 'grin' ? -1 : 0;
  return (
    <>
      <defs>
        <clipPath id={uid + 'eye'}>
          <path d={aperture} />
        </clipPath>
      </defs>
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={(side ? 'translate(200 0) scale(-1 1) ' : '') + 'translate(' + (14.65 - distance) + ' 0)'}
        >
          <path
            d="M75.27 64.36 Q79.42 56.23 86.1 55.87 L94.77 56.23 L97.65 64.9 L93.32 67.97 L88.99 67.06 L82.67 62.37Z"
            fill={shadow}
            opacity=".6"
          />
          <path d="M77.98 62.55 Q84.12 56.77 91.34 61.83 Q84.12 58.22 77.98 62.55Z" fill={shadow} />
          <g transform={'translate(85.35 65) rotate(' + Math.min(eyeTilts[f.tilt], f.woman ? 9 : MAN_TILT) + ')'}>
            <path d={aperture} fill="#F7EDE0" />
            <g clipPath={'url(#' + uid + 'eye)'} data-iris="">
              <circle cx=".3" cy="-.3" r={radius} fill={iris} stroke={ink} strokeWidth=".5" />
              <circle
                cx=".3"
                cy="-.3"
                r={radius - 0.55}
                fill="none"
                stroke={shade(iris, 0.45)}
                strokeWidth=".75"
                opacity=".55"
              />
              <path d="M-1.9 .35Q-.75 1.75 2.4 .5Q.5 3 -1.9 .35" fill={tint(iris, 0.4)} opacity=".75" />
              <circle cx=".3" cy="-.3" r="1.35" fill="#0B1427" />
              <path d={top} fill="none" stroke={ink} opacity=".3" strokeWidth="2.3" />
              <circle cx={side ? 1.1 : -0.5} cy="-1" r=".62" fill="#FFFCF1" />
              <circle cx={side ? -0.6 : 1.2} cy=".55" r=".24" fill="#FFFCF1" opacity=".8" />
            </g>
            <path d={lid} fill={ink} />
            <path d={lash} fill={ink} />
            {f.woman && (
              <path
                d={`M${-half + 1.2} -1.3 Q${-half - 0.6} -.5 ${-half - 2.9} -2.3 Q${-half - 1.7} -.1 ${-half - 0.1} .45Z`}
                fill={ink}
              />
            )}
          </g>
          <path d="M79.3 67.38 Q85 69.72 90.25 67.77 Q85.37 70.52 79.3 67.38Z" fill={shadow} />
          {f.age >= 35 && (
            <path
              fill={shadow}
              d="M79.06 70.13 Q84.12 72.66 90.07 70.13 Q85.74 73.92 79.06 70.13Z M70.76 63.45 L75.81 64.9 L75.45 66.16Z M71.48 70.85 L75.45 67.79 L73.83 67.79 L76.9 67.06 L75.27 68.33 L76.53 68.33Z"
            />
          )}
          <g transform={'rotate(' + ((f.brow === 2 ? 6 : 0) + furrow * 2) + ' 85 57)'}>
            <path
              d={
                f.brow === 1
                  ? 'M75.63 58.76 Q80.32 53.53 84.84 53.89 L95.31 54.61 L97.11 58.04 L82.67 57.14Z'
                  : f.brow === 3
                    ? 'M74.91 60.2 Q79.96 51.18 86.1 53.34 L95.2 54.97 L96.65 58.94 L94.49 59.48 L82.31 57.14Z'
                    : 'M75.27 60.02 Q81.77 51.18 94.04 55.15 L96.21 58.58 Q84.3 54.43 75.27 60.02Z'
              }
              fill={browColor(f.age >= 55 ? mix(hair, '#49312D', 0.72) : shade(hair, 0.14), f.skin)}
              transform={f.woman ? 'translate(0 21.7) scale(1 .58)' : undefined}
            />
            {f.age >= 55 && (
              <path d="M96.21 51.54 L97.65 54.43 L97.11 56.05Z M95.67 59.66 L97.29 60.93 L97.11 61.65Z" fill={shadow} />
            )}
          </g>
        </g>
      ))}
    </>
  );
}
// Brows darken toward ink until they stand clear of the skin: a blond or
// copper brow on tan skin, or a dark brown one on dark skin, all but vanished.
// A beard darkens toward ink only as far as it needs to stand off the skin.
// Brown hair darkens toward a warm black: toward ink it turned navy.
function beardColor(color: string, skin: string) {
  const warm = parseInt(color.slice(1, 3), 16) > parseInt(color.slice(5, 7), 16);
  const black = warm ? '#1E1512' : ink;
  for (let t = 0; t <= 0.6; t += 0.05) {
    const c = mix(color, black, t);
    if (contrast(c, skin) >= 1.9) return c;
  }
  return mix(color, black, 0.6);
}
function browColor(color: string, skin: string) {
  const goal = Math.min(2.6, contrast(ink, skin) * 0.92);
  for (let t = 0; t <= 1; t += 0.1) {
    const c = mix(color, ink, t);
    if (contrast(c, skin) >= goal) return c;
  }
  return ink;
}
export const frameStyles = ['None', 'Frames', 'Round', 'Browline', 'Bold'];
export const frameColours = ['#121E33', '#5B3A24', '#B48A45', '#8D97A6'];
// Glasses sit on the eyes wherever the face's spacing puts them; the arms run
// back to the ears.
function Glasses({ face: f }: { face: Face }) {
  const x = eyeGeometry(f).distance;
  const colour = frameColours[f.frame] ?? ink;
  const lens = (cx: number) =>
    f.glasses === 2 ? (
      <circle cx={cx} cy="65.4" r="7.2" />
    ) : f.glasses === 3 ? (
      <>
        <path d={`M${cx - 8} 60.9Q${cx} 58.6 ${cx + 8} 60.9`} strokeWidth="2.5" />
        <path d={`M${cx - 7.8} 62Q${cx - 7.4} 71.4 ${cx} 71.4Q${cx + 7.4} 71.4 ${cx + 7.8} 62`} strokeWidth=".8" />
      </>
    ) : f.glasses === 4 ? (
      <rect x={cx - 8.4} y="59.6" width="16.8" height="11.4" rx="3.2" strokeWidth="2.2" />
    ) : (
      <path d={`M${cx - 8} 61.4Q${cx} 59.2 ${cx + 8} 61.4L${cx + 7} 69.4Q${cx} 72.6 ${cx - 7} 69.4Z`} />
    );
  return (
    <g data-gear="glasses" fill="none" stroke={colour} strokeWidth="1.3" strokeLinejoin="round">
      {lens(100 - x)}
      {lens(100 + x)}
      <path d={`M${100 - x + 7.4} 63.2Q100 60.8 ${100 + x - 7.4} 63.2`} strokeWidth="1.1" />
      <path d={`M${100 - x - 8} 62.4L68.5 61.6M${100 + x + 8} 62.4L131.5 61.6`} strokeWidth="1.1" />
      <path
        d={`M${100 - x - 3.6} 69Q${100 - x - 5.2} 64 ${100 - x - 2.6} 61.6M${100 + x + 3.6} 69Q${100 + x + 2} 64 ${100 + x + 4.6} 61.6`}
        stroke="#FFFFFF"
        strokeWidth=".7"
        opacity=".3"
      />
    </g>
  );
}

function Nose({ face: f }: { face: Face }) {
  return (
    <g
      transform={
        'translate(100 66) scale(' + [0.83, 0.96, 1.1][f.nose] + ' ' + (f.woman ? 0.96 : 1) + ') translate(-100 -66)'
      }
    >
      <path
        d="M103.25 61.83 L106.14 77.53 L100.9 79.52 L97.47 77.71 L94.95 77.71 L95.67 74.28 L92.6 78.8 L94.58 80.96 L99.46 83.13 L107.22 80.78 L101.99 70.67 L101.44 63.09Z"
        fill={f.shadow}
      />
      <path d="M97.65 67.06 L97.47 75.01 L95.13 77.53 L98.19 76.81 L100 75.19 L98.74 75.19Z" fill={f.light} />
      <path
        d="M92.78 76.45 Q90.97 81.14 96.21 80.42 Q99.82 83.67 103.97 80.42 Q108.66 81.14 107.4 76.63 Q110.65 82.95 104.51 82.23 L100 83.85 L95.67 82.23 Q89.71 82.95 92.78 76.45Z"
        fill={ink}
      />
    </g>
  );
}

// The shadow down the face's right side, which a beard takes on too.
const SHADE =
  'M114.98 20.13 L118.41 52.44 L106.68 62.37 L112.45 73.2 Q121.12 79.52 127.62 76.81 L122.2 89.27 L119.13 105.33 Q113 115.08 100.36 115.44 L100.18 121.03 L144.04 118.69 L141.88 14.9Z';
function maleHead(
  crown: string,
  cheek: number,
  corner: number,
  turn: number,
  taper: number,
  chinWidth: number,
  bottom: number,
) {
  const mid = (bottom + turn) / 2 - 1;
  return `${crown} L131 77
  Q${100 + cheek} 85 ${100 + corner} ${turn}
  Q${100 + taper} ${mid} ${100 + chinWidth} ${bottom - 2.7}
  Q${100 + chinWidth - 4} ${bottom} 100 ${bottom} T${100 - chinWidth} ${bottom - 2.7}
  Q${100 - taper} ${mid} ${100 - corner} ${turn}
  Q${100 - cheek} 85 69 77Z`;
}

// Fitted to the originals' jaw outlines: from the eyes to the chin they run 44
// to 50 units on a player, so the steps stay inside that. A full beard is
// trimmed a unit and a half shorter, because its own bulk hangs below the jaw;
// a lift on every beard, a short chin and a round head together left faces
// with no chin at all.
const CHIN_STEP = [-2, 0, 1.5];
export function jawBottom(f: Face, staff: boolean) {
  if (f.woman) return 111.5 + f.chin * 2.5 - (f.shape === 3 ? 2 : 0);
  const chin = CHIN_STEP[f.chin + 1] ?? f.chin * 3;
  const beard = f.beard === 1 ? 1.5 : 0;
  return 112 + chin + (staff ? 3 : 0) - beard - (f.shape === 3 ? 1 : 0);
}

// A symmetrical outline from its left half: the start, then lines [x, y] and
// curves [cx, cy, x, y] to the centre line; the right half is the same run
// mirrored and reversed, and the tail closes it.
function mirrored(start: number[], segs: number[][], tail: string) {
  const at = (x: number, y: number) => x + ' ' + y;
  let d = 'M' + at(start[0], start[1]);
  for (const s of segs) d += s.length === 2 ? 'L' + at(s[0], s[1]) : 'Q' + at(s[0], s[1]) + ' ' + at(s[2], s[3]);
  const ends = [start, ...segs.map((s) => s.slice(-2))];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const to = ends[i];
    d += s.length === 2 ? 'L' + at(200 - to[0], to[1]) : 'Q' + at(200 - s[0], s[1]) + ' ' + at(200 - to[0], to[1]);
  }
  return d + tail;
}

// Each beard is the face below its own edge, clipped to the jaw, so it follows
// whatever chin it is drawn on. Every one meets the hair at the sideburn: an
// edge that began below the ear read as a mask hung from it.
function beardEdge(beard: number, bottom: number, top: number) {
  const low = bottom + 8;
  const tail = 'V' + low + 'H52Z';
  // Cheeks: the full beard climbs to the cheekbone, the short one stays low.
  const cheek =
    beard === 1
      ? [
          [71.6, top],
          [72.4, 65],
          [73.8, 76.5, 79.4, 80.8],
          [83.6, 82.6],
          [87.6, 83.4, 88.4, 88.4],
        ]
      : // A short beard keeps to the jaw and chin, its cheek line low and
        // close-trimmed, rising to the moustache at the mouth's corners.
        [
          [71.2, top],
          [71.2, 71],
          [72.2, 85.5, 78.6, 89.6],
          [83.2, 88.4],
          [86.8, 85.6, 88.4, 88.6],
        ];
  if (beard === 6)
    // Stubble covers the upper lip too: a bare lip under a shadowed jaw looked
    // pasted on.
    return mirrored(
      [52, top],
      [
        [71.6, top],
        [72.4, 66],
        [73.8, 77, 80, 82],
        [85, 83.8],
        [89, 82.6, 93, 82.6],
        [97, 82.3, 100, 83.2],
      ],
      tail,
    );
  // Each side runs in under the moustache, so the two meet with no skin
  // between them, then round under the lower lip.
  return mirrored([52, top], [...cheek, [88.6, 91.6, 89.6, 94], [91.4, 97.6, 100, 97.6]], tail);
}
// The goatee covers the chin from under the lip to the jaw, a little wider
// than the chin itself.
function goateeEdge(chinWidth: number, bottom: number) {
  const w = chinWidth + 3;
  return mirrored(
    [100 - w - 3, bottom + 8],
    [
      [100 - w, bottom - 6],
      [100 - w, 100.6, 100 - w * 0.6, 98.6],
      [100 - w * 0.25, 100.4, 100, 100.4],
    ],
    'Z',
  );
}
// The jaw's own outline from ear to ear, for a chin strap to run along.
function jawRun(
  cheek: number,
  corner: number,
  turn: number,
  taper: number,
  mid: number,
  chinWidth: number,
  bottom: number,
  top: number,
) {
  return `M69 ${top}V77Q${100 - cheek} 85 ${100 - corner} ${turn}Q${100 - taper} ${mid} ${100 - chinWidth} ${bottom - 2.7}
  Q${104 - chinWidth} ${bottom} 100 ${bottom}Q${96 + chinWidth} ${bottom} ${100 + chinWidth} ${bottom - 2.7}
  Q${100 + taper} ${mid} ${100 + corner} ${turn}Q${100 + cheek} 85 131 77V${top}`;
}

// Against the originals the parted and wavy cuts stood 4 to 6 units tall; the
// rest were within a unit or two. Each is pressed toward its hairline.
const HAIR_FLAT: Partial<Record<Cut, number>> = { part: 0.85, waves: 0.88, quiff: 0.9, crop: 0.97 };
export function hairFrame(f: Pick<Face, 'woman' | 'cut'>) {
  const k = f.woman ? 1 : (HAIR_FLAT[f.cut] ?? 1);
  return k === 1 ? undefined : 'translate(0 46) scale(1 ' + k + ') translate(0 -46)';
}

export function FaceArt({
  face: f,
  mouth,
  uid,
  padded,
  staff,
}: {
  face: Face;
  mouth: Mouth;
  uid: string;
  padded: boolean;
  staff: boolean;
}) {
  const { skin, shadow, light, hair, beard, jaw } = f;
  // Fitted to the originals' outlines: a man's face is widest at the cheeks,
  // high under the cheekbone, and tapers smoothly into a rounded chin narrower
  // than the jaw. A narrow chin on a tapered head keeps a floor so it never
  // comes to a point; a wide one stops short of a square, heroic chin.
  // A round man keeps a jaw: a narrow one with a high turn made a soft oval
  // that read as a woman in review.
  const round = f.shape === 3 && !f.woman;
  const corner = Math.max(f.woman ? 0 : round ? 21 : 19, jaw + [1, 2.5, -0.5, 2.5, 4][f.shape]);
  // A wide jaw widens the chin only a little: at half the jaw it read bold.
  const chinWidth = f.woman ? jaw * 0.52 : Math.max(round ? 10.5 : 9.5, 9.5 + (jaw - 19) * 0.32);
  const fullness = f.fullness;
  const cheek = 29 + f.cheek * 1.3 + fullness * 1.2 + (f.woman ? 0 : 3);
  const bottom = jawBottom(f, staff);
  const squared = f.shape === 4;
  const turn = (squared ? 100 : f.shape === 3 && f.woman ? 94 : 96) + (f.woman ? 0 : staff ? 4 : 2);
  const taper = (squared ? 0.8 : 0.6) * corner + (squared ? 0.2 : 0.4) * chinWidth;
  // Ears sat about two units further out than the originals' on a player.
  const tuck = staff || f.woman ? 0 : 2;
  // A shaved skull is broad and rounded, widest above the ears, never a
  // pointed dome. Under hair the skull sits low enough for the cut to cover it.
  const crown =
    f.cut === 'shaved'
      ? 'M68 59C64.5 30 73 20 100 20S135.5 30 132 59'
      : f.woman
        ? 'M68 59C66 21 80 21 100 21S134 21 132 59'
        : 'M68 59C66 25 80 25 100 25S134 25 132 59';
  const head = f.woman
    ? `${crown} L131 77
  C${101 + cheek} 87 ${103 + corner} ${turn + 4} ${100 + chinWidth} ${bottom - 2.7}
  Q${100 + chinWidth - 3.3} ${bottom} 100 ${bottom} T${100 - chinWidth} ${bottom - 2.7}
  C${97 - corner} ${turn + 4} ${99 - cheek} 87 69 77Z`
    : maleHead(crown, cheek, corner, turn, taper, chinWidth, bottom);
  // Beards are clipped to the jaw, so each follows the chin it is drawn on. A
  // blond or copper beard is a shade darker than the hair: at the hair's own
  // tone it read as a pale patch of skin.
  const beardTone = beardColor(f.hairIndex >= 3 ? shade(hair, 0.14) : hair, skin);
  const stubble = mix(shadow, hair, 0.45);
  const sideburn = f.cut === 'shaved' ? 62 : 55;
  const mid = (bottom + turn) / 2 - 1;
  const edge =
    beard === 2
      ? goateeEdge(chinWidth, bottom)
      : beard === 3
        ? jawRun(cheek, corner, turn, taper, mid, chinWidth, bottom, sideburn)
        : beardEdge(beard, bottom, sideburn);
  // A full beard has bulk: it hangs a little past the jaw, with its own outline.
  const bulk =
    beard === 1
      ? maleHead(crown, cheek + 1, corner + 1.6, turn + 1, taper + 1.6, chinWidth + 1.8, bottom + 2.6) + head
      : '';
  const fade = FADES[f.cut];
  const strands = `M77 83q1 3 3.4 5.2M80.6 92q1.6 3 4.4 4.4M123 83q-1 3 -3.4 5.2M119.4 92q-1.6 3 -4.4 4.4
  M86 ${bottom - 7}q2 2.6 5.4 3.2M114 ${bottom - 7}q-2 2.6 -5.4 3.2M94.4 ${bottom - 3.4}q2.4 1 5.6 1`;

  return (
    <g transform={'translate(100 0) scale(' + f.width + ' 1) translate(-100 0)'}>
      <defs>
        <clipPath id={uid + 'jaw'}>
          <path d={head} />
        </clipPath>
        {/* Stubble is fine dots in a tone between the skin's shadow and the
            hair, fading in from the cheeks: ink dots read as a hard screen. A
            beard's edge is the same dots in its own tone, so it grows out of
            the skin rather than ending on a cut line. */}
        <pattern id={uid + 'stubble'} width="1.8" height="1.8" patternUnits="userSpaceOnUse">
          <circle cx=".45" cy=".45" r=".42" fill={stubble} />
          <circle cx="1.35" cy="1.35" r=".42" fill={stubble} />
        </pattern>
        <pattern id={uid + 'bristle'} width="1.6" height="1.6" patternUnits="userSpaceOnUse">
          <circle cx=".4" cy=".4" r=".45" fill={beardTone} />
          <circle cx="1.2" cy="1.2" r=".45" fill={beardTone} />
        </pattern>
        <clipPath id={uid + 'beard'}>
          <path d={edge} />
        </clipPath>
        {fade && (
          <>
            {/* The cut's own sides stop at the fade line; below it the scalp
                shows through stubble that thins out toward the ears. */}
            <linearGradient
              id={uid + 'cutoff'}
              x1="0"
              y1={fade - 1.5}
              x2="0"
              y2={fade + 1}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
            <mask id={uid + 'faded'}>
              <rect x="0" y="0" width="200" height="200" fill={'url(#' + uid + 'cutoff)'} />
            </mask>
            <linearGradient id={uid + 'thin'} x1="0" y1={fade - 3} x2="0" y2={fade + 13} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".45" stopColor="#fff" stopOpacity=".55" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={uid + 'sides'}>
              <rect x="0" y="0" width="200" height="200" fill={'url(#' + uid + 'thin)'} />
            </mask>
            <pattern id={uid + 'clipper'} width="1.3" height="1.3" patternUnits="userSpaceOnUse">
              <circle cx=".33" cy=".33" r=".36" fill={f.hair} />
              <circle cx=".98" cy=".98" r=".36" fill={f.hair} />
            </pattern>
          </>
        )}
        <linearGradient id={uid + 'fade'} x1="0" y1="64" x2="0" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={uid + 'soft'}>
          <rect x="40" y="40" width="120" height="100" fill={'url(#' + uid + 'fade)'} />
        </mask>
      </defs>
      <g mask={fade ? 'url(#' + uid + 'faded)' : undefined}>
        <g transform={hairFrame(f)}>
          <Hair face={f} outline />
        </g>
      </g>
      <path
        d={head}
        fill={f.woman ? mix(shadow, ink, 0.65) : ink}
        transform={staff && !f.woman ? 'translate(0 5.4)' : 'translate(0 3.3)'}
      />
      {!['natural', 'bob', 'long', 'lob', 'fringe', 'locs', 'braids'].includes(f.cut) && (
        <path
          d={crown + 'L131 64 M69 75Q69.7 84 74 90M131 75Q130.3 84 126 90'}
          stroke={rim}
          strokeWidth="3.5"
          fill="none"
        />
      )}
      {[0, 1].map((side) => (
        <g key={side} transform={(side ? 'translate(200 0) scale(-1 1) ' : '') + 'translate(' + tuck + ' 0)'}>
          <path
            d="M71 65Q60 56 63 71Q64 85 72 84Z"
            fill={skin}
            stroke={['natural', 'bob', 'locs', 'braids', 'long', 'lob', 'fringe'].includes(f.cut) ? ink : rim}
            strokeWidth="3"
          />
          <path d="M71 65Q60 56 63 71Q64 85 72 84Z" fill={skin} stroke={ink} strokeWidth="1" />
          <path d="M69 67Q63 62 66 76L68 71L69 80Z" fill={shadow} />
        </g>
      ))}
      <path d={head} fill={skin} />
      <g clipPath={'url(#' + uid + 'jaw)'}>
        <path
          fill={light}
          d="M68.59 71.21 L69.31 62.37 L78.34 51 L84.48 36.38 L79.24 39.08 L82.31 23.38 L61.91 25.37Z M71.66 75.91 Q76.35 72.48 84.66 73.38 L80.87 77.71 L74.01 79.34Z"
        />
        <path fill={shadow} d={SHADE} />
        <path d="M71.84 75.91 L78.52 74.1 L74.19 77.53Z" fill={tint(light, 0.36)} />
        <path
          fill={shadow}
          opacity=".51"
          d={`M68 63L72 82Q76 ${bottom - 17} 91 ${bottom - 5}Q98 ${bottom - 3} 111 ${bottom - 5}L110 124H65Z`}
        />
        <path fill={shadow} d="M91.7 98.65 Q99.1 100.82 107.4 98.65 Q100 102.8 91.7 98.65Z" />
        <path
          fill={light}
          opacity=".7"
          transform={'translate(0 ' + (f.woman ? -3 : bottom - 115) + ')'}
          d="M91.52 107.14 Q94.95 103.89 105.23 105.33 L101.62 107.14Z"
        />
        {f.cut !== 'shaved' && (
          <path fill={'url(#' + uid + 'stubble)'} d="M123.83 33.49 L122.38 50.64 L131.77 60.56 L132.49 32.23Z" />
        )}
        {f.cut === 'shaved' && <path fill={light} d="M75 33Q82 18 103 20L92 23L95 24Q83 24 75 33Z" />}
        {f.age >= 55 && (
          <path
            data-lines="deep"
            d="M88.09 37.1 Q100 34.39 111.55 37.46 Q99.64 35.29 88.09 37.1 M82.85 42.33 Q97.65 38.18 115.16 42.33 Q98.92 39.63 82.85 42.33 M83.03 45.4 Q94.58 42.88 109.93 46.49 Q95.31 44.32 83.03 45.4Z"
            fill={shadow}
          />
        )}
        {f.age >= 35 && (
          <path
            data-lines="light"
            d={
              (f.age < 55 ? 'M86 44Q100 42 114 44' : '') +
              (f.woman || (f.age >= 48 && beard !== 4) ? ' M88 82Q84 85 83 91M112 82Q116 85 117 91' : '')
            }
            fill="none"
            stroke={shadow}
            strokeWidth=".45"
          />
        )}
        {f.age >= 55 && (
          <g fill={shadow} opacity={Math.min(1, (f.age - 43) / 27)}>
            <path d="M73 71L78 68L76 70L79 70L74 72L76 70Z M80 74Q85 77 90 73Q86 78 80 74Z M82 86Q81 92 84 95L81 93Z" />
            <path fill={light} d="M80 74Q86 76 89 73Q87 75 80 74ZM77 79L71 76L74 81Z M88 82L84 92L85 85Z" />
          </g>
        )}
        {fade && (
          // The stubble covers what the cut covered, so it keeps the cut's own
          // hairline at the temples.
          <g mask={'url(#' + uid + 'sides)'}>
            <g transform={hairFrame(f)}>
              <Hair face={f} fill={f.hair} opacity={0.22} />
              <Hair face={f} fill={'url(#' + uid + 'clipper)'} />
            </g>
          </g>
        )}
        {beard === 3 && (
          // A chin strap is the jaw's own outline drawn thick, half of it
          // inside the face, with a fringe of bristles on its inner edge.
          <g fill="none" strokeLinejoin="round">
            <path d={edge} stroke={'url(#' + uid + 'bristle)'} strokeWidth="12" opacity=".75" />
            <path d={edge} stroke={beardTone} strokeWidth="8" />
          </g>
        )}
        {beard === 6 && (
          <g mask={'url(#' + uid + 'soft)'}>
            <path d={edge} fill={stubble} opacity=".16" />
            <path d={edge} fill={'url(#' + uid + 'stubble)'} opacity=".85" />
          </g>
        )}
        {(beard === 1 || beard === 2 || beard === 5) && (
          <>
            <path d={edge} fill="none" stroke={'url(#' + uid + 'bristle)'} strokeWidth="3.6" opacity=".8" />
            <path d={edge} fill={beardTone} />
            <g clipPath={'url(#' + uid + 'beard)'}>
              <path d={SHADE} fill={shade(beardTone, 0.35)} opacity=".5" />
              <path
                d={strands}
                fill="none"
                stroke={tint(beardTone, 0.24)}
                strokeWidth=".7"
                strokeLinecap="round"
                opacity=".75"
              />
            </g>
          </>
        )}
      </g>
      <path d={head} fill="none" stroke={ink} strokeWidth="1" />
      {bulk && (
        // The jaw's line is hidden under the beard, so only the beard's own
        // outline shows: both read as a double chin.
        <g clipPath={'url(#' + uid + 'beard)'}>
          <path d={head} fill="none" stroke={beardTone} strokeWidth="1.8" />
          <path d={bulk} fillRule="evenodd" fill={beardTone} />
          <path d={bulk.slice(0, bulk.length - head.length)} fill="none" stroke={ink} strokeWidth="1" />
        </g>
      )}
      <g mask={fade ? 'url(#' + uid + 'faded)' : undefined}>
        <g transform={hairFrame(f)}>
          <Hair face={f} />
        </g>
      </g>
      {f.woman && f.age >= 35 && (
        <path
          d="M83 87L81 90L82.7 93L82.5 91L83.7 89Z M117 87L119 90L117.3 93L117.5 91L116.3 89Z"
          fill={shadow}
          opacity=".76"
        />
      )}
      {f.detail === 1 && (
        <g fill={shadow} opacity=".7">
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
      <Eyes face={f} mouth={mouth} uid={uid} />
      <Nose face={f} />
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
      {f.detail === 4 && (
        <g data-mark="scar">
          <path d="M80.4 52.6L83.1 60.4" stroke={skin} strokeWidth="1.15" />
          <path d="M80.7 53.4L82.8 59.6" stroke={light} strokeWidth=".45" opacity=".8" />
        </g>
      )}
      {f.detail === 5 && <circle data-mark="mole" cx="111.6" cy="81.4" r=".75" fill={mix(shadow, ink, 0.45)} />}
      {staff && f.glasses > 0 && <Glasses face={f} />}
      <g
        transform={
          'translate(100 ' +
          (beard === 4 && f.age > 45 ? 93 : 90) +
          ') scale(' +
          [0.89, 1, 1.09][f.lips] +
          ' 1) translate(-100 -90)'
        }
      >
        <path
          d={lips[mouth]}
          fill={mix(shadow, f.woman ? '#AB263D' : '#832E31', f.woman ? 0.52 : 0.4)}
          transform={f.woman ? 'translate(-5 -32.4) scale(1.05 1.36)' : undefined}
        />
        {mouth !== 'grin' && (
          <>
            <path
              d={
                mouth === 'wry'
                  ? 'M86 90Q101 103 114 87L103 90.5Z'
                  : mouth === 'smile'
                    ? 'M85 88Q100 104 115 88Q100 94 85 88'
                    : f.woman
                      ? 'M85 90Q100 102.7 115 90L105 91H95Z'
                      : 'M86 90L96 94.8H104L114 90L104 91H96Z'
              }
              fill={f.woman ? mix(shadow, '#AB263D', 0.65) : shadow}
            />
            <path
              transform={mouth === 'wry' ? 'rotate(-7 100 91)' : undefined}
              d="M92 91.9Q100 92.8 108 91.9L103 93.6H97Z"
              fill={f.woman ? '#DB715F' : light}
            />
          </>
        )}
        <path d={lines[mouth]} fill={ink} />
        {mouth === 'grin' && (
          <>
            <path d="M90 88.9Q100 91.1 110 88.9Q100 94 90 88.9" fill="#F7F0E4" />
            <path d="M92.5 94.6Q100 98.6 107.5 94.6Q100 96.1 92.5 94.6" fill={mix(shadow, '#832E31', 0.4)} />
            <path d="M94 100.6Q100 101.8 106 100.6L103.5 102.2H96.5Z" fill={light} />
            <path
              d="M87.6 86.2Q85.6 88.6 87.4 91.6M112.4 86.2Q114.4 88.6 112.6 91.6"
              stroke={shadow}
              strokeWidth=".9"
              fill="none"
            />
          </>
        )}
      </g>
      {(beard === 1 || beard === 2 || beard === 4 || beard === 5) && (
        <Mustache hair={beard === 4 ? hair : beardTone} aged={beard === 4 && f.age > 45} />
      )}
      {(beard === 1 || beard === 2 || beard === 5) && <path d="M94 96H106L103 99H97Z" fill={beardTone} />}
    </g>
  );
}
