/**
 * The draft class's final college season (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`,
 * "The college season"): schools and their results, a championship weekend, a 12-team bracket, each prospect's
 * senior-year change and his game lines. Rolled once at kickoff on the class's own stream (`startDraftClass`), kept in
 * `League.college` until the draft. Nothing here is read by play: only the prospect's live ratings are set, to the
 * film as it stood in the spring (`ratingsAtWeek(cp, 0)`); the weeks reveal the rest.
 */
import { ATTRIBUTE_INFO, type AgingFamily } from './attributes';
import { rollLine, roleShare } from './collegeLines';
import { COLLEGE } from './collegeTuning';
import { recordRatings } from './development';
import { COLLEGES_BY_TIER, ORIGINS, type OriginTier } from './data/origins';
import { OVR_WEIGHTS, overall, STARTERS } from './positions';
import type { Rng } from './rng';
import {
  ATTRIBUTES,
  type CollegeGame,
  type CollegeLine,
  type CollegeProspect,
  type CollegeRound,
  type CollegeSchool,
  type CollegeSeason,
  type CollegeStat,
  type League,
  type Position,
  type Ratings,
} from './types';

/** AFLS `league.week` values for the college calendar (19 and 20 are the wild card and divisional rounds). */
export const COLLEGE_WEEKS = {
  lastRegular: 13,
  byeFrom: 5,
  byeTo: 10,
  championship: 14,
  honors: 15,
  first: 16,
  quarter: 17,
  semi: 19,
  final: 20,
} as const;

/** FBS schools in a season, at least (power and Group of 5; the bracket needs 12 and the championship 10). */
const MIN_FBS = 24;
/** A school's strength: its tier's base, how much it sends to the NFL, the class's talent there and a draw (AFLS estimates). */
const TIER_BASE: Record<OriginTier, number> = { power: 1.2, group5: -0.2, fcs: -2, small: -3.2 };
const WEIGHT_LEAN = 0.55;
const WEIGHT_REF = 20;
const TALENT_LEAN = 0.3;
const TALENT_CAP = 2.2;
const STRENGTH_SD = 0.7;
/** Points a strength point is worth in a game, and the spread around it (AFLS estimates). */
const POINTS_PER_STRENGTH = 7;
const MARGIN_SD = 13;
/** Share of a school's games against a team outside the list (the league names a few dozen of 130). */
const UNNAMED_ODDS = 0.3;

const isFbs = (tier: OriginTier | undefined) => tier === 'power' || tier === 'group5';
const tierOf = (origin: number): OriginTier => ORIGINS[origin].tier ?? 'power';
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** The share of the senior-year change already in by this AFLS week: linear to 1 at week 20, 0 at kickoff (week 0). */
export const collegeShare = (week: number) => clamp(week / COLLEGE_WEEKS.final, 0, 1);

/** His ratings as of this AFLS week: the draft-day target less what is still to come, on the 1-20 scale, whole numbers like every rating. */
export function ratingsAtWeek(cp: CollegeProspect, week: number): number[] {
  const left = 1 - collegeShare(week);
  if (left === 0) return [...cp.target];
  return cp.target.map((t, i) => Math.round(clamp(t - cp.delta[ATTRIBUTE_INFO[ATTRIBUTES[i]].aging] * left, 1, 20)));
}

export const asRatings = (values: number[]): Ratings =>
  Object.fromEntries(ATTRIBUTES.map((a, i) => [a, values[i]])) as Ratings;

/** The senior year's change in overall points: most a little up, a few boom, some flat, some slip (`COLLEGE.delta`). */
function drawDelta(rng: Rng): number {
  const d = COLLEGE.delta;
  const x = rng.next();
  if (x < d.boomOdds) return rng.float(d.boom[0], d.boom[1]);
  if (x < d.boomOdds + d.flatOdds) return 0;
  if (x < d.boomOdds + d.flatOdds + d.slipOdds) return rng.float(d.slip[0], d.slip[1]);
  // A half-normal whose mean is `up`.
  return Math.abs(rng.normal(0, d.up * Math.sqrt(Math.PI / 2)));
}

/**
 * The change as rating points per attribute of each family so that his overall moves by `total`: each family carries
 * its share of the points (`COLLEGE.deltaFamily`), spread over the attributes his position weighs in that family; a
 * family his position does not weigh hands its share to the others.
 */
