import { describe, expect, it } from 'vitest';
import { logTransaction } from './finance/cap';
import { createLeague } from './generate';
import { endGmAppointment } from './gm';
import { deliverMail } from './inbox';
import { setTeam } from './roster';
import { emptyMarket } from './trade/execute';
import { toggleWatch } from './watch';
import { watchAlertMail } from './watchMail';
import { letterBreaks } from './letterRules';
import { sentencesOf } from './voice';
import type { League, Player } from './types';

/** A pro on another team, found in the world. */
function pro(l: League, skip = 0): Player {
  const found = Object.values(l.players).filter((p) => p.teamId !== null && p.teamId !== l.userTeamId && !p.retired);
  expect(found.length).toBeGreaterThan(skip);
  return found[skip];
}
/** A watched pro released this step. */
function release(l: League, p: Player) {
  const team = p.teamId!;
  setTeam(l, p, null);
  logTransaction(l, 'release', [team], 'cut', p.id);
}
const alertLetters = (l: League) => (l.inbox ?? []).filter((m) => m.id.startsWith('watchalert:'));

describe("the director's alert on a watched pro", () => {
  it("a watched pro's release files one alert letter, and two alerts in a step share it", () => {
    const l = createLeague({ seed: 'watch-mail-1' });
    l.watch = [];
    const a = pro(l, 0);
    const b = pro(l, 40);
    toggleWatch(l, a.id);
    expect(watchAlertMail(l, new Set())).toEqual([]);
    release(l, a);
    deliverMail(l);
    expect(alertLetters(l)).toHaveLength(1);
    const first = alertLetters(l)[0];
    expect(first.from).toContain('Director of scouting');
    expect(first.category).toBe('scouting');
    expect(first.body).toContain(`${a.firstName} ${a.lastName}`);
    expect(first.covered).toHaveLength(1);
    expect(first.sections![0].rows[0]).toMatchObject({ playerId: a.id, watch: { playerId: a.id } });
    // told once: another delivery in the same step files nothing
    deliverMail(l);
    expect(alertLetters(l)).toHaveLength(1);
    // two more alerts in one later step come in one letter
    l.week += 1;
    toggleWatch(l, b.id);
    const c = pro(l, 80);
    toggleWatch(l, c.id);
    release(l, b);
    release(l, c);
    deliverMail(l);
    expect(alertLetters(l)).toHaveLength(2);
    const second = alertLetters(l)[1];
    expect(second.sections![0].rows.map((r) => r.playerId).sort()).toEqual([b.id, c.id].sort());
    expect(second.covered).toHaveLength(2);
    expect(second.body).toMatch(/Two players on your watch list/);
  });

  it('keeps the house rules', () => {
    const l = createLeague({ seed: 'watch-mail-2' });
    l.watch = [];
    const ps = [pro(l, 0), pro(l, 30), pro(l, 60)];
    for (const p of ps) {
      toggleWatch(l, p.id);
      release(l, p);
    }
    const m = watchAlertMail(l, new Set())[0];
    const said = [m.subject, m.body, ...m.sections![0].rows.map((r) => r.note ?? '')].flatMap(sentencesOf);
    expect(said.length).toBeGreaterThan(3);
    for (const s of said) expect(letterBreaks(s)).toEqual([]);
  });

  it('no alert while unemployed, and the list is kept', () => {
    const l = createLeague({ seed: 'watch-mail-3' });
    l.watch = [];
    const p = pro(l);
    toggleWatch(l, p.id);
    endGmAppointment(l, l.gms[l.userGmId].id, 'dismissed');
    release(l, p);
    expect(watchAlertMail(l, new Set())).toEqual([]);
    deliverMail(l);
    expect(alertLetters(l)).toEqual([]);
    expect(l.watch!.map((e) => e.playerId)).toEqual([p.id]);
  });

  it('a mixed letter does not say everyone is available', () => {
    const l = createLeague({ seed: 'watch-mail-4' });
    l.watch = [];
    const a = pro(l, 0);
    const b = pro(l, 50);
    toggleWatch(l, a.id);
    toggleWatch(l, b.id);
    release(l, a);
    l.market = emptyMarket();
    l.market.rumors.push({
      id: 'r1',
      season: l.season,
      phase: l.phase,
      week: l.week,
      kind: 'shopping',
      teamIds: [b.teamId!],
      playerId: b.id,
      text: 'x',
    });
    const m = watchAlertMail(l, new Set())[0];
    expect(m.sections![0].rows).toHaveLength(2);
    expect(m.body).toMatch(/have news/);
    expect(m.subject).not.toMatch(/available/);
  });
});
