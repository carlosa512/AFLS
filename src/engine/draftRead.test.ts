import { describe, expect, it } from 'vitest';
import { COLLEGE } from './collegeTuning';
import { boardRankAt, revealThrough } from './collegeBoard';
import { createLeague } from './generate';
import { adviceNeeds } from './directorAdvice';
import { fillsNeed, fitsScheme, riseCall, projectedOrder, ourProjectedPicks } from './draftRead';
import { MIN_KNOWLEDGE } from './directorAdvice';
import { knowledge } from './scouting';
import { teamStaff } from './staff';
import { draftYear } from './offseason/draft';
import type { League } from './types';

/** A scene: the senior year changes nothing (Δ = 0, the consensus path is the truth) and only hype moves the board. */
function hypeScene(seed: string) {
  const l = createLeague({ seed });
  const season = l.college!;
  const ps = l.draftClass.map((id) => l.players[id]);
  ps.forEach((p, i) => {
    const cp = season.prospects[p.id];
    cp.delta = { physical: 0, technical: 0, mental: 0 };
    // Every other prospect is a pure-hype riser, the rest hold still.
    cp.hype = i % 2 === 0 ? 2 : 0;
    l.knowledge[p.id] = 0.6;
  });
  // Plain error and kickoff error both gone, so only the hype moves the consensus.
  for (const p of ps) {
    const cp = season.prospects[p.id];
    const t = p.scouting!.grade;
    cp.kickoff = { grade: t, ceiling: p.scouting!.ceiling };
    cp.draft = { grade: t + cp.hype! * 0.7, ceiling: p.scouting!.ceiling + cp.hype! * 0.7 };
  }
  season.revealed = 20;
  return { l, ps };
}

function setDepartment(l: League, rating: number) {
  for (const s of teamStaff(l, l.userTeamId)) {
    s.evaluation = rating;
    s.projection = rating;
  }
}

const hypeShare = (l: League, ps: League['players'][number][]) => {
  const calls = ps.map((p) => riseCall(l, p, 0)).filter((c) => c && c.move > 0);
  return { n: calls.length, share: calls.filter((c) => c!.call === 'hype').length / Math.max(1, calls.length) };
};

describe('our read of a riser', () => {
  it('a sharp department calls a pure-hype riser hype more often than a weak one', () => {
    const { l, ps } = hypeScene('draft-read-1');
    setDepartment(l, 20);
    const sharp = hypeShare(l, ps);
    setDepartment(l, 5);
    const weak = hypeShare(l, ps);
    expect(sharp.n).toBeGreaterThan(10);
    expect(sharp.share).toBeGreaterThan(0.8);
    expect(sharp.share).toBeGreaterThan(weak.share);
  });

  it('gives a reason that is one of the six', () => {
    const { l, ps } = hypeScene('draft-read-1');
    for (const p of ps) {
      const c = riseCall(l, p, 0);
      if (c) expect(['honor', 'run', 'line', 'stronger', 'same', 'slipped']).toContain(c.reason);
    }
  });

  it('is the same call every time it is asked, and stores nothing', () => {
    const { l, ps } = hypeScene('draft-read-1');
    const before = JSON.stringify(l.college);
    const a = ps.map((p) => riseCall(l, p, 0));
    expect(ps.map((p) => riseCall(l, p, 0))).toEqual(a);
    expect(JSON.stringify(l.college)).toBe(before);
  });

  it('no call on a prospect we barely know', () => {
    const { l, ps } = hypeScene('draft-read-1');
    const riser = ps.find((p) => riseCall(l, p, 0)?.move! > 0)!;
    expect(riser).toBeTruthy();
    // A small school's prospect nobody has scouted: the free film is under the floor.
    l.knowledge[riser.id] = 0;
    const film = knowledge(l, l.userTeamId, riser);
    if (film >= MIN_KNOWLEDGE) {
      // Find one the free film leaves unknown instead.
      const lowFilm = ps.filter((p) => {
        l.knowledge[p.id] = 0;
        return (
          knowledge(l, l.userTeamId, p) < MIN_KNOWLEDGE && Math.abs(boardRankAt(l, p, 0) - boardRankAt(l, p, 20)) >= 5
        );
      });
      expect(lowFilm.length).toBeGreaterThan(0);
      for (const p of lowFilm) expect(riseCall(l, p, 0)).toBeNull();
    } else expect(riseCall(l, riser, 0)).toBeNull();
  });

  it('no call on a move under the minimum', () => {
    const { l, ps } = hypeScene('draft-read-1');
    const still = ps.find((p) => Math.abs(boardRankAt(l, p, 0) - boardRankAt(l, p, 20)) < 5)!;
    expect(still).toBeTruthy();
    expect(riseCall(l, still, 0)).toBeNull();
  });
});

describe('the call on a scouted mover', () => {
  it('a prospect who moved the minimum and whom we know to the floor gets a call and a reason', () => {
    const l = createLeague({ seed: 'draft-read-9' });
    revealThrough(l, 20);
    const movers = l.draftClass
      .map((id) => l.players[id])
      .filter((p) => Math.abs(boardRankAt(l, p, 0) - boardRankAt(l, p, 20)) >= COLLEGE.call.minMove);
    expect(movers.length).toBeGreaterThan(0);
    // A visit's worth of scouting: knowledge at the floor and above it.
    for (const p of movers) l.knowledge[p.id] = Math.max(MIN_KNOWLEDGE, 0.5);
    const calls = movers.map((p) => riseCall(l, p, 0));
    for (const [i, p] of movers.entries()) {
      expect(knowledge(l, l.userTeamId, p)).toBeGreaterThanOrEqual(MIN_KNOWLEDGE);
      expect(calls[i], `prospect ${p.id}`).not.toBeNull();
      expect(['real', 'hype', 'overdone']).toContain(calls[i]!.call);
    }
  });
});

