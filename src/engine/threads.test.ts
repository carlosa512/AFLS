import { beforeAll, describe, expect, it } from 'vitest';
import { contractDecision, openContracts } from './contractMail';
import { createLeague } from './generate';
import { simToEndOfSeason } from './league';
import { beginOffseason } from './offseason';
import { expiringPlayers, tagBlocker } from './offseason/ai';
import { isExpired } from './finance/contract';
import { answerThread, owesYou, threadAnswers } from './threadAnswers';
import { askOffer, demand, negotiationFor, wantsMarket } from './offseason/negotiation';
import { activeRoster, setTeam } from './roster';
import { moraleContext, YEAR } from './morale';
import { threadStep } from './threadStep';
import { exerciseYours, tagYours } from './yourMoves';
import { sendOffer, startTalks, TAG_TALKS_UNTIL, THREADS, threadOf } from './threads';
import type { League, Offer, Player } from './types';

let base = '';
beforeAll(() => {
  const l = createLeague({ seed: 'threads' });
  simToEndOfSeason(l);
  beginOffseason(l);
  base = JSON.stringify(l);
});
const fresh = (): League => JSON.parse(base);

/** Your expiring player with an agent, who isn't off to test the market. */
const expiring = (l: League): Player =>
  expiringPlayers(l, l.userTeamId)
    .filter((p) => p.agentId != null && !wantsMarket(l, p))
    .sort((a, b) => demand(l, b, l.userTeamId).askApy - demand(l, a, l.userTeamId).askApy)[0];

/** An offer just under his walk-away: short, never an insult. */
const short = (l: League, p: Player): Offer => {
  const d = demand(l, p, l.userTeamId);
  return { ...askOffer(d), apy: Math.round(Math.max(d.market * 0.8, d.walkAway * 0.85)) };
};
const insult = (l: League, p: Player): Offer => {
  const d = demand(l, p, l.userTeamId);
  return { ...askOffer(d), apy: Math.round(d.market * 0.5) };
};

