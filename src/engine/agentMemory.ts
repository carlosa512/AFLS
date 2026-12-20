/**
 * What an agent remembers of your dealings with his clients (spec 2026-12-15-contract-threads-and-agents, §2), on the
 * pattern of `gmMemory.ts`: a short list of moments on the agent, a standing worked out from them each time it is read,
 * never stored, no dice. Moments are written only from your own actions (thread answers, `yourMoves.ts`, your trades,
 * promises you made), so a league whose club is run by the AI keeps none, and the lean is neutral.
 */
import { agentOf } from './agents';
import { employed } from './employment';
import { standingBand, standingStep, type StandingBand } from './gmMemory';
import type { Agent, AgentMoment, AgentMomentKind, AgentStyle, League, Player } from './types';

/** Starting values: the tests pin their order and bounds, not the decimals. */
export const AGENT_WEIGHTS: Record<AgentMomentKind, number> = {
  paidUp: 0.15,
  fair: 0.1,
  squeezed: 0,
  promiseKept: 0.15,
  lowball: -0.1,
  brokeOff: -0.15,
  tagged: -0.15,
  cutSoon: -0.15,
  tradedSoon: -0.2,
  promiseBroken: -0.3,
  wentAround: -0.5,
};
/** Seasons for a moment to fade by half: a pushy agent holds a grudge longest. */
export const HALF_LIFE: Record<AgentStyle, number> = { friendly: 1, steady: 2, pushy: 3 };
export const KEEP_SEASONS = 6;
export const KEEP_MOMENTS = 12;
/** How far his standing with you moves his ask and walk-away, either way. */
export const AGENT_MARGIN = 0.04;

/** Note a moment on his agent's record. Nothing for a player who represents himself or has no agent. */
export function noteAgent(league: League, p: Player, kind: AgentMomentKind): void {
  const a = agentOf(league, p);
  if (!a) return;
  const list = (a.withYou ??= []);
  const again =
    kind === 'tagged' && list.some((m) => m.kind === 'tagged' && m.playerId === p.id && m.season === league.season - 1);
  list.push({ kind, playerId: p.id, season: league.season, phase: league.phase, ...(again && { double: true }) });
  pruneAgent(league, a);
}

/** Drop what is too old, then past the cap the oldest first. */
function pruneAgent(league: League, a: Agent): void {
  if (!a.withYou) return;
  const kept = a.withYou.filter((m) => league.season - m.season <= KEEP_SEASONS);
  a.withYou = kept.slice(Math.max(0, kept.length - KEEP_MOMENTS));
}

/** −1 … 1: how he stands with you, each moment faded by its age at his style's half-life. */
export function agentStanding(league: League, a: Agent): number {
  if (!a.withYou?.length) return 0;
  const half = HALF_LIFE[a.style];
  let s = 0;
  for (const m of a.withYou)
    s += AGENT_WEIGHTS[m.kind] * (m.double ? 2 : 1) * 0.5 ** (Math.max(0, league.season - m.season) / half);
  return Math.max(-1, Math.min(1, s));
}

export const agentBand = (s: number): StandingBand => standingBand(s);

/**
 * His agent's lean on your talks: the ask and walk-away up to `AGENT_MARGIN` either way, a round of patience more or
 * less. Neutral for any other club, while you have no job, and for a player with no agent or no moments.
 */
export function agentLean(league: League, p: Player, teamId: number): { price: number; patience: -1 | 0 | 1 } {
  if (teamId !== league.userTeamId || !league.agents || !employed(league)) return { price: 1, patience: 0 };
  const a = agentOf(league, p);
  if (!a?.withYou?.length) return { price: 1, patience: 0 };
  const s = agentStanding(league, a);
  return { price: 1 - AGENT_MARGIN * s, patience: standingStep(s) };
}

/** The newest moment that warmed him (`warm`) or cooled him, for his words. */
export function lastMoment(league: League, a: Agent, warm: boolean): AgentMoment | undefined {
  return [...(a.withYou ?? [])]
    .reverse()
    .find(
      (m) => (warm ? AGENT_WEIGHTS[m.kind] > 0 : AGENT_WEIGHTS[m.kind] < 0) && league.season - m.season <= KEEP_SEASONS,
    );
}

/** The new league year: every agent's old moments go. */
export function agentsNewYear(league: League): void {
  for (const a of Object.values(league.agents ?? {})) pruneAgent(league, a);
}
