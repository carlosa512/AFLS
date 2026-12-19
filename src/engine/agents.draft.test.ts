import { describe, expect, it, vi } from 'vitest';
import * as market from './finance/market';
import { createLeague, generatePlayer } from './generate';
import { draftPlayer } from './offseason/draft';
import { signPlayer } from './offseason/negotiation';
import { Rng } from './rng';
import { addPlayer } from './roster';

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

describe("a new signing's agent", () => {
  it("is weighted by the deal he signs and never asks for the league's pay market", () => {
    // A street free agent made in season has no agent until he signs. Building the market for him filled the cache
    // mid-phase, so the AI's later pay reads saw the ratings of that moment (`buildMarket`).
    const l = createLeague({ seed: 'agents-2' });
    const p = generatePlayer(new Rng('agents-2:street'), {
      id: l.nextPlayerId++,
      position: 'LB',
      quality: 7,
      age: 26,
      teamId: null,
      jerseysUsed: new Set(),
    });
    addPlayer(l, p);
    vi.mocked(market.leagueMarket).mockClear();
    signPlayer(l, p, 1, { years: 1, apy: 1100, bonusPct: 0, gtdPct: 0, voidYears: 0 });
    expect(p.agentId === null || l.agents![p.agentId!] !== undefined).toBe(true);
    expect(market.leagueMarket).not.toHaveBeenCalled();
  });
});
