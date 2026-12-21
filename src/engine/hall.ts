/**
 * The Hall of Fame (spec `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md`, Part 3): a class
 * voted each year, the week the final is set, from the league's retired players, head coaches and general managers.
 * A case is read from public records only (awards, All-League teams, titles, seasons, the box scores' totals), never a
 * rating or a trait. The vote is the one draw, on its own stream (`${seed}:hall:${season}`), and it is kept in
 * `League.hall`. Record-keeping only: nothing in the sim reads it. The real Hall's members it opens with are
 * constants in `data/history.ts`, never here.
 */
import { AWARD_KEYS, type AwardKey } from './awards';
import { coachRecord, gmRecord } from './records';
import { Rng } from './rng';
import { MAIN_STAT, seasonsBeforeRecord } from './stats';
import type { Coach, GeneralManager, HallCandidate, HallKind, HallVote, League, Player, StatKey } from './types';

/** The owner's numbers (the wait, the ballot, the vote, the class) and the case's weights, tuned by `npm run hall`. */
export const HALL = {
  on: true,
  /** Seasons after his last before he is on a ballot. */
  wait: 3,
  /** Ballots a candidate may appear on. */
  years: 10,
  /** Off the ballot for good under this share of the vote. */
  dropBelow: 0.05,
  voters: 48,
  /** Votes that elect: 80%. */
  elect: 39,
  ballotPlayers: 15,
  ballotStaff: 5,
  classPlayers: 5,
  classStaff: 2,
  /** The weakest case a ballot takes. */
  floor: 8,
  /** The case a voter is as likely to back as not, and how fast the yes chance climbs around it. */
  mid: 18.5,
  spread: 3.5,
  /** Case points a voter adds for each earlier ballot a candidate has been on. */
  momentum: 1.5,
  weights: {
    mvp: 10,
    opoy: 7,
    dpoy: 7,
    finalMvp: 3,
    roy: 1.5,
    comeback: 1,
    allLeague1: 4,
    allLeague2: 2,
    /** A kicker's or punter's All-League pick counts this much of a pick at another position. */
    specialist: 0.5,
    month: 0.3,
    week: 0.05,
    title: 1.5,
    starter: 0.5,
    preRecord: 0.25,
    captain: 0.3,
    rank1: 4,
    rank3: 3,
    rank10: 1.5,
  },
  /** A head coach's and a general manager's case. */
  staff: { title: 4.5, playoffWin: 1, win: 0.1, winning: 0.6, losing: 0.2, trip: 1 },
};

export type { HallCandidate, HallKind, HallVote };

/** His last season in the league's record: a player's last on the stat sheet, a coach's or GM's last in the job. */
export function lastSeason(league: League, kind: HallKind, id: number): number | null {
  const seasons =
    kind === 'player'
      ? Object.keys(league.players[id]?.stats ?? {}).map(Number)
      : kind === 'coach'
        ? ((league.retiredCoaches[id] ?? league.coaches[id])?.career ?? []).map((s) => s.season)
        : (league.gms[id]?.career ?? []).map((s) => s.season);
  return seasons.length ? Math.max(...seasons) : null;
}

/**
 * The chance one voter backs a case: a smooth curve, a strong case near certain and a borderline one a coin. Voters warm
 * to a name the longer it stays on the ballot (`momentum` a ballot he has been on), as the NFL's do, so a good case
 * that just missed goes in a few years on and a class is not all first-ballot picks.
 */
export function yesChance(score: number, ballots = 0): number {
  return 1 / (1 + Math.exp(-(score + HALL.momentum * ballots - HALL.mid) / HALL.spread));
}

const AWARD_WEIGHT = (): Record<AwardKey, number> => {
  const w = HALL.weights;
  return { mvp: w.mvp, opoy: w.opoy, dpoy: w.dpoy, oroy: w.roy, droy: w.roy, comeback: w.comeback };
};
const SPECIALISTS = new Set(['K', 'P']);

/**
 * What every player's case reads, built once for a vote: honor points from the awards (a kicker's or punter's
 * All-League pick discounted), the champions by season, and each position's career totals at its main stat.
 */
