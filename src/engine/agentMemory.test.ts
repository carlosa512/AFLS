import { beforeEach, describe, expect, it } from 'vitest';
import {
  AGENT_MARGIN,
  AGENT_WEIGHTS,
  agentLean,
  agentsNewYear,
  agentStanding,
  KEEP_MOMENTS,
  KEEP_SEASONS,
  lastMoment,
  noteAgent,
} from './agentMemory';
import { createLeague } from './generate';
import { demand } from './offseason/negotiation';
import { teamPlayers } from './roster';
import type { Agent, League, Player } from './types';

let l: League;
const yours = () => teamPlayers(l, l.userTeamId).filter((p) => p.agentId != null);
const agentFor = (p: Player): Agent => l.agents![p.agentId!];

beforeEach(() => {
  l = createLeague({ seed: 'agent-memory' });
});

describe('agent memory', () => {
  it('a sour agent asks more of you and nobody else', () => {
    const p = yours()[0];
    const before = demand(l, p, l.userTeamId);
    const other = demand(l, p, 5);
    for (let i = 0; i < 3; i++) noteAgent(l, p, 'promiseBroken');
    const after = demand(l, p, l.userTeamId);
    expect(after.askApy).toBeGreaterThan(before.askApy);
    expect(after.askApy).toBeLessThanOrEqual(Math.round(before.askApy * (1 + AGENT_MARGIN)) + 1);
    expect(after.walkAway).toBeGreaterThan(before.walkAway);
    expect(after.patience).toBe(Math.max(1, before.patience - 1));
    expect(demand(l, p, 5)).toEqual(other);
  });

  it('with no moments the lean is neutral for everyone', () => {
    for (const p of yours()) expect(agentLean(l, p, l.userTeamId)).toEqual({ price: 1, patience: 0 });
  });

  it('a warm agent gives a little back', () => {
    const p = yours()[0];
    const before = demand(l, p, l.userTeamId);
    for (let i = 0; i < 3; i++) noteAgent(l, p, 'paidUp');
    expect(demand(l, p, l.userTeamId).askApy).toBeLessThan(before.askApy);
  });

  it('fades by style: a pushy agent remembers longest', () => {
    const p = yours()[0];
    const a = agentFor(p);
    const at = (style: Agent['style']) => {
      a.style = style;
      a.withYou = [{ kind: 'tradedSoon', playerId: p.id, season: l.season - 2, phase: l.phase }];
      return Math.abs(agentStanding(l, a));
    };
    expect(at('pushy')).toBeGreaterThan(at('steady'));
    expect(at('steady')).toBeGreaterThan(at('friendly'));
  });

  it('keeps twelve moments and prunes the old at the new league year', () => {
    const p = yours()[0];
    for (let i = 0; i < 14; i++) noteAgent(l, p, 'fair');
    expect(agentFor(p).withYou).toHaveLength(KEEP_MOMENTS);
    agentFor(p).withYou![0].season = l.season - KEEP_SEASONS - 1;
    agentsNewYear(l);
    expect(agentFor(p).withYou).toHaveLength(KEEP_MOMENTS - 1);
  });

  it('notes nothing for a self-represented player', () => {
    const p = yours()[0];
    const a = agentFor(p);
    p.agentId = null;
    noteAgent(l, p, 'lowball');
    expect(a.withYou).toBeUndefined();
  });

  it('a second tag in a row counts double', () => {
    const p = yours()[0];
    agentFor(p).withYou = [{ kind: 'tagged', playerId: p.id, season: l.season - 1, phase: 'resign' }];
    noteAgent(l, p, 'tagged');
    expect(agentFor(p).withYou!.at(-1)!.double).toBe(true);
  });

  it('weights hold their order', () => {
    expect(AGENT_WEIGHTS.wentAround).toBeLessThan(AGENT_WEIGHTS.promiseBroken);
    expect(AGENT_WEIGHTS.promiseBroken).toBeLessThan(AGENT_WEIGHTS.brokeOff);
    expect(AGENT_WEIGHTS.paidUp).toBeGreaterThan(AGENT_WEIGHTS.fair);
    expect(AGENT_WEIGHTS.squeezed).toBe(0);
  });

  it('finds the moment that cooled him', () => {
    const p = yours()[0];
    noteAgent(l, p, 'fair');
    noteAgent(l, p, 'tagged');
    expect(lastMoment(l, agentFor(p), false)?.kind).toBe('tagged');
    expect(lastMoment(l, agentFor(p), true)?.kind).toBe('fair');
  });
});
