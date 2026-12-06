/**
 * Your key people (spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`): the short list of players and
 * coaches tied to your general manager by real history who have since left you, the way Football Manager keeps a
 * manager's favoured personnel. Worked out from records each time it is read (drafts, seasons by team, captaincies, the
 * moves on your GM's record, coaches' careers), so nothing is stored and an old save reads the same. Mail-side only:
 * nothing in the sim reads it and nothing here draws.
 */
import { roleOnLine } from './scouting';
import {
  OFFSEASON_PHASES,
  type Coach,
  type CoachRole,
  type CoachRoom,
  type League,
  type Player,
  type StatLine,
} from './types';

/** The knobs (tuned by `npm run former-letters`): a weight for each tie, the bar to make the list and its length. */
export const FORMER = {
  on: true,
  minWeight: 3,
  // His part of a season split by a trade or a release is a starter's season when he played this many games of it with
  // you at a starter's rate a game.
  splitGames: 6,
  weight: {
    starterSeason: 3,
    round1: 3,
    round2to3: 2,
    roundLater: 1,
    captain: 2,
    firstRoundTrade: 2,
    bigSigning: 2,
    headCoach: 4,
    coordinator: 3,
    // A position coach under you who now runs a side or a team: enough on its own to make the list.
    promoted: 3,
  },
};

export interface KeyPlayer {
  kind: 'player';
  id: number;
  weight: number;
  /** Your team he played for (the latest, when you ran more than one). */
  teamId: number;
  /** Seasons he started for you. */
  seasons: number;
  drafted?: { round: number };
  captain: boolean;
  /** How he left you; `youLeft` when you changed jobs and he stayed; null for a retired player or when not on record. */
  how: 'cut' | 'traded' | 'walked' | 'youLeft' | null;
}

export interface KeyCoach {
  kind: 'coach';
  id: number;
  weight: number;
  teamId: number;
  /** His highest role on your staff, and the room he ran in it when that was a position coach's job. */
  role: CoachRole;
  room?: CoachRoom;
  seasons: number;
}

export type KeyPerson = KeyPlayer | KeyCoach;

export const personKey = (k: KeyPerson) => `${k.kind === 'player' ? 'p' : 'c'}${k.id}`;

export const findCoach = (league: League, id: number): Coach | undefined =>
  league.coaches[id] ?? league.retiredCoaches?.[id];

const gmOf = (league: League) => league.gms?.[league.userGmId];

/**
 * The seasons your GM ran a team in this save, oldest first. A job that starts after a season is over runs the next
 * one; a job that ends in the offseason ended with the season before.
 */
export function yourSeasons(league: League): { season: number; teamId: number }[] {
  const bySeason = new Map<number, number>();
  for (const a of gmOf(league)?.appointments ?? []) {
    const from = a.start.phase === 'complete' ? a.start.season + 1 : a.start.season;
    const to = !a.end ? league.season : OFFSEASON_PHASES.includes(a.end.phase) ? a.end.season - 1 : a.end.season;
    for (let s = from; s <= to; s++) bySeason.set(s, a.teamId);
  }
  return [...bySeason].sort(([a], [b]) => a - b).map(([season, teamId]) => ({ season, teamId }));
}

/** The team you run now, or null between jobs. */
function runningNow(league: League): number | null {
  const a = gmOf(league)?.appointments.at(-1);
  return a && !a.end ? a.teamId : null;
}

const lastSeason = (rows: Record<number, unknown> | undefined) =>
  Math.max(-Infinity, ...Object.keys(rows ?? {}).map(Number));

/** His line at one team in a season: his part of a split season, or the whole season when he played only there. */
function lineAt(p: Player, season: number, teamId: number): StatLine | undefined {
  const split = p.splitStats?.[season]?.[teamId];
  if (split) return split;
  const teams = p.statTeams?.[season];
  return teams?.length === 1 && teams[0] === teamId ? p.stats[season] : undefined;
}

const SEASON_GAMES = 17;

/**
 * He started for you that season: on his whole season, or on his part of a split one read a game at a time (a starter's
 * nine games before a trade are half a starter's season of snaps, and still a starter's job).
 */
function startedAt(league: League, p: Player, season: number, teamId: number): boolean {
  const line = lineAt(p, season, teamId);
  if (!line) return false;
  if (!p.splitStats?.[season]?.[teamId]) return roleOnLine(league, p, season, line, true)?.role === 'starter';
  const gp = line.gp ?? 0;
  if (gp < FORMER.splitGames) return false;
  const scale = SEASON_GAMES / gp;
  const full = Object.fromEntries(
    Object.entries(line).map(([k, v]) => [k, typeof v === 'number' ? v * scale : v]),
  ) as StatLine;
  return roleOnLine(league, p, season, full, true)?.role === 'starter';
}

