/**
 * Our scouts' read of the class's season (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`,
 * "Our scouts' read: real or hype") and where we would pick today. Reads only: a call is worked out when asked, on its
 * own stream, and nothing is stored. The truth is read inside `riseCall`, but what leaves it is a call and a reason in
 * words, never a number a screen could show.
 */
import { CONTESTS } from './attributes';
import { teamScheme } from './coaching';
import { COLLEGE_WEEKS, ratingsAtWeek, asRatings } from './college';
import { boardRankAt, consensusAt, finishThrough } from './collegeBoard';
import { honorsOf } from './collegeHonors';
import { COLLEGE } from './collegeTuning';
import { adviceNeeds } from './directorAdvice';
import { MIN_KNOWLEDGE } from './minKnowledge';
import { draftYear, playoffDepth } from './offseason/draft';
import { overall } from './positions';
import { Rng } from './rng';
import { fitContests, fitGrade } from './schemes';
import { knowledge, perceive, readUncertainty } from './scouting';
import { computeRecords, conferenceSeeds, winPct } from './season/standings';
import type { Attribute, CollegeFinish, League, Player, Position } from './types';

/** What drove a move, as the director would say it: a public fact, or what our own read found. */
export type RiseReason = 'honor' | 'run' | 'line' | 'stronger' | 'same' | 'slipped';

export interface RiseCall {
  /** Places in the class's consensus rank since the week asked about (+ up). */
  move: number;
  call: 'real' | 'hype' | 'overdone';
  reason: RiseReason;
}

const FINISH_ORDER: CollegeFinish[] = ['none', 'first', 'quarter', 'semi', 'final', 'champion'];
const finishAt = (l: League, p: Player, week: number) =>
  FINISH_ORDER.indexOf(finishThrough(l.college!.schools[l.college!.prospects[p.id].school], week));

/**
 * The strongest public fact behind a rise since `since`, if there is one: an honor handed out in the span, then his
 * school's run (a quarterfinal or better, reached in the span), then a standout game line (`COLLEGE.standout`).
 */
function publicFact(l: League, p: Player, since: number, now: number): 'honor' | 'run' | 'line' | null {
  const season = l.college!;
  if (since < COLLEGE_WEEKS.honors && now >= COLLEGE_WEEKS.honors && honorsOf(season, p.id).length) return 'honor';
  if (finishAt(l, p, now) >= FINISH_ORDER.indexOf('quarter') && finishAt(l, p, now) > finishAt(l, p, since))
    return 'run';
  const bar = COLLEGE.standout[p.position];
  if (bar) {
    const cp = season.prospects[p.id];
    const games = season.schools[cp.school].games;
    const stood = cp.lines.some((line, k) => {
      const wk = games[k]?.week;
      if (!line || wk === undefined || wk <= since || wk > now) return false;
      return (Object.entries(bar) as [keyof typeof line, number][]).some(([stat, min]) => (line[stat] ?? 0) >= min);
    });
    if (stood) return 'line';
  }
  return null;
}

/**
 * Real or hype? Our read of how much he has really changed since `sinceWeek` (the true change in his overall plus our
 * department's miss, `COLLEGE.call.error` x `readUncertainty`, on the `riseRead` stream) against how far the consensus
 * grade moved. A rise our read backs by at least `realShare` of the move is real, else hype; a fall our read backs is
 * real, else overdone. The reason is the strongest public fact behind a rise (an honor, his school's run, a standout
 * line), else what our read found: `stronger` (a real rise), `same` (a rise or fall our read does not see), `slipped`
 * (a real fall). Null for a prospect we barely know or a move under `COLLEGE.call.minMove` places.
 */
