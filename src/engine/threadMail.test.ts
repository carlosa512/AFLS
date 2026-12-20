import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { deliverMail, mailSubject, needsYou, threadKey, threadLabel, threads } from './inbox';
import { moraleClock } from './morale';
import { askOffer, demand, negotiationFor } from './offseason/negotiation';
import { activeRoster } from './roster';
import { threadMailId } from './threadMail';
import { addEntry, openThread, sendOffer } from './threads';
import type { League, Offer, Player } from './types';

const setup = () => {
  const l = createLeague({ seed: 'thread-mail' });
  l.moraleAt = moraleClock(l);
  deliverMail(l);
  // A player in the last two years of his deal, so an extension can be offered.
  const p = activeRoster(l, l.userTeamId)
    .filter(
      (x) => x.agentId != null && x.contract!.kind !== 'rookie' && x.contract!.years.at(-1)!.season <= l.season + 1,
    )
    .sort((a, b) => demand(l, b, l.userTeamId).market - demand(l, a, l.userTeamId).market)[0];
  const t = openThread(l, p, 'extension', 'agent');
  addEntry(l, t, { from: 'agent', move: 'open', text: 'We would like to talk about a new deal.' });
  negotiationFor(l, p, l.userTeamId).patience = 10;
  return { l, p, t };
};
const short = (l: League, p: Player): Offer => {
  const d = demand(l, p, l.userTeamId);
  return { ...askOffer(d), apy: Math.round(Math.max(d.market * 0.8, d.walkAway * 0.85)) };
};
const mine = (l: League, id: string) => (l.inbox ?? []).filter((m) => m.id.startsWith(`${id}:`));

describe('contract threads in the inbox', () => {
  it('files each incoming entry once, folded under one thread', () => {
    const { l, p, t } = setup();
    const r = sendOffer(l, p.id, short(l, p));
    expect(r.ok, r.message).toBe(true);
    expect(sendOffer(l, p.id, short(l, p)).ok).toBe(true);
    deliverMail(l);
    const incoming = t.entries.flatMap((e, i) => (e.from === 'you' ? [] : [threadMailId(t, i)]));
    expect(incoming.length).toBeGreaterThanOrEqual(3);
    expect(
      mine(l, t.id)
        .map((m) => m.id)
        .sort(),
    ).toEqual([...incoming].sort());
    for (const m of mine(l, t.id)) {
      expect(m.category).toBe('contracts');
      expect(mailSubject(m)).toMatchObject({ kind: 'thread', threadId: t.id, playerId: p.id });
      expect(m.subject).toBe(`Contract talks: ${p.position} ${p.firstName} ${p.lastName}`);
    }
    const folded = threads([...l.inbox!].reverse()).filter((x) => x.key === threadKey(mine(l, t.id)[0]));
    expect(folded).toHaveLength(1);
    expect(folded[0].messages).toHaveLength(incoming.length);
    expect(threadLabel(folded[0]).subject).toBe(mine(l, t.id)[0].subject);
    const n = l.inbox!.length;
    deliverMail(l);
    expect(l.inbox!.length).toBe(n);
  });

  it('needs you only on your turn', () => {
    const { l, p, t } = setup();
    deliverMail(l);
    expect(needsYou(l, mine(l, t.id)[0])).toBe(true);
    sendOffer(l, p.id, short(l, p));
    deliverMail(l);
    const filed = mine(l, t.id);
    const newest = filed.at(-1)!;
    expect(needsYou(l, newest)).toBe(true);
    for (const m of filed.slice(0, -1)) expect(needsYou(l, m)).toBe(false);
    sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    deliverMail(l);
    expect(t.end?.how).toBe('signed');
    for (const m of mine(l, t.id)) expect(needsYou(l, m)).toBe(false);
  });

  it('files nothing while you are unemployed', () => {
    const { l, t } = setup();
    l.gms[l.userGmId].teamId = null;
    deliverMail(l);
    expect(mine(l, t.id)).toHaveLength(0);
  });
});
