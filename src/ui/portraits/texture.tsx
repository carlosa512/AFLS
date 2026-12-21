import { mix, shade, tint } from '../color';
import type { Face } from './face';
import * as trace from './locsTrace';
const mirror = 'translate(200 0) scale(-1 1)';
const rim = '#FFF2D9';
const ink = '#121E33';

export const locksTop = trace.frontSil;

// The locs are traced from the original render: lit facets on each strand, dark
// seams between them and a sheen where the light catches. They take the hair's
// colour, so a brown or greying head of locs reads the same way.
// Light on blue-black or grey hair is cool; on brown hair it is warm (a cool
// light on brown read as purple in review).
const cool = (hair: string) => parseInt(hair.slice(5, 7), 16) >= parseInt(hair.slice(1, 3), 16);
function LocLayers({ hair, facet, edge, sheen }: { hair: string; facet: string; edge: string; sheen: string }) {
  return (
    <g transform="scale(.5)">
      <path d={facet} fill={mix(hair, cool(hair) ? '#94A7CE' : '#C9A07E', cool(hair) ? 0.15 : 0.24)} />
      <path d={edge} fill={shade(hair, 0.58)} />
      <path d={sheen} fill={mix(hair, cool(hair) ? '#C9D4F1' : '#F0C9A0', cool(hair) ? 0.3 : 0.42)} opacity=".9" />
    </g>
  );
}
export function Locs({ hair }: { hair: string }) {
  // Tuck two shorter locs behind the traced pair at the centre part.
  const facet = mix(hair, cool(hair) ? '#94A7CE' : '#C9A07E', cool(hair) ? 0.15 : 0.24);
  return (
    <>
      <g fill={facet} stroke={shade(hair, 0.58)} strokeWidth=".55" strokeLinejoin="round">
        <path d="M98 24Q100 26 99 30L98 33Q98 35 96 36L94 38Q91 40 88 40Q87 38 91 35L94 30Z" />
        <path d="M99 26Q100 29 103 32L109 39Q106 40 102 37L101 37Q98 35 98 32L98.5 29Z" />
      </g>
      <path fill={hair} d="M97 31L96 35L95 34L92 37L94 33L95 33Z M99 31L101 34L101 33L104 37L100 35Z" />
      <path fill={tint(facet, 0.14)} d="M89 39L92 36L91.6 37L93 36Q92 38 89 39Z M99 32L100 35L99.3 34Z" />
      <LocLayers hair={hair} facet={trace.frontFacet} edge={trace.frontEdge} sheen={trace.frontSheen} />
    </>
  );
}

// The back strands pass behind the ears and continue beneath the jersey.
const braids = [
  'M73 48C59 58 67 76 64 88L65 87Q65 92 63 98L64 97L61 113Q60 126 66 133L71 130Q68 119 72 101L73 82L79 77Z',
  'M70 39Q61 41 59 58L60 57Q55 65 58 81L57 80Q59 96 56 106L57 105L54 121L59 134Q61 123 64 114L63 115Q68 101 65 87L66 89Q64 64 72 54Z',
  'M67 36Q58 43 56 59L57 58Q52 65 54 81L53 80Q55 91 52 98L53 97Q52 105 48 114L49 113L47 128L51 132L55 114L55 117Q61 101 59 84L60 85Q57 75 61 66L60 67Q62 54 70 45Z',
];
// The weave turns with each strand. Break up the direction at the overlaps
// and leave the undersides in shade.
const braidLight = `M57 60L61 52L59 63L60 61L56 69L55 66L56 64Z M55 72L58 68L57 75L58 73L56 82L56 78L54.8 80Z
  M54.6 84Q55 88 58.2 91L56 91L57.5 96L55 93Z M53.5 102L57.2 98L54 108L54 105L51 112Z M50.5 115L53 112L50 123Z
  M61.3 87L62 77L64 83L63.6 89L62 86.8L62.4 90Z M60.7 94L64 90L63 101L62.3 98L60.2 104Z
  M58.5 110L62.6 106L60.7 116L60 113L57.4 121Z M66 99L69 93L68 101L69 100L65 111Z`;
