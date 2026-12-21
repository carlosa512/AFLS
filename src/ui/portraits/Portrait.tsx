import { useId } from 'react';
import type { Gear, NumberFont, SleeveStyle } from '../../engine/types';
import { kitFor, type Kit, type TeamColors } from '../color';
import { pick } from '../staffLook';
import {
  FaceArt,
  BackHair,
  features,
  hairFrame,
  jawBottom,
  profileHeight,
  ink,
  rim,
  HEAD_SIZE,
  LONG_HEAD,
  keepsScar,
  portraitPick,
  settledWidth,
  type Face,
} from './face';
import { Combine, Jersey, PlayerOutline, Suit, uniformFit, type CollarCut } from './kits';
import { expressionFor, type Mouth, type Outfit } from './look';
import {
  garmentFit,
  staffGarment,
  StaffNeck,
  staffFit,
  StaffOutline,
  StaffTop,
  StaffGearArt,
  staffGear,
  garmentEdge,
  Hoodie,
  LabCoat,
  Tee,
  STAFF_RISE,
  type Garment,
  type StaffJob,
} from './staff';
import { CoachJacket, Headset } from './sideline';
import { Blazer, cutFor, Dress, Necklace, showsSkin, SUIT_CLOTH, tailorFor, type Tailoring } from './office';
import { HALL } from './hall';

export type Role = Outfit | StaffJob;
export interface PortraitProps {
  /**
   * The feature rolls to draw: 2 the current ones, absent or 1 the original (the studio's saved looks). The game
   * passes a person's through `portraitRolls`, as the save leaves the current ones out.
   */
  portraitVersion?: 1 | 2;
  identity: string;
  role: Role;
  colors: TeamColors;
  age: number;
  /** Pixels for the studio; the game leaves it out and sizes the picture with `className` (`face-row`…). */
  size?: number;
  /** Classes after `avatar`, such as the game's size (`styles.css`). */
  className?: string;
  number?: number;
  woman?: boolean;
  weight?: number;
  height?: number;
  character?: string | null;
  gear?: Gear;
  captain?: number;
  base?: string;
  collarCut?: CollarCut;
  kit?: Kit;
  font?: NumberFont;
  sleeves?: SleeveStyle;
  face?: Partial<Face>;
  mouth?: Mouth;
  headset?: boolean;
  /** A staff member's top; unset, his own pick from his job's wardrobe. */
  garment?: Garment;
  /** A GM's cloth, tie and jewelry; each unset field is the person's own roll. */
  tailoring?: Partial<Tailoring>;
  /**
   * A coach, strength coach, scout, medic or GM in the Hall of Fame: the gold jacket over his own face. A player in the
   * Hall is `role: 'hall'`.
   */
  hall?: boolean;
}

// The camera stands back far enough that the tallest man still fits under the
// ring: a 6'8" end grew past the top of the frame (the owner, v24).
export const STATURE = { at: 0.97, up: 0.045, down: 0.07 };
export const statureScale = (tall: number) => +(STATURE.at + tall * (tall > 0 ? STATURE.up : STATURE.down)).toFixed(4);
const stature = (tall: number) => `translate(100 200) scale(${statureScale(tall)}) translate(-100 -200)`;

export const LONG_STAFF = { head: 0.93, shoulders: 1.05 };

