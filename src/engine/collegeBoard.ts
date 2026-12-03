/**
 * The class's reputation over its college season (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`,
 * "Reputation"). The first part: the consensus at kickoff, which is name recognition. Voters read this and never a
 * later consensus. The draft-day consensus the generator rolled is kept on `cp.draft`, the endpoint it settles to.
 */
import { COLLEGE_WEEKS, lineThrough, ratingsAtWeek, asRatings } from './college';
import { collegeFilm } from './collegeFilm';
import { honorsOf } from './collegeHonors';
import { COLLEGE } from './collegeTuning';
import { boardScore, boardValue, bumpConsensus, consensusEpoch, CONSENSUS_SD } from './consensus';
import { recordRatings } from './development';
import { filmScale } from './origin';
import { overall } from './positions';
import type { Rng } from './rng';
import type {
  AllAmericaSpot,
  CollegeFinish,
  CollegeHonor,
  CollegeProspect,
  CollegeSchool,
  CollegeSeason,
  CollegeStat,
  League,
  Player,
  Position,
} from './types';

export { collegeFilm };

/** The AP's shape: a team's spots, the positions that fill each and how many. */
export const ALL_AMERICA_SPOTS: readonly { spot: AllAmericaSpot; positions: readonly Position[]; count: number }[] = [
  { spot: 'QB', positions: ['QB'], count: 1 },
  { spot: 'RB', positions: ['RB'], count: 2 },
  { spot: 'WR', positions: ['WR'], count: 3 },
  { spot: 'TE', positions: ['TE'], count: 1 },
  { spot: 'OL', positions: ['OL'], count: 5 },
  { spot: 'DL', positions: ['DT', 'EDGE'], count: 4 },
  { spot: 'LB', positions: ['LB'], count: 3 },
  { spot: 'CB', positions: ['CB'], count: 2 },
  { spot: 'S', positions: ['S'], count: 2 },
  { spot: 'K', positions: ['K'], count: 1 },
  { spot: 'P', positions: ['P'], count: 1 },
];

/**
 * The consensus at kickoff: kickoff truth (his live overall, which is his week-0 film after the roll, and his ceiling) plus an error wider than draft day's
 * (`COLLEGE.kickoffError` times `CONSENSUS_SD`, scaled by film like the generator's). One normal pair a prospect, in
 * class order, on the class's stream. Keeps the draft-day consensus on `cp.draft` and sets `p.scouting` to the kickoff one.
 */
