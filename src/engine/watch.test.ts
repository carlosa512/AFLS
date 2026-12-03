import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { playWeek } from './league';
import { endGmAppointment, appointGm } from './gm';
import { boardRankNow } from './collegeBoard';
import { ourProjectedPicks } from './draftRead';
import { logTransaction } from './finance/cap';
import { setTeam, retirePlayer } from './roster';
import { finishDraft } from './offseason/draft';
import { clearWatchedProspects, isWatched, seedWatch, toggleWatch, watchAlerts, watchList } from './watch';
import { emptyMarket } from './trade/execute';
import type { League, Player } from './types';

/** A pro on another team, found in the world. */
function pro(l: League, skip = 0): Player {
  const found = Object.values(l.players).filter((p) => p.teamId !== null && p.teamId !== l.userTeamId && !p.retired);
  expect(found.length).toBeGreaterThan(skip);
  return found[skip];
}
const prospect = (l: League, i = 0) => l.players[l.draftClass[i]];

describe('the watch list', () => {
  it('toggle adds and removes a player', () => {
    const l = createLeague({ seed: 'watch-1' });
    const p = pro(l);
    expect(toggleWatch(l, p.id)).toBe(true);
    expect(isWatched(l, p.id)).toBe(true);
    expect(l.watch!.find((e) => e.playerId === p.id)!.by).toBe('you');
    expect(toggleWatch(l, p.id)).toBe(false);
    expect(isWatched(l, p.id)).toBe(false);
  });

  it('a player on your team is never on the list, and leaves it when he joins', () => {
    const l = createLeague({ seed: 'watch-2' });
    const mine = Object.values(l.players).find((p) => p.teamId === l.userTeamId)!;
    expect(toggleWatch(l, mine.id)).toBe(false);
    const p = pro(l);
    toggleWatch(l, p.id);
    setTeam(l, p, l.userTeamId);
    expect(watchList(l).some((e) => e.playerId === p.id)).toBe(false);
  });

  it('prospects clear when the draft ends and pros stay', () => {
    const l = createLeague({ seed: 'watch-3' });
    const p = pro(l);
    toggleWatch(l, p.id);
    toggleWatch(l, prospect(l).id);
    expect(watchList(l).length).toBe(l.watch!.length);
    clearWatchedProspects(l);
    expect(l.watch!.map((e) => e.playerId)).toContain(p.id);
    expect(l.watch!.some((e) => l.draftClass.includes(e.playerId))).toBe(false);
    // and through finishDraft itself
    toggleWatch(l, prospect(l, 3).id);
    l.phase = 'draft';
    finishDraft(l);
    expect(l.watch!.map((e) => e.playerId)).toEqual([p.id]);
  });

  it('the list survives a job change', () => {
    const l = createLeague({ seed: 'watch-4' });
    const p = pro(l);
    toggleWatch(l, p.id);
    const gm = l.gms[l.userGmId];
    endGmAppointment(l, gm.id, 'dismissed');
    expect(watchList(l).map((e) => e.playerId)).toContain(p.id);
    const other = l.teams.find((t) => t.id !== p.teamId && t.id !== l.userTeamId)!;
    endGmAppointment(l, other.gmId!, 'dismissed');
    appointGm(l, other.id, gm.id, { through: l.season });
    l.userTeamId = other.id;
    expect(isWatched(l, p.id)).toBe(true);
  });

  it('a retired player leaves the list', () => {
    const l = createLeague({ seed: 'watch-5' });
    const p = pro(l);
    toggleWatch(l, p.id);
    retirePlayer(l, p);
    p.retired = true;
    expect(isWatched(l, p.id)).toBe(false);
  });
});

describe('the director starts the list', () => {
  /** Rank a pick's window holds: the picks are ours at a projected spot. */
  const near = (l: League, overall: number) =>
    l.watch!.filter((e) => Math.abs(boardRankNow(l, l.players[e.playerId]) - overall) <= 8).length;

  it('seedWatch adds up to 10 by the director, spread by our picks', () => {
    const l = createLeague({ seed: 'watch-6' });
    const picks = ourProjectedPicks(l);
    expect(picks.some((k) => k.round === 1)).toBe(true);
    // createLeague already started it for an employed GM
    expect(l.watch!.length).toBeGreaterThan(3);
    expect(l.watch!.length).toBeLessThanOrEqual(10);
    expect(l.watch!.every((e) => e.by === 'director' && l.draftClass.includes(e.playerId))).toBe(true);
    const first = picks.find((k) => k.round === 1)!;
    expect(near(l, first.overall)).toBeGreaterThanOrEqual(3);
    const day3 = l.watch!.filter((e) => boardRankNow(l, l.players[e.playerId]) >= 101);
    expect(day3.length).toBeLessThanOrEqual(4);
    // a second run adds nothing already on it, and draws nothing
    const before = l.watch!.length;
    const more = seedWatch(l);
    expect(new Set(l.watch!.map((e) => e.playerId)).size).toBe(before + more.length);
  });

  it('seedWatch skips a range where we hold no pick and covers two firsts', () => {
    const l = createLeague({ seed: 'watch-7' });
    l.watch = [];
    const year = l.season + 1;
    const mine = l.draftPicks.filter((k) => k.season === year && k.ownerId === l.userTeamId);
    for (const k of mine) if (k.round >= 2) k.ownerId = (l.userTeamId + 1) % l.teams.length;
    const donor = l.draftPicks.find(
      (k) => k.season === year && k.round === 1 && k.ownerId !== l.userTeamId && !k.comp,
    )!;
    donor.ownerId = l.userTeamId;
    const picks = ourProjectedPicks(l);
    expect(picks.filter((k) => k.round === 1).length).toBe(2);
    expect(picks.every((k) => k.round === 1)).toBe(true);
    const ids = seedWatch(l);
    // no round 2-3 or day-three picks: only the three first-round names
    expect(ids.length).toBeLessThanOrEqual(3);
    expect(ids.length).toBeGreaterThan(0);
    const ranks = ids.map((id) => boardRankNow(l, l.players[id]));
    for (const r of ranks) expect(picks.some((k) => Math.abs(k.overall - r) <= 8)).toBe(true);
    // both firsts are covered when their windows do not overlap
    if (Math.abs(picks[0].overall - picks[1].overall) > 16) {
      expect(ranks.some((r) => Math.abs(r - picks[0].overall) <= 8)).toBe(true);
      expect(ranks.some((r) => Math.abs(r - picks[1].overall) <= 8)).toBe(true);
    }
  });
});

