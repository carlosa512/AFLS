/**
 * The class's reputation over its college season (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`,
 * "Reputation"). The first part: the consensus at kickoff, which is name recognition. Voters read this and never a
 * later consensus. The draft-day consensus the generator rolled is kept on `cp.draft`, the endpoint it settles to.
 */
import { COLLEGE } from './collegeTuning';
import { filmScale } from './origin';
import { boardValue, CONSENSUS_SD } from './offseason/draft';
import { overall } from './positions';
import type { Rng } from './rng';
import type { AllAmericaSpot, CollegeSeason, League, Position } from './types';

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