const braidShade = `M55 71L55.6 68L58.5 73Z M54.6 81L58 84L58 86Z M54.8 95L57.8 93L57.7 96Z
  M53 105L56.6 108L54 108Z M60 94L61 91L64 96Z M60 104L63.5 107L61 107Z M65 108L68 111L66 111Z`;
export function LongHair({ face: f }: { face: Face }) {
  const edge = shade(f.hair, 0.58),
    facet = tint(f.hair, 0.068);
  if (f.cut === 'locs')
    return (
      <>
        {/* The original sample ends at the shoulder pads. Continue the
            tails independently behind a lower shirt collar. */}
        {[0, 1].map((side) => (
          <g key={side} transform={side ? mirror : undefined}>
            <path
              d="M57 91Q57 102 53 115L54 114L51 127Q51 132 55 130L58 125L62 115L63 128Q66 134 69 124L72 93Z"
              fill={f.hair}
              stroke={rim}
              strokeWidth="3.7"
            />
          </g>
        ))}
        <path d={trace.backSil} fill={f.hair} stroke={rim} strokeWidth="3.6" />
        <path d="M61 56L68 43H132L139 56L136 91L130 112L122 100H78L70 112L64 91Z" fill={edge} />
        <path d={trace.backSil} fill={f.hair} stroke={ink} strokeWidth="1" />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? mirror : undefined}>
            <path
              d="M57 93Q57 102 53 115L54 114L51 127Q51 132 55 130L58 125L62 111L63 128Q66 134 69 124L72 93"
              fill={f.hair}
              stroke={edge}
              strokeWidth=".9"
            />
            <path
              d="M58 101L58 113L56.5 111L54 126L54 118L53.6 119Z M67 99L65 114L66 111L65 126L68 115L67 116Z"
              fill={tint(f.hair, 0.16)}
            />
          </g>
        ))}
        <LocLayers hair={f.hair} facet={trace.backFacet} edge={trace.backEdge} sheen={trace.backSheen} />
      </>
    );
  return (
    <>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          {braids.map((path, i) => (
            <path key={i} d={path} fill={f.hair} stroke={rim} strokeWidth="3.6" />
          ))}
          {braids.map((path, i) => (
            <path key={i} d={path} fill={i === 1 ? f.hair : facet} stroke={edge} strokeWidth="1.05" />
          ))}
          <path
            d={braidLight}
            fill={mix(f.hair, cool(f.hair) ? '#8D97BD' : '#E3AE89', 0.29)}
            opacity={side ? 0.55 : 0.95}
          />
          <path d={braidShade} fill={edge} />
        </g>
      ))}
    </>
  );
}

// A scalloped edge along an ellipse, for the coils round a short textured top.
// Angles are in degrees from the right, so 180 to 360 runs over the top.
export function scallop(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  n: number,
  depth: number,
) {
  const at = (deg: number, grow: number) => {
    const a = (deg * Math.PI) / 180;
    return (cx + (rx + grow) * Math.cos(a)).toFixed(1) + ' ' + (cy + (ry + grow) * Math.sin(a)).toFixed(1);
  };
  let d = 'L' + at(from, 0);
  for (let i = 1; i <= n; i++)
    d += 'Q' + at(from + ((to - from) * (i - 0.5)) / n, depth * 1.8) + ' ' + at(from + ((to - from) * i) / n, 0);
  return d;
}