export function rollKickoffConsensus(league: League, season: CollegeSeason, rng: Rng): void {
  const rows = league.draftClass.map((id) => league.players[id]);
  for (const p of rows) {
    const cp = season.prospects[p.id];
    const film = Math.sqrt(filmScale(p));
    const grade =
      Math.round(
        (overall(p.ratings, p.position) + rng.normal(0, (COLLEGE.kickoffError * CONSENSUS_SD.grade) / film)) * 2,
      ) / 2;
    const ceiling =
      Math.round((p.potential + rng.normal(0, (COLLEGE.kickoffError * CONSENSUS_SD.ceiling) / film)) * 2) / 2;
    cp.draft = { grade: p.scouting!.grade, ceiling: p.scouting!.ceiling };
    cp.kickoff = { grade, ceiling };
    p.scouting = { grade, ceiling };
  }
  const order = [...rows].sort((a, b) => boardValue(b) - boardValue(a) || a.id - b.id);
  order.forEach((p, i) => (season.prospects[p.id].kickoffRank = i + 1));
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const half = (x: number) => Math.round(x * 2) / 2;

/** The finish a school has reached through a week: a round lost is that round's finish, a round won is the next. */
const NEXT: Record<string, CollegeFinish> = { first: 'quarter', quarter: 'semi', semi: 'final', final: 'champion' };
const FINISH_ORDER: CollegeFinish[] = ['none', 'first', 'quarter', 'semi', 'final', 'champion'];
export function finishThrough(school: CollegeSchool, week: number): CollegeFinish {
  let best: CollegeFinish = 'none';
  for (const g of school.games) {
    if (!g.round || g.round === 'championship' || g.week > week) continue;
    const reached = g.us > g.them ? NEXT[g.round] : (g.round as CollegeFinish);
    if (FINISH_ORDER.indexOf(reached) > FINISH_ORDER.indexOf(best)) best = reached;
  }
  return best;
}

/** One honor's grade points (`COLLEGE.hype.honor`). */
function honorHype(h: CollegeHonor): number {
  return COLLEGE.hype.honor['award' in h ? h.award : h.team === 1 ? 'aa1' : 'aa2'];
}

/** A game of his that a voter would call big: a standout line against a school that made the bracket. */
function bigGames(season: CollegeSeason, p: Player, cp: CollegeProspect, week: number): number {
  const bar = COLLEGE.standout[p.position];
  if (!bar) return 0;
  const school = season.schools[cp.school];
  let n = 0;
  school.games.forEach((g, k) => {
    const line = cp.lines[k];
    if (!line || g.week > week || g.opp < 0) return;
    const ranked = season.schools.some((s) => s.origin === g.opp && s.seed !== undefined);
    if (!ranked) return;
    if ((Object.entries(bar) as [CollegeStat, number][]).some(([stat, min]) => (line[stat] ?? 0) >= min)) n++;
  });
  return Math.min(n, COLLEGE.hype.bigGameCap);
}

/** The hype he has earned through a week, before it is centred on his position (raw grade points). */
function hypeThrough(season: CollegeSeason, p: Player, week: number): number {
  const cp = season.prospects[p.id];
  const honors = week >= COLLEGE_WEEKS.honors ? honorsOf(season, p.id).reduce((n, h) => n + honorHype(h), 0) : 0;
  return (
    honors +
    COLLEGE.hype.finish[finishThrough(season.schools[cp.school], week)] +
    COLLEGE.hype.bigGame * bigGames(season, p, cp, week)
  );
}

/** Kickers and punters share a group (a class has few of each); every other position is its own. */
const groupOf = (p: Player) => (p.position === 'K' || p.position === 'P' ? 'ST' : p.position);
const variance = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length;
};

/**
 * Hype, then the draft-day consensus (spec: the roll order, steps 6-7). Hype is grade points from his honors, his
 * school's run and his big games, centred on his position so the class is not biased (the grade and the ceiling
 * carry the same points). What reaches draft day is `hype x COLLEGE.hype.keep`; the rest of today's error
 * (`CONSENSUS_SD` over the square root of his film, which the generator drew) is plain, drawn with the variance left
 * once the position's hype variance is taken out, so the class's draft-day error is today's size at every position.
 * Two normal draws a prospect (grade then ceiling), in class order. Replaces `cp.draft`.
 */
export function rollReputation(league: League, season: CollegeSeason, rng: Rng): void {
  const rows = league.draftClass.map((id) => league.players[id]);
  const raw = new Map(rows.map((p) => [p.id, hypeThrough(season, p, COLLEGE_WEEKS.final)]));
  const groups = new Map<string, Player[]>();
  for (const p of rows) groups.set(groupOf(p), [...(groups.get(groupOf(p)) ?? []), p]);
  const centre = new Map<string, number>();
  const kept = new Map<string, number>();
  for (const [g, ps] of groups) {
    const xs = ps.map((p) => raw.get(p.id)!);
    centre.set(g, xs.reduce((a, b) => a + b, 0) / xs.length);
    kept.set(g, variance(xs) * COLLEGE.hype.keep ** 2);
  }
  for (const p of rows) {
    const cp = season.prospects[p.id];
    const film = filmScale(p);
    cp.hype = Math.round((raw.get(p.id)! - centre.get(groupOf(p))!) * 1000) / 1000;
    const v = kept.get(groupOf(p))!;
    const plainGrade = rng.normal(0, Math.sqrt(Math.max(0, CONSENSUS_SD.grade ** 2 / film - v)));
    const plainCeiling = rng.normal(0, Math.sqrt(Math.max(0, CONSENSUS_SD.ceiling ** 2 / film - v)));
    const lift = cp.hype * COLLEGE.hype.keep;
    cp.draft = {
      grade: half(overall(asRatings(cp.target), p.position) + lift + plainGrade),
      ceiling: half(p.potential + lift + plainCeiling),
    };
  }
}