function splitDelta(position: Position, total: number): Record<AgingFamily, number> {
  const weights = OVR_WEIGHTS[position];
  const sum: Record<AgingFamily, number> = { physical: 0, technical: 0, mental: 0 };
  let all = 0;
  for (const a of ATTRIBUTES) {
    const w = weights[a] ?? 0;
    sum[ATTRIBUTE_INFO[a].aging] += w;
    all += w;
  }
  const families = (Object.keys(sum) as AgingFamily[]).filter((f) => sum[f] > 0);
  const share = families.reduce((n, f) => n + COLLEGE.deltaFamily[f], 0);
  const out: Record<AgingFamily, number> = { physical: 0, technical: 0, mental: 0 };
  for (const f of families) out[f] = round3(((total * COLLEGE.deltaFamily[f]) / share) * (all / sum[f]));
  return out;
}

interface Draft {
  schools: CollegeSchool[];
  /** origin index → school index */
  byOrigin: Map<number, number>;
}

/** Every prospect's school, topped up with power and Group of 5 schools to `MIN_FBS`, each with a strength. */
function pickSchools(rng: Rng, talent: Map<number, number>): Draft {
  const origins = new Set<number>(talent.keys());
  let fbs = [...origins].filter((o) => isFbs(tierOf(o))).length;
  const pool = [...COLLEGES_BY_TIER.power, ...COLLEGES_BY_TIER.group5].filter((o) => !origins.has(o));
  while (fbs < MIN_FBS && pool.length) {
    const o = rng.weighted(pool, (i) => ORIGINS[i].weight ?? 1);
    pool.splice(pool.indexOf(o), 1);
    origins.add(o);
    fbs++;
  }
  const schools: CollegeSchool[] = [...origins]
    .sort((a, b) => a - b)
    .map((origin) => {
      const lean = WEIGHT_LEAN * Math.log((ORIGINS[origin].weight ?? 1) / WEIGHT_REF);
      const strength =
        TIER_BASE[tierOf(origin)] +
        lean +
        Math.min(TALENT_CAP, (talent.get(origin) ?? 0) * TALENT_LEAN) +
        rng.normal(0, STRENGTH_SD);
      return { origin, strength: Math.round(strength * 100) / 100, games: [], finish: 'none' as const };
    });
  return { schools, byOrigin: new Map(schools.map((s, i) => [s.origin, i])) };
}

/** A strength for a school outside the list, by the kind of school playing it: FBS teams buy some FCS games. */
function unnamedStrength(rng: Rng, tier: OriginTier): number {
  const fcs = isFbs(tier) ? rng.chance(0.35) : !rng.chance(0.2);
  return fcs ? rng.normal(TIER_BASE.fcs, 0.9) : rng.normal(0.1, 1);
}

/** A game's score from the two strengths: no ties (an overtime field goal goes to the stronger). */
function score(rng: Rng, a: number, b: number): [number, number] {
  const total = Math.max(22, rng.normal(54, 11));
  const margin = POINTS_PER_STRENGTH * (a - b) + rng.normal(0, MARGIN_SD);
  let us = Math.max(0, Math.round((total + margin) / 2));
  let them = Math.max(0, Math.round((total - margin) / 2));
  if (us === them) a >= b ? (us += 3) : (them += 3);
  return [us, them];
}

/** Regular season: each school plays 12 of weeks 1-13 (one bye in 5-10), most against each other, the rest unnamed. */
function playRegular(rng: Rng, schools: CollegeSchool[], oppStrength: Map<CollegeSchool, number[]>): void {
  const byes = schools.map(() => rng.int(COLLEGE_WEEKS.byeFrom, COLLEGE_WEEKS.byeTo));
  for (let week = 1; week <= COLLEGE_WEEKS.lastRegular; week++) {
    const playing: number[] = [];
    schools.forEach((s, i) => {
      if (byes[i] === week) return;
      if (rng.chance(UNNAMED_ODDS)) {
        const them = unnamedStrength(rng, tierOf(s.origin));
        const [us, other] = score(rng, s.strength, them);
        s.games.push({ week, opp: -1, us, them: other });
        oppStrength.get(s)!.push(them);
      } else playing.push(i);
    });
    // Adjacent in strength, with noise, so a power school mostly meets a power school.
    const order = playing
      .map((i) => ({ i, key: schools[i].strength + rng.normal(0, 1.2) }))
      .sort((a, b) => a.key - b.key)
      .map((x) => x.i);
    for (let k = 0; k < order.length; k += 2) {
      const a = schools[order[k]];
      if (k + 1 >= order.length) {
        const them = unnamedStrength(rng, tierOf(a.origin));
        const [us, other] = score(rng, a.strength, them);
        a.games.push({ week, opp: -1, us, them: other });
        oppStrength.get(a)!.push(them);
        continue;
      }
      const b = schools[order[k + 1]];
      meet(rng, a, b, week, oppStrength);
    }
  }
}

