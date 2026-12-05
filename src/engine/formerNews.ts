/**
 * What happened to one of your key people (`formerPeople.ts`), from public facts only: the season's awards and
 * All-League teams, the title and the playoffs (`league.history`), a starter's line against the league's (the stat bar
 * `seasonNote` uses, `standoutGap`), his injury history, his teams by season, coaches' careers and the schedule. Never a
 * rating or a scout's read. Spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`.
 */
import { AWARD_KEYS, type AwardKey } from './awards';
import { findCoach, yourSeasons, type KeyCoach, type KeyPerson, type KeyPlayer } from './formerPeople';
import { roleOnLine, standoutGap } from './scouting';
import { OFFSEASON_PHASES, type Coach, type League, type Player, type PlayoffRound } from './types';

export type NewsKind =
  | 'award'
  | 'allLeague'
  | 'finalMvp'
  | 'title'
  | 'playoffs'
  | 'standout'
  | 'headCoach'
  | 'joinedStaff'
  | 'promoted'
  | 'moved'
  | 'retired'
  | 'comeback'
  | 'facesYou';

export interface FormerNews {
  kind: NewsKind;
  /** How big the news is, for picking who leads and who makes the letter. */
  size: number;
  /** His team for it, or null when he has none (retired). */
  teamId: number | null;
  award?: AwardKey;
  /** Further awards the same season: one piece of news names them all. */
  also?: AwardKey[];
  /** A starter's line in words (`standout`). */
  words?: string;
  round?: PlayoffRound;
  gameId?: number;
  /** A move made during the season (`moved`): a trade or a release and a signing. */
  midseason?: boolean;
}

export const SIZE: Record<NewsKind, number> = {
  award: 10,
  finalMvp: 9,
  title: 9,
  allLeague: 8,
  headCoach: 8,
  retired: 6,
  playoffs: 5,
  standout: 5,
  comeback: 4,
  promoted: 4,
  joinedStaff: 4,
  moved: 3,
  facesYou: 3,
};

/** The moments that get a note of their own the week they happen; the rest wait for the yearly letter. */
export const NOTE_KINDS: readonly NewsKind[] = [
  'award',
  'allLeague',
  'retired',
  'headCoach',
  'joinedStaff',
  'facesYou',
];

/** A layoff this long the season before makes a starter's season a comeback. */
const LONG_LAYOFF = 8;
/** A starter's line this many steps clear of the league's average stands out (`seasonNote`'s "above"). */
const STANDOUT = 1.5;

const news = (kind: NewsKind, teamId: number | null, extra: Partial<FormerNews> = {}): FormerNews => ({
  kind,
  size: SIZE[kind],
  teamId,
  ...extra,
});
const lastStats = (p: Player) => Math.max(-Infinity, ...Object.keys(p.stats ?? {}).map(Number));

/** He retired in this league year: his last season was the one before it. */
function retiredIn(p: Player, season: number): boolean {
  return !!p.retired && lastStats(p) === season - 1;
}

function honors(league: League, id: number, season: number, teamOf: number | null): FormerNews[] {
  const out: FormerNews[] = [];
  const a = league.awards?.find((x) => x.season === season);
  if (!a) return out;
  // Two awards in a season are one piece of news, so a note telling one never leaves the other untold.
  const won = AWARD_KEYS.filter((key) => a.winners[key]?.playerId === id);
  if (won.length) {
    const [award, ...also] = won;
    out.push(news('award', a.winners[award]!.teamId ?? teamOf, { award, ...(also.length ? { also } : {}) }));
  }
  if (a.finalMvp?.playerId === id) out.push(news('finalMvp', a.finalMvp.teamId ?? teamOf));
  const first = a.allLeague?.[0]?.find((w) => w.playerId === id);
  if (first) out.push(news('allLeague', first.teamId ?? teamOf));
  return out;
}

function teamRun(league: League, teamId: number | null, season: number): FormerNews[] {
  if (teamId === null) return [];
  const h = league.history?.find((x) => x.season === season);
  if (!h) return [];
  if (h.championId === teamId) return [news('title', teamId)];
  const run = h.playoffs?.[teamId];
  return run ? [news('playoffs', teamId, { round: run.round })] : [];
}

function playerNews(league: League, p: Player, season: number): FormerNews[] {
  const teams = p.statTeams?.[season];
  const team = teams?.at(-1) ?? null;
  const out: FormerNews[] = [...honors(league, p.id, season, team), ...teamRun(league, team, season)];
  const line = p.stats?.[season];
  const gap = standoutGap(league, p, season, line, true);
  if (gap && gap.gap >= STANDOUT) out.push(news('standout', team, { words: gap.words }));
  const hurt = (p.injuries ?? []).some((i) => i.season === season - 1 && i.weeks >= LONG_LAYOFF);
  if (hurt && roleOnLine(league, p, season, line, true)?.role === 'starter') out.push(news('comeback', team));
  const before = p.statTeams?.[season - 1]?.at(-1);
  // A move during the season ends at the team he finished it with; otherwise a new team since last season.
  if (teams && teams.length > 1) out.push(news('moved', teams.at(-1)!, { midseason: true }));
  else if (teams?.length && before !== undefined && teams[0] !== before) out.push(news('moved', teams[0]));
  if (retiredIn(p, season)) out.push(news('retired', null));
  const coach = Object.values(league.coaches).find((c) => c.playerId === p.id);
  const first = coach && Math.min(...(coach.career ?? []).map((r) => r.season));
  // Hired onto your own staff, he is with you again: not where he is now.
  if (coach && first === season && coach.teamId !== league.userTeamId) out.push(news('joinedStaff', coach.teamId));
  return out;
}