describe('contract threads', () => {
  it('an accepted offer signs him and closes the thread', () => {
    const l = fresh();
    const p = expiring(l);
    const t = startTalks(l, p.id);
    expect(t.kind).toBe('resign');
    expect(t.by).toBe('you');
    const r = sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    expect(r.ok).toBe(true);
    expect(r.reason).toBe('signed');
    expect(t.end?.how).toBe('signed');
    expect(t.entries.map((e) => e.from)).toEqual(['you', 'agent', 'player']);
    expect(threadOf(l, p.id)).toBeUndefined();
    const a = l.agents![p.agentId!];
    expect(a.withYou?.at(-1)?.kind).toMatch(/paidUp|fair/);
  });

  it('never holds more than 8 entries or 3 offers', () => {
    const l = fresh();
    const p = expiring(l);
    const t = startTalks(l, p.id);
    l.phase = 'preseason'; // talks outside the window shelve at the third offer
    negotiationFor(l, p, l.userTeamId).patience = 10;
    for (let i = 0; i < THREADS.maxOffers; i++) expect(sendOffer(l, p.id, short(l, p)).ok).toBe(true);
    expect(t.offers).toBe(3);
    expect(t.entries.length).toBeLessThanOrEqual(THREADS.maxEntries);
    expect(t.end?.how).toBe('shelved');
    const before = t.entries.length;
    expect(sendOffer(l, p.id, short(l, p)).ok).toBe(false);
    expect(t.entries.length).toBe(before);
  });

  it('an offer the rules refuse posts nothing and spends no patience', () => {
    const l = fresh();
    const p = expiring(l);
    const t = startTalks(l, p.id);
    const n = negotiationFor(l, p, l.userTeamId);
    const patience = n.patience;
    const huge = { ...askOffer(demand(l, p, l.userTeamId)), apy: l.caps[l.season] * 2, years: 1 };
    const r = sendOffer(l, p.id, huge);
    expect(r).toMatchObject({ ok: false, reason: 'problem' });
    expect(r.message).toBeTruthy();
    expect(t.entries).toEqual([]);
    expect(t.offers).toBe(0);
    expect(n.patience).toBe(patience);
  });

  it('answers on an ended thread are refused', () => {
    const l = fresh();
    const p = expiring(l);
    const t = startTalks(l, p.id);
    sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    const entries = JSON.stringify(t.entries);
    expect(sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId))).ok).toBe(false);
    expect(JSON.stringify(t.entries)).toBe(entries);
  });

  it('a third short offer in the re-sign window counts as talks broken off', () => {
    const l = fresh();
    const p = expiring(l);
    const t = startTalks(l, p.id);
    negotiationFor(l, p, l.userTeamId).patience = 10;
    for (let i = 0; i < 3; i++) sendOffer(l, p.id, short(l, p));
    expect(t.end?.how).toBe('broken');
    expect(contractDecision(l, p.id)).toBe('broken');
    expect(openContracts(l).map((x) => x.id)).not.toContain(p.id);
    expect(l.agents![p.agentId!].withYou?.some((m) => m.kind === 'brokeOff')).toBe(true);
  });

  it('a lowball is remembered once a thread', () => {
    const l = fresh();
    const p = expiring(l);
    startTalks(l, p.id);
    negotiationFor(l, p, l.userTeamId).patience = 10;
    sendOffer(l, p.id, insult(l, p));
    sendOffer(l, p.id, insult(l, p));
    expect(l.agents![p.agentId!].withYou?.filter((m) => m.kind === 'lowball')).toHaveLength(1);
  });

  it('a player traded mid-thread cannot be offered', () => {
    const l = fresh();
    const p = expiring(l);
    const t = startTalks(l, p.id);
    setTeam(l, p, (l.userTeamId + 1) % 32);
    const r = sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    expect(r.ok).toBe(false);
    expect(t.entries).toEqual([]);
  });

  it('a player who represents himself writes every message', () => {
    const l = fresh();
    const p = expiring(l);
    p.agentId = null;
    const t = startTalks(l, p.id);
    expect(t.agentId).toBeNull();
    sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    expect(t.entries.map((e) => e.from)).toEqual(['you', 'agent']);
  });

  it("a tag files his agent's reaction and keeps talks open for a long deal until camp", () => {
    const l = fresh();
    const p = expiringPlayers(l, l.userTeamId).find((x) => x.agentId != null && tagBlocker(l, x) === null)!;
    tagYours(l, p);
    const t = threadOf(l, p.id)!;
    expect(t.kind).toBe('tag');
    expect(t.entries.at(-1)).toMatchObject({ from: 'agent', move: 'tag' });
    expect(t.entries.at(-1)!.text.length).toBeGreaterThan(10);
    // Left unanswered through free agency and the draft, the talk stays open (no "no answer" shelving).
    const step = (at: number) => {
      l.moraleAt = l.season * YEAR + at;
      threadStep(l, moraleContext(l), l.moraleAt, at, false);
    };
    for (let at = 1; at < TAG_TALKS_UNTIL; at++) step(at);
    expect(t.end).toBeUndefined();
    step(TAG_TALKS_UNTIL);
    expect(t.end?.how).toBe('shelved');
    expect(t.entries.at(-1)).toMatchObject({ from: 'agent', move: 'shelved' });
    expect(p.contract!.kind).toBe('tag');
  });

  it('a long deal signed in the tag thread replaces the tag', () => {
    const l = fresh();
    const p = expiringPlayers(l, l.userTeamId).find((x) => x.agentId != null && tagBlocker(l, x) === null)!;
    tagYours(l, p);
    const offer = { ...askOffer(demand(l, p, l.userTeamId)), years: 4 };
    const r = sendOffer(l, p.id, offer);
    expect(r.reason).toBe('signed');
    expect(p.contract!.kind).not.toBe('tag');
    expect(threadOf(l, p.id)).toBeUndefined();
  });

  it('an option files one message from his agent that needs nothing', () => {
    for (const exercise of [true, false]) {
      const l = fresh();
      const p = activeRoster(l, l.userTeamId).find((x) => x.agentId != null && x.contract)!;
      p.contract!.fifthYearOption = 'eligible';
      exerciseYours(l, p, exercise);
      const t = l.threads!.find((x) => x.playerId === p.id)!;
      expect(t.kind).toBe('option');
      expect(t.entries).toHaveLength(1);
      expect(t.entries[0]).toMatchObject({ from: 'agent', move: 'option' });
      expect(t.end?.how).toBe('closed');
      expect(p.contract!.fifthYearOption).toBe(exercise ? 'exercised' : 'declined');
    }
  });

  it('a holdout over his deal is answered from his thread: talks, a promise, holding firm or shopping him', () => {
    const holdout = () => {
      const l = fresh();
      const p = activeRoster(l, l.userTeamId).find(
        (x) => x.agentId != null && x.contract?.kind === 'veteran' && !isExpired(x.contract, l.season),
      )!;
      const at = l.season * YEAR + 1;
      l.moraleAt = at;
      p.morale = { level: -5, jolts: [], dispute: { kind: 'holdOut', cause: 'deal', since: at, club: l.userTeamId } };
      threadStep(l, moraleContext(l), at, 1, false);
      const t = threadOf(l, p.id)!;
      return { l, p, t };
    };
    const a = holdout();
    expect(a.t.kind).toBe('holdout');
    expect(threadAnswers(a.l, a.t)).toEqual(['offer', 'promise', 'firm', 'shop']);
    expect(answerThread(a.l, a.t.id, 'firm')).toBe(true);
    expect(a.p.morale!.dispute!.answered?.choice).toBe('firm');
    expect(a.t.entries.at(-1)!.from).toBe('agent');
    // Answered: the dispute takes no second answer, but talks stay open.
    expect(threadAnswers(a.l, a.t)).toEqual(['offer']);
    expect(owesYou(a.l, a.t)).toBe(false);

    const b = holdout();
    expect(answerThread(b.l, b.t.id, 'shop')).toBe(true);
    expect(b.p.morale!.dispute!.answered?.choice).toBe('shop');
    expect(b.l.market!.status[b.p.id]).toBe('listed');

    const c = holdout();
    expect(answerThread(c.l, c.t.id, 'promise')).toBe(true);
    expect(c.p.morale!.dispute).toBeUndefined();
    expect(c.t.end).toBeDefined();

    const d = holdout();
    sendOffer(d.l, d.p.id, short(d.l, d.p));
    expect(d.p.morale!.dispute?.answered?.choice ?? d.p.morale!.disputeEnd?.how).toMatch(/negotiate|signed/);
  });
});
