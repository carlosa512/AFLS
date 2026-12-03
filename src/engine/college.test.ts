import { beforeAll, describe, expect, it } from 'vitest';
import { ATTRIBUTE_INFO, type AgingFamily } from './attributes';
import { COLLEGE_WEEKS, lineThrough, ratingsAtWeek, rollCollegeSeason, schoolOf } from './college';
import { LINE_STATS } from './collegeLines';
import { ORIGINS } from './data/origins';
import { createLeague } from './generate';
import { generateDraftClass } from './offseason/draft';
import { Rng } from './rng';
import { OVR_WEIGHTS, overall } from './positions';
import { ATTRIBUTES, type CollegeSeason, type League, type Position, type Ratings } from './types';

const asRatings = (v: number[]) => Object.fromEntries(ATTRIBUTES.map((a, i) => [a, v[i]])) as Ratings;

/** A man whose weighted ratings sit at the edge of the 1-20 scale loses part of his change to the clamp. */
const clamped = (position: Position, target: number[], start: number[]) =>
  ATTRIBUTES.some((a, i) => (OVR_WEIGHTS[position][a] ?? 0) > 0 && (start[i] <= 1 || start[i] >= 20 || target[i] <= 1));

/** The overall change a prospect's per-family points make, before rounding. */
function drawnDelta(position: Position, delta: Record<AgingFamily, number>): number {
  let sum = 0;
  let all = 0;
  for (const a of ATTRIBUTES) {
    const w = OVR_WEIGHTS[position][a] ?? 0;
    sum += w * delta[ATTRIBUTE_INFO[a].aging];
    all += w;
  }
  return sum / all;
}

let league: League;
beforeAll(() => {
  league = createLeague({ seed: 'college-season-1' });
});
const season = () => league.college!;

/** The class as the generator alone makes it (today's draft-day class), rebuilt from the same stream. */
function generatorClass(): League & { rng: Rng } {
  const l = createLeague({ seed: 'college-season-1' });
  const first = Math.min(...l.draftClass);
  for (const id of l.draftClass) delete l.players[id];
  l.nextPlayerId = first;
  const rng = new Rng(`${l.seed}:class:${l.season}`);
  generateDraftClass(l, rng);
  return Object.assign(l, { rng });
}