function caseReader(league: League): (p: Player) => number {
  const w = HALL.weights;
  const honors = new Map<number, number>();
  const add = (id: number, n: number) => honors.set(id, (honors.get(id) ?? 0) + n);
  const awardWeight = AWARD_WEIGHT();
  for (const a of league.awards) {
    for (const k of AWARD_KEYS) {
      const x = a.winners[k];
      if (x) add(x.playerId, awardWeight[k]);
    }
    if (a.finalMvp) add(a.finalMvp.playerId, w.finalMvp);
    a.allLeague.forEach((squad, i) => {
      for (const x of squad) {
        const pick = i === 0 ? w.allLeague1 : w.allLeague2;
        add(x.playerId, SPECIALISTS.has(league.players[x.playerId]?.position ?? '') ? pick * w.specialist : pick);
      }
    });
  }
  for (const wk of league.weeklyAwards) {
    for (const winners of Object.values(wk.months)) for (const x of winners ?? []) if (x) add(x.playerId, w.month);
    for (const winners of Object.values(wk.weeks)) for (const x of winners) if (x) add(x.playerId, w.week);
  }
  const champion = new Map(league.history.map((h) => [h.season, h.championId]));
  // League careers only, retired and active: the real history never shares a ranking with a league player.
  const totals = new Map<string, number[]>();
  const total = (p: Player, key: StatKey) => Object.values(p.stats ?? {}).reduce((n, s) => n + (s[key] ?? 0), 0);
  // Seasons the box scores counted snaps in: there a dressed player with no snap has none, not a missing count.
  const snapped = new Set<number>();
  for (const p of Object.values(league.players)) {
    for (const [s, line] of Object.entries(p.stats ?? {})) if (line.snaps !== undefined) snapped.add(Number(s));
    const key = MAIN_STAT[p.position];
    if (!key) continue;
    const n = total(p, key);
    if (n > 0) (totals.get(p.position) ?? totals.set(p.position, []).get(p.position)!).push(n);
  }
  for (const list of totals.values()) list.sort((a, b) => b - a);

  return (p) => {
    let score = honors.get(p.id) ?? 0;
    const seasons = Object.keys(p.stats).map(Number);
    for (const s of seasons) {
      const line = p.stats[s];
      // A title on the champion with eight or more games for it that season.
      const champ = champion.get(s);
      const teams = p.statTeams?.[s] ?? [];
      if (champ !== undefined && teams.includes(champ)) {
        const games = p.splitStats?.[s]?.[champ]?.gp ?? (teams.length === 1 ? (line.gp ?? 0) : 0);
        if (games >= 8) score += w.title;
      }
      // A season as a starter: 600 scrimmage snaps, or 12 games for a kicker or punter (or for a season kept before
      // snaps were counted: every dressed player has a game played, only a player who took a snap has snaps).
      const starter =
        SPECIALISTS.has(p.position) || (line.snaps === undefined && !snapped.has(s))
          ? (line.gp ?? 0) >= 12
          : (line.snaps ?? 0) >= 600;
      if (starter) score += w.starter;
    }
    // Seasons before the league's record: we know he played them, not how.
    score += seasonsBeforeRecord(league, p) * w.preRecord;
    score += (p.captainSeasons?.length ?? 0) * w.captain;
    const key = MAIN_STAT[p.position];
    const mine = key ? total(p, key) : 0;
    if (key && mine > 0) {
      const rank = (totals.get(p.position) ?? []).filter((n) => n > mine).length;
      score += rank === 0 ? w.rank1 : rank < 3 ? w.rank3 : rank < 10 ? w.rank10 : 0;
    }
    return score;
  };
}

/** A player's case for the Hall, from his public record. */
export function playerCase(league: League, p: Player): number {
  return caseReader(league)(p);
}

/** Every player's case from one read of the league's careers, for a screen that weighs many. */
export const playerCases = (league: League): ((p: Player) => number) => caseReader(league);

const barCache = new WeakMap<HallVote, number>();
/**
 * The weakest case that would make a ballot now: the weakest player on the latest ballot when it was full, else the
 * floor. "Eligible soon" and a retirement's "eligible for the Class of" read it, so a mature league names only players
 * who would be voted on.
 */
export function ballotBar(league: League): number {
  const latest = (league.hall ?? []).reduce<HallVote | undefined>(
    (best, v) => (!best || v.season > best.season ? v : best),
    undefined,
  );
  if (!latest) return HALL.floor;
  const kept = barCache.get(latest);
  if (kept !== undefined) return kept;
  const players = latest.ballot.flatMap((c) =>
    c.kind === 'player' && league.players[c.id] ? [league.players[c.id]] : [],
  );
  const read = caseReader(league);
  const bar = players.length < HALL.ballotPlayers ? HALL.floor : Math.max(HALL.floor, Math.min(...players.map(read)));
  barCache.set(latest, bar);
  return bar;
}

