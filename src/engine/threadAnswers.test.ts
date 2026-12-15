import { beforeAll, describe, expect, it } from 'vitest';
import { openContracts } from './contractMail';
import { createLeague } from './generate';
import { simToEndOfSeason } from './league';
import { moraleClock } from './morale';
import { beginOffseason } from './offseason';
import { expiringPlayers, tagBlocker } from './offseason/ai';
import { wantsMarket } from './offseason/negotiation';
import { activeRoster } from './roster';
import { answerThread, threadAnswers, yourTurn } from './threadAnswers';
import { addEntry, openThread, startTalks } from './threads';
import type { League, Player } from './types';

let season = '';
let window = '';
beforeAll(() => {
  const l = createLeague({ seed: 'thread-answers' });
  season = JSON.stringify(l);
  simToEndOfSeason(l);
  beginOffseason(l);
  window = JSON.stringify(l);
});
const inSeason = (): League => JSON.parse(season);
const inWindow = (): League => JSON.parse(window);

const agentThread = (l: League, p: Player) => {
  const t = openThread(l, p, 'extension', 'agent');
  addEntry(l, t, { from: 'agent', move: 'open', text: 'We would like to talk.' });
  return t;
};
const askThread = (l: League, p: Player) => {
  p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'deal', at: moraleClock(l) } } };
  l.moraleAt = moraleClock(l);
  const t = openThread(l, p, 'extension', 'player');
  addEntry(l, t, { from: 'player', move: 'ask', text: 'I would like to talk about a new contract.' });
  return t;
};
const expiring = (l: League) => expiringPlayers(l, l.userTeamId).filter((p) => p.agentId != null && !wantsMarket(l, p));

describe('your answers in a thread', () => {
  it('offers only the answers that fit the moment', () => {
    const l = inSeason();
    const [a, b] = activeRoster(l, l.userTeamId);
    const t = agentThread(l, a);
    expect(yourTurn(t)).toBe(true);
    expect(threadAnswers(l, t)).toEqual(['offer', 'later', 'notNow']);
    const ask = askThread(l, b);
    expect(threadAnswers(l, ask)).toEqual(['offer', 'later', 'notNow', 'promise', 'reassure', 'firm']);

    const w = inWindow();
    const [p] = expiring(w);
    const rt = startTalks(w, p.id);
    const tags = tagBlocker(w, p) === null ? ['tag'] : [];
    expect(threadAnswers(w, rt)).toEqual(['offer', ...tags, 'letWalk']);
    rt.end = { how: 'closed', at: 0 };
    expect(threadAnswers(w, rt)).toEqual([]);
  });

  it('a promise goes through the existing talk and closes the thread', () => {
    const l = inSeason();
    const p = activeRoster(l, l.userTeamId)[1];
    const t = askThread(l, p);
    expect(answerThread(l, t.id, 'promise')).toBe(true);
    expect(p.morale!.talk!.promise?.kind).toBe('deal');
    expect(p.morale!.talk!.ask).toBeUndefined();
    expect(t.end?.how).toBe('closed');
    expect(t.entries.map((e) => e.from)).toEqual(['player', 'you', 'player']);
    expect(answerThread(l, t.id, 'reassure')).toBe(false);
  });

  it('not now is a firm no that ends the talk', () => {
    const l = inSeason();
    const p = activeRoster(l, l.userTeamId)[0];
    const t = agentThread(l, p);
    expect(answerThread(l, t.id, 'notNow')).toBe(true);
    expect(t.end?.how).toBe('declined');
    const later = agentThread(l, activeRoster(l, l.userTeamId)[2]);
    expect(answerThread(l, later.id, 'later')).toBe(true);
    expect(later.end?.how).toBe('shelved');
  });

  it('an answer not offered changes nothing', () => {
    const l = inSeason();
    const p = activeRoster(l, l.userTeamId)[0];
    const t = agentThread(l, p);
    const before = JSON.stringify(t);
    expect(answerThread(l, t.id, 'tag')).toBe(false);
    expect(answerThread(l, t.id, 'promise')).toBe(false);
    expect(answerThread(l, 'ct:no:such:thread', 'later')).toBe(false);
    expect(JSON.stringify(t)).toBe(before);
  });

  it('letting him walk answers the re-sign gate', () => {
    const l = inWindow();
    const [p] = expiring(l);
    const t = startTalks(l, p.id);
    expect(answerThread(l, t.id, 'letWalk')).toBe(true);
    expect(t.end?.how).toBe('declined');
    expect(openContracts(l).map((x) => x.id)).not.toContain(p.id);
  });
});
