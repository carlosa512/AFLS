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
        <path d={trace.backSil} fill={f.hair} stroke={rim} strokeWidth="3.6" />
        <path d={trace.backSil} fill={f.hair} stroke={ink} strokeWidth="1" />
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

// Short locs on a faded head, packed into a dome: the back row stands up and
// out from the crown, the front row falls forward over the hairline. Each is
// a start, a bend and an end, a little uneven so the row never looks combed.
const LOC_TOPS = (() => {
  const tubes: number[][] = [];
  const back = 11;
  for (let i = 0; i < back; i++) {
    const a = ((196 + (148 * i) / (back - 1)) * Math.PI) / 180;
    const reach = 1 + Math.sin(i * 2.3) * 0.06;
    const root = [100 + 21 * Math.cos(a), 33 + 12 * Math.sin(a)];
    const tip = [100 + 33.5 * reach * Math.cos(a), 34 + 23.5 * reach * Math.sin(a)];
    tubes.push([...root, (root[0] + tip[0]) / 2 + Math.cos(a) * 1.5, (root[1] + tip[1]) / 2 - 1.5, ...tip]);
  }
  // Draw from the sides in, so the crown's locs sit on top.
  tubes.sort((p, q) => Math.abs(q[0] - 100) - Math.abs(p[0] - 100));
  for (const x of [80, 89.5, 100, 110.5, 120]) {
    const out = (x - 100) * 0.12;
    tubes.push([x - out * 0.5, 25, x + out, 32, x + out * 1.6 + Math.sin(x) * 0.8, 40.5 + Math.cos(x * 1.7) * 1.2]);
  }
  return tubes.map((t) => t.map((n) => Math.round(n * 10) / 10));
})();

// Short twists fall like a mop: the crown's stand up, the sides droop out over
// the faded temples and the front row falls to the brow.
const TWIST_TOPS = (() => {
  const tubes: number[][] = [];
  const back = 10;
  for (let i = 0; i < back; i++) {
    const a = ((194 + (152 * i) / (back - 1)) * Math.PI) / 180;
    const root = [100 + 19 * Math.cos(a), 31 + 11 * Math.sin(a)];
    const tip = [100 + 35 * Math.cos(a), 37 + 22 * Math.sin(a) + Math.abs(Math.cos(a)) * 6];
    tubes.push([...root, root[0] + (tip[0] - root[0]) * 0.75, Math.min(root[1], tip[1]) - 3, ...tip]);
  }
  tubes.sort((p, q) => Math.abs(q[0] - 100) - Math.abs(p[0] - 100));
  for (const x of [79, 88, 97, 106, 115, 122]) {
    const out = (x - 100) * 0.16;
    tubes.push([x - out, 24, x + out * 0.5, 29, x + out * 1.3 + Math.sin(x * 2.1) * 1.2, 44 + Math.cos(x * 1.3) * 1.6]);
  }
  return tubes.map((t) => t.map((n) => Math.round(n * 10) / 10));
})();

// The tops of the modern faded cuts: coils, short locs, a burst of curls and
// a textured crop. The sides are faded in FaceArt.
export function FadeTop({ face: f, outline = false }: { face: Face; outline?: boolean }) {
  const hi = cool(f.hair) ? mix(f.hair, '#ACB8DF', 0.34) : mix(f.hair, '#E8B98C', 0.34);
  const dark = shade(f.hair, 0.5);
  if (f.cut === 'locfade' || f.cut === 'twists') {
    const tubes = (f.cut === 'twists' ? TWIST_TOPS : LOC_TOPS).map(
      ([x1, y1, cx, cy, x2, y2]) => `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`,
    );
    if (outline)
      return (
        <g fill="none" strokeLinecap="round" stroke={rim} strokeWidth="10.6">
          {tubes.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      );
    return (
      <g fill="none" strokeLinecap="round">
        {tubes.map((d, i) => (
          <g key={i}>
            <path d={d} stroke={ink} strokeWidth="7" />
            <path d={d} stroke={tint(f.hair, 0.05)} strokeWidth="5.2" />
            <path d={d} stroke={dark} strokeWidth="5.2" strokeDasharray=".6 2.1" strokeLinecap="butt" opacity=".7" />
            <path
              d={d}
              stroke={hi}
              strokeWidth="1"
              strokeDasharray="1.3 1.4"
              transform="translate(-1.3 0)"
              opacity=".85"
            />
          </g>
        ))}
      </g>
    );
  }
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
const ROWS: [Pt, Pt, Pt][] = (() => {
  const rows: [Pt, Pt, Pt][] = [];
  const top = (x: number) => 41 - 24.5 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 32) ** 2));
  for (const x of [79.5, 86.5, 93.3, 100, 106.7, 113.5, 120.5]) {
    const y = 35.2 + ((x - 100) / 24) ** 2 * 4;
    const ex = 100 + (x - 100) * 0.6;
    rows.push([
      [x, y],
      [100 + (x - 100) * 1.02, (y + top(ex)) / 2 - 2.5],
      [ex, top(ex) + 0.6],
    ]);
  }
  // At the temples the rows run up and back round the side of the skull.
  for (const [x, y, ex, ey] of [[73, 45.5, 76, 23]]) {
    rows.unshift(
      [
        [x, y],
        [x - 2.6, (y + ey) / 2],
        [ex, ey],
      ],
      [
        [200 - x, y],
        [202.6 - x, (y + ey) / 2],
        [200 - ex, ey],
      ],
    );
  }
  return rows;
})();
export function Cornrows({ face: f }: { face: Face }) {
  const scalp = mix(f.shadow, f.hair, 0.42);
  const body = tint(f.hair, 0.05);
  const edge = shade(f.hair, 0.55);
  const lit = cool(f.hair) ? mix(f.hair, '#ACB8DF', 0.34) : mix(f.hair, '#E8B98C', 0.3);
  return (
    <g>
      <path d="M69 61L67 35Q69 18 98 16Q127 16 133 35L131 61L124 39L116 35H84L76 39Z" fill={scalp} />
      {ROWS.map(([s, c, e], r) => {
        const n = 9;
        const wide = (t: number) => 5.4 * (1 - 0.42 * t);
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
          left.push([p[0] + nx * w, p[1] + ny * w]);
          right.push([p[0] - nx * w, p[1] - ny * w]);
          if (i < n) {
            const m = quad(s, c, e, t + 0.5 / n);
            const len = Math.hypot(...([0, 1].map((k) => quad(s, c, e, t + 1 / n)[k] - p[k]) as Pt));
            lobes.push({ at: m, angle: (angle * 180) / Math.PI, w: wide(t), len, side: i % 2 ? 1 : -1 });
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
          'Z';
        return (
          <g key={r}>
            <path d={outline} fill={body} stroke={ink} strokeWidth=".8" strokeLinejoin="round" />
            {lobes.map(({ at, angle, w, len, side }, i) => (
              <g key={i} transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${angle.toFixed(1)})`}>
                <path
                  d={`M${(-len * 0.55).toFixed(2)} ${(side * w * 0.05).toFixed(2)}Q0 ${(side * w * 0.62).toFixed(2)} ${(len * 0.6).toFixed(2)} ${(-side * w * 0.38).toFixed(2)}`}
                  fill="none"
                  stroke={edge}
                  strokeWidth=".55"
                />
                <ellipse
                  cx={(-len * 0.05).toFixed(2)}
                  cy={(side * w * 0.2).toFixed(2)}
                  rx={(len * 0.3).toFixed(2)}
                  ry={(w * 0.12).toFixed(2)}
                  fill={lit}
                  opacity=".7"
                />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
