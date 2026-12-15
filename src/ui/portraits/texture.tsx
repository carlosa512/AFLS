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
function LocLayers({ hair, facet, edge, sheen }: { hair: string; facet: string; edge: string; sheen: string }) {
  return (
    <g transform="scale(.5)">
      <path d={facet} fill={mix(hair, '#94A7CE', 0.15)} />
      <path d={edge} fill={shade(hair, 0.58)} />
      <path d={sheen} fill={mix(hair, '#C9D4F1', 0.3)} opacity=".9" />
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