// Draw from the crown out. A clump has its own tapered contour and one
// broken ribbon of light. The roots overlap and the ends fall at different
// heights, so the silhouette still reads when the interior marks disappear.
const twists = [
  ['M85 18Q76 13 69 24L70 21Q60 28 62 40L61 43Q64 47 68 40L77 32Z', 'M78 20Q68 23 65 36L69 30L68 33L73 25Z'],
  [
    'M111 18Q121 9 130 22L129 19Q139 24 139 35L137 33Q140 45 134 44Q131 42 127 33L119 32Z',
    'M121 17Q132 20 136 33L132 27L133 31L128 24Z',
  ],
  [
    'M99 18Q106 7 117 12C129 16 129 29 134 35L133 34Q139 49 133 50Q128 50 126 40Q119 34 118 28Z',
    'M110 13Q122 13 126 29L122 23L123 26L117 18Z M127 32L131 39L129 38L132 46Q128 43 127 32Z',
  ],
  [
    'M97 14Q89 9 80 15Q77 14 71 26L72 25Q65 37 68 47C71 52 75 45 77 41L85 27Z',
    'M90 14L83 16Q74 21 72 34L75 29L74 34L80 22L80 25Z',
  ],
  [
    'M95 14Q105 6 113 16Q121 19 121 31L123 29L126 40Q125 46 121 44L116 39L116 41L109 29Z',
    'M102 12Q115 12 118 29L113 21L114 25L109 17Z M117 31L122 36L122 40Z',
  ],
  [
    'M99 12Q91 8 85 18L85 16Q79 20 79 29C78 34 73 38 75 43Q79 52 85 39L84 41Q88 39 91 29L100 24Z',
    'M94 13Q86 15 82 27L86 23L84 29L89 24Z M81 29L81 34L78 42L78 36Z',
  ],
  [
    'M96 13C108 8 112 17 114 25L115 23Q113 31 118 40L117 39Q121 49 115 50Q110 49 109 43L108 45Q107 35 103 31Q96 25 96 13Z',
    'M100 14Q106 11 110 23L108 21L110 28Q104 24 100 14Z M109 30L114 38L111 37L115 46Q111 44 109 30Z',
  ],
  [
    'M93 14Q98 8 102 14Q104 19 103 24L105 30L104 29Q108 40 102 42Q97 42 96 32L95 34L92 25Z',
    'M98 13Q101 16 100 26L98 23L98 27Q95 23 98 13Z M100 27L103 35L101 34L101 39L99 33Z',
  ],
  [
    'M96 14Q87 15 87 28L86 27Q87 35 82 43L84 42Q82 52 88 49Q94 46 94 35L95 37Q98 32 96 22Z',
    'M94 17Q89 19 89 31L91 27L91 33L94 25Z M89 34L87 42L89 40L87 46Q91 44 89 34Z',
  ],
];
const shortLocs = [
  ['M78 33Q68 42 63 36L65 32L62 33Q62 27 72 23L79 24L74 27Z', 'M64 32Q67 25 76 25L70 27L72 28Z'],
  ['M117 19Q131 15 135 25L132 25Q141 30 136 36L132 33L133 37Q123 35 117 27Z', 'M120 20L129 23L127 23L135 31L128 27Z'],
  ['M99 20Q93 4 84 10L86 12Q75 10 72 22L77 21L74 26L90 23Z', 'M76 20Q80 11 90 14L84 15L86 16Z'],
  [
    'M91 18Q99 4 108 10L112 14Q122 7 126 20L118 19L120 25L99 24Z',
    'M99 12L105 10L110 15L105 13L107 16Z M114 15L119 14L123 17Z',
  ],
  [
    'M85 19Q72 15 67 27L73 25Q67 29 68 40Q72 44 76 37L77 39L82 29L89 27Z',
    'M71 24Q76 18 84 21L78 23L79 22Z M71 37L73 29L77 27L74 34L74 31Z',
  ],
  ['M110 16Q125 15 128 29L127 28Q133 35 128 39Q123 40 120 32L117 33L110 23Z', 'M116 18Q127 22 126 32L123 26L123 29Z'],
  [
    'M103 17Q115 12 118 27L117 26Q120 31 116 39Q112 42 109 34L107 36L106 28L102 25Z',
    'M107 17Q114 16 115 29L112 24L113 28Z',
  ],
  [
    'M98 14Q91 9 83 22L85 21Q79 27 81 32L79 36Q78 43 85 40Q88 38 89 32L90 34L96 24Z',
    'M94 15L86 22L87 24L83 29L85 28L83 35L88 27L89 29Z',
  ],
  ['M100 16Q108 15 108 26L110 25L107 36Q103 41 100 34L100 29L97 25Z', 'M102 18Q107 19 105 30L103 25L102 27Z'],
  [
    'M100 13Q91 16 92 28L90 26Q92 34 89 39Q91 45 95 41Q100 38 99 31L101 32L100 24L102 20Z',
    'M99 16L95 23L97 22L94 32L96 31L94 38L98 30Z',
  ],
];

