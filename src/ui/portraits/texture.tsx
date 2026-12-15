import { mix, shade, tint } from '../color';
import type { Face } from './face';
const mirror = 'translate(200 0) scale(-1 1)';
const rim = '#FFF2D9';

export const locksTop =
  'M69.76 61.92 L67.63 53.78 Q61.58 58.38 64.07 41.75 Q64.78 15.2 87.55 15.55 Q92.17 15.2 96.44 16.62 Q101.07 13.78 103.2 16.26 Q107.83 15.2 111.74 17.32 Q134.15 18.74 133.44 48.12 Q134.15 54.49 130.95 53.43 L130.24 61.57 L124.9 45.64 Q99.64 35.73 74.74 46Z';

// Distinct overlapping locks, starting at a loose part and falling toward the temples.
export function Locs({ hair }: { hair: string }) {
  const edge = shade(hair, 0.58);
  const facet = mix(hair, '#94A7CE', 0.15);
  const sheen = mix(hair, '#C9D4F1', 0.25);
  return (
    <g stroke={edge} strokeWidth=".77" fill={facet}>
      <path d="M96.09 16.97 Q81.5 13.08 73.32 24.4 L74.03 23.69 Q66.91 27.23 65.49 38.21 L66.2 36.79 C64.78 41.04 61.58 54.85 66.91 54.85 Q68.34 54.85 69.05 50.95 L71.89 43.87 L70.47 45.29 Q73.67 42.81 76.52 35.73 L82.92 28.3 L87.55 22.99Z" />
      <path d="M94.66 17.32 C89.33 16.97 80.08 22.28 77.23 29.36 L77.59 27.94 Q74.39 29.36 71.89 37.85 Q68.34 42.46 68.34 48.12 Q66.56 54.85 72.61 50.95 L72.96 49.54 Q75.81 49.18 79.01 43.16 L79.37 40.33 L83.28 33.61 L83.99 35.02 Q87.55 26.17 94.66 17.32Z" />
      <path d="M98.93 17.32 Q94.66 15.91 91.11 19.8 L91.11 19.09 Q87.19 22.63 85.06 27.94 L83.28 27.94 L81.86 32.9 Q76.88 37.15 75.81 42.1 Q74.74 47.06 80.43 43.87 L84.35 40.69 Q86.13 40.69 89.68 35.73 L90.04 36.79 L92.53 29.71 L93.24 30.77 L95.38 23.34Z" />
      <path d="M101.78 16.97 C111.74 15.2 119.92 19.8 122.41 23.69 L121.7 22.28 Q128.11 26.17 130.24 34.67 L129.53 33.61 Q133.44 40.33 132.73 49.54 Q132.02 55.91 129.53 51.66 L126.33 44.58 L120.28 37.85 L117.43 32.19 L109.25 24.4Z" />
      <path d="M101.78 16.97 Q106.05 13.78 114.59 21.92 L114.23 20.51 L117.79 27.23 Q120.99 29 122.41 34.31 L122.77 32.9 Q125.61 37.85 126.68 42.1 Q132.73 48.12 127.75 47.41 L123.84 44.58 Q117.79 42.1 114.59 36.08 L114.94 37.85 L111.03 33.61 L109.61 29.71Z" />
      <path d="M99.64 18.74 Q101.42 14.85 105.34 18.38 L109.25 24.4 L109.61 22.63 L112.1 29.36 Q116.37 34.67 117.08 37.85 Q119.57 43.16 115.3 41.39 L110.67 38.56 L110.32 39.62 Q104.98 36.79 103.2 32.19 L102.49 33.25 Q99.29 28.65 99.64 18.74Z" />
      <path d="M102.13 18.03 C106.4 18.03 103.56 25.46 106.4 28.3 L106.4 26.53 L109.61 34.31 Q113.16 36.08 114.59 38.21 Q116.37 42.81 109.25 39.62 L104.98 36.79 L104.98 38.21 L101.42 32.9 Q98.22 30.77 99.64 25.11Z" />
      <path d="M99.29 18.03 Q96.44 15.91 93.24 20.86 L93.95 20.51 Q89.33 24.05 88.97 31.13 L87.9 30.07 L85.77 35.73 L81.86 39.27 Q80.08 42.46 87.19 40.33 L90.39 37.5 L90.39 38.92 Q93.6 36.08 94.31 30.77 L96.44 28.65 L96.09 24.76Z" />
      <path
        fill={edge}
        stroke="none"
        d="M71.18 35.02 L76.52 29.71 L72.96 35.73 L70.12 42.81 L71.18 38.21 L68.69 40.33Z M78.65 28.3 L82.57 24.76 L80.79 27.94 L77.23 31.48Z M79.72 38.92 L86.48 29.36 L83.99 35.38Z M90.04 33.25 L92.88 23.69 L91.82 29.36 L94.66 25.82Z M100.36 22.99 L102.49 30.42 L101.42 29.36 L103.91 35.02 L100.36 31.48Z M108.18 21.57 L112.45 27.59 L111.74 30.77 L114.94 35.02 L110.32 31.13 L110.67 28.3Z M114.23 24.76 L123.48 36.79 L120.99 35.38 L123.84 42.1 L118.86 35.38 L119.57 35.73Z M126.33 31.13 L130.24 36.08 L129.53 37.15 L131.66 44.23Z"
      />
      <path
        stroke="none"
        fill={sheen}
        opacity=".68"
        d="M66.2 41.04 Q67.27 29.36 76.88 24.76 L72.25 29 L74.03 28.3 L70.12 31.84 L71.18 31.84Z M72.25 40.69 L76.88 30.42 L75.45 35.02 L77.23 32.9Z M77.23 41.75 L83.63 34.31 L81.14 38.56 L81.86 38.21Z M80.08 24.05 Q85.06 19.09 91.82 18.38 L86.84 20.51 L88.26 20.51Z M84.35 37.15 L87.9 32.54 L86.84 35.38 L87.9 35.02Z M91.46 27.23 L95.38 19.8 L94.31 23.34 L95.38 22.28Z M100.36 24.76 Q99.64 19.45 102.49 19.09 L101.42 21.92 L102.13 21.57Z M107.12 25.46 L103.91 18.03 L107.12 20.51 L106.05 20.15Z M112.45 22.99 L117.79 28.65 L115.65 27.23 L117.08 31.13Z M118.86 23.69 L123.84 27.23 L128.46 34.31 L124.19 29.71 L124.9 31.84Z M106.76 33.96 L112.1 38.56 L108.89 37.5Z"
      />
    </g>
  );
}

