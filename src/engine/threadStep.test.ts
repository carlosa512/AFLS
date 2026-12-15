import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { playWeek } from './league';
import { moraleClock, moraleContext } from './morale';
import { resignCall } from './offseason/ai';
import { activeRoster, setTeam, teamPlayers } from './roster';
import { storylineCandidates } from './snnWeek';
import { agentOpen, RAISE, THREAD_STEP, threadStep } from './threadStep';
import { openThread, threadOf, THREADS } from './threads';
import { owesYou } from './threadAnswers';
import { answerTalk } from './playerTalks';
import type { AgentStyle, League, Player, ThreadMove } from './types';

let base = '';
beforeAll(() => {
  base = JSON.stringify(createLeague({ seed: 'thread-step' }));
});
const fresh = (): League => JSON.parse(base);
const saved = JSON.parse(JSON.stringify(RAISE));
afterEach(() => {
  Object.assign(RAISE, JSON.parse(JSON.stringify(saved)));
  THREAD_STEP.on = true;
});

/** One step of the thread clock at the league's moment. */
const step = (l: League, newYear = false) => {
  l.moraleAt = moraleClock(l);
  threadStep(l, moraleContext(l), l.moraleAt, l.week, newYear);
};
const raiseAll = (rate = 1) => {
  for (const s of Object.keys(RAISE) as (AgentStyle | 'self')[]) RAISE[s] = { camp: rate, season: rate };
};
/** Your players an agent could write about now: last year of the deal, the staff would keep them. */
const finalYear = (l: League, n: number): Player[] => {
  const ps = activeRoster(l, l.userTeamId).filter((p) => p.position !== 'K' && p.position !== 'P');
  for (const p of ps.slice(0, n)) p.contract!.years = p.contract!.years.filter((y) => y.season <= l.season);
  return ps.slice(0, n);
};