function Locks({ face: f, outline }: { face: Face; outline: boolean }) {
  const pieces = f.cut === 'twists' ? twists : shortLocs;
  if (outline)
    return (
      <g stroke={rim} strokeWidth="3.6" fill={f.hair}>
        {pieces.map(([d], i) => (
          <path key={i} d={d} />
        ))}
      </g>
    );
  const edge = shade(f.hair, 0.57);
  const sheen = mix(f.hair, cool(f.hair) ? '#8199C4' : '#E2AF85', 0.33);
  return (
    <g>
      {pieces.map(([d, light], i) => (
        <g key={i}>
          <path d={d} fill={i % 3 === 0 ? f.hair : mix(f.hair, sheen, 0.22)} stroke={edge} strokeWidth=".86" />
          <path d={light} fill={sheen} opacity={i % 2 ? 0.69 : 0.85} />
        </g>
      ))}
    </g>
  );
}

// The tops of the modern faded cuts: coils, short locs, a burst of curls and
// a textured crop. The sides are faded in FaceArt.
export function FadeTop({ face: f, outline = false }: { face: Face; outline?: boolean }) {
  const hi = cool(f.hair) ? mix(f.hair, '#ACB8DF', 0.34) : mix(f.hair, '#E8B98C', 0.34);
  const dark = shade(f.hair, 0.5);
  if (f.cut === 'locfade' || f.cut === 'twists') return <Locks face={f} outline={outline} />;
  if (outline) return null;
  if (f.cut === 'textured')
    return (
      <>
        <path
          fill={hi}
          d="M72 34Q76 20 92 17Q80 23 76 34Z M95 15Q108 11 118 16Q106 15 99 20Z M114 22Q127 24 130 36Q123 28 112 27Z"
        />
        <path
          d="M86 21Q89 28 87.5 35M98 19Q100.5 27 99 34M110 20Q112 27 110.5 34M120 25Q121 30 120 36"
          fill="none"
          stroke={dark}
          strokeWidth=".6"
          strokeLinecap="round"
          opacity=".55"
        />
      </>
    );
  // Broken, overlapping crescents catch the light on groups of curls.
  // The flatter sponge cut has a broader shelf than the burst fade.
  return (
    <g
      transform={
        f.cut === 'sponge'
          ? 'translate(100 38) scale(1.22 .81) translate(-100 -38)'
          : f.cut === 'fro'
            ? 'translate(100 26) scale(1.5 1.2) translate(-100 -26)'
            : undefined
      }
    >
      <path
        fill={dark}
        opacity=".68"
        d="M76 30Q75 24 80 24Q82 19 87 21Q90 17 95 20Q90 19 88 24Q83 21 81 27Q78 26 76 30Z
        M90 31Q94 27 97 30Q100 25 105 27Q111 23 115 29Q109 26 106 30Q102 27 99 33Q95 30 90 31Z
        M107 16Q115 14 117 21Q124 22 123 29Q121 23 115 24Q114 18 107 16Z
        M76 38Q80 31 85 35Q87 30 93 33L95 36Q89 33 87 37Q82 35 76 38Z"
      />
      <path
        fill={hi}
        d="M79 23Q81 13 90 17Q84 17 79 23Z M88 15Q92 9 98 13Q92 12 88 15Z
        M96 20Q97 14 104 15L107 18Q101 15 96 20Z M85 26Q86 21 92 24Q88 24 85 26Z
        M76 35Q76 27 84 29Q79 30 76 35Z M99 25Q104 19 109 24Q103 22 99 25Z"
      />
      <path
        fill={hi}
        opacity=".63"
        d="M87 30Q91 23 97 28Q91 26 87 30Z M108 12Q112 10 115 16L112 14Z
        M115 21Q121 16 124 25Q120 20 115 21Z M103 34Q106 27 113 31Q107 30 103 34Z
        M114 29Q121 26 122 35Q119 29 114 29Z M82 33Q85 30 88 32L85 32Z"
      />
    </g>
  );
}