/** Seasons his team finished above .500 in the regular season. */
const winningSeasons = (r: { seasons: { regular: { w: number; l: number } }[] }) =>
  r.seasons.filter((s) => s.regular.w > s.regular.l).length;

/** A head coach's case: titles heaviest, then playoff wins, wins and winning seasons; a losing career weighs it down. */
export function coachCase(league: League, c: Coach): number {
  const s = HALL.staff;
  const r = coachRecord(league, c, ['headCoach']);
  const losing = Math.max(0, r.regular.l - r.regular.w) * s.losing;
  return (
    r.titles * s.title + r.playoffs.w * s.playoffWin + r.regular.w * s.win + winningSeasons(r) * s.winning - losing
  );
}

/** A general manager's case: titles and playoff trips under him, and winning seasons. */
export function gmCase(league: League, gm: GeneralManager): number {
  const s = HALL.staff;
  const r = gmRecord(league, gm);
  return r.titles * s.title + r.playoffTrips * s.trip + winningSeasons(r) * s.winning;
}

type Scored = HallCandidate & { score: number };

/**
 * Who a ballot elects: 80% of the voters or more, the most votes first, a tie to the stronger case and then the lower
 * id, at most `classPlayers` players and `classStaff` coaches and general managers. The rest stay on the ballot.
 */
export function electFrom(ballot: Scored[]): HallCandidate[] {
  const clear = ballot
    .filter((c) => c.votes >= HALL.elect)
    .sort((a, b) => b.votes - a.votes || b.score - a.score || a.id - b.id);
  const players = clear.filter((c) => c.kind === 'player').slice(0, HALL.classPlayers);
  const staff = clear.filter((c) => c.kind !== 'player').slice(0, HALL.classStaff);
  return [...players, ...staff].map(({ kind, id, votes, year }) => ({ kind, id, votes, year }));
}

/** Everyone a vote has elected, read fresh from `League.hall` (kept for the screens' tags, keyed by the list). */
const memberCache = new WeakMap<HallVote[], { n: number; members: Map<string, HallCandidate & { classOf: number }> }>();
function membersOf(league: League): Map<string, HallCandidate & { classOf: number }> {
  const hall = league.hall ?? [];
  const kept = memberCache.get(hall);
  if (kept && kept.n === hall.length) return kept.members;
  const members = new Map<string, HallCandidate & { classOf: number }>();
  for (const v of hall) for (const c of v.elected) members.set(`${c.kind}:${c.id}`, { ...c, classOf: v.classOf });
  memberCache.set(hall, { n: hall.length, members });
  return members;
}

/** His place in the Hall, or null: his class, whether he went in on his first ballot, and his share of the vote. */
export function hallMember(
  league: League,
  kind: HallKind,
  id: number,
): { classOf: number; firstBallot: boolean; share: number } | null {
  const c = membersOf(league).get(`${kind}:${id}`);
  return c ? { classOf: c.classOf, firstBallot: c.year === 1, share: c.votes / HALL.voters } : null;
}

/**
 * Whether a class has its gold jackets: from cut-down day of its league year, the day SNN's edition tells it (`dayNow`
 * in `snnDays.ts`: the personnel clock's cut-down, else the first week). Elected the week of the final before, a class
 * waits for its year.
 */
export function enshrined(league: League, classOf: number): boolean {
  if (league.season !== classOf) return league.season > classOf;
  if (league.phase === 'preseason') {
    const clock = league.personnel?.clock;
    return clock?.season === league.season && clock.cutdown;
  }
  return league.phase === 'regular' || league.phase === 'playoffs' || league.phase === 'complete';
}

/**
 * The team a member wears in the Hall (the jacket spec, "Later, with the Hall"): a player's is the one he played the most
 * seasons for, a head coach's the one he led the most seasons, a general manager's the one he ran the most; a tie goes
 * to the later team. Null when no season is kept.
 */
