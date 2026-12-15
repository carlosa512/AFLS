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
    lift: 2.18,
    lower: 2.15,
    radius: 2.88,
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

export function eyeGeometry(f: { eye: number; spacing: number; cut: string; woman: boolean }) {
  const { half, lift, lower, radius, outer, inner, base, tail, upperInk, lowerInk, fold } =
    drawings[f.eye] ?? drawings[1];
  // Leave one opening between eyes and enough temple on an exposed skull.
  const distance = Math.min(
    f.cut === 'shaved' ? 14.72 : 15.05,
    Math.max(half * 2 + 0.3, f.spacing + (f.woman ? 0.2 : 0)),
  );
  const top = `M${-half} .15 ${outer} 0 ${-lift} ${inner}`;
  const bottom = `${base} 0 ${lower} ${tail}`;
  return {
    distance,
    half,
    lift,
    lower,
    radius,
    irisY: -0.24,
    top,
    fold,
    aperture: top + ' ' + bottom + 'Z',
    lid: top + ' ' + upperInk,
    lash: `M${half} .63 ${bottom} ${lowerInk}`,
  };
}
