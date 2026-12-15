import { useId } from 'react';
import type { Gear, NumberFont, SleeveStyle } from '../../engine/types';
import { kitFor, type Kit, type TeamColors } from '../color';
import { pick } from '../staffLook';
import { FaceArt, BackHair, features, ink, type Face } from './face';
import { Combine, Jersey, Neck, Suit } from './kits';
import { expressionFor, type Mouth, type Outfit } from './look';
import { StaffTop, Headset } from './staff';

export type Role = Outfit | 'coach' | 'scout' | 'medic' | 'gm';
export interface PortraitProps {
  identity: string;
  role: Role;
  colors: TeamColors;
  age: number;
  size: number;
  number?: number;
  woman?: boolean;
  weight?: number;
  height?: number;
  character?: string | null;
  gear?: Gear;
  captain?: number;
  base?: string;
  kit?: Kit;
  font?: NumberFont;
  sleeves?: SleeveStyle;
  face?: Partial<Face>;
  mouth?: Mouth;
  headset?: boolean;
}

export function Portrait({
  identity,
  role,
  colors,
  age,
  size,
  number = 17,
  woman = false,
  weight = 225,
  height = 74,
  character,
  gear,
  captain,
  base,
  kit,
  font,
  sleeves,
  face,
  mouth,
  headset = true,
}: PortraitProps) {
  const uid = useId();
  const f = { ...features(identity, age, weight, woman), ...face };
  const expression = mouth ?? expressionFor(identity, character);
  const scale = woman ? 0.92 : 1 + f.fullness * 0.075;
  const dy = Math.max(-3, Math.min(5, (74 - height) * 0.65));
  const badge = colors.primary;
  const stripe = colors.secondary;
  const suit = role === 'gm' ? '#172842' : ['#19283D', '#353943', '#263651', '#393344'][pick(identity, 'tailor', 4)];
  const padded = role === 'pro' || role === 'college';
  const staff = ['coach', 'scout', 'medic', 'gm'].includes(role);
  const headOffset = staff ? (woman ? 8 : 5.5) : 2.5;
  const bodyOffset = staff ? 15 : padded ? 0 : 7;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="avatar"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      strokeLinejoin="round"
      data-outfit={role}
      data-expression={expression}
    >
      <defs>
        <clipPath id={uid}>
          <circle cx="100" cy="100" r="99" />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + uid + ')'}>
        <rect width="200" height="200" fill={badge} />
        <path d="M0 135L200 31V65L0 169Z" fill={stripe} />
        <g transform={'translate(0 ' + dy + ')'}>
          <g transform={'translate(0 ' + headOffset + ')'}>
            <BackHair face={f} />
          </g>
          <g transform={'translate(0 ' + bodyOffset + ')'}>
            <Neck face={f} />
            <g transform={'translate(100 0) scale(' + scale + ' 1) translate(-100 0)'}>
              {padded ? (
                <Jersey
                  face={f}
                  colors={colors}
                  kit={kit ?? kitFor(colors)}
                  number={number}
                  gear={gear}
                  captain={captain}
                  base={base}
                  font={role === 'college' ? 'standard' : font}
                  sleeves={sleeves}
                />
              ) : role === 'combine' ? (
                <Combine number={number} stripe={stripe} />
              ) : role === 'draft' || role === 'gm' ? (
                <Suit colors={colors} jacket={suit} woman={woman} gm={role === 'gm'} />
              ) : (
                <StaffTop role={role} colors={colors} />
              )}
            </g>
          </g>
          <g transform={'translate(0 ' + headOffset + ')'}>
            <FaceArt face={f} mouth={expression} uid={uid} padded={padded && !woman} />
            {role === 'coach' && headset && <Headset />}
          </g>
        </g>
      </g>
      <circle cx="100" cy="100" r="98.4" stroke={ink} strokeWidth="3.2" fill="none" />
    </svg>
  );
}
