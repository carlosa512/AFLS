import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { contractDecision, openContracts } from './contractMail';
import { createLeague, rookieContract } from './generate';
import { advanceOffseason, beginOffseason } from './offseason';
import { expiringPlayers, tagBlocker } from './offseason/ai';
import { isExpired, totalGuaranteed } from './finance/contract';
import { answerThread, owesYou, threadAnswers } from './threadAnswers';
import { askOffer, demand, negotiationFor, wantsMarket } from './offseason/negotiation';
import { activeRoster, setTeam, teamPlayers } from './roster';
import { moraleContext, YEAR } from './morale';
import { threadStep } from './threadStep';
import { exerciseYours, tagYours } from './yourMoves';
import {
  askGuarantee,
  DIRECT,
  FIRE,
  openThread,
  ownNumber,
  sendOffer,
  startTalks,
  TAG_TALKS_UNTIL,
  THREADS,
  threadNow,
  threadOf,
} from './threads';
import { fireAgent } from './agents';
import { beat } from './stories';
import { Rng } from './rng';
import type { AgentStyle, League, Offer, Player } from './types';
import { playOutSeason } from '../testSeason';

let base = '';
beforeAll(async () => {
  const l = createLeague({ seed: 'threads' });
  await playOutSeason(l);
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

  it("a thread's turns are beats on his deal story when one is open, and open none", () => {
    const dealStories = (l: League, p: Player) =>
      [...(l.stories?.open ?? []), ...(l.stories?.closed ?? [])].filter(
        (s) => s.kind === 'deal' && s.playerId === p.id,
      );
    // His deal story open (his ask, a dispute, as before): the thread's turns are its last two beats.
    const l = fresh();
    const p = expiring(l);
    beat(l, { kind: 'deal', teamId: l.userTeamId, playerId: p.id }, 'asked', threadNow(l));
    startTalks(l, p.id);
    sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    expect(
      dealStories(l, p)
        .at(-1)!
        .beats.slice(-2)
        .map((b) => [b.kind, b.how]),
    ).toEqual([
      ['started', 'resign'],
      ['settled', 'signed'],
    ]);
    // None open: talks alone open no story (the head coach's stories keep their count).
    const m = fresh();
    const q = expiring(m);
    for (const s of dealStories(m, q)) m.stories!.open = m.stories!.open.filter((x) => x !== s);
    const before = dealStories(m, q).length;
    startTalks(m, q.id);
    sendOffer(m, q.id, askOffer(demand(m, q, m.userTeamId)));
    expect(dealStories(m, q)).toHaveLength(before);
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

describe('rookie threads', () => {
  let camp = '';
  beforeAll(() => {
    const l = fresh();
    while (l.phase !== 'preseason') advanceOffseason(l, { autoUser: true });
    camp = JSON.stringify(l);
  });
  const atCamp = (): League => JSON.parse(camp);
  const picks = (l: League) =>
    teamPlayers(l, l.userTeamId).filter((p) => p.draft?.season === l.season && p.draft.teamId === l.userTeamId);
  /** Your Day 2 pick with an agent of this style, and no rookie thread yet. */
  const dayTwo = (l: League, style: 'pushy' | 'steady'): Player => {
    const p = picks(l).find((x) => x.draft!.round >= 2 && x.draft!.round <= 3 && x.agentId != null)!;
    l.agents![p.agentId!].style = style;
    l.threads = (l.threads ?? []).filter((t) => t.playerId !== p.id);
    return p;
  };
  const toWeekOne = (l: League) => {
    while (l.phase !== 'regular') advanceOffseason(l, { autoUser: true });
  };

  it('the draft never waits: every pick signs at the scale at the pick', () => {
    const l = atCamp();
    const ps = picks(l);
    expect(ps.length).toBeGreaterThan(0);
    for (const p of ps) {
      expect(p.contract?.kind).toBe('rookie');
      expect(p.contract?.signedSeason).toBe(l.season);
    }
  });

  it("a first-rounder's thread is a formality: filed, closed, nothing asked", () => {
    const l = atCamp();
    const first = picks(l).find((p) => p.draft!.round === 1)!;
    const t = l.threads!.find((x) => x.playerId === first.id && x.kind === 'rookie')!;
    expect(t.entries[0].move).toBe('welcome');
    expect(t.end?.how).toBe('closed');
    expect(t.entries.some((e) => e.from === 'you')).toBe(false);
    expect(threadAnswers(l, t)).toEqual([]);
    expect(owesYou(l, t)).toBe(false);
  });

  it('yes guarantees his second year', () => {
    const l = atCamp();
    const p = dayTwo(l, 'steady');
    const t = askGuarantee(l, p);
    expect(threadAnswers(l, t)).toEqual(['guarantee', 'noGuarantee']);
    expect(owesYou(l, t)).toBe(true);
    const before = totalGuaranteed(p.contract!);
    const second = p.contract!.years[1].base;
    expect(answerThread(l, t.id, 'guarantee')).toBe(true);
    expect(totalGuaranteed(p.contract!)).toBe(before + second);
    expect(t.end?.how).toBe('signed');
    expect(p.morale?.dispute).toBeUndefined();
    expect(answerThread(l, t.id, 'noGuarantee')).toBe(false);

    // A pushy agent's client holds in while the ask waits; the yes ends it.
    const l2 = atCamp();
    const q = dayTwo(l2, 'pushy');
    const t2 = askGuarantee(l2, q);
    expect(q.morale?.dispute?.kind).toBe('holdIn');
    expect(answerThread(l2, t2.id, 'guarantee')).toBe(true);
    expect(q.morale?.dispute).toBeUndefined();
    expect(q.morale?.disputeEnd?.how).toBe('signed');
  });

  it("no dips his mood, and a pushy agent's client holds in through camp and is back for week 1", () => {
    const l = atCamp();
    const steady = dayTwo(l, 'steady');
    expect(answerThread(l, askGuarantee(l, steady).id, 'noGuarantee')).toBe(true);
    expect(steady.morale?.jolts?.some((j) => j.kind === 'refused' && j.size < 0)).toBe(true);
    expect(steady.morale?.dispute).toBeUndefined();

    const l2 = atCamp();
    const p = dayTwo(l2, 'pushy');
    const t = askGuarantee(l2, p);
    const before = totalGuaranteed(p.contract!);
    expect(answerThread(l2, t.id, 'noGuarantee')).toBe(true);
    expect(totalGuaranteed(p.contract!)).toBe(before);
    expect(t.end?.how).toBe('declined');
    expect(p.morale?.jolts?.some((j) => j.kind === 'refused')).toBe(true);
    expect(p.morale?.dispute?.kind).toBe('holdIn');
    toWeekOne(l2);
    const q = l2.players[p.id];
    expect(q.morale?.dispute).toBeUndefined();
    expect(q.morale?.disputeEnd?.how).toBe('week1');
  });

  it('an ask left unanswered counts as no once camp is over', () => {
    const l = atCamp();
    const p = dayTwo(l, 'steady');
    const t = askGuarantee(l, p);
    toWeekOne(l);
    const after = l.threads!.find((x) => x.id === t.id)!;
    expect(after.end?.how).toBe('declined');
    expect(after.entries.at(-1)?.from).toBe('agent');
    expect(l.players[p.id].morale?.jolts?.some((j) => j.kind === 'refused')).toBe(true);

    // A pushy agent's client left waiting sat out camp, as after a no.
    const l2 = atCamp();
    const q = dayTwo(l2, 'pushy');
    askGuarantee(l2, q);
    toWeekOne(l2);
    expect(l2.players[q.id].morale?.disputeEnd?.how).toBe('week1');
  });

  it('rookieContract guarantees year two only when asked', () => {
    const cap = 255_000;
    const plain = rookieContract(40, 2026, cap, 2);
    const extra = rookieContract(40, 2026, cap, 2, true);
    expect(extra.years[1].guaranteed).toBe(extra.years[1].base);
    expect({ ...extra, years: extra.years.map((y, i) => (i === 1 ? { ...y, guaranteed: 0 } : y)) }).toEqual(plain);
    expect(rookieContract(10, 2026, cap, 1, true)).toEqual(rookieContract(10, 2026, cap, 1));
  });
});

describe('the player goes around his agent', () => {
  const was = { ...DIRECT };
  const fire = { ...FIRE };
  afterEach(() => {
    Object.assign(DIRECT, was);
    Object.assign(FIRE, fire);
  });
  /** Your expiring player, loyal and in a good mood, two short offers into talks with his agent. */
  const stuck = (l: League, p: Player, style: AgentStyle = 'pushy') => {
    p.personality.loyalty = 0.8;
    p.personality.greed = 0.7;
    p.morale = { ...(p.morale ?? { level: 0 }), level: 3, jolts: [] };
    if (p.agentId != null) l.agents![p.agentId].style = style;
    negotiationFor(l, p, l.userTeamId).patience = 10;
    const t = startTalks(l, p.id);
    expect(sendOffer(l, p.id, short(l, p)).ok).toBe(true);
    expect(sendOffer(l, p.id, short(l, p)).ok).toBe(true);
    expect(t.end).toBeUndefined();
    return t;
  };
  const nextStep = (l: League) => {
    l.moraleAt = (l.moraleAt ?? 0) + 1;
    threadStep(l, moraleContext(l), l.moraleAt, 0, false);
  };
  const twoExpiring = (l: League) =>
    expiringPlayers(l, l.userTeamId)
      .filter((p) => p.agentId != null && !wantsMarket(l, p))
      .slice(0, 2);
  const directOf = (l: League, p: Player) => l.threads!.find((x) => x.playerId === p.id && x.kind === 'direct');

  it("writes at most one direct email a season, with his own number under his agent's ask", () => {
    const l = fresh();
    DIRECT.chance = 1;
    const [a, b] = twoExpiring(l);
    stuck(l, a);
    stuck(l, b);
    nextStep(l);
    const direct = l.threads!.filter((t) => t.kind === 'direct');
    expect(direct).toHaveLength(1);
    expect(l.directSeason).toBe(l.season);
    const p = l.players[direct[0].playerId];
    expect(direct[0].by).toBe('player');
    expect(direct[0].agentId).toBe(p.agentId);
    expect(direct[0].entries[0]).toMatchObject({ from: 'player', move: 'direct' });
    expect(direct[0].entries[0].offer).toEqual(ownNumber(l, p));
    expect(ownNumber(l, p).apy).toBeLessThan(askOffer(demand(l, p, l.userTeamId)).apy);
    expect(threadAnswers(l, direct[0])).toEqual(['takeHis', 'stayAgent']);
    expect(owesYou(l, direct[0])).toBe(true);
    // The other stuck thread, a step on: still none.
    const other = direct[0].playerId === a.id ? b : a;
    sendOffer(l, other.id, short(l, other));
    nextStep(l);
    expect(l.threads!.filter((t) => t.kind === 'direct')).toHaveLength(1);
  });

  it('taking his number signs him and cools his agent; he may let the agent go', () => {
    const l = fresh();
    DIRECT.chance = 1;
    FIRE.pushy = 1;
    const [p] = twoExpiring(l);
    const old = p.agentId!;
    const t = stuck(l, p);
    nextStep(l);
    const d = directOf(l, p)!;
    expect(answerThread(l, d.id, 'takeHis')).toBe(true);
    expect(isExpired(p.contract!, l.season)).toBe(false);
    expect(p.contract!.apy).toBe(d.entries[0].offer!.apy);
    expect(l.agents![old].withYou?.at(-1)?.kind).toBe('wentAround');
    expect(d.end?.how).toBe('signed');
    expect(t.end).toBeDefined();
    expect(threadOf(l, p.id)).toBeUndefined();
    expect(p.agentId).not.toBe(old);
    expect(d.entries.at(-1)).toMatchObject({ from: 'player', move: 'fired' });
    expect(d.agentId).toBe(old);
    expect(answerThread(l, d.id, 'stayAgent')).toBe(false);
  });

  it('staying with his agent dips his mood and the talks go on', () => {
    const l = fresh();
    DIRECT.chance = 1;
    const [p] = twoExpiring(l);
    const t = stuck(l, p);
    nextStep(l);
    const d = directOf(l, p)!;
    expect(answerThread(l, d.id, 'stayAgent')).toBe(true);
    expect(p.morale?.jolts?.some((j) => j.kind === 'passedOver' && j.size < 0)).toBe(true);
    expect(d.end).toBeDefined();
    expect(threadOf(l, p.id)).toBe(t);
  });

  it("a fired agent's open thread keeps him; the next thread has the new one", () => {
    const l = fresh();
    const [p] = twoExpiring(l);
    const old = p.agentId!;
    const t = startTalks(l, p.id);
    fireAgent(l, p, new Rng('fire-test'));
    expect(p.agentId).not.toBe(old);
    expect(t.agentId).toBe(old);
    t.end = { how: 'closed', at: 0 };
    expect(openThread(l, p, 'extension', 'agent').agentId).toBe(p.agentId);
  });

  it('a player who represents himself never goes direct, nor one not loyal enough', () => {
    const l = fresh();
    DIRECT.chance = 1;
    const [a, b] = twoExpiring(l);
    a.agentId = null;
    stuck(l, a);
    stuck(l, b);
    b.personality.loyalty = DIRECT.loyalty - 0.1;
    nextStep(l);
    expect(l.threads!.filter((t) => t.kind === 'direct')).toHaveLength(0);
  });

  it('a direct email left unanswered closes as staying with his agent', () => {
    const l = fresh();
    DIRECT.chance = 1;
    const [p] = twoExpiring(l);
    stuck(l, p);
    nextStep(l);
    const d = directOf(l, p)!;
    for (let i = 0; i < THREADS.unanswered; i++) nextStep(l);
    expect(d.end).toBeDefined();
    expect(owesYou(l, d)).toBe(false);
    expect(p.morale?.jolts?.some((j) => j.kind === 'passedOver')).toBe(true);
  });

  it('signing him through his agent closes his direct email, so he never signs twice', () => {
    const l = fresh();
    DIRECT.chance = 1;
    const [p] = twoExpiring(l);
    const t = stuck(l, p);
    nextStep(l);
    const d = directOf(l, p)!;
    expect(sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId))).ok).toBe(true);
    expect(t.end?.how).toBe('signed');
    const apy = p.contract!.apy;
    expect(d.end).toBeDefined();
    expect(owesYou(l, d)).toBe(false);
    expect(answerThread(l, d.id, 'takeHis')).toBe(false);
    expect(p.contract!.apy).toBe(apy);
  });
});

describe('a thread at its limits', () => {
  /** Your player on a veteran deal with years left, his agent's thread open with `n` messages, the last his agent's. */
  const withThread = (l: League, n: number) => {
    const p = activeRoster(l, l.userTeamId).find(
      (x) => x.agentId != null && x.contract?.kind === 'veteran' && !isExpired(x.contract, l.season),
    )!;
    l.moraleAt = l.season * YEAR + 1;
    const t = openThread(l, p, 'extension', 'agent');
    for (let i = 0; i < n; i++) t.entries.push({ from: 'agent', move: 'open', text: `Line ${i}.`, at: l.moraleAt });
    negotiationFor(l, p, l.userTeamId).patience = 10;
    return { p, t };
  };
  const holdOut = (l: League, p: Player, at: number) => {
    p.morale = { level: -5, jolts: [], dispute: { kind: 'holdOut', cause: 'deal', since: at, club: l.userTeamId } };
  };
  const stepAt = (l: League, at: number) => {
    l.moraleAt = at;
    threadStep(l, moraleContext(l), at, 1, false);
  };

  it('your offer and his answer always fit: no offer once there is no room for both', () => {
    const l = fresh();
    const { p, t } = withThread(l, THREADS.maxEntries - 2);
    expect(threadAnswers(l, t)).toContain('offer');
    expect(sendOffer(l, p.id, short(l, p)).ok).toBe(true);
    expect(t.entries).toHaveLength(THREADS.maxEntries);
    expect(t.entries.at(-2)!.from).toBe('you');
    expect(t.entries.at(-1)!.from).toBe('agent');
    expect(threadAnswers(l, t)).not.toContain('offer');
    const { t: u } = withThread(fresh(), THREADS.maxEntries - 1);
    expect(threadAnswers(fresh(), u)).toEqual([]);
  });

  it('a holdout told in an older thread stays told: one thread, one holdout line, open while it lasts', () => {
    const l = fresh();
    const { p } = withThread(l, 1);
    const at = l.season * YEAR + 2;
    holdOut(l, p, at);
    for (const s of [at, at + 1, at + 2]) stepAt(l, s);
    const mine = l.threads!.filter((x) => x.playerId === p.id);
    expect(mine.flatMap((x) => x.entries).filter((e) => e.move === 'holdout')).toHaveLength(1);
    const open = mine.filter((x) => !x.end);
    expect(open).toHaveLength(1);
    expect(open[0].kind).toBe('holdout');
  });

  it('a holdout over a full thread is told in a new one, with its answers', () => {
    const l = fresh();
    const { p, t } = withThread(l, THREADS.maxEntries - 1);
    const at = l.season * YEAR + 2;
    holdOut(l, p, at);
    stepAt(l, at);
    const h = threadOf(l, p.id)!;
    expect(h).not.toBe(t);
    expect(t.end).toBeDefined();
    expect(h.entries.map((e) => e.move)).toEqual(['holdout']);
    expect(threadAnswers(l, h)).toContain('firm');
  });
});