export function Portrait({
  identity,
  portraitVersion,
  role,
  colors,
  age,
  size,
  className,
  number = 17,
  woman = false,
  weight = 225,
  height = 74,
  character,
  gear,
  captain,
  base,
  collarCut,
  kit,
  font,
  sleeves,
  face,
  mouth,
  headset = true,
  garment: worn,
  tailoring,
  hall = false,
}: PortraitProps) {
  const uid = useId();
  const staff = role === 'coach' || role === 'strength' || role === 'scout' || role === 'medic' || role === 'gm';
  // A Hall of Famer wears its gold jacket (spec 2026-12-20): a player as the fifth outfit, the staff by `hall`. Over
  // the jacket nothing of his own shows: no saved top, headset, gear around the neck or jewelry.
  const inHall = role === 'hall' || (staff && hall);
  const rolled = features(identity, age, weight, woman, staff, portraitVersion);
  if (rolled.detail === 4 && !keepsScar(identity, role)) rolled.detail = 0;
  const given = { ...rolled, ...face };
  const f = { ...given, width: settledWidth(given) };
  const expression = mouth ?? expressionFor(identity, character);
  // A Hall of Famer stands on the Hall's gold, not his team's colors (the owner): his team shows in the tie.
  const badge = inHall ? HALL.field : colors.primary;
  const stripe = inHall ? HALL.stripe : colors.secondary;
  const suit = ['#19283D', '#353943', '#263651', '#393344'][pick(identity, 'tailor', 4)];
  const padded = role === 'pro' || role === 'college';
  const tall = Math.max(-1, Math.min(1, (height - 74) / (height < 74 ? 9 : 8)));
  const bulk = f.fullness;
  const fit = uniformFit(tall, bulk);
  // A long head on a man of the staff still read massive over a collar's narrow
  // shoulders (the owner, v38, R401117): it is drawn smaller, the shoulders broader.
  const longStaff = staff && !woman && f.shape === 0;
  const scale = staff
    ? (woman && role === 'gm' ? 0.94 : longStaff ? LONG_STAFF.shoulders : 1) + bulk * 0.034
    : padded
      ? fit.shoulders
      : 1 + bulk * (bulk > 0 ? 0.05 : 0.03) - tall * 0.008;
  // A man on the staff read large-headed over a collar (the owner, v24), and a
  // head coach's in his hoodie still read massive, 8% past a player's (v40).
  const fitted = padded ? fit.head : (staff ? (woman ? 1.012 : longStaff ? LONG_STAFF.head : 0.965) : 1) - tall * 0.009;
  const headScale = fitted * HEAD_SIZE;
  const vertical = headScale * profileHeight(f);
  // Frame at the eye line. Shortening the entire face and dropping it to the
  // collar compressed the forehead and put every chin at the same height.
  // Staff stand a little taller in the frame, a neck clear of the collar (v33.1).
  const headOffset = staff ? (woman ? 6.6 : 5) - STAFF_RISE - tall * 1.35 : padded ? fit.offset : 2.5 - tall * 2.8;
  // Keep the hair, ears and equipment on one axis as the head tips.
  const horizontal = headScale * (!woman && f.shape === 0 ? LONG_HEAD.wide : 1);
  const garment = staff
    ? inHall
      ? woman
        ? 'pantsuit'
        : 'suit'
      : staffGarment(role, identity, worn, woman)
    : undefined;
  // A coach runs the game in a headset; the strength coach wears a whistle and never one (v38).
  const wearsHeadset = role === 'coach' && headset && !inHall;
  const angle = wearsHeadset ? 0 : [-0.84, -0.45, 0, 0, 0.48, 0.92][pick(identity, 'head-angle', 6)];
  const headFrame = `translate(100 ${headOffset + 65}) rotate(${angle}) scale(${horizontal} ${vertical}) translate(-100 -65)`;
  const chin = headOffset + 65 + vertical * (jawBottom(f, staff) - 65);

  // Leave room for the shadow under the jaw above the collar.
  const trim = garment && tailorFor(identity, woman, garment, tailoring);
  const fitAs = garment ? garmentFit[garment] : 'gm';
  const collar = staff || role === 'draft' || inHall ? staffFit(fitAs, f, tall, chin) : undefined;
  // A GM's jewelry and trim stay in the front office: a scout in a blazer wears his credential (v37).
  const office = role === 'gm';
  // A strength coach's tee is in his club's first or second color; his whistle's cord is the other.
  const teeSecond = garment === 'tee' && portraitPick(identity, 'tee', 2) === 1;
  const neckGear = (layer: 'under' | 'over') =>
    garment &&
    collar &&
    !inHall && (
      <StaffGearArt
        gear={staffGear(role as StaffJob, garment)}
        garment={garment}
        colors={teeSecond ? { primary: colors.secondary, secondary: colors.primary } : colors}
        neck={100 - collar.neck}
        open={collar.open}
        layer={layer}
      />
    );
  // A compression shirt opens at y=120. Keep the exposed throat length
  // relative to the actual chin, as we do with dress shirts.
  const bodyOffset =
    collar?.offset ??
    (padded ? Math.max(fit.rise, chin + headScale * 3.3 - 117) : chin + 19 + tall * 1.2 - bulk * 1.25 - 120);
  const bodyFrame = `translate(0 ${bodyOffset}) translate(100 0) scale(${scale} 1) translate(-100 0)`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className ? 'avatar ' + className : 'avatar'}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      strokeLinejoin="round"
      data-outfit={role}
      data-garment={garment}
      data-expression={expression}
      data-hall={inHall ? '' : undefined}
    >
      <defs>
        <clipPath id={uid}>
          <circle cx="100" cy="100" r="99" />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + uid + ')'}>
        <rect width="200" height="200" fill={badge} />
        <path d="M0 135L200 31V65L0 169Z" fill={stripe} />
        {/* Height reads through the camera, which sits at the same height for
            everyone: a short man stands smaller and lower in the frame, a tall
            one fills it. Growing only his head read as a cartoon (the owner, v23). */}
        <g data-layer="person" transform={stature(tall)}>
          {/* Keep the outer keyline behind hanging hair. Only skin and fabric
              should overlap the hair at the sides of the neck. */}
          <g data-layer="outline" transform={bodyFrame} stroke={rim} strokeWidth="4" strokeLinecap="round" fill="none">
            {collar ? (
              <StaffOutline
                role={fitAs}
                neck={collar.neck}
                open={collar.open}
                coat={cutFor(garment)}
                edge={garmentEdge(garment, collar.neck)}
              />
            ) : (
              <PlayerOutline face={f} fit={fit} padded={padded} />
            )}
          </g>
          <g transform={headFrame}>
            <g transform={'translate(100 0) scale(' + f.width + ' 1) translate(-100 0)'}>
              <g transform={hairFrame(f)}>
                <BackHair face={f} />
              </g>
            </g>
          </g>
          <g transform={bodyFrame}>
            {collar && <StaffNeck face={f} role={fitAs} neck={collar.neck} open={collar.open} />}
            {collar && trim && office && !inHall && trim.necklace > 0 && showsSkin(garment) && (
              <Necklace
                kind={trim.necklace}
                neck={collar.neck}
                dip={garment === 'blazerdress' ? 121 : 125}
                metal={f.metal}
              />
            )}
            {padded ? (
              <Jersey
                identity={identity}
                face={f}
                fit={fit}
                colors={colors}
                kit={kit ?? kitFor(colors)}
                number={number}
                gear={gear}
                captain={captain}
                base={base}
                collarCut={collarCut}
                font={role === 'college' ? 'standard' : font}
                sleeves={sleeves}
              />
            ) : role === 'combine' ? (
              <Combine number={number} stripe={stripe} face={f} neck={fit.neck} />
            ) : collar && role === 'draft' ? (
              <Suit colors={colors} jacket={suit} open={collar.open} gm={false} />
            ) : collar && inHall && woman ? (
              <Blazer colors={colors} garment="pantsuit" cloth={0} open={collar.open} pin={false} pocket={0} hall />
            ) : collar && inHall ? (
              <Suit
                colors={colors}
                jacket={HALL.gold}
                open={collar.open}
                gm={false}
                tie={1}
                pin={false}
                pocket={0}
                hall
              />
            ) : collar && trim && (garment === 'pantsuit' || garment === 'blazerdress') ? (
              <Blazer
                colors={colors}
                garment={garment}
                cloth={trim.cloth}
                open={collar.open}
                pin={office && trim.pin}
                pocket={office ? trim.pocket : 0}
                under={neckGear('under')}
              />
            ) : collar && trim && garment === 'dress' ? (
              <Dress colors={colors} cloth={trim.cloth} open={collar.open} />
            ) : collar && trim && garmentFit[garment!] === 'gm' ? (
              <Suit
                colors={colors}
                jacket={SUIT_CLOTH[trim.cloth] ?? SUIT_CLOTH[0]}
                open={collar.open}
                gm
                tie={garment === 'suit' ? trim.tie : 0}
                pin={office && trim.pin}
                pocket={office ? trim.pocket : 0}
                under={neckGear('under')}
              />
            ) : garment === 'jacket' ? (
              <CoachJacket colors={colors} neck={100 - (collar?.neck ?? 33)} under={neckGear('under')} />
            ) : garment === 'hoodie' ? (
              <Hoodie colors={colors} neck={100 - (collar?.neck ?? 29)} />
            ) : garment === 'tee' ? (
              <Tee colors={colors} neck={100 - (collar?.neck ?? 29)} second={teeSecond} />
            ) : garment === 'labcoat' ? (
              <LabCoat neck={100 - (collar?.neck ?? 29)} />
            ) : (
              (garment === 'polo' || garment === 'scrubs') && (
                <StaffTop
                  garment={garment}
                  colors={colors}
                  neck={100 - (collar?.neck ?? 29)}
                  under={neckGear('under')}
                />
              )
            )}
            {neckGear('over')}
          </g>
          <g transform={headFrame}>
            <FaceArt staff={staff} face={f} mouth={expression} uid={uid} padded={padded && !woman} />
          </g>
          {wearsHeadset && (
            <g transform={headFrame}>
              <Headset face={f} />
            </g>
          )}
        </g>
      </g>
      <circle cx="100" cy="100" r="98.4" stroke={ink} strokeWidth="3.2" fill="none" />
    </svg>
  );
}