// Tight cornrows start flush at the forehead and sweep back toward the
// crown. The partings follow the skull, narrowing into the temple fade.
export const rowsTop =
  'M68.8 60L67.6 39Q66.6 31 72.4 27Q74.5 21 81 21Q85.4 16.6 91.2 17.4Q96 15.2 100 16.5Q106 14.9 111 17.6Q117.2 17 121 21.6Q128 22.5 129.2 29Q134 33 132.1 43L131 60L126 43L120 37.9L116 38L109 36.4L102 36L100 36.5L98 36.1L91 36.55L87 37.1L81 37.9L74 43Z';
export function Cornrows({ face: f }: { face: Face }) {
  const edge = shade(f.hair, 0.54);
  const sheen = mix(f.hair, cool(f.hair) ? '#A8B7DE' : '#F0BB8A', 0.31);
  return (
    <g data-hair="cornrows">
      <path d="M100 16.3Q98.9 24 99.5 36L100.6 36Q99.8 26 100 16.3" fill={mix(f.shadow, f.hair, 0.36)} />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path
            fill={edge}
            d="M97.8 17Q93 21 92.8 25L92.3 23Q90.6 28 91.8 36.3L88.8 36.6Q87.6 27 91.5 21.2Q93.8 18 97.8 17Z
          M90.1 18Q85 22.4 83.4 28L83 26Q81.7 31 82.8 37.2L79.8 38.5Q78 25 90.1 18Z
          M81 21.8Q74.9 28 75 36L74 34.5L74 43L71.3 49Q68 31.7 81 21.8Z
          M99.1 19L97.8 29L96.3 27.6Q97.6 32 99 36.1H99.9Z"
          />
          <path
            d="M95.2 17.1Q87.8 23 89.7 36.7L91.1 36.4Q89.2 22 95.2 17.1Z
          M88.2 18.4Q77.6 26 80.2 38.5L81.7 37.5Q79.2 25.8 88.2 18.4Z
          M80 22.7Q69.4 31 72 47L73.5 43Q71 32 80 22.7Z"
            fill={mix(f.shadow, f.hair, 0.33)}
          />
          <path
            d="M98.6 17.7Q93.7 20 92.6 26L95.6 22.9L94.5 23.1Z
          M92.5 30Q92.8 25.8 97 24.4L95.2 27.3L95.9 27Z M93.1 34.7Q93.2 31 96 29.1L95.1 31.9L96 31.5Z
          M90.9 18.9Q84.1 22.2 83.2 29L86.9 24.4L85.1 25.3Z M83.5 33.3Q83 29.2 87.2 27.7L86.1 29.6L87.7 29Z
          M83.1 21.8Q77.5 23.5 76.1 31.1L79.6 27L78.3 27.5Z M75.3 36.4Q74.8 33.2 78.2 30.4L77.4 33L78 32.8Z
          M72 29Q68.2 32.7 69.4 39L71.5 33.7L70.1 35Z"
            fill={sheen}
            opacity={side ? 0.52 : 0.93}
          />
          <path
            fill={sheen}
            opacity={side ? 0.38 : 0.63}
            d="M97.45 21L98.6 24.7L96.1 23.15Z M97.1 28L98.55 32L95.6 29.2Z M87 24.2L89 26.7L86.25 25.75Z M88 31L88.7 34.3L86.1 32Z M77.9 28.4L79.2 30.25L77.4 29.85Z M76.3 37.5L78.7 34.3L78.3 36.2Z"
          />
          <path
            d="M96.5 24L99 27L98.8 24.8Z M94.9 31.6L98.3 34L98 32Z M85.4 25.2L88.8 28L88.3 25.8Z M84.9 32L88.1 35.1L87.7 32.9Z M75.9 33.5L78.8 36L78.4 34Z"
            fill={edge}
          />
        </g>
      ))}
    </g>
  );
}

