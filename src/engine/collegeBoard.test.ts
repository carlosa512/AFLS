import { describe, expect, it } from 'vitest';
import { ratingsAtWeek } from './college';
import {
  boardRankAt,
  boardRankNow,
  consensusAt,
  revealCollegeWeek,
  settleConsensus,
  writeCollegeRecords,
} from './collegeBoard';
import { collegeCard } from './collegeView';
import { collegeFilm } from './collegeFilm';
import { COLLEGE } from './collegeTuning';
import { CONSENSUS_SD } from './consensus';
import { createLeague } from './generate';
import { simToEndOfSeason } from './league';
import { beginOffseason } from './offseason';
import { finishDraft, startDraftClass } from './offseason/draft';
import { filmScale } from './origin';
import { overall } from './positions';
import { slimRetired } from './roster';
import { clamp } from './rng';
import { knowledge } from './scouting';
import { ATTRIBUTES, type League, type Ratings } from './types';

const asRatings = (v: number[]) => Object.fromEntries(ATTRIBUTES.map((a, i) => [a, v[i]])) as Ratings;
const sd = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Re-roll the class for a later season on the same league (fast: no new world), for pooling many classes. */
function classAt(l: League, season: number) {
  l.season = season;
  startDraftClass(l);
  return l.draftClass.map((id) => l.players[id]);
}