function playerTie(
  league: League,
  p: Player,
  mine: Map<number, number>,
  now: number | null,
  ended: Set<number>,
): KeyPlayer | null {
  // A player who retired off your roster was yours to the end, and his own retirement letter told it.
  if (p.retired) {
    const last = lastSeason(p.stats);
    if (last < league.season - 1 || (now !== null && p.statTeams?.[last]?.at(-1) === now)) return null;
  } else if (p.teamId !== null && p.teamId === now) return null;
  const W = FORMER.weight;
  let weight = 0;
  let seasons = 0;
  let teamId: number | null = null;
  let latest = -Infinity;
  const touch = (season: number, team: number) => {
    if (season >= latest) [latest, teamId] = [season, team];
  };
  for (const [season, team] of mine) {
    if (!p.statTeams?.[season]?.includes(team)) continue;
    touch(season, team);
    if (startedAt(league, p, season, team)) seasons++;
  }
  weight += seasons * W.starterSeason;
  let drafted: KeyPlayer['drafted'];
  if (p.draft && mine.get(p.draft.season) === p.draft.teamId) {
    drafted = { round: p.draft.round };
    weight += p.draft.round === 1 ? W.round1 : p.draft.round <= 3 ? W.round2to3 : W.roundLater;
    touch(p.draft.season, p.draft.teamId);
  }
  const captain = (p.captainSeasons ?? []).some((s) => {
    const team = mine.get(s);
    return team !== undefined && !!p.statTeams?.[s]?.includes(team);
  });
  if (captain) weight += W.captain;
  for (const d of gmOf(league)?.deals ?? []) {
    if (mine.get(d.season) !== d.teamId) continue;
    if (d.kind === 'trade' && d.got.players.includes(p.id) && d.gave.picks.some((k) => k.round === 1)) {
      weight += W.firstRoundTrade;
      touch(d.season, d.teamId);
    }
    if (d.kind === 'sign' && d.playerId === p.id) {
      weight += W.bigSigning;
      touch(d.season, d.teamId);
    }
  }
  if (teamId === null || weight <= 0) return null;
  const team: number = teamId;
  // Only a departure in a league year you ran that team is how he left you: one after you had gone was not your doing.
  const left = p.retired ? undefined : p.left?.filter((d) => d.teamId === team && mine.get(d.season) === team).at(-1);
  const how: KeyPlayer['how'] = p.retired ? null : left ? left.how : ended.has(team) ? 'youLeft' : null;
  return { kind: 'player', id: p.id, weight, teamId: team, seasons, ...(drafted ? { drafted } : {}), captain, how };
}

const ROLE_RANK: Record<CoachRole, number> = {
  headCoach: 3,
  offCoord: 2,
  defCoord: 2,
  stCoord: 2,
  positionCoach: 1,
  strengthCoach: 1,
};

function coachTie(league: League, c: Coach, mine: Map<number, number>, now: number | null): KeyCoach | null {
  const rows = (c.career ?? []).filter((r) => mine.get(r.season) === r.teamId);
  if (!rows.length) return null;
  const retired = !!league.retiredCoaches?.[c.id];
  // A retired coach stays the league year he retires, wherever he coached last.
  const all = Object.fromEntries((c.career ?? []).map((r) => [r.season, r]));
  if (retired && lastSeason(all) < league.season - 1) return null;
  // One who retired off your staff was yours to the end.
  if (retired && now !== null && all[lastSeason(all)]?.teamId === now) return null;
  if (!retired && c.teamId !== null && c.teamId === now) return null;
  const top = rows.reduce((a, b) => (ROLE_RANK[b.role] > ROLE_RANK[a.role] ? b : a));
  const W = FORMER.weight;
  const moved = !retired && c.teamId !== null && ROLE_RANK[c.role] >= 2;
  const base =
    top.role === 'headCoach' ? W.headCoach : ROLE_RANK[top.role] === 2 ? W.coordinator : moved ? W.promoted : 0;
  if (!base) return null;
  const seasons = new Set(rows.map((r) => r.season)).size;
  const latest = rows.reduce((a, b) => (b.season >= a.season ? b : a));
  return {
    kind: 'coach',
    id: c.id,
    weight: base + seasons - 1,
    teamId: latest.teamId,
    role: top.role,
    ...(top.room ? { room: top.room } : {}),
    seasons,
  };
}

/**
 * Your key people, the strongest ties first: everyone over the bar. No cap on how many: when your GM changes jobs, the
 * starters he left behind would fill it and push out people who left him earlier with real news (the letter keeps to six).
 */
export function keyPeople(league: League): KeyPerson[] {
  if (!FORMER.on || !gmOf(league)) return [];
  const mine = new Map(yourSeasons(league).map((r) => [r.season, r.teamId]));
  if (!mine.size) return [];
  const now = runningNow(league);
  const ended = new Set(
    (gmOf(league)?.appointments ?? []).filter((a) => a.end && a.teamId !== now).map((a) => a.teamId),
  );
  const out: KeyPerson[] = [];
  for (const p of Object.values(league.players)) {
    const k = playerTie(league, p, mine, now, ended);
    if (k) out.push(k);
  }
  const coaches = [...Object.values(league.coaches), ...Object.values(league.retiredCoaches ?? {})];
  for (const c of coaches) {
    const k = coachTie(league, c, mine, now);
    if (k) out.push(k);
  }
  return out
    .filter((k) => k.weight >= FORMER.minWeight)
    .sort((a, b) => b.weight - a.weight || personKey(a).localeCompare(personKey(b)));
}