// The back strands pass behind the ears and continue beneath the jersey.
const tails = [
  'M73 47C57 53 66 83 56 115L65 126Q72 109 71 86L72 90L77 76Z',
  'M69 42Q59 44 57 60L58 58Q54 67 57 81L56 79Q56 92 52 121L60 125Q65 100 64 94L65 97L65 80L64 82Q64 62 72 54Z',
  'M66 38Q58 45 55 60L56 59Q52 65 53 84L52 83Q53 94 48 114L54 123L58 99L59 101L59 85L60 86Q57 75 61 66L60 67Q61 54 69 45Z',
];
export function LongHair({ face: f }: { face: Face }) {
  const edge = shade(f.hair, 0.58),
    facet = tint(f.hair, 0.068);
  return (
    <>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          {tails.map((path, i) => (
            <path key={i} d={path} fill={f.hair} stroke={rim} strokeWidth="3.6" />
          ))}
          {tails.map((path, i) => (
            <path key={i} d={path} fill={i === 1 ? f.hair : facet} stroke={edge} strokeWidth="1.05" />
          ))}
          <path
            d="M54 86L57 76L54 81L55 69L56 71L58 59L60 55L58 64L59 63L57 72L58 79L57 77L56 89L56 84L53 98ZM52 104L55 95L51 115L51 109L49 112ZM59 93L62 84L61 102L60 98L58 113L58 105L56 110ZM66 91L68 85L66 106L65 103L63 115Z"
            fill={tint(f.hair, 0.2)}
            opacity=".7"
          />
          {f.cut === 'braids' &&
            [0, 1, 2].map((n) => (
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

export function Plaits({ face: f, outline = false }: { face: Face; outline?: boolean }) {
  const twists = f.cut === 'twists';
  const color = tint(f.hair, 0.07);
  const edge = shade(f.hair, 0.6);
  const sheen = mix(f.hair, '#C9D4F1', 0.28);
  const count = twists ? 8 : 9;
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const i = index % 2 === 0 ? Math.floor(index / 2) : count - 1 - Math.floor(index / 2);
        const offset = (i - (count - 1) / 2) * (twists ? 8.2 : 7.14);
        const side = Math.abs(offset) / 29;
        const x = 100 + offset;
        const y = (twists ? 13 : 15) + side * side * 10 + (i % 3) * 0.6;
        const end = twists ? 42 + Math.cos(i * 3.7) * 5 + side * 4 : 35 + side * side * 6;
        const d = twists
          ? 'M-4 8Q-6 2 0 0Q4 0 4 6L5 5L4 14L5 13L4 22Q6 31 1 31Q-4 31 -3 24L-4 25L-4 15L-5 16Z'
          : 'M-3.45 6Q-3.8 0 0 0Q4 0 3.55 6Q4.2 9 3.5 11L3.3 22L-3.4 22L-3.6 12Q-4 9 -3.45 6Z';
        return (
          <g
            key={i}
            transform={
              'translate(' +
              x +
              ' ' +
              y +
              ') skewX(' +
              (twists ? Math.sin(i * 2) * 16 : offset * 0.23) +
              ') scale(1 ' +
              (end - y) / (twists ? 31 : 22) +
              ')'
            }
          >
            {outline ? (
              <path d={d} stroke={rim} strokeWidth="3.4" fill={f.hair} />
            ) : (
              <>
                <path d={d} fill={color} stroke={edge} strokeWidth=".85" />
                <path d="M-3 12L-2 4L1 1L0 5L2 4L-2 10L0 9L-3 15Z" fill={sheen} opacity=".53" />
                {Array.from({ length: twists ? 6 : 5 }, (_, j) => (
                  <g key={j} transform={'translate(0 ' + (j * (twists ? 4 : 3.3) + 3) + ')'}>
                    <path d="M-3 0L.6 2.6L2.9 .5L.25 4.4Z" fill={edge} opacity=".74" />
                    <path d="M-3 .3L-.5 3.6L-2.4 3.1L-2.7 4.5Z" fill={sheen} opacity=".72" />
                  </g>
                ))}
              </>
            )}
          </g>
        );
      })}
    </>
  );
}