const isCoord = (r: Coach['role']) => r === 'offCoord' || r === 'defCoord' || r === 'stCoord';

function coachNews(league: League, c: Coach, season: number): FormerNews[] {
  const rows = c.career ?? [];
  const now = rows.filter((r) => r.season === season).at(-1);
  const then = rows.filter((r) => r.season === season - 1).at(-1);
  const out: FormerNews[] = [];
  const retired = !!league.retiredCoaches?.[c.id];
  if (now) {
    out.push(...teamRun(league, now.teamId, season));
    if (now.role === 'headCoach' && !(then?.role === 'headCoach' && then.teamId === now.teamId))
      out.push(news('headCoach', now.teamId));
    else if (isCoord(now.role) && then && !isCoord(then.role) && then.role !== 'headCoach')
      out.push(news('promoted', now.teamId));
    else if (then && then.teamId !== now.teamId) out.push(news('moved', now.teamId));
  } else if (retired && then) out.push(news('retired', null));
  return out;
}

/** Everything about him in a season, biggest first. */
export function seasonNews(league: League, k: KeyPerson, season: number): FormerNews[] {
  const out =
    k.kind === 'player'
      ? league.players[k.id]
        ? playerNews(league, league.players[k.id], season)
        : []
      : (() => {
          const c = findCoach(league, k.id);
          return c ? coachNews(league, c, season) : [];
        })();
  return out.sort((a, b) => b.size - a.size);
}

/** The game your team plays next this week, if it is not played yet. */
function nextGame(league: League, teamId: number) {
  return league.games.find(
    (g) =>
      g.season === league.season && g.week === league.week && !g.result && (g.homeId === teamId || g.awayId === teamId),
  );
}

/** He holds a starting job on his new team and meets you next week for the first time since he left you. */
function facesYou(league: League, k: KeyPlayer): FormerNews | null {
  const p = league.players[k.id];
  if (!p || p.retired || p.teamId === null) return null;
  const you = league.userTeamId;
  const g = nextGame(league, you);
  if (!g || (g.homeId !== p.teamId && g.awayId !== p.teamId)) return null;
  // Who starts is read off the job he holds (public: SNN names it), not this season's line: a line has no league average
  // to read against until the season is half played.
  if (!league.teams[p.teamId]?.jobs?.held?.[p.id]) return null;
  // Since he left you: the league year he went, or, when you were the one who left, the season after your last there.
  const ran = yourSeasons(league)
    .filter((r) => r.teamId === k.teamId)
    .map((r) => r.season);
  const since =
    k.how === 'youLeft' && ran.length
      ? Math.max(...ran) + 1
      : (p.left?.filter((d) => d.teamId === k.teamId).at(-1)?.season ?? league.season);
  const met = league.games.some(
    (x) =>
      x.result &&
      x.season >= since &&
      ((x.homeId === you && x.awayId === p.teamId) || (x.awayId === you && x.homeId === p.teamId)),
  );
  return met ? null : news('facesYou', p.teamId, { gameId: g.id });
}

/** A note-worthy moment that is new at this step, or null. */
export function momentNow(league: League, k: KeyPerson): FormerNews | null {
  const { phase, season } = league;
  if (phase === 'playoffs') {
    const p = k.kind === 'player' ? league.players[k.id] : undefined;
    const hits = p ? honors(league, p.id, season, p.statTeams?.[season]?.at(-1) ?? null) : [];
    return hits.filter((n) => n.kind === 'award' || n.kind === 'allLeague').sort((a, b) => b.size - a.size)[0] ?? null;
  }
  if (phase === 'regular') return k.kind === 'player' ? facesYou(league, k) : null;
  if (!OFFSEASON_PHASES.includes(phase)) return null;
  if (k.kind === 'player') {
    const p = league.players[k.id];
    if (!p) return null;
    if (retiredIn(p, season)) return news('retired', null);
    const coach = Object.values(league.coaches).find((c) => c.playerId === p.id && c.teamId !== null);
    return coach && coach.since === season && coach.teamId !== league.userTeamId
      ? news('joinedStaff', coach.teamId)
      : null;
  }
  return coachMoment(league, k);
}

function coachMoment(league: League, k: KeyCoach): FormerNews | null {
  const c = findCoach(league, k.id);
  if (!c) return null;
  // Retired at this new league year: his last season was the one before it.
  if (league.retiredCoaches?.[c.id])
    return Math.max(-Infinity, ...(c.career ?? []).map((r) => r.season)) === league.season - 1
      ? news('retired', null)
      : null;
  if (c.teamId === null || c.role !== 'headCoach' || c.since !== league.season) return null;
  return news('headCoach', c.teamId);
}
