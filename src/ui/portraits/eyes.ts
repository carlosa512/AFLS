// Draw from the temple toward the bridge, with the pupil on x=0.
// The broad upper stroke tapers into a finer lower lid. Let the upper
// lid cover the iris so that changing the opening never moves the gaze.
const drawings = [
  {
    name: 'Narrow',
    half: 6.65,
    lift: 1.61,
    lower: 1.94,
    radius: 2.78,
    outer: 'C-5.04 -.89 -2.32 -1.78',
    inner: 'Q3.17 -1.46 6.65 .63',
    base: 'Q3.4 1.96',
    tail: 'Q-4.3 1.84 -6.65 .15',
    upperInk: 'L7.31 .48 Q3.3 -2.84 -.32 -3.06 Q-4.76 -3.26 -8.77 .11L-6.29 .32Z',
    lowerInk: 'Q-4.58 2.34 -.42 2.55 Q3.43 2.66 6.65 .63Z',
    fold: 'M-7.5 -1.43Q-3.1 -5.94 4.33 -3.14Q-2.74 -5.12 -7.5 -1.43',
  },
  {
    name: 'Almond',
    half: 6.65,
    lift: 1.94,
    lower: 2.1,
    radius: 2.82,
    outer: 'C-4.77 -1.29 -2.17 -2.22',
    inner: 'Q3.65 -1.69 6.65 .63',
    base: 'C4.52 1.53 2.64 2.18',
    tail: 'C-2.77 2.01 -4.85 1.49 -6.65 .15',
    upperInk: 'L7.32 .45 Q3.43 -3.01 -.51 -3.45 Q-4.84 -3.7 -8.68 .17L-6.35 .47Z',
    lowerInk: 'C-5.14 1.82 -2.79 2.74 -.14 2.78 Q3.42 2.79 6.65 .63Z',
    fold: 'M-7.74 -1.18Q-4.1 -6.32 3.48 -3.67Q-3.89 -5.52 -7.74 -1.18',
  },
  {
    name: 'Open',
    half: 6.42,
    // A rounder lid over a bigger iris read as anime (the owner, v24).
    lift: 1.98,
    lower: 1.98,
    radius: 2.74,
    outer: 'C-4.61 -1.64 -2.55 -2.46',
    inner: 'C2.79 -2.04 4.54 -.95 6.42 .63',
    base: 'C4.1 1.71 2.35 2.14',
    tail: 'Q-3.97 2.09 -6.42 .15',
    upperInk: 'L7.21 .47 C4.46 -2.47 1.53 -3.61 -.49 -3.69 Q-4.6 -3.82 -8.26 .18L-6.02 .46Z',
    lowerInk: 'Q-4.38 2.74 -.39 2.86 Q3.48 2.99 6.42 .63Z',
    fold: 'M-7.71 -.71Q-4 -7.1 3.91 -4.15Q-3.54 -6.32 -7.71 -.71',
  },
  {
    name: 'Hooded',
    half: 6.54,
    lift: 1.62,
    lower: 2.14,
    radius: 2.72,
    outer: 'Q-4.16 -1.82',
    inner: 'C2.3 -1.64 4.65 -.77 6.54 .63',
    base: 'Q3.7 2.13',
    tail: 'C-2.63 2.2 -4.99 1.24 -6.54 .15',
    upperInk: 'L7.18 .37Q3.81 -2.88 -.61 -3.11Q-5.51 -3.29 -8.41 .35L-6.34 .48Z',
    lowerInk: 'C-4.82 2.24 -3.15 2.73 -.12 2.77Q3.38 2.83 6.54 .63Z',
    fold: 'M-8.25 -.16Q-5.1 -6.38 5.74 -2.33Q-4.92 -4.77 -8.25 -.16',
  },
  {
    name: 'Deep set',
    half: 6.6,
    lift: 1.81,
    lower: 1.88,
    radius: 2.73,
    outer: 'C-5.1 -1.27 -2.97 -2.07',
    inner: 'L3.51 -1.12L6.6 .63',
    base: 'C5.01 1.22 2.41 1.89',
    tail: 'Q-4.26 1.78 -6.6 .15',
    upperInk: 'L7.15 .34L4.05 -1.98Q.25 -3.65 -2.4 -3.29Q-5.42 -2.99 -8.47 .23L-6.38 .51Z',
    lowerInk: 'Q-5.21 2.24 -.4 2.54Q2.88 2.68 6.6 .63Z',
    fold: 'M-7.79 -1.29 Q-5 -5.86 -1.12 -4.58 L3.12 -3.6Q-4.55 -4.64 -7.79 -1.29',
  },
  {
    name: 'Relaxed',
    half: 6.43,
    lift: 1.68,
    lower: 2.05,
    radius: 2.78,
    outer: 'Q-3.36 -1.93',
    inner: 'Q3.74 -1.67 6.43 .63',
    base: 'C4.3 1.34 3.36 2.09',
    tail: 'C-3.66 2.06 -5.44 1.03 -6.43 .15',
    upperInk: 'L7.1 .45Q4.24 -3.14 -.35 -3.21Q-4.76 -3.29 -8.59 .52L-6.09 .53Z',
    lowerInk: 'Q-4.73 2.58 -.13 2.66Q3.37 2.71 6.43 .63Z',
    fold: 'M-5.3 -2.45 Q.43 -6.2 6.44 -1.6 Q.91 -5.28 -5.3 -2.45',
  },
];

