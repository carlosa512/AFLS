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
  return <LocLayers hair={hair} facet={trace.frontFacet} edge={trace.frontEdge} sheen={trace.frontSheen} />;
}

// The back strands pass behind the ears and continue beneath the jersey.
const braids = [
  'M73 47C57 53 66 83 56 115L65 126Q72 109 71 86L72 90L77 76Z',
  'M69 42Q59 44 57 60L58 58Q54 67 57 81L56 79Q56 92 52 121L60 125Q65 100 64 94L65 97L65 80L64 82Q64 62 72 54Z',
  'M66 38Q58 45 55 60L56 59Q52 65 53 84L52 83Q53 94 48 114L54 123L58 99L59 101L59 85L60 86Q57 75 61 66L60 67Q61 54 69 45Z',
];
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
            d="M54 86L57 76L54 81L55 69L56 71L58 59L60 55L58 64L59 63L57 72L58 79L57 77L56 89L56 84L53 98ZM52 104L55 95L51 115L51 109L49 112ZM59 93L62 84L61 102L60 98L58 113L58 105L56 110ZM66 91L68 85L66 106L65 103L63 115Z"
            fill={tint(f.hair, 0.2)}
            opacity=".7"
          />
          {[0, 1, 2].map((n) => (
            <g key={n} transform={'translate(' + n * 5.9 + ' 0)'}>
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  d="M-2 0L.5 2.3L2 1L0 4Z"
                  transform={'translate(' + (56 - Math.max(0, i - 8) ** 2 * 0.106) + ' ' + (59 + i * 3.6) + ')'}
                  fill={i % 2 ? edge : tint(f.hair, 0.2)}
                  opacity=".8"
                />
              ))}
            </g>
          ))}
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

// Where each coil sits on a top: rows across an ellipse, staggered, nudged a
// little off the grid so the texture never reads as a pattern.
function coilSpots(cx: number, cy: number, rx: number, ry: number, floor: number, step: number) {
  const spots: [number, number][] = [];
  for (let row = 0; ; row++) {
    const y = cy - ry + 3 + row * step * 0.8;
    if (y > floor) break;
    for (let x = cx - rx + (row % 2 ? step / 2 : 0); x <= cx + rx; x += step) {
      const k = ((x - cx) / (rx - 2.5)) ** 2 + ((y - cy) / (ry - 2.5)) ** 2;
      if (k < 1) spots.push([x + Math.sin(x * 7.1 + y) * 0.8, y + Math.cos(x * 3.3 - y) * 0.6]);
    }
  }
  return spots;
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
  // Coils are tight and uneven, catching light on the lit side of the head
  // and sinking into shadow on the other.
  const spots = f.cut === 'burst' ? coilSpots(100, 31, 24, 20, 37, 4.2) : coilSpots(100, 36, 31, 18.5, 37, 4.3);
  return (
    <g fill="none" strokeLinecap="round">
      {spots.map(([x, y], i) => {
        const r = 1.05 + ((i * 7) % 5) * 0.1;
        const turn = ((i * 53) % 360) - 180;
        const lit = Math.max(0.25, Math.min(0.95, 0.95 - (x - 82) / 45));
        return (
          <g key={i} transform={`rotate(${turn} ${x} ${y})`}>
            <path d={`M${x - r} ${y + 0.4}a${r} ${r} 0 0 0 ${r * 2} 0`} stroke={dark} strokeWidth=".7" />
            <path d={`M${x - r} ${y}a${r} ${r} 0 1 1 ${r} ${r}`} stroke={hi} strokeWidth=".65" opacity={lit} />
          </g>
        );
      })}
    </g>
  );
}

