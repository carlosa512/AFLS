import { useId } from 'react';
import type { Gear, NumberFont, SleeveStyle } from '../../engine/types';
import { kitFor, type Kit, type TeamColors } from '../color';
import { pick } from '../staffLook';
import { FaceArt, BackHair, features, hairFrame, jawBottom, ink, type Face } from './face';
import { Combine, Jersey, Neck, Suit } from './kits';
import { expressionFor, type Mouth, type Outfit } from './look';
import { StaffNeck, staffFit, StaffTop } from './staff';
import { CoachJacket, Headset } from './sideline';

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
  const badge = colors.primary;
  const stripe = colors.secondary;
  const suit = role === 'gm' ? '#172842' : ['#19283D', '#353943', '#263651', '#393344'][pick(identity, 'tailor', 4)];
  const padded = role === 'pro' || role === 'college';
  const staff = role === 'coach' || role === 'scout' || role === 'medic' || role === 'gm';
  // Keep the crop anchored to the collar. The head stays one size for every
  // build, as in the originals: stature shows only as a little more or less
  // neck above the pads, and mass broadens the pads a little. A body that
  // shrinks with weight makes the head read too big; one that swells and
  // climbs the neck reads as a cartoon strongman.
  const tall = Math.max(-1, Math.min(1, (height - 74) / (height < 74 ? 9 : 8)));
  const bulk = f.fullness;
  // At a given weight the shorter player carries more of it across the shoulders.
  const build = Math.max(-0.7, Math.min(1, bulk - tall * 0.21));
  const scale = staff
    ? (woman && role === 'gm' ? 0.94 : 1) + bulk * 0.034
    : padded
      ? 1 + build * (build > 0 ? 0.069 : 0.085)
      : 1 + bulk * (bulk > 0 ? 0.05 : 0.03) - tall * 0.008;
  const headScale = (staff ? (woman ? 1.012 : 1.035) : 1) - tall * (padded ? 0.017 : 0.009);
  // Measured on the originals, a player's eyes sit near 67 of 200 and the chin near 115.
  const headOffset = staff ? (woman ? 7.7 : 5.5) - tall * 1.35 : 2.5 - tall * (padded ? 3.55 : 2.8);
  const headFrame = 'translate(100 ' + (headOffset + 65) + ') scale(' + headScale + ') translate(-100 -65)';
  const rise = (padded ? -build * 4.3 : 7 - bulk * 2) - tall * 1.65;
  const chin = headOffset + 65 + headScale * (jawBottom(f, staff) - 65);
  const bodyOffset = staff
    ? staffFit(role, f, tall, chin).offset
    : Math.max(rise, chin + headScale * 3.3 - (padded ? 118.6 : 116));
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
        <g data-layer="person">
          <g transform={headFrame}>
            <g transform={'translate(100 0) scale(' + f.width + ' 1) translate(-100 0)'}>
              <g transform={hairFrame(f)}>
                <BackHair face={f} />
              </g>
            </g>
          </g>
          <g transform={'translate(0 ' + bodyOffset + ')'}>
            {!staff && <Neck face={f} tall={tall} />}
            <g transform={'translate(100 0) scale(' + scale + ' 1) translate(-100 0)'}>
              {staff && <StaffNeck face={f} role={role} />}
              {padded ? (
                <Jersey
                  face={f}
                  build={build}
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
              ) : role === 'coach' ? (
                <CoachJacket colors={colors} />
              ) : (
                <StaffTop role={role} colors={colors} />
              )}
            </g>
          </g>
          <g transform={headFrame}>
            <FaceArt staff={staff} face={f} mouth={expression} uid={uid} padded={padded && !woman} />
          </g>
          {role === 'coach' && headset && (
            <g transform={headFrame}>
              <g transform="translate(0 -5.5)">
                <Headset />
              </g>
            </g>
          )}
        </g>
      </g>
      <circle cx="100" cy="100" r="98.4" stroke={ink} strokeWidth="3.2" fill="none" />
    </svg>
  );
}
