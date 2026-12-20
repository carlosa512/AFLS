/**
 * Players' agents (spec docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md, §1): named people with
 * several clients each, a few big agents holding many of the best players, and a handful of players who represent
 * themselves. An agent's style colors his tactics and words in talks with you; the money a player asks is `demand()`'s,
 * so the AI clubs' market is untouched. Every draw is on its own stream: the league as built is the one the seed made
 * before agents existed.
 */
import { leagueMarket, marketApy } from './finance/market';
import { newIdentity } from './identity';
import { Rng } from './rng';
import type { Agent, AgentStyle, League, Personality, Player } from './types';

export const AGENTS = {
  /** Agents in a league. */
  count: 48,
  /** The share of each style (tune). */
  styles: { pushy: 0.3, steady: 0.45, friendly: 0.25 } as Record<AgentStyle, number>,
  /** Players who represent themselves (tune). */
  selfShare: 0.02,
  /** The size tail: the k-th biggest agent's size is 1 / k^(1 / sizeTail). */
  sizeTail: 1.6,
  /** How much a star's choice leans to the big agents: his market as a share of the cap, times this. */
  starLean: 20,
};

/** How well an agent of this style fits a player's dials: pushy with greedy, impatient players, friendly with loyal ones. */
export function styleFit(style: AgentStyle, p: Personality): number {
  if (style === 'pushy') return 0.5 + p.greed + (1 - p.patience);
  if (style === 'friendly') return 0.5 + 2 * p.loyalty;
  return 1.5;
}

/** The league's agents, made once on `${seed}:agents`. */
export function generateAgents(league: League): void {
  const rng = new Rng(`${league.seed}:agents`);
  const sizes = Array.from({ length: AGENTS.count }, (_, k) => 1 / (k + 1) ** (1 / AGENTS.sizeTail));
  // Which agents are the big ones is drawn, not their id order.
  for (let i = sizes.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [sizes[i], sizes[j]] = [sizes[j], sizes[i]];
  }
  const agents: Record<number, Agent> = {};
  const used = new Set<string>();
  for (let id = 0; id < AGENTS.count; id++) {
    const roll = rng.next();
    const style: AgentStyle =
      roll < AGENTS.styles.pushy ? 'pushy' : roll < AGENTS.styles.pushy + AGENTS.styles.steady ? 'steady' : 'friendly';
    const who = newIdentity(rng, { kind: 'agent' }, used);
    used.add(who.lastName);
    agents[id] = {
      id,
      firstName: who.firstName,
      lastName: who.lastName,
      ...(who.woman && { woman: true }),
      style,
      size: sizes[id],
    };
  }
  // Every style is in the league, however the draws fell.
  for (const style of ['pushy', 'steady', 'friendly'] as const)
    if (!Object.values(agents).some((a) => a.style === style))
      agents[style === 'pushy' ? 0 : style === 'steady' ? 1 : 2].style = style;
  league.agents = agents;
  const prospects = new Set(league.draftClass);
  for (const p of Object.values(league.players)) if (!p.retired && !prospects.has(p.id)) assignAgent(league, p);
}

/**
 * Give a player his agent, on `${seed}:agent:${playerId}`: none at `selfShare`, else weighted by the agent's size (the
 * better the player, the more the big agents count) and how his style fits the player. A defined `agentId` stays.
 * `share`: his pay as a share of the cap where it is known already (a draftee's rookie deal), so the pick never builds
 * the league's pay market for one player.
 */
export function assignAgent(league: League, p: Player, share?: number): void {
  if (p.agentId !== undefined || !league.agents || p.retired) return;
  const rng = new Rng(`${league.seed}:agent:${p.id}`);
  if (rng.chance(AGENTS.selfShare)) {
    p.agentId = null;
    return;
  }
  p.agentId = pickAgent(league, p, rng, undefined, share);
}

/** An agent by size (the better the player, the more the big agents count) and fit, one draw; never `not`. */
function pickAgent(league: League, p: Player, rng: Rng, not?: number, known?: number): number {
  const cap = league.caps[league.season];
  const share = known ?? (cap ? marketApy(leagueMarket(league), p) / cap : 0);
  const agents = Object.values(league.agents!).filter((a) => a.id !== not);
  const weights = agents.map((a) => a.size ** (1 + share * AGENTS.starLean) * styleFit(a.style, p.personality));
  let r = rng.next() * weights.reduce((s, w) => s + w, 0);
  for (let i = 0; i < agents.length; i++) {
    r -= weights[i];
    if (r <= 0) return agents[i].id;
  }
  return agents.at(-1)!.id;
}

/** A player who went around his agent lets him go (`threads.ts`): another agent, or more often than most, none. */
export function fireAgent(league: League, p: Player, rng: Rng): void {
  if (!league.agents || p.agentId == null) return;
  const old = p.agentId;
  p.agentId = rng.chance(AGENTS.selfShare * 5) ? null : pickAgent(league, p, rng, old);
}

/** His agent; null when he represents himself; undefined when he has none yet. */
export function agentOf(league: League, p: Player): Agent | null | undefined {
  if (p.agentId === null) return null;
  if (p.agentId === undefined) return undefined;
  return league.agents?.[p.agentId];
}

export const agentName = (a: Agent) => `${a.firstName} ${a.lastName}`;
