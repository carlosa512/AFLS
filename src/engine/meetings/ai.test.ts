import { describe, expect, it } from 'vitest';
import { setTrait } from '../coachTraits';
import { createLeague } from '../generate';
import { YEAR } from '../morale';
import { Rng } from '../rng';
import { activeRoster } from '../roster';
import { tierOf, unitOf, weightOf } from '../standing';
import { moraleContext } from '../morale';
import type { League, MeetingSuggestion } from '../types';
import { aiChoice, yourCoachBacking } from './ai';
import { leaveClub, meetingsStep, requestAddress, requestMeeting } from './index';
import { playerOvr, STARTERS } from '../positions';
import { syncDepthChart } from '../roster';
import { headCoachOf } from './suggest';

const base = createLeague({ seed: 'meetings-ai' });
const USER = base.userTeamId;
const AI = USER === 5 ? 6 : 5;

function calm(week = 5): League {
  const l = structuredClone(base);
  l.phase = 'regular';
  l.week = week;
  l.moraleAt = l.season * YEAR + 8 + week;
  for (const p of Object.values(l.players)) {
    if (p.morale) p.morale = { level: 0.5 };
    delete p.ties;
  }
  return l;
}
/** Split a room of the club with a voice in it. */
function trouble(l: League, teamId: number): string {
  const ctx = moraleContext(l);
  for (const unit of ['WR', 'OL', 'DL', 'DB', 'LB', 'RB']) {
    const men = activeRoster(l, teamId).filter((p) => unitOf(p.position) === unit);
    if (!men.some((p) => tierOf(l, p, weightOf(l, p, ctx)) !== null)) continue;
    men.forEach((p, i) => (p.morale = { level: i % 2 ? 2 : -2 }));
    return unit;
  }
  throw new Error('no room');
}

