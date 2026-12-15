import { shade, tint, type TeamColors } from '../color';
import { ink, rim } from './face';
import { shoulders } from './kits';

const mirror = 'translate(200 0) scale(-1 1)';
export function StaffTop({ role, colors }: { role: 'coach' | 'scout' | 'medic'; colors: TeamColors }) {
  const medic = role === 'medic',
    coach = role === 'coach';
  const color = medic ? '#62B4B3' : colors.primary;
  const trim = medic ? '#295E6B' : colors.secondary;
  const dark = shade(color, 0.58);
  return (
    <>
      <path d={shoulders} fill={color} stroke={rim} strokeWidth="4" />
      <path d={shoulders} fill={color} stroke={ink} strokeWidth="1.4" />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? mirror : undefined}>
          <path fill={dark} d="M23 137L42 151L54 181L37 159L40 169L29 150L19 145L26 163L15 152Z" />
          <path fill={tint(color, 0.25)} d="M16 140L29 132L50 127L39 134L59 130L52 136L66 143L41 136L31 137L44 149Z" />
          <path d="M32 129Q48 141 48 181" fill="none" stroke={dark} strokeWidth="1.7" />
          <path d="M19 136Q37 130 63 119" fill="none" stroke={trim} strokeWidth="2" />
          <path d="M75 108L100 133V142L63 119Z" fill={rim} stroke={ink} />
        </g>
      ))}
      {medic ? (
        <g stroke={ink} strokeWidth="1.45">
          <path d="M70 108L100 136L130 108L137 115L100 155L63 115Z" fill={trim} />
          <path d="M65 113L100 145L134 113" stroke={color} fill="none" strokeWidth="3" />
          <path d="M69 113C39 145 50 163 62 167Q74 170 76 199M131 113Q157 138 135 153" fill="none" strokeWidth="5" />
          <path
            d="M69 113C39 145 50 163 62 167Q74 170 76 199M131 113Q157 138 135 153"
            fill="none"
            stroke="#556677"
            strokeWidth="2.2"
          />
          <path d="M122 157H154V180H122Z" fill={shade(color, 0.14)} stroke={trim} strokeWidth=".7" />
          <path d="M128 146H131V158H128ZM134 149H137V158H134Z" fill={rim} />
          <circle cx="138" cy="159" r="8" fill="#D6E7EB" />
          <circle cx="138" cy="159" r="5" stroke={trim} fill={color} />
        </g>
      ) : (
        <>
          {coach ? (
            <path d="M99 132V205" stroke={ink} strokeWidth="4" />
          ) : (
            <>
              <path d="M95 136H105V173H95Z" fill={shade(color, 0.22)} stroke={ink} />
              <circle cx="100" cy="146" r="1.6" fill={rim} />
              <circle cx="100" cy="162" r="1.6" fill={rim} />
              <path d="M59 125L94 186H106L141 125" fill="none" stroke={ink} strokeWidth="6" />
              <path d="M59 125L94 186H106L141 125" fill="none" stroke={trim} strokeWidth="4" />
              <path d="M81 181H119V210H81Z" fill={color} stroke={ink} strokeWidth="2" />
              <path d="M85 185H115V199H85Z" fill={rim} />
            </>
          )}
          {[0, 1].map((i) => (
            <g key={i} transform={i ? mirror : undefined}>
              <path
                d="M70 103L53 117L49 138L72 128L99 146L100 135Q78 117 70 103Z"
                fill={dark}
                stroke={ink}
                strokeWidth="1.7"
              />
              <path d="M69 107L66 121L55 130L56 118Z" fill={tint(color, 0.28)} />
              <path d="M53 133L73 123L98 141" fill="none" stroke={trim} strokeWidth="2" />
            </g>
          ))}
          {coach && <path d="M97 141H103L102 149H98Z" fill={rim} stroke={ink} />}
        </>
      )}
    </>
  );
}
export function Headset() {
  return (
    <g stroke="#0D1729" strokeWidth="1.6">
      <path d="M59 70C49 -4 151 -4 141 70" fill="none" strokeWidth="6" />
      <path d="M59 70C49 -4 151 -4 141 70" fill="none" stroke="#48576D" strokeWidth="3.3" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? mirror : undefined}>
          <path d="M57 48H61V64H57Z" fill="#697890" />
          <rect x="51" y="57" width="17" height="31" rx="8" fill="#223047" />
          <rect x="60" y="58" width="8" height="28" rx="4" fill="#0A1425" />
          <path d="M53 75L53 64L59 60L56 65Z" fill="#79879C" stroke="none" />
        </g>
      ))}
      <path d="M139 77Q142 94 115 98" fill="none" strokeWidth="3.8" />
      <path d="M139 77Q142 94 115 98" fill="none" stroke="#65748D" strokeWidth="1.5" />
      <rect x="108" y="94" width="15" height="8" rx="3" fill="#263449" transform="rotate(-16 116 98)" />
    </g>
  );
}
