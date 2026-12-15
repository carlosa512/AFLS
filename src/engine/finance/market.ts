/**
 * The contract market: what a player is worth as a share of the cap, the rookie wage scale,
 * minimum salaries and franchise-tag values. Anchored to 2021–2026 NFL deals (see
 * docs/research): elite QBs ≈ 20% of the cap, elite non-QBs 13–17%.
 */
import { ageShift } from '../aging';
import { playerOvr, STARTERS } from '../positions';
import { clamp } from '../rng';
import type { League, Player, Position } from '../types';
import { POSITIONS } from '../types';

/** 2026 salary cap, in $K. */
export const BASE_CAP = 301_200;

/** Top-of-market APY as a share of the cap, by position. */
export const TOP_APY_PCT: Record<Position, number> = {
  QB: 0.21,
  EDGE: 0.155,
  WR: 0.14,
  DT: 0.13,
  OL: 0.095,
  CB: 0.11,
  LB: 0.075,
  S: 0.075,
  TE: 0.065,
  RB: 0.055,
  K: 0.02,
  P: 0.013,
};

/** 2026 minimum salaries by credited seasons (0, 1, 2, 3, 4–6, 7+), in $K. */
const MIN_BY_EXPERIENCE = [885, 1030, 1105, 1170, 1255, 1255, 1255, 1415];

/** League minimum for a player with `experience` seasons, scaled with the cap. */
export function minSalary(experience: number, cap: number): number {
  const base = MIN_BY_EXPERIENCE[Math.min(experience, MIN_BY_EXPERIENCE.length - 1)];
  return Math.round((base * cap) / BASE_CAP);
}

/** The highest league minimum, a long-time veteran's: room for it covers any minimum deal. */
export const topMinimum = (cap: number): number => minSalary(MIN_BY_EXPERIENCE.length - 1, cap);

/**
 * The market is relative: pay follows where a player ranks among everyone at his position,
 * measured in "starting jobs" (rank / number of starters league-wide). It is flat at the top
 * (the 10th-best QB earns close to the best) and falls off a cliff below starter level.
 */
export function payTier(position: Position, rank: number): number {
  const q = rank / (32 * STARTERS[position]);
  const [mid, width] = position === 'QB' ? [0.72, 0.12] : [0.27, 0.26];
  const logistic = (x: number) => 1 / (1 + Math.exp((x - mid) / width));
  return 0.88 * (logistic(q) / logistic(0)) + 0.12 * Math.exp(-1.6 * q);
}

/** Sorted overalls (best first) of every active player at each position: the comps. */
export interface Market {
  cap: number;
  ovrs: Record<Position, number[]>;
}

const marketCache = new WeakMap<League, { key: string; market: Market }>();

export function leagueMarket(league: League): Market {
  // Signings and releases move players between teams, not in or out of the pool, so they don't change ranks.
  const key = `${league.season}:${league.phase}:${league.nextPlayerId}:${league.draftClass.length}`;
  const hit = marketCache.get(league);
  if (hit && hit.key === key) return hit.market;
  const market = buildMarket(league);
  marketCache.set(league, { key, market });
  return market;
}

/**
 * The comps as they stand right now, cached nowhere. For a reader that must leave no trace (`morale.ts`): the cache's
 * key can't see ratings that move inside a phase, so whoever fills it first decides what the AI's pay reads see.
 */
export function buildMarket(league: League): Market {
  const ovrs = Object.fromEntries(POSITIONS.map((p) => [p, [] as number[]])) as Record<Position, number[]>;
  const prospects = new Set(league.draftClass);
  for (const p of Object.values(league.players))
    if (!p.retired && !prospects.has(p.id)) ovrs[p.position].push(playerOvr(p));
  for (const list of Object.values(ovrs)) list.sort((a, b) => b - a);
  return { cap: league.caps[league.season], ovrs };
}

/** Forget the pay comps: a position change moves a player between lists, which the cache key can't see. */
export const resetLeagueMarket = (league: League) => marketCache.delete(league);

/**
 * Runs `fn` and leaves the market cache as it found it: for a step inside the morale step that reads pay (the contract
 * threads, `threadStep.ts`), so whatever it fills mid-phase can't decide what the AI's pay reads see later.
 */
export function leavingMarket<T>(league: League, fn: () => T): T {
  const had = marketCache.get(league);
  marketCache.delete(league);
  try {
    return fn();
  } finally {
    if (had) marketCache.set(league, had);
    else marketCache.delete(league);
  }
}

/** How many players at the position are better (0 = the best). */
export function positionRank(market: Market, player: Player): number {
  const list = market.ovrs[player.position];
  const ovr = playerOvr(player);
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] > ovr + 1e-9) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Ageing veterans get shorter, cheaper deals; quarterbacks and kickers age later. */
export function ageFactor(position: Position, age: number): number {
  const a = age - ageShift(position);
  if (a <= 29) return 1;
  return Math.max(0.45, 1 - (a - 29) * 0.11);
}

/** Expected APY on the open market, in $K. */
export function marketApy(market: Market, player: Player): number {
  const tier = payTier(player.position, positionRank(market, player));
  const value = TOP_APY_PCT[player.position] * market.cap * tier * ageFactor(player.position, player.age);
  return Math.max(minSalary(player.experience, market.cap), Math.round(value));
}

/** Years a player wants: young players lock in long deals, veterans take what they can get. */
/** How much a deal matters, by its APY as a share of the cap: a share on a bound goes up. */
export type DealTier = 'key' | 'role' | 'depth';
export const dealTier = (share: number): DealTier => (share >= 0.02 ? 'key' : share >= 0.008 ? 'role' : 'depth');

