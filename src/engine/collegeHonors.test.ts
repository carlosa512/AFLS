import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_AMERICA_SPOTS } from './collegeBoard';
import { honorsOf, pickHonors } from './collegeHonors';
import { createLeague } from './generate';
import { startDraftClass } from './offseason/draft';
import { Rng } from './rng';
import type { CollegeAward, CollegeSeason, League, Position } from './types';

const AWARD_POSITIONS: Record<CollegeAward, Position[]> = {
  player: ['QB', 'RB', 'WR', 'TE', 'OL', 'DT', 'EDGE', 'LB', 'CB', 'S'],
  qb: ['QB'],
  rb: ['RB'],
  receiver: ['WR', 'TE'],
  lineman: ['OL'],
  defense: ['DT', 'EDGE', 'LB', 'CB', 'S'],
  kicker: ['K'],
};

let league: League;
const classes: { season: CollegeSeason; league: League }[] = [];
beforeAll(() => {
  league = createLeague({ seed: 'honors-base' });
  // One league, thirty classes: each `startDraftClass` on a fresh seed is its own stream.
  for (let i = 0; i < 30; i++) {
    league.seed = `honors-${i}`;
    startDraftClass(league);
    classes.push({ season: league.college!, league });
  }
}, 120_000);

describe('college honors', () => {
  it('one winner per award, and one player per All-America spot', () => {
    for (const { season } of classes) {
      const h = season.honors!;
      const winners = Object.values(h.awards).filter((x) => x !== null);
      expect(Object.keys(h.awards).sort()).toEqual(Object.keys(AWARD_POSITIONS).sort());
      expect(winners.length).toBeGreaterThan(0);
      for (const { spot, count } of ALL_AMERICA_SPOTS) {
        for (const team of [1, 2]) {
          expect(h.allAmerica.filter((a) => a.team === team && a.spot === spot).length).toBe(count);
        }
      }
      const named = h.allAmerica.map((a) => a.playerId).filter((x) => x !== null);
      expect(new Set(named).size).toBe(named.length);
    }
  });

  it('nobody is on both All-America teams', () => {
    for (const { season } of classes) {
      const h = season.honors!;
      const one = new Set(h.allAmerica.filter((a) => a.team === 1 && a.playerId !== null).map((a) => a.playerId));
      for (const a of h.allAmerica) if (a.team === 2 && a.playerId !== null) expect(one.has(a.playerId)).toBe(false);
    }
  });

  it('a kicker or punter never wins Player of the Year', () => {
    for (const { season, league: l } of classes) {
      const id = season.honors!.awards.player;
      if (id !== null) expect(['K', 'P']).not.toContain(l.players[id].position);
    }
  });

  it("an honoree's spot fits his position", () => {
    let seen = 0;
    for (const { season, league: l } of classes) {
      const h = season.honors!;
      for (const award of Object.keys(h.awards) as CollegeAward[]) {
        const id = h.awards[award];
        if (id === null) continue;
        seen++;
        expect(AWARD_POSITIONS[award]).toContain(l.players[id].position);
        expect(honorsOf(season, id)).toContainEqual({ award });
      }
      for (const a of h.allAmerica) {
        if (a.playerId === null) continue;
        seen++;
        const spot = ALL_AMERICA_SPOTS.find((s) => s.spot === a.spot)!;
        expect(spot.positions).toContain(l.players[a.playerId].position);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('some honors go outside the class and most do not', () => {
    let out = 0;
    let all = 0;
    for (const { season } of classes) {
      const h = season.honors!;
      for (const v of [...Object.values(h.awards), ...h.allAmerica.map((a) => a.playerId)]) {
        all++;
        if (v === null) out++;
      }
    }
    expect(out / all).toBeGreaterThan(0);
    expect(out / all).toBeLessThan(0.6);
  });

  it('honors read the kickoff consensus', () => {
    const { season, league: l } = classes[classes.length - 1];
    const before = pickHonors(l, season, new Rng('honors-copy'));
    for (const id of l.draftClass) l.players[id].scouting = { grade: 4, ceiling: 4 };
    expect(pickHonors(l, season, new Rng('honors-copy'))).toEqual(before);
    expect(season.prospects[l.draftClass[0]].kickoff).toBeDefined();
    expect(season.prospects[l.draftClass[0]].draft).toBeDefined();
  });

  it('name recognition decides: the best-known quarterback takes the award when voters are sure of him', () => {
    const { season, league: l } = classes[classes.length - 1];
    const qbs = l.draftClass.filter((id) => l.players[id].position === 'QB');
    expect(qbs.length).toBeGreaterThan(1);
    const pick = qbs[qbs.length - 1];
    const old = season.prospects[pick].kickoff!;
    season.prospects[pick].kickoff = { ...old, grade: 40 };
    let found = false;
    for (let i = 0; i < 20 && !found; i++) found = pickHonors(l, season, new Rng(`n${i}`)).awards.qb === pick;
    season.prospects[pick].kickoff = old;
    expect(found).toBe(true);
  });
});