/** Truth at a week: his overall from the film so far (the week-0 film for kickoff, the draft-day self at 20). */
const truthAt = (cp: CollegeProspect, p: Player, week: number) =>
  overall(asRatings(ratingsAtWeek(cp, week)), p.position);

/**
 * The consensus as of a week. Week 0 is the kickoff read. Then, each week, that week's truth plus the hype earned by
 * then (his centred hype, as much of it as the season has shown) plus the plain error draft day will hold, with the
 * kickoff error shrinking linearly to nothing by week 20, the title game. Pure.
 */
export function consensusAt(league: League, p: Player, week: number): { grade: number; ceiling: number } {
  const season = league.college;
  const cp = season?.prospects[p.id];
  if (!season || !cp?.kickoff || !cp.draft) return p.scouting ?? { grade: 0, ceiling: 0 };
  if (week <= 0) return { ...cp.kickoff };
  const w = Math.min(COLLEGE_WEEKS.final, week);
  const full = hypeThrough(season, p, COLLEGE_WEEKS.final);
  const share = full > 0 ? clamp(hypeThrough(season, p, w) / full, 0, 1) : w / COLLEGE_WEEKS.final;
  const hype = (cp.hype ?? 0) * share;
  const keep = COLLEGE.hype.keep;
  const draftTruth = truthAt(cp, p, COLLEGE_WEEKS.final);
  const plainGrade = cp.draft.grade - (draftTruth + (cp.hype ?? 0) * keep);
  const plainCeiling = cp.draft.ceiling - (p.potential + (cp.hype ?? 0) * keep);
  // The plain error comes in with the season as the kickoff error goes out, so the path is smooth between them.
  const now = w / COLLEGE_WEEKS.final;
  const grade = truthAt(cp, p, w) + hype + plainGrade * now + (cp.kickoff.grade - truthAt(cp, p, 0)) * (1 - now);
  const ceiling = p.potential + hype + plainCeiling * now + (cp.kickoff.ceiling - p.potential) * (1 - now);
  return { grade: half(grade), ceiling: half(ceiling) };
}

/** Ranks by `consensusAt` at a week (1 = best), kept per season: the film and the hype never change once rolled. */
const rankCache = new WeakMap<CollegeSeason, Map<number, Map<number, number>>>();
function ranksAt(league: League, week: number): Map<number, number> {
  const season = league.college!;
  const byWeek = rankCache.get(season) ?? new Map<number, Map<number, number>>();
  rankCache.set(season, byWeek);
  const hit = byWeek.get(week);
  if (hit) return hit;
  const rows = league.draftClass
    .map((id) => league.players[id])
    .map((p) => ({ id: p.id, v: boardScore(p.position, consensusAt(league, p, week)) }))
    .sort((a, b) => b.v - a.v || a.id - b.id);
  const ranks = new Map(rows.map((r, i) => [r.id, i + 1]));
  byWeek.set(week, ranks);
  return ranks;
}

/** His rank in the class by the consensus as of a week (the `consensusRank` formula). 0 outside the class. */
export function boardRankAt(league: League, p: Player, week: number): number {
  if (!league.college) return 0;
  return ranksAt(league, week).get(p.id) ?? 0;
}

