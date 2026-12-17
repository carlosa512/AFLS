import { personalityRead } from '../../engine/personality';
import type { Coach, Game, GeneralManager, League, Medic, Player, Staff, Team } from '../../engine/types';
import { captainStreak } from '../captainPatch';
import { FREE_AGENT, type TeamColors } from '../color';
import { isOffseasonPhase } from '../format';
import { coldGame, gearOf } from '../playerGear';
import { STAFF_FAMILY } from '../staffLook';
import { uniformFor } from '../uniform';
import { features } from './face';
import type { FaceLook } from './GameFace';
import { outfitFor, paletteFor } from './look';
import type { StaffJob } from './staff';

// Who wears which face in the game: the props `Portrait` draws for a player, a staff member or a general manager. Pure
// readers of the league, so the same person draws the same way on every screen.

const colorsOf = (team: Pick<Team, 'colors'> | null | undefined): TeamColors =>
  team ? { primary: team.colors[0], secondary: team.colors[1] } : FREE_AGENT;

/**
 * A player: dressed by the league's phase (his college, the combine, draft day, his club), numbered, his build, his
 * captain's patch, his sleeves (in a cold game too) and the expression our scouts' read of him gives. A retired player
 * keeps no traits, so he has no read.
 */
export function playerFace(league: League | null, player: Player, team: Team | null, game?: Game): FaceLook {
  const role = outfitFor(league, player);
  const dressed = role === 'pro' && team && league ? uniformFor(league, team, game) : null;
  return {
    identity: 'P' + player.id,
    role,
    colors: paletteFor(player, role, colorsOf(team)),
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

/**
 * A coach, strength coach, scout, director or medic, in his team's colors (or the market's). A coach wears his headset
 * while he has a team and the season is on. A coach who played wears the face he had as a player: rolled as a player,
 * so the staff's own rolls (glasses, a straight cut) don't change it.
 */
export function staffFace(league: League | null, person: Coach | Medic | Staff): FaceLook {
  const family = STAFF_FAMILY[person.role];
  const role = JOB[family];
  const team = person.teamId !== null ? league?.teams[person.teamId] : undefined;
  const look: FaceLook = {
    identity: `${STAFF_RECORDS[family]}:${person.id}`,
    role,
    colors: colorsOf(team),
    age: person.age,
    woman: 'woman' in person && person.woman === true,
    headset: role === 'coach' && person.teamId !== null && league !== null && !isOffseasonPhase(league),
  };
  const playedAs = 'playerId' in person ? person.playerId : undefined;
  if (playedAs === undefined) return look;
  const player = league?.players[playedAs];
  const identity = 'P' + playedAs;
  return {
    ...look,
    identity,
    weight: player?.weightLb,
    height: player?.heightIn,
    // the generator rolls glasses for anyone past 30 and draws them on staff: a player never wore them
    face: { ...features(identity, person.age, player?.weightLb ?? 225, false, false), glasses: 0 },
  };
}

/** A general manager as himself: his own face, the GM's wardrobe and tailoring, his team's colors. */
export function gmFace(league: League, gm: GeneralManager): FaceLook {
  return {
    identity: gm.appearanceId,
    role: 'gm',
    colors: colorsOf(gm.teamId === null ? null : league.teams[gm.teamId]),
    age: gm.age,
    woman: gm.woman === true,
  };
}