describe('alerts', () => {
  it('each release alerts once, a second release later in the season alerts again', () => {
    const l = createLeague({ seed: 'watch-8' });
    l.watch = [];
    const p = pro(l);
    const team = p.teamId!;
    toggleWatch(l, p.id);
    expect(watchAlerts(l)).toEqual([]);
    setTeam(l, p, null);
    logTransaction(l, 'release', [team], 'cut', p.id);
    const first = watchAlerts(l);
    expect(first.map((a) => a.kind)).toEqual(['released']);
    expect(watchAlerts(l)[0].key).toBe(first[0].key);
    // signed again, cut again three weeks later
    setTeam(l, p, team);
    l.week += 3;
    setTeam(l, p, null);
    logTransaction(l, 'release', [team], 'cut again', p.id);
    const second = watchAlerts(l);
    expect(second.length).toBe(1);
    expect(second[0].key).not.toBe(first[0].key);
    // a release from an earlier week still reads as that release (its own stamp), never as a new one
    l.week += 1;
    expect(watchAlerts(l)[0].key).toBe(second[0].key);
  });

  it('an AI club cutting a watched pro in a played week alerts once, after the week has turned', () => {
    const l = createLeague({ seed: 'watch-week-1' });
    l.watch = [];
    for (const p of Object.values(l.players)) if (p.teamId !== null && p.teamId !== l.userTeamId) toggleWatch(l, p.id);
    while (l.phase === 'preseason') playWeek(l);
    let scene: { id: number; key: string } | null = null;
    for (let i = 0; i < 18 && l.phase === 'regular' && !scene; i++) {
      const n = l.transactions.length;
      const w = l.week;
      playWeek(l);
      const cut = l.transactions
        .slice(n)
        .find(
          (t) =>
            (t.kind === 'release' || t.kind === 'waiver') &&
            t.playerId !== undefined &&
            t.week === w &&
            (l.players[t.playerId].teamId === null || l.players[t.playerId].waiver),
        );
      if (!cut) continue;
      // read after the week turned: the cut's stamp is no longer the league's clock
      expect(l.week).not.toBe(cut.week);
      const alerts = watchAlerts(l).filter((a) => a.playerId === cut.playerId && a.kind === 'released');
      expect(alerts.length).toBe(1);
      scene = { id: cut.playerId!, key: alerts[0].key };
    }
    expect(scene).not.toBeNull();
    // the same cut keeps its key on a later read, so the told set holds it to one alert
    const again = watchAlerts(l).filter((a) => a.playerId === scene!.id && a.kind === 'released');
    expect(again[0].key).toBe(scene!.key);
  }, 120_000);

  it('a public rumor, a free agent and an expiring deal alert on their own keys', () => {
    const l = createLeague({ seed: 'watch-9' });
    l.watch = [];
    const p = pro(l);
    toggleWatch(l, p.id);
    l.market = emptyMarket();
    l.market.rumors.push({
      id: 'r1',
      season: l.season,
      phase: l.phase,
      week: l.week,
      kind: 'shopping',
      teamIds: [p.teamId!],
      playerId: p.id,
      text: 'x',
    });
    expect(watchAlerts(l).map((a) => a.kind)).toEqual(['shopped']);
    expect(watchAlerts(l)[0].key).toBe(`watch:${l.season}:${p.id}:shopped`);
    l.phase = 'resign';
    p.contract!.years = p.contract!.years.filter((y) => y.season <= l.season);
    p.contract!.years.forEach((y) => (y.season = l.season - 1));
    expect(watchAlerts(l).map((a) => a.kind)).toContain('expiring');
    const team = p.teamId;
    setTeam(l, p, null);
    p.contract = null;
    l.phase = 'freeAgency';
    expect(watchAlerts(l).map((a) => a.kind)).toContain('freeAgent');
    expect(team).not.toBeNull();
  });

  it('a release in free agency alerts once as the days pass, and again for a later release', () => {
    const l = createLeague({ seed: 'watch-10' });
    l.watch = [];
    const p = pro(l);
    const team = p.teamId!;
    toggleWatch(l, p.id);
    l.phase = 'freeAgency';
    l.faDay = 1;
    setTeam(l, p, null);
    p.contract = null;
    logTransaction(l, 'release', [team], 'cut', p.id);
    const keys = new Set<string>();
    for (let day = 1; day <= 3; day++) {
      l.faDay = day;
      for (const a of watchAlerts(l)) keys.add(a.key);
    }
    expect([...keys].filter((k) => k.includes(':released:')).length).toBe(1);
    l.faDay = 4;
    logTransaction(l, 'release', [team], 'cut again', p.id);
    for (const a of watchAlerts(l)) keys.add(a.key);
    expect([...keys].filter((k) => k.includes(':released:')).length).toBe(2);
  });
});