describe('the consensus over the college season', () => {
  it('the consensus moves only when a week is revealed', () => {
    const l = createLeague({ seed: 'college-rep-2' });
    const ps = l.draftClass.map((id) => l.players[id]);
    const before = ps.map((p) => ({ ...p.scouting! }));
    expect(ps.map((p) => consensusAt(l, p, 0))).toEqual(before);
    const a = ps.map((p) => consensusAt(l, p, 1));
    expect(ps.map((p) => consensusAt(l, p, 1))).toEqual(a);
    expect(ps.map((p) => ({ ...p.scouting! }))).toEqual(before);
    revealCollegeWeek(l, 1);
    expect(ps.map((p) => ({ ...p.scouting! }))).toEqual(a);
    const moved = ps.filter((_p, i) => a[i].grade !== before[i].grade || a[i].ceiling !== before[i].ceiling).length;
    expect(moved).toBeGreaterThan(ps.length * 0.05);
    expect(l.college!.revealed).toBe(1);
  });

  it('ratings reach the target at week 20 and the consensus ends on the title-game value', () => {
    const l = createLeague({ seed: 'college-rep-3' });
    for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
    for (const id of l.draftClass) {
      const p = l.players[id];
      const cp = l.college!.prospects[id];
      expect(ATTRIBUTES.map((a) => p.ratings[a])).toEqual(cp.target);
      expect(ratingsAtWeek(cp, 20)).toEqual(cp.target);
      expect(p.scouting).toEqual(consensusAt(l, p, 20));
    }
    expect(l.college!.revealed).toBe(20);
  });

  it('on draft day p.scouting is the draft-day consensus', () => {
    const l = createLeague({ seed: 'college-rep-4' });
    for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
    settleConsensus(l, 'newYear');
    for (const id of l.draftClass) {
      const p = l.players[id];
      const cp = l.college!.prospects[id];
      const t = consensusAt(l, p, 20);
      expect(p.scouting!.grade).toBeGreaterThanOrEqual(Math.min(t.grade, cp.draft!.grade) - 0.5);
      expect(p.scouting!.grade).toBeLessThanOrEqual(Math.max(t.grade, cp.draft!.grade) + 0.5);
    }
    settleConsensus(l, 'draft');
    for (const id of l.draftClass) expect(l.players[id].scouting).toEqual(l.college!.prospects[id].draft);
  });

  it("the class's draft-day grade error matches today's size, and the kickoff's is wider", () => {
    const l = createLeague({ seed: 'college-rep-5' });
    const draftErr: number[] = [];
    const draftCeil: number[] = [];
    const kickErr: number[] = [];
    for (let c = 0; c < 20; c++) {
      for (const p of classAt(l, 2040 + c)) {
        const cp = l.college!.prospects[p.id];
        const film = Math.sqrt(filmScale(p));
        draftErr.push((cp.draft!.grade - overall(asRatings(cp.target), p.position)) * film);
        draftCeil.push((cp.draft!.ceiling - p.potential) * film);
        kickErr.push((cp.kickoff!.grade - overall(asRatings(ratingsAtWeek(cp, 0)), p.position)) * film);
      }
    }
    expect(sd(draftErr)).toBeGreaterThan(CONSENSUS_SD.grade * 0.9);
    expect(sd(draftErr)).toBeLessThan(CONSENSUS_SD.grade * 1.1);
    expect(sd(draftCeil)).toBeGreaterThan(CONSENSUS_SD.ceiling * 0.9);
    expect(sd(draftCeil)).toBeLessThan(CONSENSUS_SD.ceiling * 1.1);
    expect(sd(kickErr)).toBeGreaterThan(sd(draftErr) * 1.3);
    // Hype is centred: it leans some up and some down but the class's consensus is not biased.
    expect(Math.abs(mean(draftErr))).toBeLessThan(0.1);
  }, 120_000);

  it('hype leans honorees up', () => {
    const l = createLeague({ seed: 'college-rep-6' });
    const honored: number[] = [];
    const rest: number[] = [];
    for (let c = 0; c < 12; c++) {
      for (const p of classAt(l, 2060 + c)) {
        const cp = l.college!.prospects[p.id];
        const h = l.college!.honors!;
        const has =
          Object.values(h.awards).includes(p.id) || h.allAmerica.some((a) => a.playerId === p.id && a.team === 1);
        (has ? honored : rest).push(cp.draft!.grade - overall(asRatings(cp.target), p.position));
      }
    }
    expect(honored.length).toBeGreaterThan(30);
    expect(mean(honored)).toBeGreaterThan(mean(rest) + 0.3);
  }, 120_000);

  it("kickoffRank is a 1..n permutation of the class and boardRankAt reads the week's consensus", () => {
    const l = createLeague({ seed: 'college-rep-7' });
    const n = l.draftClass.length;
    const ranks = l.draftClass.map((id) => l.college!.prospects[id].kickoffRank!).sort((a, b) => a - b);
    expect(ranks).toEqual(Array.from({ length: n }, (_, i) => i + 1));
    const week20 = l.draftClass.map((id) => boardRankAt(l, l.players[id], 20)).sort((a, b) => a - b);
    expect(new Set(week20).size).toBeGreaterThan(n * 0.95);
    expect(week20[0]).toBe(1);
  });

  it("film grows from kickoff to today's spring value", () => {
    const l = createLeague({ seed: 'college-rep-8' });
    const me = l.userTeamId;
    const p = l.players[l.draftClass[0]];
    const today = () => (0.2 + 0.15 * clamp((p.scouting!.grade - 6) / 8, 0, 1)) * filmScale(p);
    expect(collegeFilm(l)).toBeCloseTo(COLLEGE.film.kickoff);
    expect(knowledge(l, me, p)).toBeCloseTo(today() * COLLEGE.film.kickoff, 5);
    for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
    expect(collegeFilm(l)).toBe(1);
    expect(knowledge(l, me, p)).toBeCloseTo(today(), 5);
    l.college = undefined;
    expect(collegeFilm(l)).toBe(1);
  });

  it('finishDraft writes Player.college for every class member and clears League.college', () => {
    const l = createLeague({ seed: 'college-rep-9' });
    const ids = [...l.draftClass];
    for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
    settleConsensus(l, 'draft');
    finishDraft(l);
    expect(l.college).toBeUndefined();
    for (const id of ids) {
      const c = l.players[id].college!;
      expect(c).toBeTruthy();
      expect(c.season).toBe(l.season);
      expect(c.w + c.l).toBeGreaterThanOrEqual(12);
      expect(c.rankDraft).toBeGreaterThanOrEqual(1);
      expect(c.rankKickoff).toBeGreaterThanOrEqual(1);
    }
    expect(() => writeCollegeRecords(l)).not.toThrow();
  });

  it('the kickoff ratings row serves the college year and goes when its record is written, so a rookie enters as draft day', () => {
    const l = createLeague({ seed: 'college-rep-11' });
    const season = l.college!.season;
    const ids = [...l.draftClass];
    for (const id of ids) {
      const p = l.players[id];
      // the in-college chart keeps its kickoff point and the draft year's row is draft day's
      expect(p.ratingHistory![season]).toBeTruthy();
      expect(p.ratingHistory![season + 1]).toBeTruthy();
    }
    writeCollegeRecords(l);
    for (const id of ids) {
      const keys = Object.keys(l.players[id].ratingHistory ?? {}).map(Number);
      expect(keys).toEqual([season + 1]);
    }
  });

  it('a retired player keeps his college record', () => {
    const l = createLeague({ seed: 'college-rep-10' });
    const p = l.players[l.draftClass[0]];
    writeCollegeRecords(l);
    const rec = p.college;
    expect(rec).toBeTruthy();
    slimRetired(p);
    expect(p.college).toEqual(rec);
  });

  it('a season that ends reveals every week by the new league year', () => {
    const l = createLeague({ seed: 'college-rep-11' });
    simToEndOfSeason(l);
    expect(l.college!.revealed).toBe(20);
    beginOffseason(l);
    expect(l.college!.revealed).toBe(20);
    // The new league year settles the consensus halfway from the title game's value to draft day's (to the nearest
    // half point, so a small hype shows only on the hyped).
    let moved = 0;
    for (const id of l.draftClass) {
      const p = l.players[id];
      const title = consensusAt(l, p, 20);
      const draft = l.college!.prospects[id].draft!;
      expect(Math.abs(p.scouting!.grade - (title.grade + draft.grade) / 2)).toBeLessThanOrEqual(0.25);
      if (p.scouting!.grade !== title.grade) moved++;
    }
    expect(moved).toBeGreaterThan(0);
  }, 180_000);

  it('the path is smooth: week 1 churns the board about as much as a mid-season week', () => {
    const l = createLeague({ seed: 'college-rep-12' });
    const ps = l.draftClass.map((id) => l.players[id]);
    const churn = (a: number, b: number) => mean(ps.map((p) => Math.abs(boardRankAt(l, p, a) - boardRankAt(l, p, b))));
    const first = churn(0, 1);
    const mid = churn(9, 10);
    expect(first).toBeLessThan(mid * 2.5);
  });

  it("the card's rank follows the settled consensus past the title game", () => {
    const l = createLeague({ seed: 'college-rep-13' });
    for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
    settleConsensus(l, 'draft');
    const ps = l.draftClass.map((id) => l.players[id]);
    const draftRank = (id: number) => l.college!.prospects[id].draft;
    expect(draftRank(ps[0].id)).toBeTruthy();
    for (const p of ps.slice(0, 40)) expect(collegeCard(l, p)!.rank).toBe(boardRankNow(l, p));
    const differs = ps.filter((p) => boardRankNow(l, p) !== boardRankAt(l, p, 20)).length;
    expect(differs).toBeGreaterThan(0);
  });
});
