/**
 * A season and the offseason after it played as a GM who answers contract threads in turn (fair, lowball, stall,
 * ignore), tags his best expiring player, deals with pushy agents only and lets any stuck player who qualifies write
 * him (`DIRECT.chance` 1): every thread keeps to its caps, no agent starts a fourth talk, nobody says a sentence twice
 * in a league year, every talk has ended by the next new league year and every message is filed once, through tags,
 * rookies and leaks. Slow (a full season of sims), so it lives apart from the fast thread tests.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { employed } from './employment';
import { createLeague } from './generate';
import { deliverMail } from './inbox';
import { acceptGmOffer, pendingGmOffers } from './leadership';
import { playWeek } from './league';
import { YEAR } from './morale';
import { advanceOffseason, beginOffseason } from './offseason';
import { threadMailId } from './threadMail';
import { DIRECT, THREADS } from './threads';
import { expiringPlayers, tagBlocker } from './offseason/ai';
import { demand } from './offseason/negotiation';
import { tagYours } from './yourMoves';
import { teamPlayers } from './roster';
import { agentOpen } from './threadStep';
import { scriptedGm } from './threadsGm';
import type { ContractThread, League } from './types';
import { sentencesOf } from './voice';
import { tick } from '../testSeason';

interface Seen {
  threads: Map<string, ContractThread>;
  /** The most agent-started talks open at once, read after every step. */
  mostOpen: number;
  /** Threads from an earlier league year still open once the new year had begun. */
  carried: string[];
  /** Messages not filed, or filed twice, read after every step. */
  filing: string[];
}

const yearOf = (t: ContractThread) => Number(t.id.split(':')[1]);

function look(l: League, seen: Seen): void {
  seen.mostOpen = Math.max(seen.mostOpen, agentOpen(l));
  const ids = new Map<string, number>();
  for (const m of l.inbox ?? []) ids.set(m.id, (ids.get(m.id) ?? 0) + 1);
  for (const t of l.threads ?? []) {
    seen.threads.set(t.id, structuredClone(t));
    if (!t.end && yearOf(t) < l.season) seen.carried.push(t.id);
    if (yearOf(t) !== l.season) continue;
    t.entries.forEach((e, i) => {
      if (e.from === 'you') return;
      const n = ids.get(threadMailId(t, i)) ?? 0;
      if (n !== 1) seen.filing.push(`${threadMailId(t, i)} filed ${n}x`);
    });
  }
}

/** Plays from week 1 through the next league year's kickoff, the GM answering threads after every step. */
async function play(seed: string, userTeamId: number): Promise<{ l: League; seen: Seen }> {
  const l = createLeague({ seed, userTeamId });
  // Your players' agents all bargain hard, so deadlines pass and agents go public, and your players are loyal enough
  // to write you themselves when their talks stick.
  for (const p of teamPlayers(l, userTeamId)) {
    if (p.agentId != null) l.agents![p.agentId].style = 'pushy';
    p.personality.loyalty = Math.max(p.personality.loyalty, 0.8);
  }
  const seen: Seen = { threads: new Map(), mostOpen: 0, carried: [], filing: [] };
  const start = l.season;
  deliverMail(l);
  for (let i = 0; i < 120; i++) {
    if (l.season > start && l.phase === 'regular') break;
    if (l.phase === 'resign' && pendingGmOffers(l)) {
      const offers = l.leadership.search!.offers;
      acceptGmOffer(l, (offers.find((o) => o.teamId === l.userTeamId) ?? offers[0]).teamId);
    } else if (l.phase === 'regular' || l.phase === 'playoffs') playWeek(l);
    else if (l.phase === 'complete') beginOffseason(l);
    else advanceOffseason(l, { autoUser: true });
    if (!employed(l) && !pendingGmOffers(l)) break;
    deliverMail(l);
    look(l, seen);
    // The re-sign window: tag the best of your expiring players the tag can hold.
    if (l.phase === 'resign' && !(l.threads ?? []).some((t) => t.kind === 'tag')) {
      const best = expiringPlayers(l, l.userTeamId)
        .filter((p) => tagBlocker(l, p) === null)
        .sort((a, b) => demand(l, b, l.userTeamId).market - demand(l, a, l.userTeamId).market)[0];
      if (best) tagYours(l, best);
    }
    scriptedGm(l, 'turns');
    deliverMail(l);
    look(l, seen);
    await tick();
  }
  return { l, seen };
}

describe.each([{ seed: 'threads1', team: 3 }])('contract threads over a season: $seed', ({ seed, team }) => {
  let seen: Seen;
  let all: ContractThread[];
  const was = DIRECT.chance;
  beforeAll(async () => {
    DIRECT.chance = 1;
    seen = (await play(seed, team)).seen;
    all = [...seen.threads.values()];
  }, 600_000);
  afterAll(() => {
    DIRECT.chance = was;
  });

  it('meets a tag, the rookies and an agent going public', () => {
    // Direct emails and holdouts are rare by design (a loyal player in a good mood whose talks stuck; a dispute over a
    // deal): `threads.test.ts` holds them.
    const kinds = new Set(all.map((t) => t.kind));
    const moves = new Set(all.flatMap((t) => t.entries.map((e) => e.move)));
    expect(kinds).toContain('tag');
    expect(kinds).toContain('rookie');
    expect(moves).toContain('welcome');
    expect(moves).toContain('leak');
  });

  it('opens threads, and some reach an answer', () => {
    expect(all.length).toBeGreaterThan(2);
    expect(all.some((t) => t.end?.how === 'signed' || t.entries.some((e) => e.from === 'you'))).toBe(true);
  });

  it('keeps every thread to eight messages and three offers', () => {
    for (const t of all) {
      expect(t.entries.length, t.id).toBeLessThanOrEqual(THREADS.maxEntries);
      expect(t.offers, t.id).toBeLessThanOrEqual(THREADS.maxOffers);
      expect(t.entries.filter((e) => e.from === 'you' && e.move === 'offer').length, t.id).toBe(t.offers);
    }
  });

  it('never has more than three agent-started talks open', () => {
    expect(seen.mostOpen).toBeLessThanOrEqual(THREADS.maxAgentOpen);
  });

  it('ends every talk by the next new league year', () => {
    expect(seen.carried).toEqual([]);
  });

  it('files every message once', () => {
    expect([...new Set(seen.filing)]).toEqual([]);
  });

  it('has no sender say a sentence twice in a league year', () => {
    const said = new Map<string, number>();
    for (const t of all)
      for (const e of t.entries) {
        if (e.from === 'you') continue;
        const who = e.from === 'agent' && t.agentId != null ? `agent ${t.agentId}` : `player ${t.playerId}`;
        const year = Math.floor(e.at / YEAR);
        for (const s of sentencesOf(e.text)) {
          const k = `${year}|${who}|${s}`;
          said.set(k, (said.get(k) ?? 0) + 1);
        }
      }
    expect([...said].filter(([, n]) => n > 1).map(([k, n]) => `${n}x ${k}`)).toEqual([]);
  });
});
