/**
 * A prospect's line for one college game (`docs/superpowers/specs/2026-12-02-draft-class-season-design.md`, "His
 * line"): position-shaped, from his rating that week, his role at his school and both schools' play that day, plus a
 * draw. Season totals are tuned to `COLLEGE.lines` (a typical first-round starter's season, so a man at the reference
 * rating on a typical offense who starts every game lands on them); no stat is ever negative. Pure but for the draws
 * from the rng it is handed.
 */
import { COLLEGE } from './collegeTuning';
import type { Rng } from './rng';
import type { CollegeLine, CollegeStat, Position } from './types';

/** The overall a first-round starter holds at his position (AFLS estimate, read off the class and tuned in Task 13). */
export const REF_OVR = 12.5;
/** Each rating point above the reference lifts a volume stat by this share (AFLS estimate). */
const SKILL_LEAN = 0.14;
/** A typical school's points in a game, for the offense's share (AFLS estimate). */
const TYPICAL_POINTS = 32;
const GAMES = 12;

/** The stats a position's line carries (the spec's table). */
export const LINE_STATS: Record<Position, readonly CollegeStat[]> = {
  QB: ['cmp', 'att', 'passYds', 'passTd', 'int', 'rushYds'],
  RB: ['rushAtt', 'rushYds', 'rushTd', 'rec', 'recYds'],
  WR: ['rec', 'recYds', 'recTd'],
  TE: ['rec', 'recYds', 'recTd'],
  OL: ['gs'],
  DT: ['tkl', 'tfl', 'sacks'],
  EDGE: ['tkl', 'tfl', 'sacks'],
  LB: ['tkl', 'tfl', 'sacks', 'defInt'],
  CB: ['tkl', 'defInt', 'pd'],
  S: ['tkl', 'defInt', 'pd'],
  K: ['fgm', 'fga', 'fgLong'],
  P: ['punts', 'puntAvg'],
};

/** What he gives a game: the share of a starter's work his rank at the position at his school earns. */
export function roleShare(position: Position, rank: number, starters: number): number {
  if (position === 'QB' || position === 'K' || position === 'P') return rank === 0 ? 1 : 0.1;
  return rank < starters ? 1 : rank < starters * 2 ? 0.5 : 0.25;
}

export interface LineScene {
  position: Position;
  /** His overall in the game's week (`ratingsAtWeek`). */
  ovr: number;
  role: number;
  /** His school's strength less the opponent's. */
  diff: number;
  us: number;
  them: number;
}

/** A count with this mean: Poisson for a small one, a rounded normal for a big one. */
function count(rng: Rng, mean: number): number {
  if (mean <= 0) return 0;
  if (mean > 20) return Math.max(0, Math.round(rng.normal(mean, Math.sqrt(mean))));
  const limit = Math.exp(-mean);
  let k = 0;
  let p = rng.next();
  while (p > limit) {
    k++;
    p *= rng.next();
  }
  return k;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const whole = (x: number) => Math.max(0, Math.round(x));

export function rollLine(rng: Rng, s: LineScene): CollegeLine {
  const L = COLLEGE.lines[s.position] ?? {};
  const f = Math.exp(SKILL_LEAN * (s.ovr - REF_OVR));
  const gap = s.ovr - REF_OVR;
  // The offense's day (his school's strength and what it scored) and the defense's (the other side's points kept down).
  const off = Math.exp(0.05 * s.diff) * clamp((s.us + 12) / (TYPICAL_POINTS + 12), 0.5, 1.6) ** 0.8;
  const def = Math.exp(0.04 * s.diff) * clamp((TYPICAL_POINTS + 12) / (s.them + 12), 0.6, 1.5) ** 0.5;
  const per = (stat: CollegeStat) => (L[stat] ?? 0) / GAMES;
  switch (s.position) {
    case 'QB': {
      const att = count(rng, per('att') * s.role * off ** 0.5 * f ** 0.4);
      const pct = clamp(rng.normal(per('cmp') / per('att') + 0.015 * gap, 0.07), 0.3, 0.85);
      const cmp = Math.min(att, whole(att * pct));
      const ypc = clamp(rng.normal(((L.passYds ?? 0) / (L.cmp ?? 1)) * off ** 0.3 + 0.4 * gap, 2), 4, 24);
      return {
        cmp,
        att,
        passYds: whole(cmp * ypc),
        passTd: count(rng, per('passTd') * s.role * off * f),
        int: count(rng, 0.7 * s.role * (att / 33) * Math.exp(-0.1 * gap)),
        rushYds: whole(rng.normal(20 * s.role * off, 22)),
      };
    }
    case 'RB': {
      const rushAtt = count(rng, per('rushAtt') * s.role * off ** 0.5 * f ** 0.5);
      const ypc = clamp(rng.normal(((L.rushYds ?? 0) / (L.rushAtt ?? 1)) * off ** 0.3 + 0.25 * gap, 1.6), 0.5, 12);
      const rec = count(rng, (25 / GAMES) * s.role * off * f);
      return {
        rushAtt,
        rushYds: whole(rushAtt * ypc),
        rushTd: count(rng, per('rushTd') * s.role * off * f),
        rec,
        recYds: whole(rec * rng.normal(7.5, 2.5)),
      };
    }
    case 'WR':
    case 'TE': {
      const rec = count(rng, per('rec') * s.role * off * f);
      const ypr = clamp(rng.normal(((L.recYds ?? 0) / (L.rec ?? 1)) * off ** 0.3 + 0.4 * gap, 3.5), 3, 35);
      return { rec, recYds: whole(rec * ypr), recTd: count(rng, per('recTd') * s.role * off * f) };
    }
    case 'OL':
      return { gs: s.role >= 1 ? 1 : 0 };
    case 'DT':
    case 'EDGE':
    case 'LB':
    case 'CB':
    case 'S': {
      const line: CollegeLine = {};
      const volume = s.role * def ** 0.5 * f ** 0.5;
      for (const stat of LINE_STATS[s.position]) {
        // A linebacker's picks are not in the typical-season table (AFLS estimate: two a season).
        const base = stat === 'defInt' && s.position === 'LB' ? 2 / GAMES : per(stat);
        line[stat] = count(rng, base * (stat === 'tkl' ? volume : s.role * def * f));
      }
      return line;
    }
    case 'K': {
      const fga = count(rng, per('fga') * s.role * clamp((s.us + 12) / (TYPICAL_POINTS + 12), 0.5, 1.6));
      const pct = clamp(rng.normal(0.8 + 0.02 * gap, 0.1), 0.3, 1);
      const fgm = Math.min(fga, whole(fga * pct));
      return {
        fgm,
        fga,
        ...(fgm > 0 ? { fgLong: whole(clamp(rng.normal(30 + 1.8 * gap + 3 * fgm, 5), 19, 62)) } : {}),
      };
    }
    case 'P': {
      const punts = count(rng, per('punts') * s.role * clamp((TYPICAL_POINTS + 12) / (s.us + 12), 0.7, 1.4));
      return {
        punts,
        ...(punts > 0
          ? { puntAvg: Math.round(clamp(rng.normal((L.puntAvg ?? 44) + 1.2 * gap, 3.5), 30, 60) * 10) / 10 }
          : {}),
      };
    }
  }
}
