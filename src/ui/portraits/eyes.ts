// Temple on the left, bridge on the right. Each lid has its own apex and
// curvature on either side. The high point often sits outside the pupil,
// while the lowest point of the lower lid falls just inside it.
// Each tuple holds the outer control (x, height fraction), two x
// coordinates tangent to the apex, and the far control (x, height fraction).
// Trace the upper lid inwards and return along the lower lid.
const drawings = [
  {
    name: 'Narrow',
    half: 6.42,
    radius: 2.84,
    lift: 1.67,
    lower: 1.84,
    outer: 0.05,
    inner: 0.54,
    peak: -1.1,
    trough: 0.55,
    upper: [-4.7, 0.54, -3.45, 1.35, 4.51, 0.37],
    bottom: [4.92, 0.14, 3.58, -2.59, -4.25, 0.62],
    weight: 1.43,
    tail: 1.93,
    flick: 0.1,
    rim: 0.64,
    fold: 'M-7.5 -1.72Q-3.55 -5.76 3.06 -3.33Q-3.2 -4.84 -7.5 -1.72Z',
  },
  {
    name: 'Almond',
    half: 6.61,
    radius: 2.91,
    lift: 1.98,
    lower: 1.98,
    outer: 0,
    inner: 0.62,
    peak: -0.51,
    trough: 0.42,
    upper: [-4.26, 0.8, -2.93, 2.13, 4.95, 0.52],
    bottom: [5.19, 0.19, 2.91, -2.73, -4.99, 0.59],
    weight: 1.36,
    tail: 2.02,
    flick: 0.1,
    rim: 0.76,
    fold: 'M-7.58 -1.52Q-3.9 -6.5 3.4 -3.67Q-3.9 -5.56 -7.58 -1.52Z',
  },
  {
    name: 'Open',
    half: 6.18,
    radius: 2.85,
    lift: 2.04,
    lower: 1.96,
    outer: 0.55,
    inner: 0.76,
    peak: -0.35,
    trough: -0.25,
    upper: [-4.63, 0.63, -2.37, 2.15, 4.3, 0.56],
    bottom: [4.52, 0.6, 2.36, -3.51, -4.88, 0.54],
    weight: 1.2,
    tail: 1.68,
    flick: 0.25,
    rim: 0.75,
    fold: 'M-7.02 -.84Q-4.17 -6.65 4.7 -3.44Q-3.68 -5.75 -7.02 -.84Z',
  },
  {
    name: 'Hooded',
    half: 6.35,
    radius: 2.87,
    lift: 1.63,
    lower: 2.02,
    outer: 0.24,
    inner: 0.65,
    peak: -1.65,
    trough: 0.68,
    upper: [-5.08, 0.91, -3.47, 2.34, 4.15, 0.88],
    bottom: [4.49, 0.46, 2.01, -2.4, -4.79, 0.52],
    weight: 1.51,
    tail: 1.79,
    flick: 0.13,
    rim: 0.56,
    fold: 'M-7.35 -.85C-5.38 -5.65 1.5 -5.2 5.97 -2.43C1.7 -4.05 -4.8 -4.98 -7.35 -.85Z',
  },
  {
    name: 'Deep set',
    half: 6.53,
    radius: 2.82,
    lift: 1.79,
    lower: 1.72,
    outer: 0.12,
    inner: 0.51,
    peak: -1.82,
    trough: 0.03,
    upper: [-5.21, 0.5, -3.18, 0.96, 4.63, 0.32],
    bottom: [4.27, 0.58, 2.27, -2.97, -4.46, 0.86],
    weight: 1.52,
    tail: 1.59,
    flick: 0.32,
    rim: 0.81,
    fold: 'M-7.81 -1.11Q-4.98 -5.47 -1.61 -4.8L3.11 -3.21Q-4.3 -4.96 -7.81 -1.11Z',
  },
  {
    name: 'Relaxed',
    // A little smaller and flatter below: rounder, it read anime on a man (the
    // owner, v29).
    half: 6.22,
    radius: 2.74,
    lift: 1.54,
    lower: 1.78,
    outer: 0.96,
    inner: 0.46,
    peak: 0.51,
    trough: -0.72,
    upper: [-4.3, 0.81, -1.6, 3.23, 4.85, 0.71],
    bottom: [4.31, 0.78, 2.93, -3.63, -4.81, 0.59],
    weight: 1.27,
    tail: 1.82,
    flick: 0.02,
    rim: 0.59,
    fold: 'M-6.3 -1.48Q-.4 -6.67 6.18 -1.63Q.53 -5.37 -6.3 -1.48Z',
  },
];

