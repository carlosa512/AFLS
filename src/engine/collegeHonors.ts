/**
 * The season's honors (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`, "Honors"): seven awards
 * with one winner each and first and second team All-America, one player a spot. Picked at kickoff for the whole
 * season on the class's stream and shown at week 15. A voter reads three things only: his line through the
 * championship weekend (week 14), his school's record through it, and his name recognition (the kickoff consensus,
 * `cp.kickoff`). Never `p.scouting`, which moves after the roll. An honor can go outside the class (an underclassman):
 * its `playerId` is `null` and nothing mentions it.
 */
import { COLLEGE_WEEKS, lineThrough } from './college';
import { ALL_AMERICA_SPOTS } from './collegeBoard';
import { COLLEGE } from './collegeTuning';
import type { Rng } from './rng';
import type { CollegeAward, CollegeHonor, CollegeHonors, CollegeSeason, League, Position } from './types';

const AWARDS: { award: CollegeAward; positions: readonly Position[] }[] = [
  { award: 'player', positions: ['QB', 'RB', 'WR', 'TE', 'OL', 'DT', 'EDGE', 'LB', 'CB', 'S'] },
  { award: 'qb', positions: ['QB'] },
  { award: 'rb', positions: ['RB'] },
  { award: 'receiver', positions: ['WR', 'TE'] },
  { award: 'lineman', positions: ['OL'] },
  { award: 'defense', positions: ['DT', 'EDGE', 'LB', 'CB', 'S'] },
  { award: 'kicker', positions: ['K'] },
];

/** The stats a voter reads, by position (against `COLLEGE.lines`; a punter's is his average, a kicker's his makes). */
const READ: Partial<Record<Position, readonly (keyof NonNullable<(typeof COLLEGE.lines)['QB']>)[]>> = {
  QB: ['passYds', 'passTd'],
  RB: ['rushYds', 'rushTd'],
  WR: ['recYds', 'recTd'],
  TE: ['recYds', 'recTd'],
  EDGE: ['sacks', 'tfl', 'tkl'],
  DT: ['sacks', 'tfl', 'tkl'],
  LB: ['tkl', 'tfl', 'sacks'],
  CB: ['defInt', 'pd', 'tkl'],
  S: ['defInt', 'pd', 'tkl'],
  K: ['fgm'],
  P: ['puntAvg'],
};

interface Cand {
  id: number;
  position: Position;
  score: number;
}

/** Candidates in class order with their score: production, the school's win share, name recognition. */
function candidates(league: League, season: CollegeSeason): Cand[] {
  const w = COLLEGE.honorScore;
  const out: Cand[] = [];
  for (const id of league.draftClass) {
    const cp = season.prospects[id];
    if (!cp?.kickoff) continue;
    const position = league.players[id].position;
    const line = lineThrough(season, id, COLLEGE_WEEKS.championship);
    const games = season.schools[cp.school].games.filter((g) => g.week <= COLLEGE_WEEKS.championship);
    const wins = games.filter((g) => g.us > g.them).length;
    const record = games.length ? wins / games.length - 0.5 : 0;
    let prod: number;
    if (position === 'OL') prod = Math.min(w.cap, (line.gs ?? 0) / w.olStarts);
    else {
      const stats = READ[position] ?? [];
      const typical = COLLEGE.lines[position] ?? {};
      prod =
        stats.reduce((n, s) => n + Math.min(w.cap, (line[s] ?? 0) / (typical[s] || 1)), 0) / Math.max(1, stats.length);
    }
    out.push({ id, position, score: w.prod * prod + w.record * record + w.name * (cp.kickoff.grade - 10) });
  }
  return out;
}

/**
 * One draw an honor (does it go outside the class), awards first, then each All-America slot team by team, then the
 * best candidate by score takes it, nobody twice. Draws only `rng.chance`, so the draws never depend on the players.
 */
export function pickHonors(league: League, season: CollegeSeason, rng: Rng): CollegeHonors {
  const w = COLLEGE.honorScore;
  const pool = candidates(league, season);
  const taken = new Set<number>();
  const best = (positions: readonly Position[], lean: (p: Position) => number = () => 0) => {
    let top: Cand | null = null;
    let topScore = -Infinity;
    for (const c of pool) {
      if (taken.has(c.id) || !positions.includes(c.position)) continue;
      const s = c.score + lean(c.position);
      if (s > topScore || (s === topScore && top && c.id < top.id)) [top, topScore] = [c, s];
    }
    return top;
  };
  const awards = {} as Record<CollegeAward, number | null>;
  for (const { award, positions } of AWARDS) {
    const outside = rng.chance(COLLEGE.outside[award]);
    const top = outside ? null : best(positions, award === 'player' ? (p) => w.poyLean[p] ?? 0 : undefined);
    awards[award] = top?.id ?? null;
    if (top) taken.add(top.id);
  }
  // Award winners are not shut out of All-America: the same man is the best at his spot.
  taken.clear();
  const allAmerica: CollegeHonors['allAmerica'] = [];
  for (const team of [1, 2] as const) {
    for (const { spot, positions, count } of ALL_AMERICA_SPOTS) {
      for (let i = 0; i < count; i++) {
        const outside = rng.chance(COLLEGE.outside[team === 1 ? 'aa1' : 'aa2']);
        const top = outside ? null : best(positions);
        if (top) taken.add(top.id);
        allAmerica.push({ team, spot, playerId: top?.id ?? null });
      }
    }
  }
  return { awards, allAmerica };
}

/** Every honor a prospect holds. */
export function honorsOf(season: CollegeSeason, playerId: number): CollegeHonor[] {
  const h = season.honors;
  if (!h) return [];
  const out: CollegeHonor[] = [];
  for (const award of Object.keys(h.awards) as CollegeAward[]) if (h.awards[award] === playerId) out.push({ award });
  for (const a of h.allAmerica) if (a.playerId === playerId) out.push({ team: a.team, spot: a.spot });
  return out;
}
