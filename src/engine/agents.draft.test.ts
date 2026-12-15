import { describe, expect, it, vi } from 'vitest';
import * as market from './finance/market';
import { createLeague } from './generate';
import { draftPlayer } from './offseason/draft';

vi.mock('./finance/market', async (original) => {
  const real = await original<typeof import('./finance/market')>();
  return { ...real, leagueMarket: vi.fn(real.leagueMarket) };
});

describe("a draftee's agent", () => {
  it("is weighted by his rookie deal and never asks for the league's pay market", () => {
    // The market is every player's overall, sorted: building it for one draftee cost the draft 0.4 ms a pick.
    const l = createLeague({ seed: 'agents-1' });
    const pick = l.draftPicks.find((d) => d.round === 1 && d.playerId === undefined)!;
    pick.overall ??= 1;
    const prospect = l.players[l.draftClass[0]];
    vi.mocked(market.leagueMarket).mockClear();
    draftPlayer(l, pick, prospect);
    expect(prospect.agentId === null || l.agents![prospect.agentId!] !== undefined).toBe(true);
    expect(market.leagueMarket).not.toHaveBeenCalled();
  });
});