describe('the class college season', () => {
  it('two prospects at one school share its results', () => {
    const s = season();
    const ids = Object.keys(s.prospects).map(Number);
    const pair = ids.flatMap((a) =>
      ids.filter((b) => b > a && s.prospects[a].school === s.prospects[b].school).map((b) => [a, b]),
    )[0];
    expect(pair, 'a class has two prospects at one school').toBeTruthy();
    expect(schoolOf(s, pair[0])).toBe(schoolOf(s, pair[1]));
    expect(s.prospects[pair[0]].lines.length).toBe(schoolOf(s, pair[0]).games.length);
  });

  it('the bracket has 12 FBS schools, 11 games and one champion; seeds 1-4 skip the first round', () => {
    const s = season();
    const seeded = s.schools.filter((x) => x.seed !== undefined);
    expect(seeded.length).toBe(12);
    expect(new Set(seeded.map((x) => x.seed)).size).toBe(12);
    for (const x of seeded) expect(['power', 'group5']).toContain(ORIGINS[x.origin].tier);
    const bracket = (round: string) =>
      s.schools.reduce((n, x) => n + x.games.filter((g) => g.round === round).length, 0) / 2;
    expect(bracket('first')).toBe(4);
    expect(bracket('quarter')).toBe(4);
    expect(bracket('semi')).toBe(2);
    expect(bracket('final')).toBe(1);
    for (const x of seeded) {
      const rounds = x.games.map((g) => g.round);
      expect(rounds.includes('first')).toBe(x.seed! > 4);
    }
    const champions = s.schools.filter((x) => x.finish === 'champion');
    expect(champions.length).toBe(1);
    expect(s.schools[s.champion]).toBe(champions[0]);
    expect(s.schools.filter((x) => x.finish === 'final').length).toBe(1);
    expect(s.schools.filter((x) => x.finish === 'semi').length).toBe(2);
  });

  it('FCS and small schools never reach the bracket', () => {
    const s = season();
    const small = s.schools.filter((x) => ['fcs', 'small'].includes(ORIGINS[x.origin].tier ?? ''));
    // Find the scene: a class that has an FCS or small school among its prospects' schools.
    expect(small.length, 'the class has a small school').toBeGreaterThan(0);
    for (const x of small) {
      expect(x.seed).toBeUndefined();
      expect(x.finish).toBe('none');
      expect(x.games.length).toBe(12);
    }
    expect(
      s.schools.filter((x) => ['power', 'group5'].includes(ORIGINS[x.origin].tier ?? '')).length,
    ).toBeGreaterThanOrEqual(24);
  });

  it('a school plays at most 17 games, all in their weeks', () => {
    for (const x of season().schools) {
      expect(x.games.length).toBeLessThanOrEqual(17);
      expect(x.games.length).toBeGreaterThanOrEqual(12);
      const regular = x.games.filter((g) => !g.round);
      expect(regular.length).toBe(12);
      expect(new Set(regular.map((g) => g.week)).size).toBe(12);
      const bye = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].find((w) => !regular.some((g) => g.week === w))!;
      expect(bye).toBeGreaterThanOrEqual(COLLEGE_WEEKS.byeFrom);
      expect(bye).toBeLessThanOrEqual(COLLEGE_WEEKS.byeTo);
      const weeks = x.games.map((g) => g.week);
      expect([...weeks].sort((a, b) => a - b)).toEqual(weeks);
      const allowed: Record<string, number> = {
        championship: COLLEGE_WEEKS.championship,
        first: COLLEGE_WEEKS.first,
        quarter: COLLEGE_WEEKS.quarter,
        semi: COLLEGE_WEEKS.semi,
        final: COLLEGE_WEEKS.final,
      };
      for (const g of x.games) {
        if (g.round) expect(g.week).toBe(allowed[g.round]);
        else expect(g.week).toBeLessThanOrEqual(COLLEGE_WEEKS.lastRegular);
        expect(g.us).not.toBe(g.them);
      }
    }
  });

  it("a line carries only its position's stats and no negative count", () => {
    const s = season();
    for (const id of Object.keys(s.prospects).map(Number)) {
      const p = league.players[id];
      for (const line of s.prospects[id].lines) {
        expect(line).toBeTruthy();
        for (const [stat, v] of Object.entries(line!)) {
          expect(LINE_STATS[p.position]).toContain(stat);
          expect(v).toBeGreaterThanOrEqual(0);
        }
      }
    }
    // The season totals add the games up.
    const qb = Object.keys(s.prospects)
      .map(Number)
      .find((id) => league.players[id].position === 'QB')!;
    const through = lineThrough(s, qb, COLLEGE_WEEKS.final);
    expect(through.att).toBe(s.prospects[qb].lines.reduce((n, l) => n + (l!.att ?? 0), 0));
    expect(lineThrough(s, qb, 0).att ?? 0).toBe(0);
  });

  it('ratings start Δ under the target and reach it exactly at week 20; potential is unchanged', () => {
    const s = season();
    // The generator's draft-day player, rolled again from the same stream, is the reference.
    const ref = generatorClass();
    let checked = 0;
    const errors: number[] = [];
    for (const id of league.draftClass) {
      const p = league.players[id];
      const cp = s.prospects[id];
      const q = ref.players[id];
      expect(p.potential).toBe(q.potential);
      expect(ratingsAtWeek(cp, 20)).toEqual(cp.target);
      expect(ratingsAtWeek(cp, 25)).toEqual(cp.target);
      expect(asRatings(cp.target)).toEqual(q.ratings);
      expect(p.position).toBe(q.position);
      expect(asRatings(ratingsAtWeek(cp, 0))).toEqual(p.ratings);
      // Find the scene: a man no rating of whom the 1-20 scale clamps.
      const start = ratingsAtWeek(cp, 0);
      if (clamped(p.position, cp.target, start)) continue;
      const drop = overall(asRatings(cp.target), p.position) - overall(asRatings(start), p.position);
      const total = drawnDelta(p.position, cp.delta);
      // Whole-number ratings: the change nets to the drawn Δ up to rounding.
      errors.push(Math.abs(drop - total));
      const mid = overall(asRatings(ratingsAtWeek(cp, 10)), p.position);
      expect(Math.abs(overall(asRatings(cp.target), p.position) - mid - total / 2)).toBeLessThan(0.5);
      for (const v of start) expect(Number.isInteger(v)).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(100);
    expect(errors.reduce((n, e) => n + e, 0) / errors.length).toBeLessThan(0.15);
    expect(Math.max(...errors)).toBeLessThan(0.5);
  });

  it('the senior-year change is up for most, never past the boom or the slip', () => {
    const s = season();
    const ref = generatorClass();
    const gaps: number[] = [];
    for (const id of league.draftClass) {
      const cp = s.prospects[id];
      const p = ref.players[id];
      const start = ratingsAtWeek(cp, 0);
      if (clamped(p.position, cp.target, start)) continue;
      gaps.push(drawnDelta(p.position, cp.delta));
    }
    // The gaps are the draws: up mostly, never past the boom, never below the slip.
    expect(Math.max(...gaps)).toBeLessThanOrEqual(4.01);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(-2.51);
    expect(gaps.filter((g) => g > 0).length).toBeGreaterThan(gaps.length / 2);
  });

  it('the same seed rolls the same season', () => {
    const again = createLeague({ seed: 'college-season-1' });
    expect(again.college).toEqual(league.college);
    // Rolled again from the same stream over the same class, the season is the same.
    const l = generatorClass();
    // The season alone: kickoff's consensus, the honors and the hype come after it on the same stream (`collegeBoard.ts`).
    const bare = (c: CollegeSeason): CollegeSeason => ({
      ...c,
      honors: undefined,
      prospects: Object.fromEntries(
        Object.entries(c.prospects).map(([id, cp]) => [
          id,
          { ...cp, kickoff: undefined, draft: undefined, kickoffRank: undefined, hype: undefined },
        ]),
      ),
    });
    expect(bare(rollCollegeSeason(l, l.rng))).toEqual(bare(league.college!));
  });
});
