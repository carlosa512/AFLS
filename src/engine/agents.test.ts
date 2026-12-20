import { describe, expect, it } from 'vitest';
import { agentOf, AGENTS, assignAgent, styleFit } from './agents';
import { createLeague } from './generate';
import { draftPlayer } from './offseason/draft';
import type { League, Player } from './types';

const active = (l: League) => {
  const prospects = new Set(l.draftClass);
  return Object.values(l.players).filter((p) => !p.retired && !prospects.has(p.id));
};

describe('agents', () => {
  it('makes 48 named agents with every style', () => {
    const l = createLeague({ seed: 'agents-1' });
    const all = Object.values(l.agents!);
    expect(all).toHaveLength(AGENTS.count);
    expect(new Set(all.map((a) => a.style))).toEqual(new Set(['pushy', 'steady', 'friendly']));
    expect(all.every((a) => a.firstName && a.lastName && a.firstName !== a.lastName)).toBe(true);
  });

  it('gives every active player an agent or none, prospects none', () => {
    const l = createLeague({ seed: 'agents-1' });
    for (const id of l.draftClass) expect(l.players[id].agentId).toBeUndefined();
    for (const p of active(l)) {
      expect(p.agentId === null || l.agents![p.agentId!] !== undefined).toBe(true);
      expect(agentOf(l, p)).toBe(p.agentId === null ? null : l.agents![p.agentId!]);
    }
  });

  it('is reproducible and leaves the world as it was', () => {
    const a = createLeague({ seed: 'agents-2' });
    const b = createLeague({ seed: 'agents-2' });
    expect(active(a).map((p) => p.agentId)).toEqual(active(b).map((p) => p.agentId));
    const strip = (l: League) => Object.values(l.players).map(({ agentId: _a, ...p }) => p);
    expect(strip(a)).toEqual(strip(b));
  });

  it('puts greedy, impatient players with pushy agents more often', () => {
    let top = 0;
    let topPushy = 0;
    let bottom = 0;
    let bottomPushy = 0;
    for (const seed of ['agents-3', 'agents-4', 'agents-5']) {
      const l = createLeague({ seed });
      const ps = active(l).filter((p) => p.agentId != null);
      const score = (p: Player) => p.personality.greed - p.personality.patience;
      ps.sort((x, y) => score(x) - score(y));
      const fifth = Math.floor(ps.length / 5);
      for (const p of ps.slice(0, fifth)) {
        bottom++;
        if (l.agents![p.agentId!].style === 'pushy') bottomPushy++;
      }
      for (const p of ps.slice(-fifth)) {
        top++;
        if (l.agents![p.agentId!].style === 'pushy') topPushy++;
      }
    }
    expect(topPushy / top).toBeGreaterThan(bottomPushy / bottom + 0.1);
  });

  it('about 2% represent themselves', () => {
    let all = 0;
    let self = 0;
    for (const seed of ['agents-3', 'agents-4', 'agents-5']) {
      const l = createLeague({ seed });
      for (const p of active(l)) {
        all++;
        if (p.agentId === null) self++;
      }
    }
    expect(self / all).toBeGreaterThan(0.01);
    expect(self / all).toBeLessThan(0.035);
  });

  it('never re-assigns a player who has one', () => {
    const l = createLeague({ seed: 'agents-1' });
    const p = active(l).find((x) => x.agentId != null)!;
    const was = p.agentId;
    p.agentId = (was! + 1) % AGENTS.count;
    assignAgent(l, p);
    expect(p.agentId).toBe((was! + 1) % AGENTS.count);
  });

  it('fits styles to the dials', () => {
    const greedy = { greed: 1, patience: 0, loyalty: 0, winning: 0.5 };
    const loyal = { greed: 0, patience: 1, loyalty: 1, winning: 0.5 };
    expect(styleFit('pushy', greedy)).toBeGreaterThan(styleFit('pushy', loyal));
    expect(styleFit('friendly', loyal)).toBeGreaterThan(styleFit('friendly', greedy));
  });

  it('signs a drafted player with an agent at the pick', () => {
    const l = createLeague({ seed: 'agents-1' });
    const prospect = l.players[l.draftClass[0]];
    const pick = l.draftPicks.find((d) => d.round === 1 && d.playerId === undefined)!;
    pick.overall ??= 1;
    expect(prospect.agentId).toBeUndefined();
    draftPlayer(l, pick, prospect);
    expect(prospect.agentId === null || l.agents![prospect.agentId!] !== undefined).toBe(true);
  });
});
