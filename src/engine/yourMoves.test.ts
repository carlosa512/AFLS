import { beforeEach, describe, expect, it } from 'vitest';
import { releasePlayer } from './finance/cap';
import { createLeague } from './generate';
import { applyFranchiseTag } from './offseason/ai';
import { askOffer, demand, signPlayer } from './offseason/negotiation';
import { proposeTrade } from './trade';
import { teamPlayers } from './roster';
import { playWeek } from './league';
import { moraleClock } from './morale';
import { noteTradedSoon, releaseYours, signedWithYouAt, tagYours } from './yourMoves';
import type { League, Player } from './types';

let l: League;
const kinds = (p: Player) => (l.agents![p.agentId!].withYou ?? []).map((m) => m.kind);
const yourAgented = () =>
  teamPlayers(l, l.userTeamId).filter((p) => p.agentId != null && p.position !== 'QB' && p.contract);

beforeEach(() => {
  l = createLeague({ seed: 'your-moves' });
});

describe('your moves an agent notes', () => {
  it('cutting a player you just signed cools his agent', () => {
    const p = yourAgented()[0];
    signPlayer(l, p, l.userTeamId, askOffer(demand(l, p, l.userTeamId)));
    expect(signedWithYouAt(l, p)).toBe(l.season);
    releaseYours(l, p);
    expect(kinds(p)).toEqual(['cutSoon']);
  });

  it('cutting a player signed years ago notes nothing', () => {
    const p = yourAgented()[1];
    expect(signedWithYouAt(l, p)).toBeUndefined();
    releaseYours(l, p);
    expect(kinds(p)).toEqual([]);
  });

  it('the AI cutting or tagging for your team notes nothing', () => {
    const [a, b] = yourAgented();
    signPlayer(l, a, l.userTeamId, askOffer(demand(l, a, l.userTeamId)));
    releasePlayer(l, a);
    applyFranchiseTag(l, b);
    expect(kinds(a)).toEqual([]);
    expect(kinds(b)).toEqual([]);
  });

  it('your tag is noted', () => {
    const p = yourAgented()[2];
    tagYours(l, p);
    expect(kinds(p)).toEqual(['tagged']);
    expect(p.contract!.kind).toBe('tag');
  });

  it('trading a player you signed this league year notes tradedSoon', () => {
    const p = yourAgented()[3];
    signPlayer(l, p, l.userTeamId, askOffer(demand(l, p, l.userTeamId)));
    noteTradedSoon(l, [p.id]);
    expect(kinds(p)).toEqual(['tradedSoon']);
  });

  it('a closed trade of yours notes the players you sent', () => {
    const p = [...yourAgented()].sort((x, y) => x.contract!.apy - y.contract!.apy)[0];
    // Signed last league year: past the hold on new signings, still soon enough for his agent.
    l.transactions.push({
      season: l.season - 1,
      phase: 'resign',
      week: 0,
      teamIds: [l.userTeamId],
      playerId: p.id,
      kind: 'resign',
      text: '',
    } as League['transactions'][number]);
    const his = l.draftPicks.filter((d) => d.ownerId === 1 && d.season >= l.season).sort((x, y) => x.round - y.round);
    const mine = l.draftPicks
      .filter((d) => d.ownerId === l.userTeamId && d.season >= l.season)
      .sort((x, y) => x.round - y.round);
    const r = proposeTrade(l, {
      sides: [
        { teamId: l.userTeamId, players: [p.id], picks: [mine[0].id] },
        { teamId: 1, players: [], picks: [his.at(-1)!.id] },
      ],
    });
    expect(r.accepted).toBe(true);
    expect(kinds(p)).toEqual(['tradedSoon']);
  });

  it('a deal you promised and did not give is noted as broken', () => {
    const p = yourAgented()[5];
    const clock = moraleClock(l);
    p.morale!.talk = { club: l.userTeamId, promise: { kind: 'deal', made: clock - 1, due: clock } };
    playWeek(l);
    expect(kinds(p)).toEqual(['promiseBroken']);
  });

  it('an AI club breaking its own promise notes nothing', () => {
    const p = teamPlayers(l, 2).find((x) => x.agentId != null && x.morale)!;
    const clock = moraleClock(l);
    p.morale!.talk = { club: 2, promise: { kind: 'deal', made: clock - 1, due: clock } };
    playWeek(l);
    expect(kinds(p)).toEqual([]);
  });
});
