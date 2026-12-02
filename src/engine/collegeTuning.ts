import type { AgingFamily } from './attributes';
import type { OriginTier } from './data/origins';
import type { CollegeAward, CollegeFinish, CollegeStat, Position } from './types';

/**
 * The draft class's final college season, in one object so the check can set it (`docs/research/college-honors.md`,
 * spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`). A number marked "measured" comes from
 * `scripts/research-college.py`; "AFLS estimate" is a guess the college check tunes (Task 13), never moved to get green.
 */
type Honor = CollegeAward | 'aa1' | 'aa2';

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

export const COLLEGE = {
  /**
   * The schools' strength and games (`college.ts`, AFLS estimates): a school's strength is its tier's base, how much it
   * sends to the NFL (`weightLean` on the log of its weight over `weightRef`), the class's talent there (`talentLean`
   * a point, to `talentCap`) and a draw (`strengthSd`); a strength point is worth `pointsPerStrength` in a game, with a
   * spread of `marginSd`; `unnamedOdds` is the share of a school's games against a team outside the list.
   */
  schools: {
    tierBase: { power: 1.2, group5: -0.2, fcs: -2, small: -3.2 } as Record<OriginTier, number>,
    weightLean: 0.55,
    weightRef: 20,
    talentLean: 0.3,
    talentCap: 2.2,
    strengthSd: 0.7,
    pointsPerStrength: 7,
    marginSd: 13,
    unnamedOdds: 0.3,
  },
  /**
   * How a game's line is shaped (`collegeLines.ts`, AFLS estimates): the overall a first-round starter holds (`refOvr`),
   * each rating point above it lifts a volume stat by `skillLean`, a typical school's points in a game, how much a
   * strength gap moves the offense's (`offDiff`) and the defense's (`defDiff`) day, and the punter's least share of
   * a punt count (`puntLow`, a school that scores a lot punts less).
   */
  lineShape: { refOvr: 12.5, skillLean: 0.14, typicalPoints: 32, offDiff: 0.05, defDiff: 0.02, puntLow: 0.7 },
  /**
   * A senior's change from the spring film to the draft, overall points (`Δ`): most gain `up` (a half-normal's mean
   * scale), a few boom, some stay flat, some slip. AFLS estimate, tuned in Task 13.
   */
  delta: {
    up: 0.8,
    boomOdds: 0.08,
    boom: [2, 4] as [number, number],
    flatOdds: 0.2,
    slipOdds: 0.12,
    slip: [-2.5, -0.5] as [number, number],
  },
  /** The share of `Δ` each aging family carries (sums to 1). AFLS estimate, tuned in Task 13. */
  deltaFamily: { physical: 0.35, technical: 0.5, mental: 0.15 } as Record<AgingFamily, number>,
  /** The kickoff consensus's error as a multiple of `CONSENSUS_SD` (less film at kickoff). AFLS estimate, tuned in Task 13. */
  kickoffError: 1.6,
  hype: {
    /** Grade points an honor adds to the consensus. AFLS estimate, tuned in Task 13. */
    honor: {
      player: 1.5,
      qb: 1.4,
      rb: 1.2,
      receiver: 1.2,
      lineman: 1,
      defense: 1.2,
      kicker: 0.2,
      aa1: 0.5,
      aa2: 0.25,
    } as Record<Honor, number>,
    /** Grade points for the school's postseason finish. AFLS estimate, tuned in Task 13. */
    finish: { champion: 0.6, final: 0.45, semi: 0.3, quarter: 0.15, first: 0.05, none: 0 } as Record<
      CollegeFinish,
      number
    >,
    /** Grade points for a big game against a ranked school. AFLS estimate, tuned in Task 13. */
    bigGame: 0.25,
    /** Most big games that count. AFLS estimate. */
    bigGameCap: 2,
    /** The share of the hype still left on draft day (some fades between the title game and the draft). AFLS estimate. */
    keep: 0.7,
  },
  /**
   * The share of each honor that goes outside the class (an underclassman): the ceiling is the share of winners not
   * drafted the next spring, 3-5 of 16 for a star award (measured, `docs/research/college-honors.md`), so stars take
   * about a quarter (AFLS estimate under that ceiling); All-America first team 0.2 (measured upper bound: underclassmen not
   * drafted that spring); second team and kicker are AFLS estimates (kickers are seniors, so rarely outside).
   */
  outside: {
    player: 0.3,
    qb: 0.25,
    rb: 0.25,
    receiver: 0.3,
    lineman: 0.25,
    defense: 0.25,
    kicker: 0,
    aa1: 0.2,
    aa2: 0.15,
  } as Record<Honor, number>,
  /**
   * What a voter weighs (AFLS estimates, tuned in Task 13): his line against a typical first-round starter's
   * (`lines`, each stat's ratio capped at `cap`, the average), his school's win share through the championship
   * weekend, and his name recognition (the kickoff consensus grade over 10). An offensive lineman's line is his
   * starts against `olStarts`. `poyLean` is Player of the Year's lean by position (quarterbacks win it).
   */
  honorScore: {
    prod: 1,
    record: 2,
    name: 0.1,
    cap: 2.5,
    olStarts: 12,
    poyLean: { QB: 0.4, OL: -0.6 } as Partial<Record<Position, number>>,
  },
  /** The share of today's spring film a prospect has at kickoff (the rest arrives as the season is played). AFLS estimate. */
  film: { kickoff: 0.6 },
  /**
   * Our scouts' real-or-hype read: the error on our read of how far a man changed (overall points), the share of a rank
   * move our read must back to call it real, and the smallest rank move worth a call. AFLS estimate, tuned in Task 13.
   */
  call: { error: 1, realShare: 0.5, minMove: 5 },
  /** A game line SNN may praise, by position (stat at least this). AFLS estimate, tuned in Task 13. */
  standout: {
    QB: { passYds: 300, passTd: 3 },
    RB: { rushYds: 110, rushTd: 2 },
    WR: { recYds: 100, recTd: 2 },
    TE: { recYds: 80, recTd: 2, rec: 7 },
    EDGE: { sacks: 2, tfl: 3 },
    LB: { tkl: 10, tfl: 3 },
    CB: { defInt: 2, pd: 3 },
    S: { defInt: 2, pd: 3 },
    DT: { sacks: 2, tfl: 3 },
  } as Partial<Record<Position, Partial<Record<CollegeStat, number>>>>,
  /**
   * Season totals a typical first-round starter reaches, by position (the check judges the class's lines against these).
   * Unresearched: college season totals by round are not measured (`docs/research/college-honors.md`, gaps), so these
   * are AFLS estimates, tuned in Task 13; the check's season-totals line stays a warning until they are sourced.
   */
  lines: {
    QB: { passYds: 3400, passTd: 28, att: 400, cmp: 260 },
    RB: { rushYds: 1100, rushTd: 11, rushAtt: 200 },
    WR: { rec: 70, recYds: 1000, recTd: 8 },
    TE: { rec: 45, recYds: 600, recTd: 5 },
    EDGE: { sacks: 8, tfl: 13, tkl: 50 },
    DT: { sacks: 5, tfl: 10, tkl: 40 },
    LB: { tkl: 90, tfl: 11, sacks: 4 },
    CB: { defInt: 3, pd: 10, tkl: 40 },
    S: { defInt: 3, pd: 7, tkl: 70 },
    K: { fgm: 20, fga: 25 },
    P: { punts: 55, puntAvg: 44 },
  } as Partial<Record<Position, Partial<Record<CollegeStat, number>>>>,
  /** The check's research lines (`docs/research/college-honors.md`). */
  targets: {
    /** Player of the Year drafted that spring who go in round 1: 10 of 11 (measured). */
    poyRound1: 0.9,
    /** Consensus All-Americans drafted that spring who go in rounds 1-2: 148 of 213, selections 2015-2025 (measured). */
    aa1Rounds12: 0.69,
    /** Kickers and punters drafted 2011-2026 who go in round 4 or later (among those drafted): 58 of 61 (3 went in rounds 2-3), measured. */
    specialistsLate: 0.95,
    /** A kickoff top 32 still in the draft-day top 32: AFLS estimate (the owner's), no clean source. */
    churnTop32: 0.5,
    /**
     * Each honor's share outside the class. Stars: AFLS estimate under a measured ceiling (3-5 of 16 winners not drafted
     * that spring). aa1: measured upper bound, 61 of 298 consensus selections were underclassmen not drafted that spring.
     * aa2 and kicker: AFLS estimate (a Lou Groza winner is rarely outside the class; 14 of 16 were just undrafted).
     */
    outside: {
      player: 0.31,
      qb: 0.25,
      rb: 0.25,
      receiver: 0.31,
      lineman: 0.25,
      defense: 0.22,
      kicker: 0.05,
      aa1: 0.2,
      aa2: 0.15,
    } as Record<Honor, number>,
  },
};
