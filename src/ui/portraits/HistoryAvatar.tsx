import { useId } from 'react';
import type { TeamColors } from '../color';
import { ink, rim } from './face';
import { HALL } from './hall';
import type { FaceSize } from './GameFace';

interface HistoryAvatarProps {
  role: 'player' | 'coach';
  size?: FaceSize;
  colors?: TeamColors;
  hallOfFame?: boolean;
}

// A single outer contour keeps the neck and shoulders joined at row size.
const crown = 'C65 29 80 18 100 18 C120 18 135 29 135 52';
const player = `M-2 175L4 132 Q5 114 19 110 Q30 106 60 107 L66 104 L73 104
 L77 99 L77 92 Q71 87 69 77 Q63 77 61 68 Q57 52 65 55
 V52 ${crown}
 L135 55 Q143 52 139 68 Q137 77 131 77 Q129 87 123 92 L123 99
 L127 104 L134 104 L140 107 Q170 106 181 110 Q195 114 196 132 L202 175 V209 H-2Z`;
const coach = `M0 180 Q3 145 17 140 L57 124 L60 111 L73 104 L78 104 L78 97
 Q69 88 68 80 L62 80 Q52 80 52 70 V60 Q52 52 60 52 H65
 ${crown}
 H140 Q148 52 148 60 V70 Q148 80 138 80 H132 Q131 88 122 97 L122 104
 L127 104 L140 111 L143 124 L183 140 Q197 145 200 180 V209 H0Z`;
const boom = 'M55 72 Q49 91 69 90';

// For a record with no person to draw. Retirement alone never selects this avatar.
export function HistoryAvatar({ role, size = 'row', colors, hallOfFame = false }: HistoryAvatarProps) {
  const clip = useId();
  const staff = role === 'coach';
  const field = hallOfFame ? HALL.field : (colors?.primary ?? '#A2B1BD');
  const stripe = hallOfFame ? HALL.stripe : (colors?.secondary ?? '#CFD9DF');
  const shadow = '#0B121E';
  const edge = hallOfFame ? HALL.ring : colors ? rim : '#F7F6EF';
  const outline = staff ? coach : player;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={'avatar face-' + size}
      aria-hidden="true"
      viewBox="0 0 200 200"
      strokeLinejoin="round"
      strokeLinecap="round"
      data-history={role}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx="100" cy="100" r="99" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="200" height="200" fill={field} />
        <path d="M0 135L200 31V65L0 169Z" fill={stripe} />
        {hallOfFame && <circle cx="100" cy="100" r="93.5" fill="none" stroke={edge} strokeWidth="1.7" />}
        {staff && <path d={boom} stroke={edge} strokeWidth="8" fill="none" />}
        <path d={outline} stroke={edge} strokeWidth="4.5" fill={shadow} />
        {staff && (
          <>
            <path d={boom} stroke={shadow} strokeWidth="4" fill="none" />
            <rect x="65" y="85" width="14" height="9" rx="4.5" fill={shadow} />
          </>
        )}
      </g>
      <circle cx="100" cy="100" r="98.4" stroke={ink} strokeWidth="3.2" fill="none" />
    </svg>
  );
}
