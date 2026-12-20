import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { agentName } from '../engine/agents';
import { createLeague } from '../engine/generate';
import { moraleClock } from '../engine/morale';
import { askOffer, demand, negotiationFor } from '../engine/offseason/negotiation';
import { activeRoster } from '../engine/roster';
import { addEntry, openThread, sendOffer } from '../engine/threads';
import type { League, Offer, Player } from '../engine/types';
import { NavContext, type Nav } from './nav';
import { ThreadView } from './thread';

const nav = {
  openPlayer: () => {},
  openTeam: () => {},
  go: () => {},
  openStaff: () => {},
  compareIds: [],
} as unknown as Nav;

const base = createLeague({ seed: 'thread-view' });
const setup = () => {
  const l = structuredClone(base);
  l.moraleAt = moraleClock(l);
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
const render = (l: League, p: Player) =>
  renderToStaticMarkup(
    <NavContext.Provider value={nav}>
      <ThreadView league={l} playerId={p.id} />
    </NavContext.Provider>,
  );

describe('the thread view', () => {
  it('shows the chain oldest first with each sender', () => {
    const { l, p } = setup();
    sendOffer(l, p.id, short(l, p));
    const html = render(l, p);
    const a = l.agents![p.agentId!];
    expect(html).toContain(`Agent: ${agentName(a)}`);
    expect(html.indexOf(agentName(a))).toBeLessThan(html.indexOf('>You<'));
    expect(html).toContain('a year');
    expect(html).toContain('guaranteed');
    expect(html).toContain('Make an offer');
  });

  it('shows only the answers that fit', () => {
    const { l, p, t } = setup();
    expect(render(l, p)).toContain('talk after the season');
    sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
    expect(t.end?.how).toBe('signed');
    const html = render(l, p);
    expect(html).not.toContain('Make an offer');
    expect(html).not.toContain('talk after the season');
  });

  it('never shows a style or standing', () => {
    const { l, p } = setup();
    sendOffer(l, p.id, short(l, p));
    expect(render(l, p)).not.toMatch(/pushy|steady|friendly|standing/i);
  });

  it('a player who represents himself says so', () => {
    const { l, p } = setup();
    p.agentId = null;
    l.threads = [];
    expect(render(l, p)).toContain('Represents himself');
  });
});
