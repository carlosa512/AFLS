import type { ReactNode } from 'react';
import { shade, tint, type TeamColors } from '../color';
import { earInset, ink, METAL_FILL, METAL_SHADE, rim, type Face } from './face';
const mirror = 'translate(200 0) scale(-1 1)';

export const jacketShoulders = (n: number) =>
  `M${n} 119.31 C54.69 131.23 18.59 126.35 9.39 149.82 L1 220 L199 220 L190.61 149.82 C181.41 126.35 145.31 131.23 ${200 - n} 119.31`;

// A quarter zip with piping under the stand collar. The seam and welt
// are separate from the cast shadow, so they read on pale clubs as well.
// The stand collar opens at the neck (`neck`, the x of its left side), so the
// neck runs straight down into it (the owner, v33).
export function CoachJacket({
  colors,
  neck = 66.97,
  under,
}: {
  colors: TeamColors;
  neck?: number;
  /** What hangs around the neck, under the stand collar (a scout's cord, v40). */
  under?: ReactNode;
}) {
  const { primary, secondary } = colors;
  const n = neck - 0.3;
  const m = n - 66.97;
  const body = jacketShoulders(n);
  return (
    <>
      <path d={body + 'L100 153Z'} fill={primary} stroke={ink} strokeWidth="1.65" />
      {[false, true].map((reverse) => (
        <g key={String(reverse)} transform={reverse ? mirror : undefined}>
          <path
            d="M27.44 150.18 L36.64 155.6 L42.96 163.36 L40.25 149.64 L48.56 172.2 L44.22 156.5 L64.44 185.56 L25.45 185.56 L31.05 170.22Z"
            fill={shade(primary, 0.27)}
          />
          <path
            d="M30.32 145.31 L45.31 149.1 L51.62 156.5 L40.43 150.54 L43.32 163.9 Q38.81 149.64 30.32 145.31Z"
            fill={tint(primary, 0.24)}
            opacity=".72"
          />
          <path d="M48.74 135.74 L100 169.68 L100 162.09 L65.34 132.67Z" fill={secondary} />
        </g>
      ))}
      {under}
      {[false, true].map((reverse) => (
        <g key={String(reverse)} transform={reverse ? mirror : undefined}>
          <path
            d={`M${n} 113.9 L49.64 125.99 L49.64 136.46 Q74.91 141.52 100 161.44 L100 146 Q${n + 4.2} 131.8 ${n} 113.9Z`}
            fill={primary}
            stroke={ink}
            strokeWidth="1.85"
          />
          <path
            d={`M${65.52 + m} 117.69 L52.35 126.9 L52.89 133.03 L64.62 132.13 L85.03 143.6 Q${n - 2} 130.88 ${65.52 + m} 117.69Z`}
            fill={ink}
          />
          <path d={`M${64.26 + m * 0.8} 119.68 L54.51 127.62 L60.83 125.99Z`} fill={secondary} />
          <path
            d="M22.74 154.51 Q25.81 141.16 40.97 136.28 L47.47 132.49 L46.2 137.7 L37.55 140.79 L42.42 137.18 Q30.14 142.6 22.74 154.51Z"
            fill={rim}
            opacity=".34"
          />
          <path
            d={`M${n - 1.35} 116 Q${n + 2} 133 98 147.4`}
            stroke={tint(primary, 0.55)}
            strokeWidth=".61"
            opacity=".6"
            fill="none"
          />
        </g>
      ))}
      <path d="M97.11 145.2 L102.89 145.2 L102.89 218 L97.11 218Z" fill={ink} />
      <path d="M99.1 161 L100.72 161 L100.72 218 L99.1 218Z" fill="#4C5B72" />
      <path d="M98.38 146.6H101.62V151.6H98.38Z" fill="#8494AB" />
      <path d="M97.11 149.5 L102.71 149.5 L101.62 159.7 L98.38 159.7Z" fill="#CAD6E3" stroke={ink} strokeWidth=".8" />
    </>
  );
}

