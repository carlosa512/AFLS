import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createLeague } from '../engine/generate';
import { playWeek } from '../engine/league';
import { requestMeeting } from '../engine/meetings';
import { holdMeeting } from '../engine/meetings/react';
import { stepClock } from '../engine/meetings/suggest';
import { teamPlayers } from '../engine/roster';
import { meetingsView } from '../engine/meetings/mail';
import type { League } from '../engine/types';
import { MeetingChoices } from './meetings';
import { NavContext, type Nav } from './nav';
import { LockerRoom } from './screens/LockerRoom';

const nav = {
  openPlayer: () => {},
  openTeam: () => {},
  go: () => {},
  openStaff: () => {},
  compareIds: [],
} as unknown as Nav;

const base = (() => {
  const l = createLeague({ seed: 'meeting-ui' });
  playWeek(l);
  playWeek(l);
  return JSON.stringify(l);
})();
/** The league with nothing waiting: whether the coach brought one of his own in two weeks is the world's luck. */
const fresh = (): League => {
  const l: League = JSON.parse(base);
  const m = l.teams[l.userTeamId].meetings;
  if (m) {
    delete m.pending;
    delete m.lastOffer;
  }
  return l;
};
const locker = (l: League) =>
  renderToStaticMarkup(
    <NavContext.Provider value={nav}>
      <LockerRoom league={l} />
    </NavContext.Provider>,
  );

describe('meetings on screen', () => {
  it('shows your own address as a card with your choices', () => {
    const l = fresh();
    const s = {
      clock: stepClock(l),
      scope: 'team' as const,
      kind: 'gm' as const,
      topic: 'losing' as const,
      approaches: ['ownIt' as const, 'raiseBar' as const],
      backings: ['jobs' as const, 'words' as const],
      timings: ['monday' as const],
      named: [],
    };
    (l.teams[l.userTeamId].meetings ??= { log: [], open: [] }).pending = s;
    const html = renderToStaticMarkup(<MeetingChoices league={l} s={s} />);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Go ahead/);
    expect(html).not.toContain('Let the coach');
    expect(locker(l)).toContain('Your word to the team');
  });

  it("renders an old letter's held meeting", () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    const html = renderToStaticMarkup(<MeetingChoices league={l} s={r} />);
    expect(html).toContain('meeting-held');
    expect(html).not.toContain('Go ahead</button>');
  });

  it('the Locker Room offers each room a meeting with the coach, and no card for his', () => {
    const l = fresh();
    expect(locker(l)).toContain('Ask the coach to meet with them');
    expect(locker(l)).toContain('Ask the coach to talk to the team');
    requestMeeting(l, 'DL');
    const html = locker(l);
    expect(html).not.toContain('wants your call');
    expect(html).not.toContain('Go ahead');
    // Said once, by the team's ask, not on every room.
    expect(html.match(/>We&#x27;ve already had a meeting this week\.</g)).toHaveLength(1);
  });

  it('the Locker Room lists what we told a room and still owe it', () => {
    const l = fresh();
    // Your coach never promises talks now (0.5.2): an older save's meeting could, and the Locker Room still lists it.
    const db = teamPlayers(l, l.userTeamId).filter((p) => ['CB', 'S'].includes(p.position))[0];
    (l.teams[l.userTeamId].meetings ??= { log: [], open: [] }).pending = {
      clock: stepClock(l),
      scope: 'DB',
      kind: 'trouble',
      topic: 'deal',
      approaches: ['straight'],
      backings: ['talks', 'words'],
      timings: ['monday'],
      named: [db.id],
      namedFor: { talks: [db.id] },
    };
    holdMeeting(l, l.userTeamId, { approach: 'straight', backing: 'talks', timing: 'monday' });
    const owed = meetingsView(l)!.rooms.find((r) => r.scope === 'DB')!.owed;
    expect(owed).toHaveLength(1);
    expect(owed[0].text).toMatch(/^We told them /);
    expect(owed[0].text).not.toMatch(/\d/);
    // The men it names are links to their cards, inside the sentence.
    const html = locker(l);
    const line = html.match(/<p class="room-owed small">(.*?)<\/p>/)![1];
    expect(line).toMatch(/^We told them /);
    expect(owed[0].named.length).toBeGreaterThan(0);
    for (const id of owed[0].named.slice(0, 2)) {
      const named = l.players[id];
      expect(owed[0].text).toContain(named.lastName);
      expect(line).toMatch(new RegExp(`<button[^>]*class="linklike"[^>]*><span>${named.lastName}</span></button>`));
    }
  });
});
