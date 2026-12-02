/**
 * The league consensus on a prospect, the small pieces `draft.ts`, `scouting.ts` and `collegeBoard.ts` all read. A
 * module of its own so none of them has to import another to get at it (they import each other in a ring otherwise).
 */
import { POSITION_PREMIUM } from './offseason/positionValue';
import type { League, Player, Position } from './types';

/** How far the league consensus sits from the truth (sd of its grade and of its ceiling) on draft day. */
export const CONSENSUS_SD = { grade: 1, ceiling: 1.4 };

/** A consensus read's need-blind board value: talent, upside and positional value. */
export const boardScore = (position: Position, c: { grade: number; ceiling: number }) =>
  0.6 * c.grade + 0.4 * c.ceiling + POSITION_PREMIUM[position];

/** The league consensus's board value for a prospect (his `scouting`). */
export const boardValue = (p: Player) => boardScore(p.position, p.scouting!);

/**
 * A count that moves each time the college season changes the consensus (a revealed week, the new league year, draft
 * day), so a cache that reads `scouting` across the class can tell when it is stale.
 */
const epochs = new WeakMap<League, number>();
export const consensusEpoch = (league: League): number => epochs.get(league) ?? 0;
export const bumpConsensus = (league: League): void => void epochs.set(league, consensusEpoch(league) + 1);