/** His rank in the class by the consensus as it stands now (`p.scouting`: it moves again at the new league year and draft day). */
const nowCache = new WeakMap<League, { epoch: number; ranks: Map<number, number> }>();
export function boardRankNow(league: League, p: Player): number {
  const epoch = consensusEpoch(league);
  let hit = nowCache.get(league);
  if (!hit || hit.epoch !== epoch) {
    const rows = league.draftClass
      .map((id) => league.players[id])
      .filter((x) => x?.scouting)
      .map((x) => ({ id: x.id, v: boardValue(x) }))
      .sort((a, b) => b.v - a.v || a.id - b.id);
    hit = { epoch, ranks: new Map(rows.map((r, i) => [r.id, i + 1])) };
    nowCache.set(league, hit);
  }
  return hit.ranks.get(p.id) ?? 0;
}

/**
 * A week of the college season is played: live ratings are his film through it, the consensus moves, the week is
 * revealed. A week already revealed is left alone, and the title game (week 20) records the ratings.
 */
export function revealCollegeWeek(league: League, week: number): void {
  const season = league.college;
  if (!season || week <= season.revealed || week > COLLEGE_WEEKS.final) return;
  for (const id of league.draftClass) {
    const p = league.players[id];
    const cp = season.prospects[id];
    if (!p || !cp) continue;
    p.ratings = asRatings(ratingsAtWeek(cp, week));
    p.scouting = consensusAt(league, p, week);
    if (week === COLLEGE_WEEKS.final) recordRatings(p, season.draftYear);
  }
  season.revealed = week;
  bumpConsensus(league);
}

/** Every week still to come, played at once (a league year that opens before the title game was revealed). */
export function revealThrough(league: League, week: number): void {
  const season = league.college;
  if (!season) return;
  for (let w = season.revealed + 1; w <= Math.min(week, COLLEGE_WEEKS.final); w++) revealCollegeWeek(league, w);
}

/**
 * Between the title game and draft day some hype fades: at the new league year the consensus is halfway from the
 * title-game value to the draft-day one, and on draft day it is the draft-day one exactly.
 */
export function settleConsensus(league: League, stage: 'newYear' | 'draft'): void {
  const season = league.college;
  if (!season) return;
  for (const id of league.draftClass) {
    const p = league.players[id];
    const cp = season.prospects[id];
    if (!p || !cp?.draft || !p.scouting) continue;
    if (stage === 'draft') p.scouting = { ...cp.draft };
    else {
      const title = consensusAt(league, p, COLLEGE_WEEKS.final);
      p.scouting = {
        grade: half((title.grade + cp.draft.grade) / 2),
        ceiling: half((title.ceiling + cp.draft.ceiling) / 2),
      };
    }
  }
  bumpConsensus(league);
}

/** The record a class member keeps after the draft: his school's year, his line, his honors and his two ranks. */
export function writeCollegeRecords(league: League): void {
  const season = league.college;
  if (!season) return;
  const draftRank = new Map(
    Object.keys(season.prospects)
      .map(Number)
      .map((id) => ({ id, v: boardScore(league.players[id].position, season.prospects[id].draft!) }))
      .sort((a, b) => b.v - a.v || a.id - b.id)
      .map((x, i) => [x.id, i + 1]),
  );
  for (const key of Object.keys(season.prospects)) {
    const id = Number(key);
    const p = league.players[id];
    const cp = season.prospects[id];
    if (!p || !cp) continue;
    // The kickoff ratings row served the in-college chart; a rookie's first ratings row is his draft year's
    // (`entryOvr`, `hypeLean` in `ceiling.ts` read the first key), so it goes with the college season.
    if (p.ratingHistory) delete p.ratingHistory[season.season];
    const school = season.schools[cp.school];
    const w = school.games.filter((g) => g.us > g.them).length;
    p.college = {
      season: season.season,
      school: school.origin,
      w,
      l: school.games.length - w,
      finish: school.finish,
      line: lineThrough(season, id, 99),
      honors: honorsOf(season, id),
      rankKickoff: cp.kickoffRank ?? 0,
      rankDraft: draftRank.get(id) ?? 0,
    };
  }
}