describe('meetings: clubs and the calendar', () => {
  it('an AI club with a split room holds a meeting and logs it', () => {
    const l = calm();
    const unit = trouble(l, AI);
    meetingsStep(l);
    const m = l.teams[AI].meetings!;
    expect(m.log.length).toBe(1);
    expect(m.log[0].scope).toBe(unit);
    expect(m.pending).toBeUndefined();
  });

  it("holds your team's meetings without asking", () => {
    const l = calm();
    const unit = trouble(l, USER);
    meetingsStep(l);
    const m = l.teams[USER].meetings!;
    expect(m.pending).toBeUndefined();
    expect(m.log.length).toBe(1);
    expect(m.log[0].scope).toBe(unit);
    expect(m.log[0].clock).toBe(l.moraleAt);
  });

  it('asking for a meeting hands it to the coach, and respects the cooldowns', () => {
    const l = calm();
    const r = requestMeeting(l, 'WR');
    expect(r?.scope).toBe('WR');
    expect(r?.kind).toBe('trouble');
    expect(l.teams[USER].meetings!.pending).toBeUndefined();
    expect(l.teams[USER].meetings!.log.some((x) => x.clock === r!.clock && x.scope === 'WR')).toBe(true);
    expect(requestMeeting(l, 'WR')).toBeNull();
    l.moraleAt! += 3;
    expect(requestMeeting(l, 'WR')).toBeNull();
    l.moraleAt! += 1;
    expect(requestMeeting(l, 'WR')?.scope).toBe('WR');
  });

  /** A suggestion for your WR room with every commitment on offer and snaps for the first receiver off the field. */
  const offer = (l: League, behind = 0.5): MeetingSuggestion => {
    const chart = l.teams[USER].depthChart.WR;
    const last = l.players[chart[STARTERS.WR - 1]];
    const next = l.players[chart[STARTERS.WR]];
    // Put the next man where the test wants him against the last starter.
    const gap = playerOvr(last) - playerOvr(next);
    for (const k of Object.keys(next.ratings) as (keyof typeof next.ratings)[])
      next.ratings[k] = Math.max(1, Math.min(20, next.ratings[k] + Math.round(gap - behind)));
    return {
      clock: l.moraleAt!,
      scope: 'WR',
      kind: 'trouble',
      topic: 'snaps',
      approaches: ['straight'],
      backings: ['snaps', 'talks', 'feud', 'move', 'jobs', 'notice', 'words'],
      timings: ['monday'],
      named: [next.id],
      namedFor: { snaps: [next.id] },
    };
  };

  it('never promises what is yours', () => {
    const l = calm();
    const hc = headCoachOf(l, USER)!;
    for (const d of [2, 6, 10, 14, 18]) {
      setTrait(hc, 'discipline', d);
      for (const auto of [true, false]) {
        l.teams[USER].autoDepth = auto;
        expect(['words', 'snaps']).toContain(yourCoachBacking(l, USER, offer(l)));
      }
    }
  });

  it('promises snaps only as a warm coach whose staff sort the chart', () => {
    const l = calm();
    const hc = headCoachOf(l, USER)!;
    setTrait(hc, 'discipline', 4);
    l.teams[USER].autoDepth = true;
    expect(yourCoachBacking(l, USER, offer(l))).toBe('snaps');
    l.teams[USER].autoDepth = false;
    expect(yourCoachBacking(l, USER, offer(l))).toBe('words');
    l.teams[USER].autoDepth = true;
    setTrait(hc, 'discipline', 10);
    expect(yourCoachBacking(l, USER, offer(l))).toBe('words');
    setTrait(hc, 'discipline', 16);
    expect(yourCoachBacking(l, USER, offer(l))).toBe('words');
    setTrait(hc, 'discipline', 4);
    const far = calm();
    setTrait(headCoachOf(far, USER)!, 'discipline', 4);
    far.teams[USER].autoDepth = true;
    expect(yourCoachBacking(far, USER, offer(far, 3))).toBe('words');
  });

  it("keeps an AI team's choices as they were", () => {
    const l = calm();
    const s: MeetingSuggestion = {
      clock: 300,
      scope: 'WR',
      kind: 'trouble',
      topic: 'none',
      approaches: ['straight', 'standard'],
      backings: ['snaps', 'talks', 'feud', 'move', 'notice', 'words'],
      timings: ['monday'],
      named: [],
    };
    const pick = (gm: { winNow: number; loyalty: number }) => {
      Object.assign(l.teams[AI].gm, gm);
      return aiChoice(l, AI, s, new Rng('pin'));
    };
    // Taken before your team's coach got his own rule (0.5.2): an AI team's are unchanged.
    expect(pick({ winNow: 0.9, loyalty: 0.5 })).toEqual({ approach: 'straight', backing: 'move', timing: 'monday' });
    expect(pick({ winNow: 0.1, loyalty: 0.9 })).toEqual({ approach: 'straight', backing: 'snaps', timing: 'monday' });
    expect(pick({ winNow: 0.1, loyalty: 0.1 })).toEqual({ approach: 'straight', backing: 'notice', timing: 'monday' });
  });

  it('a disciplinarian says it straight; a players’ coach lets a leader say it', () => {
    const l = calm();
    const s: MeetingSuggestion = {
      clock: l.moraleAt!,
      scope: 'WR',
      kind: 'trouble',
      topic: 'none',
      approaches: ['leader', 'straight', 'standard'],
      backings: ['words'],
      timings: ['afterGame', 'monday', 'wednesday'],
      named: [],
      leader: activeRoster(l, AI).find((p) => unitOf(p.position) === 'WR')!.id,
    };
    const hc = headCoachOf(l, AI)!;
    setTrait(hc, 'discipline', 18);
    expect(aiChoice(l, AI, s, new Rng('a'))?.approach).toBe('straight');
    setTrait(hc, 'discipline', 4);
    expect(aiChoice(l, AI, s, new Rng('a'))?.approach).toBe('leader');
    expect(aiChoice(l, AI, s, new Rng('a'))?.timing).toBe('monday');
  });

  it('a GM leaving a club leaves it nothing pending', () => {
    const l = calm();
    l.teams[USER].meetings = { log: [], open: [] };
    l.teams[USER].meetings.pending = {
      clock: l.moraleAt!,
      scope: 'team',
      kind: 'gm',
      topic: 'losing',
      approaches: ['ownIt'],
      backings: ['words'],
      timings: ['monday'],
      named: [],
    };
    leaveClub(l, USER);
    expect(l.teams[USER].meetings!.pending).toBeUndefined();
    void requestAddress;
  });
});

describe("your coach's word on snaps", () => {
  it('the chart keeps it while the staff sort it', () => {
    const l = calm();
    const team = l.teams[USER];
    team.autoDepth = true;
    syncDepthChart(l, team);
    const chart = team.depthChart.WR;
    const next = l.players[chart[STARTERS.WR]];
    const last = l.players[chart[STARTERS.WR - 1]];
    // Within a point of the last starter, behind him on the chart.
    for (const k of Object.keys(next.ratings) as (keyof typeof next.ratings)[]) next.ratings[k] = last.ratings[k];
    team.meetings = {
      log: [],
      open: [
        {
          backing: 'snaps',
          scope: 'WR',
          opened: l.moraleAt!,
          closes: l.moraleAt! + 3,
          named: [next.id],
          boughtIn: [],
          by: 'coach',
        },
      ],
    };
    syncDepthChart(l, team);
    expect(team.depthChart.WR.slice(0, STARTERS.WR)).toContain(next.id);
    // Sorted by hand, the chart is yours: nothing moves.
    team.autoDepth = false;
    const before = [...team.depthChart.WR];
    syncDepthChart(l, team);
    expect(team.depthChart.WR).toEqual(before);
  });
});
