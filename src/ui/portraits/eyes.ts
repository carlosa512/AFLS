// Local coordinates run from temple to bridge. The iris is always centred
// on x=0. Each lid has its own return stroke, tapered at both corners.
const drawings = [
  {
    name: 'Narrow',
    half: 6.8,
    lift: 1.7,
    lower: 1.96,
    radius: 2.6,
    outer: 'C-5.05 -1.05 -2.28 -1.79',
    inner: 'Q2.85 -1.6 6.8 .63',
    base: 'C5.05 1.33 2.35 1.96',
    tail: 'Q-4.68 2.05 -6.8 .15',
    upperInk: 'L7.3 .37 Q3.2 -2.8 -.35 -3.03 Q-4.73 -3.32 -8.4 .07L-6.42 .41Z',
    lowerInk: 'Q-4.51 2.78 -.42 2.68 Q3.72 2.63 6.8 .63Z',
    fold: 'M-7.4 -1.44Q-3.53 -5.95 3.82 -3.3Q-3 -5.05 -7.4 -1.44',
  },
  {
    name: 'Almond',
    half: 6.72,
    lift: 2.09,
    lower: 2.08,
    radius: 2.68,
    outer: 'C-4.86 -1.25 -2.33 -2.38',
    inner: 'Q2.8 -2.15 6.72 .63',
    base: 'C4.41 1.52 3.32 2.04',
    tail: 'C-3.87 2.2 -5.15 1.43 -6.72 .15',
    upperInk: 'L7.22 .33 Q2.66 -3.23 -.46 -3.4 Q-4.36 -3.86 -8.25 .1L-6.25 .49Z',
    lowerInk: 'C-5.43 2.14 -3.58 2.91 .16 2.86 Q3.79 2.76 6.72 .63Z',
    fold: 'M-7.05 -1.99 Q-3.6 -6.45 3.69 -3.52 Q-3.01 -5.45 -7.05 -1.99',
  },
  {
    name: 'Open',
    half: 6.52,
    lift: 2.29,
    lower: 2.27,
    radius: 2.76,
    outer: 'C-4.57 -1.74 -2.48 -2.8',
    inner: 'C2.73 -2.53 4.64 -1.02 6.52 .63',
    base: 'C4.56 1.91 2.55 2.28',
    tail: 'C-3.19 2.26 -4.96 1.56 -6.52 .15',
    upperInk: 'L7.05 .26 C4.1 -2.92 1.51 -3.93 -.35 -3.96Q-4.56 -4.09 -7.92 .19L-6.12 .52Z',
    lowerInk: 'C-4.75 2.68 -2.63 3.23 -.42 3.17 Q3.43 3.05 6.52 .63Z',
    fold: 'M-7.71 -.71Q-4 -7.1 3.91 -4.15Q-3.54 -6.32 -7.71 -.71',
  },
  {
    name: 'Hooded',
    half: 6.68,
    lift: 1.68,
    lower: 2.31,
    radius: 2.62,
    outer: 'Q-4.74 -1.88',
    inner: 'C2.3 -1.62 4.12 -.95 6.68 .63',
    base: 'Q3.55 2.28',
    tail: 'C-3.55 2.38 -5.07 1.43 -6.68 .15',
    upperInk: 'L7.04 .28 Q3.34 -2.86 -.54 -3 Q-6 -3.16 -8.19 .5L-6.3 .44Z',
    lowerInk: 'C-5.08 2.3 -3.38 3.04 -.61 3.09Q3.77 3.08 6.68 .63Z',
    fold: 'M-8.32 .17Q-5.9 -5.95 6.31 -2.09Q-5.3 -4.47 -8.32 .17',
  },
  {
    name: 'Deep set',
    half: 6.86,
    lift: 2.1,
    lower: 1.82,
    radius: 2.56,
    outer: 'C-5.4 -1.49 -3.26 -2.68',
    inner: 'L3.83 -1.21L6.86 .63',
    base: 'C5.57 .86 2.9 1.78',
    tail: 'Q-3.9 1.98 -6.86 .15',
    upperInk: 'L7.35 .17L4.07 -2.1Q-.2 -3.87 -2.59 -3.61Q-5.38 -3.4 -8.25 .18L-6.29 .46Z',
    lowerInk: 'Q-5.25 2.58 -.4 2.65L2.76 2.25L6.86 .63Z',
    fold: 'M-7.79 -1.29 Q-5 -5.86 -1.12 -4.58 L3.12 -3.6Q-4.55 -4.64 -7.79 -1.29',
  },
  {
    name: 'Relaxed',
    half: 6.46,
    lift: 2.01,
    lower: 2.47,
    radius: 2.78,
    outer: 'Q-2.89 -2.06',
    inner: 'Q4.27 -1.98 6.46 .63',
    base: 'C4.91 .77 3.87 2.48',
    tail: 'C-4.1 2.39 -5.44 1.22 -6.46 .15',
    upperInk: 'L6.88 .24Q4.79 -3.3 .18 -3.38 Q-4 -3.4 -8.25 .5L-6.02 .45Z',
    lowerInk: 'Q-4.39 3.19 .21 3.18Q3.55 3.15 6.46 .63Z',
    fold: 'M-4.9 -2.69 Q1.04 -6.81 6.61 -1.44 Q1.37 -5.74 -4.9 -2.69',
  },
];

export const eyeShapes = drawings.map((d) => d.name);
export const eyeSpacing = [14.02, 14.56, 15.1];
export const eyeTilts = [-3.5, 0, 2.5, 5, 7.5];
export const brows = ['Arched', 'Level', 'Angled', 'Heavy', 'Straight', 'Peaked'];

export function eyeGeometry(f: { eye: number; spacing: number; cut: string; woman: boolean }) {
  const { half, lift, lower, radius, outer, inner, base, tail, upperInk, lowerInk, fold } =
    drawings[f.eye] ?? drawings[1];
  // Leave one opening between eyes and enough temple on an exposed skull.
  const distance = Math.min(
    f.cut === 'shaved' ? 14.82 : 15.12,
    Math.max(half * 2 + 0.3, f.spacing + (f.woman ? 0.08 : 0)),
  );
  const top = `M${-half} .15 ${outer} 0 ${-lift} ${inner}`;
  const bottom = `${base} 0 ${lower} ${tail}`;
  return {
    distance,
    half,
    lift,
    lower,
    radius,
    irisY: -0.28,
    top,
    fold,
    aperture: top + ' ' + bottom + 'Z',
    lid: top + ' ' + upperInk,
    lash: `M${half} .63 ${bottom} ${lowerInk}`,
  };
}