/**
 * Years a deal runs, by what it pays (rows, its APY as a share of the cap: under 0.8%, 0.8–2%, 2–5%, 5–10%, 10%+) and
 * then the player's age on his position's clock (columns: 25 or younger, 26–27, 28–29, 30–31, 32+). The NFL sets a
 * deal's length by worth: its veteran deals 2018–21 ran 1.2 years at under 0.8% of the cap, 1.4 at 0.8–2%, 2.3 at 2–5%,
 * 3.1 at 5–10% and 3.8 above (`docs/research/free-agency-market.md`). Set by age alone, AFLS locked its cheap and
 * mid-priced players up for three years or more, and few of their deals ended in a spring (project B, 2026-11-15).
 * One object so a probe can try another table.
 */
export const DEAL_YEARS = {
  shares: [0.008, 0.02, 0.05, 0.1],
  ages: [25, 27, 29, 31],
  years: [
    [2, 1, 1, 1, 1],
    [2, 2, 1, 1, 1],
    [3, 3, 3, 2, 1],
    [4, 4, 3, 2, 2],
    [5, 4, 4, 3, 2],
  ],
};

/** Years a deal at `share` of the cap runs for this player (1–5): worth first, then age on his position's clock. */
export function dealYears(player: Pick<Player, 'age' | 'position'>, share: number): number {
  const a = player.age - ageShift(player.position);
  const row = DEAL_YEARS.shares.filter((s) => share >= s).length;
  const col = DEAL_YEARS.ages.filter((x) => a > x).length;
  return DEAL_YEARS.years[row][col];
}

/**
 * The most of a deal's value a front office puts in the signing bonus: real ones run 10-35% of it, the
 * cap-aggressive end of that range for GMs who push money into later years. The rest of a guarantee
 * goes into base salary, which a release only leaves behind for the years it covers.
 */
export const maxBonusShare = (capAggression: number) => 0.2 + 0.15 * capAggression;

/** Share of the total value a player's agent wants guaranteed. Stars push hardest. */
export function guaranteeAsk(market: Market, player: Player): number {
  const tier = payTier(player.position, positionRank(market, player));
  return clamp(0.12 + 0.55 * tier * ageFactor(player.position, player.age), 0.1, 0.7);
}

// ───────── rookie wage scale ─────────

/** Slotted APY for an overall pick (2026-ish: No. 1 ≈ $11M, end of round 1 ≈ $3.6M, Day 3 near the minimum). */
export function rookieApy(overall: number, cap: number): number {
  const v = 10_200 * Math.exp(-(overall - 1) / 21) + 1_050;
  return Math.round((v * cap) / BASE_CAP);
}

/** Share of a rookie deal paid as signing bonus: two-thirds at the top, a sliver late. */
export function rookieBonusShare(overall: number): number {
  return clamp(0.66 - (overall - 1) * 0.0035, 0.04, 0.66);
}

// ───────── tags & options ─────────

/** Average market APY of the players ranked `from`..`to` (0-based) at a position. */
function rankBandApy(position: Position, cap: number, from: number, to: number): number {
  let sum = 0;
  for (let r = from; r <= to; r++) sum += payTier(position, r);
  return (TOP_APY_PCT[position] * cap * sum) / (to - from + 1);
}

/**
 * The real formula averages five years of top cap hits, which lag the market: 2026 tags sit at
 * roughly 60–65% of top APY (QB 14.6% of the cap vs 21%). This applies that lag to today's market.
 */
const TAG_LAG = 0.65;

/**
 * Non-exclusive franchise tag, never below 120% of the player's prior salary. A second tag
 * pays 120% of the prior; a third the greater of 144% or the QB tag.
 */
export function franchiseTagValue(league: League, player: Player, priorSalary: number): number {
  const cap = league.caps[league.season];
  const tag = Math.max(...pricedAs(league, player).map((pos) => TAG_LAG * rankBandApy(pos, cap, 0, 4)));
  const tags = player.tagCount ?? 0;
  if (tags >= 2) return Math.round(Math.max(priorSalary * 1.44, TAG_LAG * rankBandApy('QB', cap, 0, 4)));
  return Math.round(Math.max(tag, priorSalary * 1.2));
}

/** Fifth-year option salary for a first-round pick after three seasons. Pro Bowls don't exist yet, so rank stands in. */
export function fifthYearOptionValue(league: League, player: Player): number {
  return Math.max(...pricedAs(league, player).map((position) => optionAt(league, { ...player, position })));
}

/**
 * The positions a tag or option is priced at: his own, and for two league years after a position change
 * the one he left too, the higher price winning. A move to a cheaper position can't be timed to tag him cheaply.
 */
function pricedAs(league: League, player: Player): Position[] {
  const left = (player.moves ?? []).filter((m) => m.season >= league.season - 2).map((m) => m.from);
  return [...new Set([player.position, ...left])];
}

function optionAt(league: League, player: Player): number {
  const cap = league.caps[league.season];
  const rank = positionRank(leagueMarket(league), player);
  const starters = 32 * STARTERS[player.position];
  if (rank < Math.max(3, starters * 0.08)) return Math.round(TAG_LAG * rankBandApy(player.position, cap, 0, 4)); // like 2+ Pro Bowls
  if (rank < Math.max(6, starters * 0.18)) return Math.round(TAG_LAG * 0.87 * rankBandApy(player.position, cap, 0, 9)); // 1 Pro Bowl
  if (rank < starters) return Math.round(TAG_LAG * rankBandApy(player.position, cap, 2, 19)); // playing-time tier
  return Math.round(TAG_LAG * rankBandApy(player.position, cap, 2, 24));
}