// The band rests on the crown. Both cushions close over the ears,
// so a narrower head brings the entire assembly in with it.
export function Headset({ face: f }: { face: Face }) {
  const centre =
    f.cut === 'shaved'
      ? 24.5
      : f.cut === 'receding'
        ? 19.26
        : ['fade', 'buzz', 'taper', 'crew'].includes(f.cut)
          ? 20
          : ['twists', 'fro', 'locfade', 'burst'].includes(f.cut)
            ? 14.6
            : 17.25;
  const y = (centre + 2.4 - 54.15 / 4) / 0.75;
  const band = `M60.11 54.15 C61.01 ${y} 139.17 ${y} 139.89 54.15`;
  const fit = (f.width * (39.89 - earInset(f) - 1.38)) / 39.89;
  const cup =
    'M67.25 64.62 Q62.82 57.04 54.69 65.52 Q50.72 68.23 50.9 74.37 L50.54 83.39 Q50.9 91.34 59.03 93.14 Q65.16 96.57 67.51 89.53Z';
  // End the arm inside the capsule, on its centre line. The root is
  // under the pivot and both joints share the earcups' transform.
  const boom = 'M140 82C142 92.1 135.5 95.05 124 97.65L116 99.5';
  return (
    <g
      data-layer="headset"
      transform={`translate(100 -2.4) scale(${fit} 1) translate(-100 0)`}
      stroke="#0A1325"
      strokeLinejoin="round"
    >
      <path d={band} fill="none" strokeWidth="6" />
      <path d={band} fill="none" stroke="#303E56" strokeWidth="3.8" />
      <path d={band} fill="none" stroke="#53647D" strokeWidth=".85" />
      {[false, true].map((reverse) => (
        <g key={String(reverse)} transform={reverse ? mirror : undefined}>
          <path d="M57.4 52.89 L62.64 52.89 L62.64 66.61 L57.22 66.06Z" fill="#42536B" strokeWidth="1.4" />
          <path d="M58.48 55.23 L60.29 55.23 L60.29 63 L58.3 63.54Z" fill="#9EABB8" stroke="none" />
          <path d={cup} fill="#091225" strokeWidth="1" />
          <path
            d="M53.61 67.51 Q58.48 60.29 65.16 63.54 L62.27 63.36 L59.75 65.16Z M51.81 74.19 Q52.17 66.97 59.21 65.7 Q61.73 66.06 60.83 72.56 Q58.3 76.53 57.22 85.38 L51.62 86.28Z"
            fill="#263650"
            stroke="none"
          />
          <path
            d="M53.25 74.01 Q52.71 68.23 59.39 66.43 L55.6 70.04 L54.33 74.55Z M53.43 87.73 L57.22 89.35 L60.47 88.09 L57.4 90.79 Z M56.32 91.52 L60.11 91.52 L61.19 89.35 L61.01 92.24 L64.08 92.96 L60.11 92.96Z"
            fill="#354863"
            stroke="none"
          />
          <path d="M54.15 73.47 L54.15 70.04 Q55.23 67.87 59.03 66.97 L55.78 69.86Z" fill="#8C9AAE" stroke="none" />
          <path d="M52.35 77.26 L53.79 77.26 L53.79 83.21 L52.35 83.21Z" fill="#B09968" stroke="none" />
        </g>
      ))}
      <g data-layer="microphone" strokeLinecap="round">
        <circle cx="140" cy="82" r="3.2" fill="#394C67" strokeWidth="1.15" />
        <path d={boom} fill="none" strokeWidth="3.85" />
        <path d={boom} fill="none" stroke="#556683" strokeWidth="1.65" />
        <circle cx="140" cy="82" r="1.68" fill="#8190AA" strokeWidth=".85" />
        <g transform="rotate(-13 116 99.5)">
          <rect x="120" y="97" width="5.4" height="5" rx="1.15" fill="#425370" strokeWidth="1" />
          <rect x="107.7" y="95.2" width="15.6" height="8.6" rx="4.2" fill="#22314A" strokeWidth="1.25" />
          <path d="M109.3 99.11Q110.48 95.49 119.34 96.92Z" fill="#8796AD" stroke="none" />
          <path d="M120.44 97Q121.33 99.38 120.44 102.17" fill="none" strokeWidth=".77" />
        </g>
      </g>
    </g>
  );
}

/**
 * A coach's whistle on a thin cord in the club's second color, from behind the
 * neck at `nape` to the breastbone (v37: the strength coach's tee, a hoodie
 * without the headset).
 */
export function Whistle({ colors, neck, nape }: { colors: TeamColors; neck: number; nape: number }) {
  const n = neck - 0.3;
  const cord = `M${n + 3} ${nape - 4} C${n - 5} ${nape + 6} 93 150 99.2 161.5`;
  return (
    <g data-trim="whistle">
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
          <path d={cord} stroke={ink} strokeWidth="3" fill="none" />
          <path d={cord} stroke={colors.secondary} strokeWidth="1.7" fill="none" />
        </g>
      ))}
      <circle cx="100" cy="163" r="2" fill="none" stroke={ink} strokeWidth="1.5" />
      {/* A pea whistle side on: the round barrel, the mouthpiece to one side, the slot on top. */}
      <path d="M92.6 166.6H101.4V171.6H92.6Z" fill={METAL_FILL[0]} stroke={ink} strokeWidth="1.2" />
      <circle cx="103.4" cy="170.2" r="4.4" fill={METAL_FILL[0]} stroke={ink} strokeWidth="1.25" />
      <path d="M99.6 172.6Q103.4 176.4 107.4 171.6" fill="none" stroke={METAL_SHADE[0]} strokeWidth="1" />
      <path d="M93.6 170.4H100.2" stroke={METAL_SHADE[0]} strokeWidth=".9" />
      <path d="M100.3 165.2H104.6V167.2H100.3Z" fill={ink} />
    </g>
  );
}