export const eyeShapes = drawings.map((d) => d.name);
export const eyeSpacing = [14.02, 14.42, 14.85];
export const eyeTilts = [-3.5, 0, 2.5, 5, 7.5];
export const brows = ['Arched', 'Level', 'Angled', 'Heavy', 'Straight', 'Peaked'];

// Rewrite a path's coordinate pairs (every drawing above is absolute M, L, Q
// and C, so its numbers run in x, y pairs).
function mapPairs(path: string, fn: (x: number, y: number) => [number, number]) {
  const nums = path.match(/-?\d*\.?\d+/g)!.map(Number);
  let i = 0;
  return path.replace(/(-?\d*\.?\d+)[ ,]*(-?\d*\.?\d+)/g, () => {
    const [x, y] = fn(nums[2 * i], nums[2 * i + 1]);
    i++;
    return `${+x.toFixed(2)} ${+y.toFixed(2)}`;
  });
}
type Pt = [number, number];
// Walk a drawing's outline as points, from `from` when it doesn't open with M.
function outline(path: string, from: Pt = [0, 0], steps = 8) {
  const out: Pt[] = [];
  let at = from;
  for (const [, cmd, args] of path.matchAll(/([MLQC])([^MLQCZ]*)/g)) {
    const n = args.match(/-?\d*\.?\d+/g)!.map(Number);
    const size = cmd === 'C' ? 6 : cmd === 'Q' ? 4 : 2;
    for (let i = 0; i < n.length; i += size) {
      const p: Pt[] = [at];
      for (let j = 0; j < size; j += 2) p.push([n[i + j], n[i + j + 1]]);
      if (size === 2) out.push(p[1]);
      else
        for (let s = 1; s <= steps; s++) {
          let q = p;
          while (q.length > 1)
            q = q
              .slice(1)
              .map((b, k) => [q[k][0] + (b[0] - q[k][0]) * (s / steps), q[k][1] + (b[1] - q[k][1]) * (s / steps)]);
          out.push(q[0]);
        }
      at = p[p.length - 1];
    }
  }
  return out;
}
// A weight along the eye, from the temple (u 0) to the bridge (u 1).
function weight(u: number, stops: number[][]) {
  const i = stops.findIndex((s) => s[0] >= u);
  if (i <= 0) return stops[Math.max(0, i)][1];
  const [a, b] = [stops[i - 1], stops[i]];
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
}
// Push each point of a line out by its weight: `side` -1 straight up, so the
// lash line keeps its weight where the lid turns down into the corners and
// the tail starts from a full shoulder, or 1 below along the line's normal.
function offset(points: Pt[], half: number, stops: number[][], side: number) {
  return points.map((p, i) => {
    if (side < 0) return [p[0], p[1] - weight((p[0] + half) / (2 * half), stops)] as Pt;
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1;
    // The normal on the side asked for, whichever way the line runs.
    let nx = -dy / d,
      ny = dx / d;
    if (Math.sign(ny) !== side) [nx, ny] = [-nx, -ny];
    const w = weight((p[0] + half) / (2 * half), stops);
    return [p[0] + nx * w, p[1] + ny * w] as Pt;
  });
}
const line = (points: Pt[]) => points.map((p) => `L${+p[0].toFixed(2)} ${+p[1].toFixed(2)}`).join('');
// Measured against the originals at full size (v23, the owner: "too
// cartoony", "not anime enough", "less dynamic"). Their eye arches higher on
// top than it dips below. The lash line is heaviest over the outer third, thins
// over the iris and runs to a fine point at the bridge, and it carries on past
// the outer corner in a wedge about two units long. The lower lid is a line
// about half as heavy that fades out before the inner corner, so the eye is
// never closed in a full outline. The weights are each drawing's own.
const ink = [
  { outer: 1.36, mid: 1.02, inner: 0.62, tail: 1.9, drop: 0.02, low: 0.62 },
  { outer: 1.48, mid: 1.08, inner: 0.66, tail: 2.05, drop: -0.08, low: 0.7 },
  { outer: 1.32, mid: 1, inner: 0.68, tail: 1.7, drop: 0.06, low: 0.66 },
  { outer: 1.6, mid: 1.24, inner: 0.74, tail: 1.8, drop: 0.24, low: 0.56 },
  { outer: 1.44, mid: 1.15, inner: 0.76, tail: 1.6, drop: 0.12, low: 0.72 },
  { outer: 1.4, mid: 1.04, inner: 0.64, tail: 1.75, drop: 0.3, low: 0.6 },
];
const DEEPEN = 1.1,
  FLATTEN = 0.84;
