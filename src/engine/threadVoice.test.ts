import { beforeEach, describe, expect, it } from 'vitest';
import { noteAgent } from './agentMemory';
import { createLeague } from './generate';
import { letterBreaks } from './letterRules';
import { teamPlayers } from './roster';
import {
  agentLine,
  COMMON_MOVES,
  headlineStat,
  linesFor,
  PLAYER_MOVES,
  playerLine,
  ridesAlong,
  threadFacts,
  voiceOf,
  type ThreadFacts,
} from './threadVoice';
import type { AgentStyle, ContractThread, League, OfferReason, Player, ThreadMove } from './types';

let l: League;
const yours = () => teamPlayers(l, l.userTeamId).filter((p) => p.agentId != null && p.position !== 'K');
let n = 0;
const thread = (p: Player, agentId = p.agentId ?? null): ContractThread => ({
  id: `ct:${l.season}:${p.id}:${n++}`,
  playerId: p.id,
  agentId,
  kind: 'extension',
  by: 'agent',
  opened: 0,
  offers: 0,
  entries: [],
});
const stage = (p: Player, agentId = p.agentId ?? null) => {
  const t = thread(p, agentId);
  (l.threads ??= []).push(t);
  return t;
};

beforeEach(() => {
  l = createLeague({ seed: 'thread-voice' });
  n = 0;
});

describe('thread voice', () => {
  it('has three lines a style for every common move', () => {
    for (const style of ['pushy', 'steady', 'friendly', 'self'] as const)
      for (const move of COMMON_MOVES)
        expect(linesFor(style, move).length, `${style} ${move}`).toBeGreaterThanOrEqual(3);
    for (const voice of ['proud', 'loyal', 'plain'] as const)
      for (const move of PLAYER_MOVES)
        expect(linesFor(voice, move).length, `${voice} ${move}`).toBeGreaterThanOrEqual(3);
  });

  it('never says a stat he does not have', () => {
    const p = yours().find((x) => x.position === 'EDGE' || x.position === 'DT')!;
    p.stats[l.season] = { sacks: 2, tackles: 20 };
    l.phase = 'regular';
    expect(headlineStat(l, p)).toBeUndefined();
    for (const style of ['pushy', 'steady', 'friendly'] as const) {
      l.agents![p.agentId!].style = style;
      const t = stage(p);
      const f = threadFacts(l, t);
      const text = agentLine(l, t, 'open', f);
      const allowed = new Set([...`${f.ask.apy}`.matchAll(/\d/g)].map((m) => m[0]));
      const money = `$${(f.ask.apy / 1000).toFixed(1)}M`;
      const rest = text.replace(money, '').replace(/\d+%/, '');
      expect(rest, text).not.toMatch(/\d/);
      expect(allowed.size).toBeGreaterThan(0);
    }
    p.stats[l.season] = { sacks: 11 };
    expect(headlineStat(l, p)).toEqual({ n: 11, what: 'sacks' });
  });

  it('a sour agent recalls the moment, a neutral one does not', () => {
    const [p, other] = yours();
    l.agents![p.agentId!].withYou = [];
    other.agentId = p.agentId;
    const neutral = threadFacts(l, stage(p));
    expect(neutral.memory).toBeUndefined();
    for (let i = 0; i < 3; i++) noteAgent(l, other, 'cutSoon');
    const t = stage(p);
    const f = threadFacts(l, t);
    expect(f.memory).toEqual({ kind: 'cutSoon', other: `${other.firstName} ${other.lastName}` });
    expect(agentLine(l, t, 'open', f)).toContain(`${other.firstName} ${other.lastName}`);
  });

  it('never repeats a sentence for one agent in a league year', () => {
    const [first, ...rest] = yours();
    const agentId = first.agentId!;
    const texts: string[] = [];
    for (const p of [first, ...rest].slice(0, 10)) {
      p.agentId = agentId;
      const t = stage(p);
      const text = agentLine(l, t, 'open', threadFacts(l, t));
      t.entries.push({ at: 0, from: 'agent', move: 'open', text });
      texts.push(
        text
          .replace(new RegExp(`${p.firstName}|${p.lastName}`, 'g'), 'NAME')
          .replace(/\$[\d.]+M/g, '$')
          .replace(/\d+%/g, '%')
          .replace(/\b(one|two|three|four|five|six|seven) years?\b/g, 'Y'),
      );
    }
    const shapes = new Set(texts);
    expect(shapes.size).toBeGreaterThanOrEqual(5);
    // Every shape is used once before any comes back.
    expect(new Set(texts.slice(0, shapes.size)).size).toBe(shapes.size);
  });

  /** The facts a move's lines read beyond the talk's own: a holdout's kind and your reply, how it ended, an option. */
  const variants = (move: string): Partial<ThreadFacts>[] =>
    move === 'holdout'
      ? [
          { dispute: { kind: 'holdOut' } },
          { dispute: { kind: 'holdIn' } },
          { dispute: { kind: 'holdOut', reply: 'firm' } },
          { dispute: { kind: 'holdIn', reply: 'shop' } },
        ]
      : move === 'closing'
        ? (['signed', 'promise', 'gaveIn', 'week1', 'newYear'] as const).map((how) => ({
            dispute: { kind: 'holdOut' as const, how },
          }))
        : move === 'option'
          ? [{ exercised: true }, { exercised: false }]
          : move === 'guarantee'
            ? [
                {},
                { held: true },
                { granted: true },
                { granted: false },
                { granted: false, held: true },
                { granted: false, ignored: true },
                { granted: false, ignored: true, held: true },
              ]
            : [{}];

  it('names no style, standing or screen, and keeps the house rules', () => {
    const reasons: OfferReason[] = ['close', 'apart', 'short', 'years'];
    const moves = [...COMMON_MOVES.filter((m) => !reasons.includes(m as OfferReason)), 'counter'] as ThreadMove[];
    for (const p of yours().slice(0, 6))
      for (const style of ['pushy', 'steady', 'friendly', 'self'] as (AgentStyle | 'self')[]) {
        const t = thread(p, style === 'self' ? null : p.agentId!);
        if (style !== 'self') l.agents![p.agentId!].style = style;
        for (const reason of reasons)
          for (const deadlineWeek of [1, 6])
            for (const move of moves)
              for (const more of variants(move)) {
                const f: ThreadFacts = {
                  ...threadFacts(l, t),
                  reason,
                  deadlineWeek,
                  offer: threadFacts(l, t).ask,
                  ...more,
                };
                for (const text of [agentLine(l, t, move, f), ...PLAYER_MOVES.map((m) => playerLine(l, t, m, f))]) {
                  expect(text, `${style} ${move}`).not.toMatch(
                    /pushy|steady|friendly|standing|memory|screen|\bself\b/i,
                  );
                  expect(letterBreaks(text, { quotes: true }), text).toEqual([]);
                  expect(text.trim().length, `${style} ${move} ${JSON.stringify(more)}`).toBeGreaterThan(0);
                }
              }
      }
  });

  it('a player line rides along inside his agent letter', () => {
    const p = yours()[0];
    const t = stage(p);
    const f = threadFacts(l, t);
    const text = ridesAlong('We have a deal.', 'Thank you.', f);
    expect(text).toBe(`We have a deal. ${p.firstName} asked me to pass this on. “Thank you.”`);
  });

  it('a voice comes from his personality', () => {
    for (const p of yours()) expect(['proud', 'loyal', 'plain']).toContain(voiceOf(p));
  });
});
