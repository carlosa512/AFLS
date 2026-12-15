/**
 * Your own moves on a player's contract that his agent remembers (spec 2026-12-15-contract-threads-and-agents, §2): the
 * screens' tag, release and option buttons go through these, never the shared functions the AI uses for every club, so
 * a club run by the AI (the checks' `autoUser`) leaves no moment on any agent.
 */
import { noteAgent } from './agentMemory';
import { releasePlayer } from './finance/cap';
import { applyFranchiseTag, exerciseFifthYearOption } from './offseason/ai';
import { noteOption, noteTag } from './threads';
import type { League, Player } from './types';

/** The league year of his last signing with your team (a deal or a re-signing), from the transaction log. */
export function signedWithYouAt(league: League, p: Player): number | undefined {
  for (let i = league.transactions.length - 1; i >= 0; i--) {
    const t = league.transactions[i];
    if (t.playerId === p.id && (t.kind === 'sign' || t.kind === 'resign') && t.teamIds.includes(league.userTeamId))
      return t.season;
  }
  return undefined;
}

/** Signed with you this league year or last: a cut or a trade now is "soon". */
const soon = (league: League, p: Player) => {
  const at = signedWithYouAt(league, p);
  return at !== undefined && league.season - at <= 1;
};

/** Your release: his agent notes it when you signed him this league year or last. */
export function releaseYours(league: League, p: Player, designate = false) {
  if (p.teamId === league.userTeamId && soon(league, p)) noteAgent(league, p, 'cutSoon');
  return releasePlayer(league, p, designate);
}

/** Your franchise tag: his agent notes it (a second in a row counts twice). */
export function tagYours(league: League, p: Player): void {
  noteAgent(league, p, 'tagged');
  applyFranchiseTag(league, p);
  noteTag(league, p);
}

/** Your call on a fifth-year option. Business: nothing remembered. */
export function exerciseYours(league: League, p: Player, exercise: boolean): void {
  if (p.contract?.fifthYearOption !== 'eligible') return;
  exerciseFifthYearOption(league, p, exercise);
  noteOption(league, p, exercise);
}

/** Your players in a trade you made, signed with you this league year or last. Read before the trade moves them. */
export function noteTradedSoon(league: League, playerIds: readonly number[]): void {
  for (const id of playerIds) {
    const p = league.players[id];
    if (p && p.teamId === league.userTeamId && soon(league, p)) noteAgent(league, p, 'tradedSoon');
  }
}