// On long braids the part is higher and off centre. Draw the plaits across
// one another and back behind the ears, leaving the forehead clear.
export const plaitsTop =
  'M69 60L65 51Q61.6 49 63 42Q61 35 66 30Q65 24 72.2 22Q75 16.3 83.5 16.8Q89 12.3 97 14Q103 11 110 15Q117.7 13 122 19.3Q129.4 20 131 26Q136 29 135 35Q139.3 41 135.2 48L131.4 58L126 43L119.8 37.8Q99.6 33.5 80.1 37.5L74.6 43Z';
export function Plaits({ face: f }: { face: Face }) {
  const seam = shade(f.hair, 0.59);
  const hi = mix(f.hair, cool(f.hair) ? '#8295BD' : '#E3AD82', 0.32);
  const shadePlane = mix(f.hair, hi, 0.36);
  return (
    <g data-hair="braids">
      <path
        fill={seam}
        d="M65 43Q73 25 92 18Q85 27 71 37L69 43L66 48Z M69 52Q80 32 94 28L104 26L81 37.5L74.5 43L69 59Z
      M103 24Q121 26 133 48L131 57L126 42L119.5 37.5L106 34Z"
      />
      <path
        d="M96 14Q87 13 82 21L82.4 19Q77 19.2 72 29L72.4 27Q64.4 32.3 63 42C68.6 39.6 73.4 33 73.6 32.3L73 34.2Q83 28.2 86 23.5L85 25.8Q91 23.9 96 14Z
      M114 16Q123 18 125 26L126 24Q133 30 135 42L129 37L129.6 39Q121 34.4 118 26L118.3 28Q113.3 24.8 114 16Z"
        fill={shadePlane}
        stroke={seam}
        strokeWidth=".83"
      />
      <path
        fill={shadePlane}
        stroke={seam}
        strokeWidth=".87"
        d="M103 14Q96 12 92 19L92.4 17Q87.8 18.4 85.2 26.2L85.2 24.1Q77 26.4 74.7 35L74.8 33Q67.3 37.3 65.5 47.8Q71.6 46 76 39.4L76 41Q82.1 38 86.8 31.6L86.5 33C94.6 30 102.6 21.4 103 14Z
      M104 14Q112.5 12.4 117 24L117 21.7Q122 23.2 124.5 31L124.7 29.4Q132.5 32.8 135.3 46Q130.5 45.8 124 37.7L124.9 40Q117 36 113 28.8L113.6 31Q107 29 104 14Z"
      />
      <path
        d="M105.3 14Q100 10.3 97.9 25L97 22Q93.4 24.2 91 31L91.2 29.7L85 36.1L98 34.1L101 29L104.1 32.9L104 30L109.3 35L117.2 36.5L111 26.3L111.1 28.3Q109 17.1 105.3 14Z"
        fill={shadePlane}
        stroke={seam}
        strokeWidth=".8"
      />
      <path
        fill={seam}
        d="M65 38L69.3 34.1L67.5 34.2Z M73.3 31.2L79.3 26L78 28.9Z M84 26L86 22.3L90.5 21Z M75.3 34.5L80.4 32L76.8 35Z
       M90.1 28.5L95 21L93.8 25Z M101 30Q99.1 28.2 99.5 25.6L101.8 27L103.4 21.5L103.6 27Z M107 23L109.9 24.1L110.2 26Z
       M114 27L119.1 28.9L116 29Z M121.6 32L125.3 33L127.3 35.8Z M129 39.2L132.1 40L133 42Z"
      />
      <path
        fill={hi}
        d="M88 16Q79 18 75 27L80 22L78 25Z M70.7 30L68 36L73 29Z M98 15Q91 16 87.4 25L93 19.7L91.8 22Z
      M84 26.6Q78 27.4 76 35.6L81 30.3L79.3 33Z M73 36L68 42L72 40Z M103.8 15Q100.5 14.8 99.6 25L102.1 21.4L102 26Z M96.3 26.1L91.5 33L95 30.8L94.2 33Z
      M109 16L113 18L115 24L112 20.4L113 23Z M120.6 26.5L123.1 33L118 26.9Z M126 32Q131 35 132.5 40L128.3 35.9L128.7 38Z"
      />
    </g>
  );
}