// Cornrows run from the hairline back over the skull, narrowing as they turn
// away, with the scalp showing in the partings between them. Each row is
// plaited: small lobes leaning left and right in turn, lit on one side.
type Pt = [number, number];
const quad = (s: Pt, c: Pt, e: Pt, t: number): Pt => [
  (1 - t) ** 2 * s[0] + 2 * (1 - t) * t * c[0] + t * t * e[0],
  (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * c[1] + t * t * e[1],
];
// Fan out from the crown and let each row sweep round the forehead.
// The tiny changes in pitch keep the roots from forming a straight fringe.
const ROWS: [Pt, Pt, Pt][] = [
  [
    [70, 48],
    [66, 36],
    [75, 24],
  ],
  [
    [75, 41],
    [72, 29],
    [82, 20],
  ],
  [
    [81, 38],
    [80, 28],
    [88, 18.5],
  ],
  [
    [88, 36],
    [88, 26],
    [93, 17],
  ],
  [
    [96, 35],
    [96, 25],
    [97, 16.7],
  ],
  [
    [104, 35],
    [105, 23],
    [102, 16.8],
  ],
  [
    [112, 36],
    [114, 26],
    [107, 17.2],
  ],
  [
    [119, 38],
    [121, 28],
    [112, 19],
  ],
  [
    [125, 41],
    [128, 30],
    [118, 20.5],
  ],
  [
    [130, 48],
    [135, 37],
    [125, 24],
  ],
];
export function Cornrows({ face: f }: { face: Face }) {
  const scalp = mix(f.shadow, f.hair, 0.34);
  const body = tint(f.hair, 0.05);
  const edge = shade(f.hair, 0.55);
  const lit = cool(f.hair) ? mix(f.hair, '#ACB8DF', 0.34) : mix(f.hair, '#E8B98C', 0.3);
  return (
    <g>
      <path d="M69 61L67 35Q69 18 98 16Q127 16 133 35L131 61L124 39L116 35H84L76 39Z" fill={scalp} />
      {ROWS.map(([s, c, e], r) => {
        const n = 8;
        const width = r === 0 || r === ROWS.length - 1 ? 4.2 : 5.65;
        const wide = (t: number) => width * (0.45 + 0.56 * Math.sin(t * Math.PI) ** 0.38);
        const left: Pt[] = [];
        const right: Pt[] = [];
        const lobes: { at: Pt; angle: number; w: number; len: number; side: number }[] = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const p = quad(s, c, e, t);
          const q = quad(s, c, e, Math.min(1, t + 0.01));
          const back = quad(s, c, e, Math.max(0, t - 0.01));
          const angle = Math.atan2(q[1] - back[1], q[0] - back[0]);
          const nx = -Math.sin(angle);
          const ny = Math.cos(angle);
          const w = wide(t) / 2;
          const shift = i === 0 ? 0 : i % 2 === 1 ? 0.24 : -0.24;
          left.push([p[0] + nx * (w + shift), p[1] + ny * (w + shift)]);
          right.push([p[0] - nx * (w - shift), p[1] - ny * (w - shift)]);
          if (i < n) {
            const m = quad(s, c, e, t + 0.5 / n);
            const len = Math.hypot(...([0, 1].map((k) => quad(s, c, e, t + 1 / n)[k] - p[k]) as Pt));
            lobes.push({ at: m, angle: (angle * 180) / Math.PI, w: wide(t + 0.5 / n), len, side: i % 2 ? 1 : -1 });
          }
        }
        const outline =
          'M' +
          left.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') +
          'L' +
          right
            .reverse()
            .map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1))
            .join('L') +
          `Q${s[0]} ${s[1] + 2.75} ${left[0][0].toFixed(1)} ${left[0][1].toFixed(1)}Z`;
        return (
          <g key={r}>
            <path d={outline} fill={body} stroke={ink} strokeWidth=".8" strokeLinejoin="round" />
            {lobes.map(({ at, angle, w, len, side }, i) => (
              <g key={i} transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${angle.toFixed(1)})`}>
                <g transform={`scale(${len.toFixed(2)} ${(side * w).toFixed(2)})`}>
                  <path d="M-.5 -.36Q-.85 .34 -.17 .49Q.28 .56 .68 -.28L.22 -.02Z" fill={edge} />
                  <path d="M-.45 .39Q-.32 -.04 .56 -.4Q.12 .36 -.45 .39" fill={lit} opacity={side === 1 ? 0.38 : 0.8} />
                </g>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