const IRIS_Y = -0.24;

// Six drawings alone gave faces that looked alike (the owner, v23). Each face
// also opens its eyes wider or narrower (`open`: the top lid moves, the lower
// one half as far) and draws its liner heavier or finer (`liner`).
export interface EyeLook {
  eye: number;
  spacing: number;
  cut: string;
  woman: boolean;
  open?: number;
  liner?: number;
}
export function eyeGeometry(f: EyeLook) {
  const drawing = drawings[f.eye] ?? drawings[1];
  const { half, radius, outer, inner, base, tail } = drawing;
  const liner = f.liner ?? 1;
  // A woman's lash line is lighter: her flick carries the liner.
  const drawn = ink[f.eye] ?? ink[1];
  const sex = f.woman ? { outer: 0.8, mid: 0.82, inner: 0.9 } : { outer: 1, mid: 1, inner: 1 };
  const weights = {
    ...drawn,
    outer: drawn.outer * sex.outer * liner,
    mid: drawn.mid * sex.mid * liner,
    inner: drawn.inner * sex.inner * liner,
    low: drawn.low * (0.5 + liner / 2),
    tail: drawn.tail * (0.8 + liner / 5),
  };
  // However wide it opens, the top lid stays over the iris.
  const lift = Math.min(drawing.lift * DEEPEN * (f.open ?? 1), radius - IRIS_Y - 0.72);
  const below = 1 + ((f.open ?? 1) - 1) / 2;
  const reshape = (y: number) => (y < 0 ? (y * lift) / drawing.lift : y * FLATTEN * below);
  const lower = drawing.lower * FLATTEN * below;
  // Leave one opening between eyes and enough temple on an exposed skull.
  const distance = Math.min(
    f.cut === 'shaved' ? 14.72 : 15.05,
    Math.max(half * 2 + 0.3, f.spacing + (f.woman ? 0.2 : 0)),
  );
  const shaped = (path: string) => mapPairs(path, (x, y) => [x, reshape(y)]);
  const top = shaped(`M${-half} .15 ${outer} 0 ${-drawing.lift} ${inner}`);
  const bottom = shaped(`${base} 0 ${drawing.lower} ${tail}`);
  const fold = shaped(drawing.fold);
  const out: Pt = [-half, reshape(0.15)],
    bridge: Pt = [half, reshape(0.63)];
  // The lash line: back from a fine point past the bridge along the top of the
  // ink, out to the tail's tip, and under it to the corner.
  const upper = offset(
    outline(top),
    half,
    [
      [0, weights.outer * 0.92],
      [0.25, weights.outer],
      [0.55, weights.mid],
      [0.86, weights.inner],
      [1, 0.16],
    ],
    -1,
  ).reverse();
  // A woman's flick is drawn on its own above; a tail under it forked the liner.
  const tip: Pt = f.woman ? [-half - 0.8, out[1]] : [-half - weights.tail, out[1] + weights.drop];
  const lid = `${top}L${half + 0.5} ${+(bridge[1] - 0.05).toFixed(2)}${line(upper)}L${+tip[0].toFixed(2)} ${+tip[1].toFixed(2)}L${-half + 0.4} ${+(out[1] + 0.2).toFixed(2)}Z`;
  // The lower lid: from where it fades, short of the bridge, out to the corner
  // along the opening and back along its underside.
  const fade = 1 - 1.85 / (2 * half);
  const edge = outline(bottom, bridge).filter((p) => (p[0] + half) / (2 * half) <= fade);
  const under = offset(
    edge,
    half,
    [
      [0, 0.2],
      [0.3, weights.low],
      [0.56, weights.low * 0.94],
      [fade - 0.14, weights.low * 0.5],
      [fade, 0],
    ],
    1,
  ).reverse();
  const lash = `M${line(edge).slice(1)}${line(under)}Z`;
  return {
    distance,
    half,
    lift,
    lower,
    radius,
    irisY: IRIS_Y,
    top,
    fold,
    aperture: top + ' ' + bottom + 'Z',
    lid,
    lash,
  };
}