export function hallTeam(league: League, kind: HallKind, id: number): number | null {
  const seasons: Array<{ season: number; teamId: number }> = [];
  if (kind === 'player') {
    for (const [season, teams] of Object.entries(league.players[id]?.statTeams ?? {}))
      for (const teamId of new Set(teams)) seasons.push({ season: Number(season), teamId });
  } else if (kind === 'coach') {
    const career = (league.retiredCoaches[id] ?? league.coaches[id])?.career ?? [];
    const led = career.filter((c) => c.role === 'headCoach');
    seasons.push(...(led.length ? led : career));
  } else seasons.push(...(league.gms[id]?.career ?? []));
  const count = new Map<number, { n: number; last: number }>();
  for (const { season, teamId } of seasons) {
    const c = count.get(teamId) ?? { n: 0, last: season };
    count.set(teamId, { n: c.n + 1, last: Math.max(c.last, season) });
  }
  let best: number | null = null;
  for (const [teamId, c] of count) {
    const b = best === null ? null : count.get(best)!;
    if (!b || c.n > b.n || (c.n === b.n && c.last > b.last)) best = teamId;
  }
  return best;
}

/** Every member the league has elected, in the order they went in. */
export function hallMembers(league: League): Array<HallCandidate & { classOf: number; firstBallot: boolean }> {
  return [...membersOf(league).values()].map((c) => ({ ...c, firstBallot: c.year === 1 }));
}

/**
 * The season's vote (spec, "The vote"), held the week the final is set and again when the season ends, for a save that
 * came to this version after that week: once a season either way. Eligible from `wait` seasons after his last, for
 * `years` ballots, while out of football; off for good after a vote under `dropBelow`. Your own general manager is
 * never a candidate, and a coach already in the Hall as a player is not on the coaches' ballot.
 */
export function holdVote(league: League): HallVote | null {
  if (!HALL.on) return null;
  const hall = (league.hall ??= []);
  const done = hall.find((v) => v.season === league.season);
  if (done) return done;
  const season = league.season;
  const members = membersOf(league);
  const dropped = new Set<string>();
  const ballots = new Map<string, number>();
  for (const v of hall)
    for (const c of v.ballot) {
      const key = `${c.kind}:${c.id}`;
      ballots.set(key, (ballots.get(key) ?? 0) + 1);
      if (c.votes < HALL.dropBelow * HALL.voters) dropped.add(key);
    }
  /** His year on this ballot, or null when he is not eligible this season. */
  const yearOf = (kind: HallKind, id: number): number | null => {
    if (members.has(`${kind}:${id}`) || dropped.has(`${kind}:${id}`)) return null;
    const last = lastSeason(league, kind, id);
    if (last === null) return null;
    const year = season - (last + HALL.wait) + 1;
    return year >= 1 && year <= HALL.years ? year : null;
  };
  const strongest = (list: Scored[], cap: number) =>
    list
      .filter((c) => c.score >= HALL.floor)
      .sort((a, b) => b.score - a.score || a.id - b.id)
      .slice(0, cap);

  const caseOf = caseReader(league);
  const players: Scored[] = [];
  for (const p of Object.values(league.players)) {
    if (!p.retired) continue;
    const year = yearOf('player', p.id);
    if (year !== null) players.push({ kind: 'player', id: p.id, votes: 0, year, score: caseOf(p) });
  }
  const playerBallot = strongest(players, HALL.ballotPlayers);
  // One person, one plaque: a former player is not on the coaches' ballot once he is in, or while he is on this one.
  const asPlayer = new Set(playerBallot.map((c) => c.id));
  const staff: Scored[] = [];
  for (const c of Object.values(league.retiredCoaches)) {
    if (!c.career?.some((s) => s.role === 'headCoach')) continue;
    if (c.playerId !== undefined && (members.has(`player:${c.playerId}`) || asPlayer.has(c.playerId))) continue;
    const year = yearOf('coach', c.id);
    if (year !== null) staff.push({ kind: 'coach', id: c.id, votes: 0, year, score: coachCase(league, c) });
  }
  for (const gm of Object.values(league.gms)) {
    if (!gm.retired || gm.id === league.userGmId) continue;
    const year = yearOf('gm', gm.id);
    if (year !== null) staff.push({ kind: 'gm', id: gm.id, votes: 0, year, score: gmCase(league, gm) });
  }
  const ballot = [...playerBallot, ...strongest(staff, HALL.ballotStaff)];

  const rng = new Rng(`${league.seed}:hall:${season}`);
  for (const c of ballot) {
    const yes = yesChance(c.score, ballots.get(`${c.kind}:${c.id}`) ?? 0);
    for (let i = 0; i < HALL.voters; i++) if (rng.chance(yes)) c.votes++;
  }
  const vote: HallVote = {
    season,
    classOf: season + 1,
    ballot: ballot.map(({ kind, id, votes, year }) => ({ kind, id, votes, year })),
    elected: electFrom(ballot),
  };
  hall.push(vote);
  return vote;
}
