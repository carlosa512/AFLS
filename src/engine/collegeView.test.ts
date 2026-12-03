import { describe, expect, it } from 'vitest';
import { COLLEGE_WEEKS } from './college';
import { revealCollegeWeek, settleConsensus } from './collegeBoard';
import { collegeCard, showsCollege } from './collegeView';
import { honorsOf } from './collegeHonors';
import { createLeague } from './generate';
import { finishDraft } from './offseason/draft';
import type { League, Player } from './types';

const classOf = (l: League): Player[] => l.draftClass.map((id) => l.players[id]);
const playedThrough = (l: League, p: Player, week: number) =>
  l.college!.schools[l.college!.prospects[p.id].school].games.filter((g) => g.week <= week);

describe('what a screen may show of a prospect’s college season', () => {
  it('nothing past the weeks revealed so far', () => {
    const l = createLeague({ seed: 'college-view-1' });
    for (let w = 1; w <= 5; w++) revealCollegeWeek(l, w);
    for (const p of classOf(l).slice(0, 40)) {
      const card = collegeCard(l, p)!;
      const games = playedThrough(l, p, 5);
      expect(card.record).toBe(
        `${games.filter((g) => g.us > g.them).length}-${games.filter((g) => g.us <= g.them).length}`,
      );
      // The season's last games are not in his line: his totals are the revealed games' lines added up.
      const cp = l.college!.prospects[p.id];
      const school = l.college!.schools[cp.school];
      const stat = Object.keys(card.line)[0] as keyof typeof card.line | undefined;
      if (stat && stat !== 'fgLong' && stat !== 'puntAvg') {
        const sum = cp.lines.reduce((n, line, k) => (school.games[k].week <= 5 ? n + (line?.[stat] ?? 0) : n), 0);
        expect(card.line[stat]).toBe(sum);
      }
      // No playoff finish yet, and the rank is the one the consensus held at week 5.
      expect(card.finish).toBe('none');
    }
  });

  it('honors are told from week 15 and not before', () => {
    const l = createLeague({ seed: 'college-view-2' });
    revealCollegeWeek(l, 1);
    const holder = classOf(l).find((p) => honorsOf(l.college!, p.id).length > 0);
    expect(holder, 'a prospect with an honor').toBeTruthy();
    for (let w = 2; w < COLLEGE_WEEKS.honors; w++) revealCollegeWeek(l, w);
    expect(l.college!.revealed).toBe(COLLEGE_WEEKS.honors - 1);
    expect(collegeCard(l, holder!)!.honors).toEqual([]);
    revealCollegeWeek(l, COLLEGE_WEEKS.honors);
    expect(collegeCard(l, holder!)!.honors).toEqual(honorsOf(l.college!, holder!.id));
  });

  it('after the draft the card reads what he kept, and the season is gone', () => {
    const l = createLeague({ seed: 'college-view-3' });
    const ids = [...l.draftClass];
    for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
    settleConsensus(l, 'draft');
    finishDraft(l);
    expect(l.college).toBeUndefined();
    const p = l.players[ids[0]];
    const kept = p.college!;
    const card = collegeCard(l, p)!;
    expect(card.record).toBe(`${kept.w}-${kept.l}`);
    expect(card.finish).toBe(kept.finish);
    expect(card.line).toEqual(kept.line);
    expect(card.honors).toEqual(kept.honors);
    expect(card.rank).toBe(kept.rankDraft);
    expect(card.moveSinceKickoff).toBe(kept.rankKickoff - kept.rankDraft);
  });

  it('a prospect shows his card, and a player with no college season shows none', () => {
    const l = createLeague({ seed: 'college-view-4' });
    expect(showsCollege(l, classOf(l)[0])).toBe(true);
    const vet = Object.values(l.players).find((p) => p.teamId !== null && !p.college)!;
    expect(showsCollege(l, vet)).toBe(false);
    expect(collegeCard(l, vet)).toBeNull();
  });
});
