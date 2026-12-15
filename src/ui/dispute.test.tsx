import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { createLeague } from '../engine/generate';
import { deliverMail } from '../engine/inbox';
import { activeRoster } from '../engine/roster';
import { MailCards } from './mail';
import { ThreadView } from './thread';
import { moraleContext } from '../engine/morale';
import { threadStep } from '../engine/threadStep';
import { threadOf } from '../engine/threads';
import { answerThread } from '../engine/threadAnswers';
import type { League, Player } from '../engine/types';
import { NavContext, type Nav } from './nav';
import { LockerRoom } from './screens/LockerRoom';
import { PlayerCard } from './screens/PlayerCard';
import { Roster } from './screens/Roster';

const nav = {
  openPlayer: () => {},
  openTeam: () => {},
  go: () => {},
  openStaff: () => {},
  compareIds: [],
} as unknown as Nav;
const render = (el: ReactElement) => renderToStaticMarkup(<NavContext.Provider value={nav}>{el}</NavContext.Provider>);

/** One of your men holding out over his deal, told in his contract thread. */
function holdout() {
  const l = createLeague({ seed: 'dispute-ui' });
  const p = activeRoster(l, l.userTeamId).find((x) => x.morale && x.contract?.kind === 'veteran')!;
  p.morale = {
    level: -5,
    jolts: [],
    dispute: { kind: 'holdOut', cause: 'deal', since: l.moraleAt!, club: l.userTeamId },
  };
  threadStep(l, moraleContext(l), l.moraleAt!, 0, false);
  deliverMail(l);
  return { l, p };
}
const view = (l: League, p: Player) => render(<ThreadView league={l} playerId={p.id} />);

describe('a holdout in his contract thread (G4)', () => {
  it("files no head coach's letter, and offers talks, a promise, a firm line and shopping him", () => {
    const { l, p } = holdout();
    expect(l.inbox!.some((x) => x.id.startsWith('dispute:'))).toBe(false);
    const html = view(l, p);
    for (const b of ['Make an offer', 'Promise a deal', 'Hold firm', 'Shop him']) expect(html).toContain(b);
  });

  it('offers no promise past four broken promises', () => {
    const { l, p } = holdout();
    p.morale!.talk = { club: l.userTeamId, broken: 4 };
    expect(view(l, p)).not.toContain('Promise a deal');
  });

  it('keeps talks open once answered, with no other answer', () => {
    const { l, p } = holdout();
    answerThread(l, threadOf(l, p.id)!.id, 'firm');
    const html = view(l, p);
    expect(html).toContain('Make an offer');
    expect(html).not.toContain('Shop him');
  });

  it('puts him on your trade block when you shop him, and only then', () => {
    const shop = holdout();
    answerThread(shop.l, threadOf(shop.l, shop.p.id)!.id, 'shop');
    expect(shop.l.market?.status[shop.p.id]).toBe('listed');
    const firm = holdout();
    answerThread(firm.l, threadOf(firm.l, firm.p.id)!.id, 'firm');
    expect(firm.l.market?.status[firm.p.id]).toBeUndefined();
  });
});

describe('a trade request’s letter (G4b)', () => {
  it('offers shop, refuse and the snaps he asked for; over the losing, no promise', () => {
    const { l, p } = holdout();
    delete p.morale!.dispute;
    p.morale!.dispute = { kind: 'trade', cause: 'snaps', since: l.moraleAt!, club: l.userTeamId };
    deliverMail(l);
    const m = l.inbox!.find((x) => x.id === `dispute:${l.season}:${l.moraleAt}:${p.id}`)!;
    const html = render(<MailCards league={l} message={m} />);
    for (const b of ['Shop him', 'Refuse', 'Promise him snaps']) expect(html).toContain(b);
    expect(html).not.toContain('Hold firm');
    p.morale!.dispute.cause = 'losing';
    expect(render(<MailCards league={l} message={m} />)).not.toContain('Promise');
  });
});

describe('disputes on the screens (G4)', () => {
  /** One of your men holding out, and another club's. */
  function both() {
    const { l, p } = holdout();
    p.morale!.dispute!.out = true;
    const theirs = activeRoster(l, (l.userTeamId + 1) % 32).find((x) => x.morale)!;
    theirs.morale!.dispute = { kind: 'holdOut', cause: 'deal', since: l.moraleAt!, club: theirs.teamId!, out: true };
    return { l, p, theirs };
  }

  it('lists your disputes in the Locker Room', () => {
    const { l, p } = both();
    const html = render(<LockerRoom league={l} />);
    expect(html).toContain('Disputes');
    expect(html).toContain(p.lastName);
    expect(html).toContain('Holding out');
  });

  it('counts a holdout as not reported on the Roster, and tags him', () => {
    const { l } = both();
    const html = render(<Roster league={l} teamId={l.userTeamId} />);
    expect(html).toContain('did not report');
    expect(html).toContain('Holding out');
  });

  it("shows Holding out on any club's player card", () => {
    const { l, theirs } = both();
    expect(render(<PlayerCard league={l} player={theirs} onClose={() => {}} />)).toContain('Holding out');
  });
});
