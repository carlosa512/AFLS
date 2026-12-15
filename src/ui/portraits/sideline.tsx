import { shade, tint, type TeamColors } from '../color';
import { ink, rim } from './face';
const mirror = 'translate(200 0) scale(-1 1)';

// A quarter zip with piping under the stand collar. The seam and welt
// are separate from the cast shadow, so they read on pale clubs as well.
export function CoachJacket({ colors }: { colors: TeamColors }) {
  const { primary, secondary } = colors;
  const body =
    'M66.97 119.31 C54.69 131.23 18.59 126.35 9.39 149.82 L2.71 205.42 L197.29 205.42 L190.61 149.82 C181.41 126.35 145.31 131.23 133.03 119.31 L100 151.44 Z';
  return (
    <>
      <path d={body} fill={primary} stroke={rim} strokeWidth="4.6" />
      <path d={body} fill={primary} stroke={ink} strokeWidth="1.9" />
      <path d="M67.87 117.51 Q100 174.73 132.13 117.51 L100 159.03Z" fill={rim} stroke={ink} strokeWidth="1" />
      <path d="M96.57 146.93 L100 148.74 L103.43 146.93 L100 150.72Z" fill={primary} />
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
          <path
            d="M66.97 113.9 L49.64 125.99 L49.64 136.46 Q74.91 141.52 100 164.44 L100 153.79 Q75.27 133.75 66.97 113.9Z"
            fill={primary}
            stroke={ink}
            strokeWidth="1.85"
          />
          <path
            d="M65.52 117.69 L52.35 126.9 L52.89 133.03 L64.62 132.13 L83.03 142.6 Q68.23 128.88 65.52 117.69Z"
            fill={ink}
          />
          <path d="M64.26 119.68 L54.51 127.62 L60.83 125.99Z" fill={secondary} />
          <path
            d="M22.74 154.51 Q25.81 141.16 40.97 136.28 L47.47 132.49 L58.84 129.6 L53.61 134.48 L55.42 135.74 L37.55 140.79 L42.42 137.18 Q30.14 142.6 22.74 154.51Z"
            fill={rim}
            opacity=".34"
          />
        </g>
      ))}
      <path d="M97.11 153.79 L102.89 153.79 L102.89 204.15 L97.11 204.15Z" fill={ink} />
      <path d="M99.1 169.31 L100.72 169.31 L100.72 202.35 L99.1 202.35Z" fill="#4C5B72" />
      <path d="M98.92 154.33 L100.9 154.33 L100.9 157.4 L98.92 157.4Z" fill={primary} />
      <path d="M97.11 160.29 L102.71 160.29 L101.62 168.95 L98.38 168.95Z" fill={rim} stroke={ink} strokeWidth=".8" />
    </>
  );
}

export function Headset() {
  const band = 'M60.11 54.15 C61.01 7.22 139.17 7.22 139.89 54.15';
  const cup =
    'M66.97 64.62 Q62.82 57.04 54.69 65.52 Q50.72 68.23 50.9 74.37 L50.54 83.39 Q50.9 91.34 59.03 93.14 Q65.16 96.57 67.51 89.53Z';
  const boom = 'M139.17 83.39 Q141.52 99.46 122.02 103.79';
  return (
    <g stroke="#0A1325" strokeLinejoin="round">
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
      <circle cx="139.15" cy="83.8" r="2.45" fill="#465975" strokeWidth=".4" />
      <path d={boom} fill="none" strokeWidth="2.7" />
      <path d={boom} fill="none" stroke="#41516A" strokeWidth="1.15" />
      <g transform="rotate(-14 116 101)">
        <rect x="108" y="96.8" width="15.3" height="8.4" rx="3.9" fill="#22314A" strokeWidth="1.25" />
        <path d="M109.6 99.8Q110 97.35 119.8 98.2Z" fill="#8796AD" stroke="none" />
        <path d="M120.4 99L120.5 103.4" fill="none" strokeWidth=".8" />
      </g>
    </g>
  );
}