export function riseCall(league: League, p: Player, sinceWeek: number): RiseCall | null {
  const season = league.college;
  const cp = season?.prospects[p.id];
  if (!season || !cp) return null;
  const now = season.revealed;
  const teamId = league.userTeamId;
  if (knowledge(league, teamId, p) < MIN_KNOWLEDGE) return null;
  const move = boardRankAt(league, p, sinceWeek) - boardRankAt(league, p, now);
  if (Math.abs(move) < COLLEGE.call.minMove) return null;
  const truth = (w: number) => overall(asRatings(ratingsAtWeek(cp, w)), p.position);
  const rng = new Rng(`${league.seed}:riseRead:${teamId}:${p.id}:${now}`);
  const ours = truth(now) - truth(sinceWeek) + rng.normal() * COLLEGE.call.error * readUncertainty(league, teamId, p);
  const graded = consensusAt(league, p, now).grade - consensusAt(league, p, sinceWeek).grade;
  // A rise or fall is real only when our graded read of him changed the same way: a rank that moved because other
  // prospects did (his own grade unchanged or the other way) is hype, or overdone, whatever our film says.
  const backed =
    move > 0
      ? graded > 0 && ours >= COLLEGE.call.realShare * graded
      : graded < 0 && ours <= COLLEGE.call.realShare * graded;
  const call = move > 0 ? (backed ? 'real' : 'hype') : backed ? 'real' : 'overdone';
  const fact = move > 0 ? publicFact(league, p, sinceWeek, now) : null;
  const reason: RiseReason = fact ?? (backed ? (move > 0 ? 'stronger' : 'slipped') : 'same');
  return { move, call, reason };
}

/**
 * The draft order if the season ended today, team ids with the first pick first, by `setDraftOrder`'s rule on the
 * current records: worst record picks first, playoff teams after the rest (by their current seed, the best seed last;
 * once the playoffs are played, by how far each got).
 */
export function projectedOrder(league: League): number[] {
  const played = league.phase === 'regular' || league.phase === 'playoffs' || league.phase === 'complete';
  const season = played ? league.season : league.season - 1;
  const records = computeRecords(league, season);
  const depth = league.phase === 'complete' || !played ? playoffDepth(league, season) : new Map<number, number>();
  if (!depth.size && played) {
    for (const conference of new Set(league.teams.map((t) => t.conference))) {
      conferenceSeeds(league, conference, records).forEach((id, i) => depth.set(id, 7 - i));
    }
  }
  return [...league.teams]
    .map((t) => {
      const r = records.get(t.id)!;
      return { id: t.id, depth: depth.get(t.id) ?? 0, pct: winPct(r.w, r.l, r.t), diff: r.pf - r.pa };
    })
    .sort((a, b) => a.depth - b.depth || a.pct - b.pct || a.diff - b.diff || a.id - b.id)
    .map((x) => x.id);
}

/**
 * Our picks in the next draft as they would fall today: the regular picks we own (a traded pick follows its owner),
 * placed by `projectedOrder`. Compensatory picks are not counted until awarded.
 */
export function ourProjectedPicks(league: League): { round: number; overall: number }[] {
  const year = draftYear(league);
  const order = projectedOrder(league);
  const size = league.teams.length;
  return league.draftPicks
    .filter((pk) => pk.season === year && pk.ownerId === league.userTeamId && !pk.comp)
    .map((pk) => ({ round: pk.round, overall: (pk.round - 1) * size + order.indexOf(pk.originalTeamId) + 1 }))
    .sort((a, b) => a.overall - b.overall);
}

/**
 * He plays a position we need, on our director's read of the roster. A letter loops the class: pass `needs` once
 * (`adviceNeeds(league)`) rather than have every prospect read the roster again.
 */
export const fillsNeed = (league: League, p: Player, needs: { position: Position }[] = adviceNeeds(league)): boolean =>
  needs.some((n) => n.position === p.position);

/** Our coordinators' schemes lean on skills he has, on our read of him: a Good or better fit. */
export function fitsScheme(league: League, p: Player): boolean {
  const contests = fitContests(teamScheme(league, league.userTeamId), p.position);
  if (!contests.length) return false;
  const view = perceive(league, league.userTeamId, p);
  const values = contests.map((c) => {
    const w: Partial<Record<Attribute, number>> = CONTESTS[c].weights;
    return (Object.keys(w) as Attribute[]).reduce((sum, a) => sum + view.ratings[a].value * w[a]!, 0);
  });
  const grade = fitGrade(values);
  return grade === 'Ideal' || grade === 'Good';
}