export const eyeShapes = drawings.map((d) => d.name);
// Close, medium, wide, then closer: a rarer, slightly close-set pair for
// flavor, kept last so saved looks keep their spacing (the owner, v29).
export const eyeSpacing = [14.02, 14.42, 14.85, 13.35];
export const EYES_IN = 1.4;
export const eyeTilts = [-3.5, 0, 2.5, 5, 7.5];
export const brows = ['Arched', 'Level', 'Angled', 'Heavy', 'Straight', 'Peaked'];

export interface EyeLook {
  eye: number;
  spacing: number;
  cut: string;
  woman: boolean;
  open?: number;
  liner?: number;
}

const round = (n: number) => +n.toFixed(3);
export function eyeGeometry(f: EyeLook) {
  const d = drawings[f.eye] ?? drawings[1];
  const { half, radius, peak, trough, outer, inner, fold } = d;
  const irisY = -0.23;
  const open = f.open ?? 1;
  // A man's upper lid sits a little lower, over more of the iris: the
  // originals' men look out of slimmer eyes, and ours read soft (the owner, v30).
  // It stops where the glint would slip under the lid.
  const raw = d.lift * open;
  const lift = round(Math.min(radius - irisY - 0.73, f.woman || raw <= 1.46 ? raw : Math.max(1.46, raw * 0.93)));
  const lower = round(d.lower * (1 + (open - 1) * 0.4));
  // A man's eyes sat a quarter wider apart than the originals' for the same
  // eye (the gap between them against the eye's width, measured on the owner's
  // originals, v32): set apart they read anime. They come in by EYES_IN.
  const closer = f.woman ? 0 : EYES_IN;
  const distance = Math.min(
    f.cut === 'shaved' ? 14.72 : 15.05,
    Math.max(half * 2 + 0.3 - closer, f.spacing + (f.woman ? 0.2 : -closer)),
  );

  // Four cubic control points per lid. Vertical controls are fractions of
  // the local rise, so a squint keeps the shape at both corners.
  const [a, ay, b, c, e, ey] = d.upper;
  const [i, iy, j, k, m, my] = d.bottom;
  const rise = (y: number, t: number) => round(y - t * (lift + y));
  const dip = (y: number, t: number) => round(y + t * (lower - y));
  const top = `M${-half} ${outer} C${a} ${rise(outer, ay)} ${b} ${-lift} ${peak} ${-lift} C${c} ${-lift} ${e} ${rise(inner, ey)} ${half} ${inner}`;
  const bottom = `C${i} ${dip(inner, iy)} ${j} ${lower} ${trough} ${lower} C${k} ${lower} ${m} ${dip(outer, my)} ${-half} ${outer}`;

  // Ink the outer third firmly and end in a hairline at the tear duct.
  // The separate lash flick on a woman's profile replaces the outer tip.
  const liner = f.liner ?? 1;
  // A man's lid line is a little heavier: beside the originals his eyes read
  // soft (the owner, v30).
  // The lightest lids and shortest wings left a man's eye round and plain, a
  // cartoon's beside the originals' winged lids (the owner, v31).
  const w = (f.woman ? d.weight * 0.87 : Math.max(1.3, d.weight) * 1.1) * liner;
  const tip = round(-half - (f.woman ? 0.72 : Math.max(1.8, d.tail)));
  const lid = `${top} L${round(half + 0.53)} ${round(inner - 0.04)}
    C${e} ${round(rise(inner, ey) - w * 0.48)} ${c} ${round(-lift - w * 0.91)} ${peak} ${round(-lift - w)}
    C${b} ${round(-lift - w * 1.08)} ${round(a - 0.35)} ${round(rise(outer, ay) - w * 0.96)} ${tip} ${round(outer - d.flick)}
    L${round(-half + 0.36)} ${round(outer + 0.21)}Z`;
  // The lower rim disappears on the way to the bridge. Paint it behind
  // the white so the two curves share an edge at every aperture.
  const low = round(lower + d.rim * Math.sqrt(liner));
  const lash = `M${-half} ${outer} Q${m} ${low} ${trough} ${low} Q${j} ${low} ${round(half - 1.54)} ${dip(inner, 0.39)} L0 0Z`;
  return { distance, half, lift, lower, radius, irisY, top, fold, aperture: top + ' ' + bottom + 'Z', lid, lash };
}
