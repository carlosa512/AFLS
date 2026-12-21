import { enshrined, hallMember, hallTeam, type HallKind } from '../../engine/hall';
import { personalityRead } from '../../engine/personality';
import type {
  Coach,
  FaceEdit,
  Game,
  GeneralManager,
  League,
  Medic,
  Player,
  Staff,
  StaffEdit,
  Team,
} from '../../engine/types';
import { captainStreak } from '../captainPatch';
import { FREE_AGENT, type TeamColors } from '../color';
import { isOffseasonPhase } from '../format';
import { coldGame, gearOf } from '../playerGear';
import { STAFF_FAMILY } from '../staffLook';
import { uniformFor } from '../uniform';
import { choicesOf, drawnEdit, faceOf, mouthOf, outfitOf, type Choices } from './choices';
import { features, keepsScar, portraitRolls, type Face } from './face';
import type { FaceLook } from './GameFace';
import { outfitFor, paletteFor, type Mouth } from './look';
import type { StaffJob } from './staff';

// Who wears which face in the game: the props `Portrait` draws for a player, a staff member or a general manager. Pure
// readers of the league, so the same person draws the same way on every screen.

/**
 * An enshrined member's gold jacket (spec `2026-12-20-hall-of-fame-jacket-design.md`, "Later, with the Hall"): the team
 * whose colors he wears in it (`hallTeam`), or null when he is not in the Hall or his class has not had its jackets.
 */
function jacket(league: League | null, kind: HallKind, id: number): { team: Team | undefined } | null {
  const member = league && hallMember(league, kind, id);
  if (!league || !member || !enshrined(league, member.classOf)) return null;
  const teamId = hallTeam(league, kind, id);
  return { team: teamId === null ? undefined : league.teams[teamId] };
}

/** A player's saved look as his portrait draws it: the face and the expression you set. */
function playerLook(look: FaceEdit, own: Face, identity: string): Pick<FaceLook, 'face' | 'mouth'> {
  const edit = drawnEdit(look, { woman: false, player: true }, choicesOf(own));
  return { face: faceOf(edit, own, identity), mouth: mouthOf(edit) };
}

const colorsOf = (team: Pick<Team, 'colors'> | null | undefined): TeamColors =>
  team ? { primary: team.colors[0], secondary: team.colors[1] } : FREE_AGENT;

/**
 * A player: dressed by the league's phase (his college, the combine, draft day, his club), numbered, his build, his
 * captain's patch, his sleeves (in a cold game too) and the expression our scouts' read of him gives. A retired player
 * keeps no traits, so he has no read.
 */
export function playerFace(league: League | null, player: Player, team: Team | null, game?: Game): FaceLook {
  const hall = player.retired ? jacket(league, 'player', player.id) : null;
  const role = hall ? 'hall' : outfitFor(league, player);
  const dressed = role === 'pro' && team && league ? uniformFor(league, team, game) : null;
  return {
    identity: 'P' + player.id,
    portraitVersion: portraitRolls(player),
    role,
    colors: paletteFor(player, role, colorsOf(hall ? hall.team : team)),
    age: player.age,
    number: player.jersey,
    weight: player.weightLb,
    height: player.heightIn,
    character: player.retired || !league ? null : (personalityRead(league, league.userTeamId, player)?.name ?? null),
    captain: captainStreak(league, player),
    gear: gearOf(player, team !== null && coldGame(league, team.id, game)),
    kit: dressed?.kit,
    font: dressed?.font,
    sleeves: dressed?.sleeves,
    // His own face is rolled only when you changed it, so a row of faces costs nothing more.
    ...(player.look &&
      playerLook(
        player.look,
        features('P' + player.id, player.age, player.weightLb, false, false, portraitRolls(player)),
        'P' + player.id,
      )),
  };
}

/**
 * Where a staff member's record lives. His face follows the record, not the chair: a scout promoted to director keeps
 * it, and a director who becomes a GM keeps `staff:${id}` as his `appearanceId` (`engine/gm.ts`).
 */
export const STAFF_RECORDS = {
  coach: 'coaches',
  strength: 'coaches',
  director: 'staff',
  scout: 'staff',
  medical: 'medics',
} as const;

const JOB: Record<keyof typeof STAFF_RECORDS, StaffJob> = {
  coach: 'coach',
  strength: 'strength',
  director: 'scout',
  scout: 'scout',
  medical: 'medic',
};

type StaffPerson = Coach | Medic | Staff | GeneralManager;

/** A staff member's or GM's face before his own look: what the editor opens on and what his look is laid over. */
export interface StaffOwn {
  /** Whose face it is: `${records}:${id}`, a GM's `appearanceId`, or a coach who played's `'P' + playerId`. */
  identity: string;
  job: StaffJob;
  woman: boolean;
  face: Face;
  own: Choices;
  /** The expression set on a coach who played's player card. */
  ownMouth?: Mouth;
  /** A coach who played: the player he was. */
  played?: Player;
}