describe('the thread step', () => {
  it('a deal ask becomes his thread', () => {
    const l = fresh();
    const p = activeRoster(l, l.userTeamId)[0];
    p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
    step(l);
    const t = threadOf(l, p.id)!;
    expect(t).toBeDefined();
    expect(t.by).toBe('player');
    expect(t.entries).toHaveLength(1);
    expect(t.entries[0]).toMatchObject({ from: 'player', move: 'ask' });
    step(l);
    expect(l.threads!.filter((x) => x.playerId === p.id)).toHaveLength(1);
  });

  it('his ask answered some other way (a meeting, a dispute) closes his thread: nothing waits on you', () => {
    const l = fresh();
    const p = activeRoster(l, l.userTeamId)[0];
    p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
    step(l);
    const t = threadOf(l, p.id)!;
    expect(owesYou(l, t)).toBe(true);
    answerTalk(l, p.id, 'reassure');
    step(l);
    expect(t.end?.how).toBe('closed');
    expect(owesYou(l, t)).toBe(false);
  });

  it('an ask after you put his talks off this season is answered as you did, with no new thread', () => {
    const l = fresh();
    const [a, b] = activeRoster(l, l.userTeamId);
    for (const [p, move, reply] of [
      [a, 'later', 'reassure'],
      [b, 'notNow', 'firm'],
    ] as const) {
      const t = openThread(l, p, 'extension', 'agent');
      t.entries.push({ at: moraleClock(l), from: 'you', move, text: '' });
      t.end = { how: move === 'later' ? 'shelved' : 'declined', at: moraleClock(l) };
      p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
      step(l);
      expect(l.threads!.filter((x) => x.playerId === p.id)).toHaveLength(1);
      expect(p.morale.talk!.ask).toBeUndefined();
      expect(p.morale.talk!.answered).toMatchObject({ reply, cause: 'deal' });
    }
  });

  it('one ask opens one thread: an ask still standing after its thread ended opens no other', () => {
    const l = fresh();
    const p = activeRoster(l, l.userTeamId)[0];
    p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
    step(l);
    threadOf(l, p.id)!.end = { how: 'signed', at: moraleClock(l) };
    l.week++;
    step(l);
    expect(l.threads!.filter((x) => x.playerId === p.id)).toHaveLength(1);
    // A new ask, after the first one's thread, is a new talk.
    p.morale.talk!.ask = { cause: 'deal', at: moraleClock(l) + 1 };
    l.week++;
    step(l);
    expect(l.threads!.filter((x) => x.playerId === p.id)).toHaveLength(2);
  });

  it('never more than three agent-started threads open', () => {
    const l = fresh();
    l.phase = 'preseason';
    raiseAll();
    finalYear(l, 20);
    step(l);
    expect(agentOpen(l)).toBe(THREADS.maxAgentOpen);
    l.phase = 'regular';
    for (let w = 1; w <= 6; w++) {
      l.week = w;
      step(l);
      expect(agentOpen(l)).toBeLessThanOrEqual(THREADS.maxAgentOpen);
    }
  });

  /** Your player with an agent of this style, in a thread whose last agent message was this move, at week 5. */
  const sour = (style: AgentStyle, move: ThreadMove) => {
    const l = fresh();
    l.week = 5;
    const p = activeRoster(l, l.userTeamId).find((x) => x.agentId != null)!;
    l.agents![p.agentId!].style = style;
    l.moraleAt = moraleClock(l);
    const t = openThread(l, p, 'extension', 'agent');
    t.entries.push({ at: l.moraleAt, from: 'agent', move: 'open', text: 'We want a deal.' });
    if (move === 'deadline') t.deadline = l.moraleAt + 1;
    else {
      t.entries.push({ at: l.moraleAt, from: 'you', move: 'offer', text: 'An offer.' });
      t.entries.push({ at: l.moraleAt, from: 'agent', move, text: 'That is an insult.' });
    }
    return { l, p, t };
  };
  const leakBeats = (l: League, p: Player) =>
    [...(l.stories?.open ?? []), ...(l.stories?.closed ?? [])]
      .filter((s) => s.playerId === p.id)
      .flatMap((s) => s.beats)
      .filter((b) => b.kind === 'leaked');

  it('a pushy agent goes public once after a passed deadline, and SNN can carry it', () => {
    const { l, p, t } = sour('pushy', 'deadline');
    l.week = 6;
    step(l);
    expect(t.end?.how).toBe('shelved');
    expect(t.entries.filter((e) => e.move === 'leak')).toHaveLength(1);
    expect(leakBeats(l, p)).toEqual([expect.objectContaining({ how: 'agent', pub: true })]);
    const told = storylineCandidates(l, l.week, new Set());
    expect(told.some((c) => c.storyline?.beat === 'leaked' && c.storyline.how === 'agent')).toBe(true);
    l.week = 7;
    step(l);
    expect(t.entries.filter((e) => e.move === 'leak')).toHaveLength(1);
    expect(leakBeats(l, p)).toHaveLength(1);
  });

  it('a pushy agent goes public after an insult; a steady one never does', () => {
    const a = sour('pushy', 'insult');
    a.l.week = 6;
    step(a.l);
    expect(a.t.entries.filter((e) => e.move === 'leak')).toHaveLength(1);
    expect(leakBeats(a.l, a.p)).toHaveLength(1);
    for (const move of ['insult', 'deadline'] as const) {
      const b = sour('steady', move);
      b.l.week = 6;
      step(b.l);
      expect(b.t.entries.filter((e) => e.move === 'leak')).toHaveLength(0);
      expect(leakBeats(b.l, b.p)).toHaveLength(0);
    }
  });

  it('a pushy agent’s deadline shelves the thread', () => {
    const l = fresh();
    l.phase = 'preseason';
    raiseAll();
    const [p] = finalYear(l, 20).filter((x) => x.agentId != null && resignCall(l, l.userTeamId, x).call !== 'walk');
    for (const a of Object.values(l.agents!)) a.style = 'friendly';
    l.agents![p.agentId!].style = 'pushy';
    RAISE.friendly = { camp: 0, season: 0 };
    step(l);
    const t = threadOf(l, p.id)!;
    expect(t.deadline).toBeDefined();
    expect(t.entries[0].text).toMatch(/opener/);
    l.phase = 'regular';
    l.week = 1;
    l.moraleAt = moraleClock(l, true);
    threadStep(l, moraleContext(l), l.moraleAt, 1, false);
    expect(t.end?.how).toBe('shelved');
    // He goes public after it (a pushy agent).
    expect(t.entries.slice(-2).map((e) => e.move)).toEqual(['deadlinePassed', 'leak']);
  });

  it('an unanswered agent thread shelves after three steps; an ignored ask closes with his words', () => {
    const l = fresh();
    raiseAll();
    for (const a of Object.values(l.agents!)) a.style = 'steady';
    l.week = 5;
    finalYear(l, 20);
    step(l);
    const t = l.threads!.find((x) => x.by === 'agent')!;
    expect(t).toBeDefined();
    raiseAll(0);
    for (let i = 1; i < THREADS.unanswered; i++) {
      l.week++;
      step(l);
      expect(t.end).toBeUndefined();
    }
    l.week++;
    step(l);
    expect(t.end?.how).toBe('shelved');
    expect(t.entries.at(-1)!.move).toBe('noAnswer');

    const m = fresh();
    const p = activeRoster(m, m.userTeamId)[1];
    p.morale = { level: -4, talk: { club: m.userTeamId, ask: { cause: 'deal', at: moraleClock(m) } } };
    step(m);
    const own = threadOf(m, p.id)!;
    // The talk step ignores it on its own clock; the thread follows.
    delete p.morale.talk!.ask;
    p.morale.talk!.answered = { reply: 'ignored', at: moraleClock(m) + 3, ask: moraleClock(m), cause: 'deal' };
    m.week += 3;
    step(m);
    expect(own.end?.how).toBe('closed');
    expect(own.entries.at(-1)).toMatchObject({ from: 'player', move: 'declined' });
  });

  it('a traded player’s thread ends at the next step and needs nothing', () => {
    const l = fresh();
    const p = activeRoster(l, l.userTeamId)[0];
    p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
    step(l);
    const t = threadOf(l, p.id)!;
    setTeam(l, p, (l.userTeamId + 1) % 32);
    step(l);
    expect(t.end?.how).toBe('closed');
    expect(t.entries).toHaveLength(1);
  });

  it('the new league year ends every open thread', () => {
    const l = fresh();
    const ps = activeRoster(l, l.userTeamId).slice(0, 3);
    for (const p of ps)
      p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
    step(l);
    for (const p of ps) delete p.morale!.talk;
    expect(l.threads!.filter((t) => !t.end)).toHaveLength(3);
    step(l, true);
    expect(l.threads!.filter((t) => !t.end)).toHaveLength(0);
    // Two league years on, they are gone.
    l.season += THREADS.keepYears;
    step(l, true);
    expect(l.threads).toHaveLength(0);
  });

  it('no thread for a player the staff would let walk', () => {
    const l = fresh();
    l.phase = 'preseason';
    raiseAll();
    const ps = finalYear(l, 40);
    step(l);
    for (const t of l.threads ?? []) expect(resignCall(l, l.userTeamId, l.players[t.playerId]).call).not.toBe('walk');
    expect(l.threads?.length ?? 0).toBeGreaterThan(0);
    const walking = ps.filter((p) => resignCall(l, l.userTeamId, p).call === 'walk');
    expect(walking.length).toBeGreaterThan(0);
    for (const p of walking) expect(threadOf(l, p.id)).toBeUndefined();
  });

  it('AI-only play is untouched', () => {
    const a = fresh();
    const b = fresh();
    raiseAll(0.5);
    finalYear(a, 20);
    finalYear(b, 20);
    for (let w = 0; w < 4; w++) playWeek(a);
    THREAD_STEP.on = false;
    for (let w = 0; w < 4; w++) playWeek(b);
    expect((a.threads ?? []).length).toBeGreaterThan(0);
    expect(b.threads ?? []).toHaveLength(0);
    const games = (l: League) => JSON.stringify(l.games.map((g) => g.result ?? null));
    expect(games(a)).toBe(games(b));
    for (const t of Object.values(a.teams))
      for (const p of teamPlayers(a, t.id)) expect(p.ratings).toEqual(b.players[p.id].ratings);
  });
});