describe('where we would pick today', () => {
  it('projectedOrder puts the worst record first', () => {
    const l = createLeague({ seed: 'draft-read-2' });
    const order = projectedOrder(l);
    expect(order).toHaveLength(l.teams.length);
    expect(new Set(order).size).toBe(l.teams.length);
    // Scene: one game played, the home side lost by 30.
    const g = l.games.find((x) => x.season === l.season && !x.playoffRound)!;
    g.result = { homeScore: 0, awayScore: 30 } as NonNullable<typeof g.result>;
    expect(projectedOrder(l)[0]).toBe(g.homeId);
    expect(projectedOrder(l).at(-1)).toBe(g.awayId);
  });

  it('ourProjectedPicks follows traded picks', () => {
    const l = createLeague({ seed: 'draft-read-3' });
    const year = draftYear(l);
    const mine = () => ourProjectedPicks(l);
    expect(mine().filter((p) => p.round === 1)).toHaveLength(1);
    const first = l.draftPicks.find((p) => p.season === year && p.round === 1 && p.ownerId === l.userTeamId)!;
    const other = l.draftPicks.find((p) => p.season === year && p.round === 1 && p.ownerId !== l.userTeamId)!;
    first.ownerId = other.ownerId;
    expect(mine().filter((p) => p.round === 1)).toHaveLength(0);
    other.ownerId = l.userTeamId;
    first.ownerId = l.userTeamId;
    const ones = mine().filter((p) => p.round === 1);
    expect(ones).toHaveLength(2);
    expect(ones.every((p) => p.overall >= 1 && p.overall <= l.teams.length)).toBe(true);
  });
});

describe('a rank that moved only because others did', () => {
  it('is hype when he did not change and overdone when a fall is only others rising', () => {
    const { l, ps } = hypeScene('draft-read-4');
    const season = l.college!;
    const top = new Set(ps.filter((p) => boardRankAt(l, p, 0) <= 50).map((p) => p.id));
    // Nobody changes except the top fifty, whose draft-day grade is eight points under their kickoff one: everybody
    // else climbs the board without a change of their own. Then the mirror, the top lifted and the rest still.
    for (const p of ps) {
      const cp = season.prospects[p.id];
      const t = p.scouting!.grade;
      cp.hype = 0;
      cp.kickoff = { grade: t, ceiling: p.scouting!.ceiling };
      cp.draft = { grade: t - (top.has(p.id) ? 8 : 0), ceiling: p.scouting!.ceiling };
      l.knowledge[p.id] = 0.6;
    }
    season.revealed = 20;
    const risers = ps.filter((p) => !top.has(p.id)).map((p) => riseCall(l, p, 0));
    const moved = risers.filter((c) => c && c.move > 0);
    expect(moved.length).toBeGreaterThan(10);
    expect(moved.every((c) => c!.call === 'hype')).toBe(true);
    // The top fifty really did fall, and say so when our read agrees: never overdone by default.
    const fell = ps.filter((p) => top.has(p.id)).map((p) => riseCall(l, p, 0));
    expect(fell.some((c) => c && c.move < 0)).toBe(true);
  });

  it('a fall in rank with his own grade up is overdone', () => {
    const { l, ps } = hypeScene('draft-read-4');
    const season = l.college!;
    const top = new Set(ps.filter((p) => boardRankAt(l, p, 0) <= 50).map((p) => p.id));
    // The top fifty hold still, the rest are lifted four points: the top fall in rank and none of them changed.
    for (const p of ps) {
      const cp = season.prospects[p.id];
      const t = p.scouting!.grade;
      cp.hype = 0;
      cp.kickoff = { grade: t, ceiling: p.scouting!.ceiling };
      cp.draft = { grade: t + (top.has(p.id) ? 0 : 4), ceiling: p.scouting!.ceiling };
      l.knowledge[p.id] = 0.6;
    }
    season.revealed = 20;
    const fell = ps.filter((p) => top.has(p.id)).map((p) => riseCall(l, p, 0));
    const moved = fell.filter((c) => c && c.move < 0);
    expect(moved.length).toBeGreaterThan(5);
    expect(moved.every((c) => c!.call === 'overdone')).toBe(true);
  });
});

describe('needs and fits', () => {
  it('fillsNeed reads the needs it is given, and the roster when it is given none', () => {
    const l = createLeague({ seed: 'draft-read-5' });
    const p = l.players[l.draftClass[0]];
    expect(fillsNeed(l, p, [{ position: p.position }])).toBe(true);
    expect(fillsNeed(l, p, [])).toBe(false);
    const needs = adviceNeeds(l);
    expect(fillsNeed(l, p)).toBe(needs.some((n) => n.position === p.position));
  });

  it('fitsScheme is true for some of the class and false for others', () => {
    const l = createLeague({ seed: 'draft-read-5' });
    const fits = l.draftClass.map((id) => fitsScheme(l, l.players[id]));
    expect(fits.some(Boolean)).toBe(true);
    expect(fits.some((f) => !f)).toBe(true);
  });
});