/** One game between two named schools, stored on both; returns whether `a` won. */
function meet(
  rng: Rng,
  a: CollegeSchool,
  b: CollegeSchool,
  week: number,
  oppStrength: Map<CollegeSchool, number[]>,
  round?: CollegeRound,
): boolean {
  const [x, y] = score(rng, a.strength, b.strength);
  const g = (us: number, them: number, opp: number): CollegeGame => ({
    week,
    opp,
    us,
    them,
    ...(round ? { round } : {}),
  });
  a.games.push(g(x, y, b.origin));
  b.games.push(g(y, x, a.origin));
  oppStrength.get(a)!.push(b.strength);
  oppStrength.get(b)!.push(a.strength);
  return x > y;
}

const FINISH_ORDER = ['none', 'first', 'quarter', 'semi', 'final', 'champion'] as const;

interface Postseason {
  champion: number;
}

/** Championship weekend for the top 10 FBS schools (1v2 ... 9v10), then the 12-team bracket (seeds 1-4 bye). */
function playPostseason(rng: Rng, schools: CollegeSchool[], oppStrength: Map<CollegeSchool, number[]>): Postseason {
  const wins = (s: CollegeSchool) => s.games.filter((g) => g.us > g.them).length;
  const fbs = schools.map((_, i) => i).filter((i) => isFbs(tierOf(schools[i].origin)));
  const rank = (i: number, bonus: Map<number, number>) =>
    wins(schools[i]) + 0.4 * schools[i].strength + (bonus.get(i) ?? 0);
  const none = new Map<number, number>();
  const top10 = [...fbs].sort((a, b) => rank(b, none) - rank(a, none) || a - b).slice(0, 10);
  const champs = new Map<number, number>();
  for (let k = 0; k < 10; k += 2) {
    const a = top10[k];
    const b = top10[k + 1];
    const aWon = meet(rng, schools[a], schools[b], COLLEGE_WEEKS.championship, oppStrength, 'championship');
    champs.set(aWon ? a : b, 0.3);
  }
  const seeded = [...fbs].sort((a, b) => rank(b, champs) - rank(a, champs) || a - b).slice(0, 12);
  seeded.forEach((i, k) => (schools[i].seed = k + 1));
  const seat = (n: number) => seeded[n - 1];
  const finish = (i: number, f: (typeof FINISH_ORDER)[number]) => {
    const s = schools[i];
    if (FINISH_ORDER.indexOf(f) > FINISH_ORDER.indexOf(s.finish)) s.finish = f;
  };
  const play = (a: number, b: number, week: number, round: CollegeRound): number => {
    const aWon = meet(rng, schools[a], schools[b], week, oppStrength, round);
    const [win, lose] = aWon ? [a, b] : [b, a];
    // Losing in a round is a finish at that round's depth; the final's loser is the runner-up.
    finish(lose, round as Exclude<CollegeRound, 'championship'>);
    return win;
  };
  const first = [
    play(seat(5), seat(12), COLLEGE_WEEKS.first, 'first'),
    play(seat(6), seat(11), COLLEGE_WEEKS.first, 'first'),
  ];
  first.push(
    play(seat(7), seat(10), COLLEGE_WEEKS.first, 'first'),
    play(seat(8), seat(9), COLLEGE_WEEKS.first, 'first'),
  );
  // The seed that played the lowest seed's winner: 1 plays 8/9, 2 plays 7/10, 3 plays 6/11, 4 plays 5/12.
  const quarters = [
    play(seat(1), first[3], COLLEGE_WEEKS.quarter, 'quarter'),
    play(seat(2), first[2], COLLEGE_WEEKS.quarter, 'quarter'),
    play(seat(3), first[1], COLLEGE_WEEKS.quarter, 'quarter'),
    play(seat(4), first[0], COLLEGE_WEEKS.quarter, 'quarter'),
  ];
  const semis = [
    play(quarters[0], quarters[3], COLLEGE_WEEKS.semi, 'semi'),
    play(quarters[1], quarters[2], COLLEGE_WEEKS.semi, 'semi'),
  ];
  const champion = play(semis[0], semis[1], COLLEGE_WEEKS.final, 'final');
  finish(champion, 'champion');
  return { champion };
}