/** A coach wears studs (the owner): hoops or double studs he wore as a player become a stud in each ear. */
const studsOnly = (earring: number) => (earring === 3 || earring === 5 ? 2 : earring);

/**
 * His own face, as the portrait draws it before his look: rolled for his record (less a scar his job's picture
 * drops), or, for a coach who played, the face he had as a player with the player card's edits and no glasses (a
 * player never wore them, and what only a player wears, eye black or a piercing, stays off).
 */
export function staffOwn(league: League | null, person: StaffPerson): StaffOwn {
  const gm = 'appearanceId' in person;
  const family = gm ? null : STAFF_FAMILY[person.role];
  const job: StaffJob = family ? JOB[family] : 'gm';
  const woman = 'woman' in person && person.woman === true;
  const playedAs = 'playerId' in person ? person.playerId : undefined;
  if (playedAs !== undefined) {
    const played = league?.players[playedAs];
    const identity = 'P' + playedAs;
    const rolled = {
      ...features(identity, person.age, played?.weightLb ?? 225, false, false, portraitRolls(played ?? person)),
    };
    rolled.earring = studsOnly(rolled.earring);
    const look = played?.look && {
      ...played.look,
      ...(played.look.earring !== undefined && { earring: studsOnly(played.look.earring) }),
    };
    const edit = look ? drawnEdit(look, { woman: false, player: false }, choicesOf(rolled)) : {};
    const face = { ...rolled, ...faceOf(edit, rolled, identity), glasses: 0 };
    return { identity, job, woman: false, face, own: choicesOf(face), ownMouth: mouthOf(edit), played };
  }
  const identity = gm ? person.appearanceId : `${STAFF_RECORDS[family!]}:${person.id}`;
  const face = features(identity, person.age, 225, woman, true, portraitRolls(person));
  if (face.detail === 4 && !keepsScar(identity, job)) face.detail = 0;
  return { identity, job, woman, face, own: choicesOf(face) };
}

/** His look laid over his own face, by the editor's rules: the parts you changed, the expression and the outfit. */
function lookOn(o: StaffOwn, look: StaffEdit | undefined): Pick<FaceLook, 'face' | 'mouth' | 'garment' | 'tailoring'> {
  const edit = look ? drawnEdit(look, { woman: o.woman, player: false }, o.own) : {};
  const face = faceOf(edit, o.face, o.identity);
  const mouth = mouthOf(edit) ?? o.ownMouth;
  return {
    // A coach who played wears his whole player face; anyone else only the parts you changed over his own roll.
    ...(o.played || Object.keys(face).length ? { face: o.played ? { ...o.face, ...face } : face } : {}),
    ...(mouth && { mouth }),
    ...(look && outfitOf(look)),
  };
}

/**
 * A coach, strength coach, scout, director or medic, in his team's colors (or the market's). A coach wears his headset
 * while he has a team and the season is on. A coach who played wears the face he had as a player: rolled as a player,
 * so the staff's own rolls (glasses, a straight cut) don't change it.
 */
export function staffFace(league: League | null, person: Coach | Medic | Staff): FaceLook {
  const family = STAFF_FAMILY[person.role];
  const role = JOB[family];
  const team = person.teamId !== null ? league?.teams[person.teamId] : undefined;
  // Only a head coach goes in the Hall, or a coach as the player he was (`coachHall`), and he wears it only once
  // retired: never in his chair.
  const playedAs = 'playerId' in person ? person.playerId : undefined;
  const hall =
    family === 'coach' && person.teamId === null
      ? (jacket(league, 'coach', person.id) ?? (playedAs !== undefined ? jacket(league, 'player', playedAs) : null))
      : null;
  const look: FaceLook = {
    identity: `${STAFF_RECORDS[family]}:${person.id}`,
    role,
    portraitVersion: portraitRolls(person),
    colors: colorsOf(hall ? hall.team : team),
    age: person.age,
    woman: 'woman' in person && person.woman === true,
    headset: role === 'coach' && person.teamId !== null && league !== null && !isOffseasonPhase(league),
    ...(hall && { hall: true }),
  };
  // His own face is rolled only when he played or you changed his look, so a row of faces costs nothing more.
  if (playedAs === undefined && !person.look) return look;
  const own = staffOwn(league, person);
  return {
    ...look,
    identity: own.identity,
    ...(playedAs !== undefined && { weight: own.played?.weightLb, height: own.played?.heightIn }),
    ...lookOn(own, person.look),
  };
}

/** A general manager as himself: his own face, the GM's wardrobe and tailoring, his team's colors. */
export function gmFace(league: League, gm: GeneralManager): FaceLook {
  const hall = gm.teamId === null ? jacket(league, 'gm', gm.id) : null;
  return {
    identity: gm.appearanceId,
    portraitVersion: portraitRolls(gm),
    role: 'gm',
    colors: colorsOf(hall ? hall.team : gm.teamId === null ? null : league.teams[gm.teamId]),
    age: gm.age,
    woman: gm.woman === true,
    ...(hall && { hall: true }),
    ...(gm.look && lookOn(staffOwn(league, gm), gm.look)),
  };
}