/** A line for each game of his school's, from his ratings that week, his rank at the school and both schools' play. */
function rollLines(
  rng: Rng,
  school: CollegeSchool,
  opp: number[],
  cp: CollegeProspect,
  position: Position,
  rank: number,
): (CollegeLine | null)[] {
  const role = roleShare(position, rank, STARTERS[position]);
  return school.games.map((g, k) => {
    const ovr = overall(asRatings(ratingsAtWeek(cp, g.week)), position);
    return rollLine(rng, { position, ovr, role, diff: school.strength - opp[k], us: g.us, them: g.them });
  });
}

/**
 * The class's final college season. Draws only from `rng`, in a fixed order: schools, the regular season, the
 * postseason, then each prospect's change and lines (class order). Sets each prospect's live ratings to his spring
 * film (`ratingsAtWeek(cp, 0)`) and records them; his draft-day ratings are the `target`.
 */
export function rollCollegeSeason(league: League, rng: Rng): CollegeSeason {
  const players = league.draftClass.map((id) => league.players[id]);
  // The senior-year change first (class order), then the schools and their results, then the lines.
  const prospects: Record<number, CollegeProspect> = {};
  for (const p of players) {
    prospects[p.id] = {
      id: p.id,
      target: ATTRIBUTES.map((a) => p.ratings[a]),
      delta: splitDelta(p.position, drawDelta(rng)),
      school: -1,
      lines: [],
    };
  }
  // How much the class has at each school, in overall points above 10 (the school's strength leans on it).
  const talent = new Map<number, number>();
  for (const p of players) {
    const o = p.origin!;
    talent.set(o, (talent.get(o) ?? 0) + Math.max(0, overall(p.ratings, p.position) - 10));
  }
  const { schools, byOrigin } = pickSchools(rng, talent);
  const oppStrength = new Map<CollegeSchool, number[]>(schools.map((s) => [s, []]));
  playRegular(rng, schools, oppStrength);
  const { champion } = playPostseason(rng, schools, oppStrength);

  // Rank within a school at a position: the best draft-day overall starts.
  const ranks = new Map<number, number>();
  const groups = new Map<string, typeof players>();
  for (const p of players) {
    const key = `${p.origin}:${p.position}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  for (const group of groups.values()) {
    group
      .sort((a, b) => overall(b.ratings, b.position) - overall(a.ratings, a.position) || a.id - b.id)
      .forEach((p, i) => ranks.set(p.id, i));
  }

  for (const p of players) {
    const cp = prospects[p.id];
    cp.school = byOrigin.get(p.origin!)!;
    const school = schools[cp.school];
    cp.lines = rollLines(rng, school, oppStrength.get(school)!, cp, p.position, ranks.get(p.id)!);
    p.ratings = asRatings(ratingsAtWeek(cp, 0));
    recordRatings(p, league.season);
  }
  return {
    season: league.season,
    // Rolled at kickoff, so its draft is next league year's (`draftYear` in `offseason/draft.ts`, which imports this file).
    draftYear: league.season + 1,
    revealed: 0,
    schools,
    prospects,
    champion,
  };
}

export function schoolOf(season: CollegeSeason, playerId: number): CollegeSchool {
  return season.schools[season.prospects[playerId].school];
}

/** His season totals through this AFLS week: counts add, the long kick is the longest, the punt average is weighted. */
export function lineThrough(season: CollegeSeason, playerId: number, week: number): CollegeLine {
  const cp = season.prospects[playerId];
  const games = season.schools[cp.school].games;
  const total: CollegeLine = {};
  let puntYards = 0;
  cp.lines.forEach((line, k) => {
    if (!line || games[k].week > week) return;
    for (const stat of Object.keys(line) as CollegeStat[]) {
      const v = line[stat] ?? 0;
      if (stat === 'fgLong') total.fgLong = Math.max(total.fgLong ?? 0, v);
      else if (stat === 'puntAvg') puntYards += v * (line.punts ?? 0);
      else total[stat] = (total[stat] ?? 0) + v;
    }
  });
  if (total.punts) total.puntAvg = Math.round((puntYards / total.punts) * 10) / 10;
  return total;
}
