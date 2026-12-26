/**
 * What things are worth in a trade, on one scale: draft-chart points (docs/TRADES.md, "Value v2").
 *
 * - Picks: a blend of the Jimmy Johnson (steep) and Fitzgerald-Spielberger (flat) charts by GM style,
 *   future picks discounted per year and projected from team strength, never a flat "mid-round"
 *   guess (the bad-team future-first exploit).
 * - Players: talent × control × lens and the market's pay for it, counted by the role he'd have on
 *   *this* depth chart, less the salary still owed, weighed by the club's cap room. Talent is his game as the club reads it,
 *   control the seasons it holds him (this one only for what's left of it), the lens how a contender
 *   or a rebuilder weighs a veteran. A star behind a star adds little; a starter for a team with a
 *   hole adds all of him.
 * - Market value: the same through a league-average lens, what the league would pay. Sellers hold
 *   out for most of it, so a starter never goes for a seventh-round pick.
 */
import { aiGm, draftedBy, habitOn } from '../gmHabits';
import { workEthicOf } from '../traits';
import { ageShift } from '../aging';
import { growsUntil } from '../development';
import { CONTESTS } from '../attributes';
import { coachingFor, effectOf, teamScheme, type Coaching } from '../coaching';
import { paidShare, weeksPaid } from '../finance/cap';
import { isExpired, yearsLeft } from '../finance/contract';
import { marketApy, minSalary } from '../finance/market';
import { injuryRisk } from '../injuries';
import { contenderScore, willExtend } from '../offseason/negotiation';
import { futureWeight, outlookOf } from '../outlook';
import { playerOvr, ROSTER_TEMPLATE, STARTERS } from '../positions';
import { fitContests } from '../schemes';
import { characterRead, projectedCeiling, quirkWorth, trueQuirkWorth, type CharacterRead } from '../scouting';
import { clamp } from '../rng';
import { teamRatings } from '../roster';
import { computeRecords, winPct } from '../season/standings';
import type { Attribute, DraftPick, GmTraits, League, Player, Position, Team } from '../types';
import { POSITIONS } from '../types';
import { capRoom, ovrOf, rosterOf, tradeContext, type TradeContext } from './context';

// ───────── pick value ─────────

const JJ: [number, number][] = [
  [1, 3000],
  [2, 2600],
  [3, 2200],
  [4, 1800],
  [5, 1700],
  [10, 1300],
  [16, 1000],
  [20, 850],
  [24, 740],
  [28, 660],
  [32, 590],
  [33, 580],
  [48, 420],
  [64, 270],
  [96, 116],
  [141, 36],
  [200, 11],
  [257, 2],
];
const FS: [number, number][] = [
  [1, 3000],
  [32, 1244],
  [33, 1228],
  [141, 492],
  [200, 315],
  [257, 200],
];

/** Log-linear interpolation between chart anchors. */
function chart(anchors: [number, number][], pick: number): number {
  const p = clamp(pick, 1, 257);
  for (let i = 1; i < anchors.length; i++) {
    const [x1, y1] = anchors[i];
    const [x0, y0] = anchors[i - 1];
    if (p <= x1) {
      const t = (p - x0) / (x1 - x0);
      return Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0)));
    }
  }
  return anchors[anchors.length - 1][1];
}

export const jimmyJohnson = (pick: number) => chart(JJ, pick);
export const fitzgeraldSpielberger = (pick: number) => chart(FS, pick);

/**
 * A GM's value for a pick slot: old-school GMs lean on the steep chart, analytics GMs toward the flat
 * one. The blend is geometric, so the flat chart bends the curve without becoming another currency:
 * players are valued on the steep chart's scale, and an arithmetic blend made a seventh-round pick
 * worth a starter to an analytics GM (about 220 points). Here a seventh is about 11 points to an
 * old-school GM and 33 to an analytics one, who still prizes Day 2 (No. 48: about 1.5 times as much).
 */
export function pickChartValue(overall: number, gm: Pick<GmTraits, 'pickChart'>): number {
  const flat = gm.pickChart === 'johnson' ? 0.1 : 0.4;
  return Math.exp((1 - flat) * Math.log(jimmyJohnson(overall)) + flat * Math.log(fitzgeraldSpielberger(overall)));
}

/** The next draft to be held: this league year's until it happens, then next year's. */
export function nextDraftSeason(league: League): number {
  const before = league.phase === 'resign' || league.phase === 'freeAgency' || league.phase === 'draft';
  return before ? league.season : league.season + 1;
}

/** Each team's draft-order score from record and roster strength: the lower, the earlier it picks. */
function draftScores(league: League): number[] {
  const records = computeRecords(league);
  const played = [...records.values()].some((r) => r.w + r.l + r.t > 0);
  return league.teams.map((t) => {
    const r = records.get(t.id)!;
    const s = (teamRatings(league, t).overall - 12.5) / 2;
    return played && league.phase === 'regular' ? 0.6 * (winPct(r.w, r.l, r.t) - 0.5) * 4 + 0.4 * s : s;
  });
}

/**
 * Scores for callers without a context (pick labels on a screen), kept until the calendar moves or a
 * roster move is logged. AI decisions always bring their own context, so they never read this.
 */
const scoreCache = new WeakMap<League, { key: string; scores: number[] }>();
function scoresFor(league: League, ctx?: TradeContext): number[] {
  if (ctx) return (ctx.slotScores ??= draftScores(league));
  const last = league.transactions[league.transactions.length - 1];
  const key = `${league.season}:${league.phase}:${league.week}:${league.faDay}:${league.transactions.length}:${last?.text ?? ''}`;
  const hit = scoreCache.get(league);
  if (hit && hit.key === key) return hit.scores;
  const scores = draftScores(league);
  scoreCache.set(league, { key, scores });
  return scores;
}

/** Where a team's pick is expected to land in each round (1 = first), from record and roster strength. */
export function projectedSlot(league: League, teamId: number, draftSeason: number, ctx?: TradeContext): number {
  const scores = scoresFor(league, ctx);
  const rank = scores.filter((s) => s < scores[teamId]).length + 1;
  // Further-out drafts regress toward the middle: rosters change.
  const yearsOut = Math.max(0, draftSeason - nextDraftSeason(league));
  return Math.round(16.5 + (rank - 16.5) * 0.6 ** yearsOut);
}

export function pickOverall(league: League, pick: DraftPick, ctx?: TradeContext): number {
  return pick.overall ?? (pick.round - 1) * 32 + projectedSlot(league, pick.originalTeamId, pick.season, ctx);
}

/** A pick's value to `gm`: chart value at its (projected) slot, discounted per year out. Memoized per GM in a context. */
export function pickValue(league: League, pick: DraftPick, gm: GmTraits, ctx?: TradeContext): number {
  const memo = ctx && (ctx.pickValues ??= new Map()).get(gm);
  const hit = memo?.get(pick.id);
  if (hit !== undefined) return hit;
  const yearsOut = Math.max(0, pick.season - nextDraftSeason(league));
  const value = pickChartValue(pickOverall(league, pick, ctx), gm) * (1 - gm.futureDiscount) ** yearsOut;
  if (ctx) {
    if (memo) memo.set(pick.id, value);
    else ctx.pickValues!.set(gm, new Map([[pick.id, value]]));
  }
  return value;
}

/** The league's going rate for a pick at this overall slot in the coming draft: the curve `goingRate` discounts by years out. */
export function slotRate(slot: number): number {
  return Math.exp(0.75 * Math.log(jimmyJohnson(slot)) + 0.25 * Math.log(fitzgeraldSpielberger(slot)));
}

/**
 * The league's going rate for a pick: a chart midway between the two GM styles' and a quarter off a
 * year (the NFL's "a round later"), memoized per pass like `pickValue`. A GM prices what a pick does for *him* on his own chart, but he
 * knows what the league pays for one: a seller's floor is counted in this, so a GM whose chart prizes
 * picks can't be talked into taking less than the league would pay for his player.
 */
export function goingRate(league: League, pick: DraftPick, ctx?: TradeContext): number {
  const hit = ctx?.goingRates?.get(pick.id);
  if (hit !== undefined) return hit;
  const slot = pickOverall(league, pick, ctx);
  const yearsOut = Math.max(0, pick.season - nextDraftSeason(league));
  const value = slotRate(slot) * 0.75 ** yearsOut;
  if (ctx) (ctx.goingRates ??= new Map()).set(pick.id, value);
  return value;
}

/**
 * A pick in words. A pick not yet made shows where it projects ("proj. No. 31") unless `projected` is off:
 * mail is filed once and read later, when a projection would be stale, so it leaves that to the live card.
 */
export const pickLabel = (league: League, pick: DraftPick, opts: { projected?: boolean } = {}) =>
  `${pick.season} round ${pick.round}${pick.comp ? ' comp pick' : ''}${
    pick.overall
      ? ` (No. ${pick.overall})`
      : opts.projected === false
        ? ''
        : ` (proj. No. ${pickOverall(league, pick)})`
  }${pick.originalTeamId !== pick.ownerId ? ` · via ${league.teams[pick.originalTeamId].abbrev}` : ''}`;

// ───────── player value ─────────

/** How much a position counts in a trade, before the player: quarterbacks most, specialists least. */
export const POSITION_TRADE: Record<Position, number> = {
  QB: 1,
  EDGE: 0.75,
  WR: 0.7,
  CB: 0.65,
  DT: 0.65,
  OL: 0.6,
  LB: 0.45,
  S: 0.45,
  TE: 0.45,
  RB: 0.4,
  K: 0.1,
  P: 0.08,
};
/**
 * Pick-chart points per $1K of contract surplus: $40K ≈ one point, so a dead $16M contract costs about
 * a second-round pick to move (the Texans paid one, plus a sixth, to send Brock Osweiler to Cleveland).
 */
export const POINTS_PER_K = 1 / 40;
/**
 * A front office trusts its read of one of your players (or a free agent) halfway, and never by more
 * than this many overall points either way. Shopping a player to 31 teams finds the one that likes him
 * most, as it should, but for at most about 20% more value, not a fantasy price.
 */
const TRADE_TRUST = 0.5;
export const TRADE_BAND = 0.35;
/**
 * Between two AI front offices each one trades on its scouts' read in full, within a point of the
 * truth: their misses are where the market's honest bad deals come from. The seller still prices on
 * its own exact read, so an optimistic buyer makes a deal happen, not a fantasy price. Your players
 * keep the narrow band above, so you can't shop one to whichever club overrates him most.
 */
const AI_TRUST = 1;
export const AI_BAND = 1;

/** How far `team` trusts its read of another club's player: in full for an AI club's player, halfway for yours. */
function trustOf(league: League, team: Team, p: Player): { trust: number; band: number } {
  const ai =
    team.id !== league.userTeamId && p.teamId != null && p.teamId !== league.userTeamId && p.teamId !== team.id;
  return ai ? { trust: AI_TRUST, band: AI_BAND } : { trust: TRADE_TRUST, band: TRADE_BAND };
}
/** `team`'s bounded read of his overall today: the part of `readPlayer` a first look at another team's player needs. */
export function readOvr(ctx: TradeContext, team: Team, p: Player): number {
  const own = ovrOf(ctx, p);
  const { trust, band } = trustOf(ctx.league, team, p);
  return own + clamp(trust * (ctx.view(team.id, p).ovr - own), -band, band);
}
/** Seasons of control, weighted: next year counts less than this one, the year after less again. */
const CONTROL = [1, 0.75, 0.55];
const CONTROL_FULL = CONTROL.reduce((a, b) => a + b, 0);
/** The exclusive re-sign window on a deal that ends this league year, in shares of full control. */
const RIGHTS = 0.15;
/**
 * The years an offseason buyer adds by extending him on arrival (`willExtend`), in shares of full
 * control: about a second season's, at the market's pay. A player who'd rather test the market goes for less.
 */
const EXTENSION = 0.25;
/** How a room counts its players, best first: starters in full, the top backup at 0.35, the rest of a normal room at 0.2, extras barely. */
const BACKUP = 0.35;
const DEPTH = 0.2;
const CLUTTER = 0.05;

/** Talent plus half the room left to grow, for a player still in his growth years (`growsUntil`). */
const effective = (p: Pick<Player, 'age' | 'position'>, ovr: number, pot: number) =>
  ovr + (p.age < growsUntil(p.position) ? Math.max(0, pot - ovr) * 0.5 : 0);

function ageMultiplier(p: Player): number {
  const a = p.age - ageShift(p.position);
  if (a <= 25) return 1.15;
  if (a <= 28) return 1;
  return Math.max(0.3, 1 - (a - 28) * 0.15);
}

/** Share of this league year's football still to be played: all of it in the offseason, none once the regular season is done. */
export function seasonShare(league: League): number {
  if (league.phase === 'regular') return clamp(1 - weeksPaid(league) / 18, 0, 1);
  if (league.phase === 'playoffs' || league.phase === 'complete') return 0;
  return 1;
}

/**
 * The control a contract gives, as a share of three full seasons: this one only for what's left of
 * it, and an expiring deal adds the re-sign window. A full offseason reads about 0.6 for one year
 * left, 0.76 for two and 1 for three or more; an expiring veteran at the deadline about 0.37.
 */
export function control(league: League, p: Player): number {
  const c = p.contract;
  if (!c || isExpired(c, league.season)) return 0;
  const left = Math.min(CONTROL.length, yearsLeft(c, league.season));
  let w = CONTROL[0] * seasonShare(league);
  for (let i = 1; i < left; i++) w += CONTROL[i];
  return w / CONTROL_FULL + (left <= 1 ? RIGHTS : 0);
}

/** Share of a new deal's APY that lands on next year's cap (the bonus is spread). */
const YEAR_ONE = 0.85;

/** Whether a team has the room next league year to re-sign a player at the market's price for him. */
export function canAfford(ctx: TradeContext, teamId: number, p: Player): boolean {
  return capRoom(ctx, teamId, ctx.league.season + 1) >= YEAR_ONE * marketApy(ctx.market, p);
}

/** Effective contention focus: the GM's temperament nudged by where the roster actually is. */
const winNowOf = (league: League, team: Team) =>
  clamp(team.gm.winNow * 0.6 + contenderScore(league, team.id) * 0.4, 0, 1);

/** A player as one front office reads him. */
export interface PlayerRead {
  id: number;
  /** The overall it ranks him at: exact for its own players, its bounded read of anyone else's. */
  ovr: number;
  /** Where it sees him headed over the next three seasons (`outlook.ts`): who starts in its plans. */
  outlook: number;
  /** Talent × control: what his play is worth over the seasons it would hold him. */
  base: number;
  /**
   * The seasons this buyer would add by extending him on arrival (`EXTENSION`): his own deal with the
   * player, so it counts in his rooms but not in what the league would pay (`marketValue`).
   */
  extension: number;
  /** The contender's premium on a veteran, or the rebuilder's discount. */
  lens: number;
  /** His contract (`contractTerms`): the market's pay for a player of his rank, and the salary still owed. */
  pay: number;
  cost: number;
  /** The parts of `pay` and `cost` that fall in this league year. */
  payNow: number;
  costNow: number;
}

/**
 * `team`'s read of a player. `truth` reads his real ratings instead (for tests and analysis, never
 * for AI decisions). Memoized in the context: a read doesn't change within a pass.
 */
export function readPlayer(ctx: TradeContext, team: Team, p: Player, truth = false): PlayerRead {
  const key = p.id * 128 + team.id * 2 + (truth ? 1 : 0);
  const memo = (ctx.reads ??= new Map()).get(key);
  if (memo) return memo;
  const { league } = ctx;
  const own = playerOvr(p);
  const young = p.age < growsUntil(p.position);
  // His real game: today's overall, half the growth his work ethic will really get out of him, his habits.
  const ceiling = young ? projectedCeiling(own, p.potential, workEthicOf(p)) : p.potential;
  const real = effective(p, own, ceiling) + trueQuirkWorth(p);
  let seen = real;
  let ovr = own;
  let character: CharacterRead | null | undefined;
  // A club knows its own veterans exactly: past 25 there's no ceiling left to guess and no habit it
  // hasn't seen, so its read is the truth and the scouting pass can be skipped.
  if (!truth && !(p.teamId === team.id && p.age > 25)) {
    // What this front office sees: exact for its own players (bar their ceilings), its scouts' read for anyone else.
    const view = ctx.view(team.id, p);
    character = young ? characterRead(league, team.id, p) : undefined;
    const readWork = young ? character?.workEthic : undefined;
    const misread =
      effective(p, view.ovr, young ? projectedCeiling(view.ovr, view.potMid, readWork) : view.potMid) +
      quirkWorth(league, team.id, p) -
      real;
    const { trust, band } = trustOf(league, team, p);
    seen = real + clamp(trust * misread, -band, band);
    // His place on its depth chart is judged the same bounded way.
    ovr = readOvr(ctx, team, p);
  }
  const talent = 3000 * Math.exp((seen - 18.5) * 0.55) * POSITION_TRADE[p.position] * ageMultiplier(p);
  let base = talent * control(league, p);
  // His club's re-sign window is worth something only if it can pay him: one with no room next year
  // for his ask sees him walk, so it would rather move him now (Mack to Chicago).
  if (p.teamId === team.id && !truth && yearsLeft(p.contract!, league.season) <= 1 && !canAfford(ctx, team.id, p))
    base -= talent * RIGHTS;
  // A buyer's read only: his own team re-signs him through the window (`RIGHTS`).
  const extension = p.teamId !== team.id && willExtend(league, p, team.id) ? talent * EXTENSION : 0;
  // Contenders pay for proven veterans; rebuilders don't.
  let lens = p.age >= 27 ? 1 + 0.4 * (winNowOf(league, team) - 0.5) : 1;
  lens *= 1 + 0.08 * schemeFit(ctx, team, p, truth);
  // What his coaches here would make of him: a staff that develops youth gets more of a young
  // player's ceiling, one that keeps veterans going gets more years from an old one.
  const coaching = coachingOf(ctx, team.id, p.position);
  if (p.age < growsUntil(p.position)) lens *= 1 + 0.33 * (coaching.rate - 1);
  else if (p.age - ageShift(p.position) >= 29) lens *= 1 - 0.25 * effectOf(coaching, p.position).aging;
  // The outlook only when a room ranks him: pricing him against the league never needs it.
  const read = {
    id: p.id,
    ovr,
    get outlook() {
      return outlookFor(ctx, team, p, truth, character);
    },
    base,
    extension,
    lens,
    ...contractTerms(ctx, p),
  };
  ctx.reads.set(key, read);
  return read;
}

/**
 * `team`'s outlook for a player (`outlook.ts`), on the same bounded read as the rest of `readPlayer`:
 * his overall, his room to grow (counted at half in his talent, so twice the band here), its read of
 * his body. Kept apart from the full read because a trade block sorts whole rosters by it. Memoized.
 */
export function outlookFor(
  ctx: TradeContext,
  team: Team,
  p: Player,
  truth = false,
  character?: CharacterRead | null,
): number {
  const key = p.id * 128 + team.id * 2 + (truth ? 1 : 0);
  const memo = (ctx.outlooks ??= new Map()).get(key);
  if (memo !== undefined) return memo;
  const { league } = ctx;
  const own = ovrOf(ctx, p);
  const young = p.age < growsUntil(p.position);
  const realGap = young ? Math.max(0, projectedCeiling(own, p.potential, workEthicOf(p)) - own) : 0;
  let ovr = own;
  let gap = realGap;
  // The scouts' read of his character (work ethic, body), once: the full read may have it already.
  const char = () => (character !== undefined ? character : (character = characterRead(league, team.id, p)));
  if (!truth && !(p.teamId === team.id && p.age > 25)) {
    const view = ctx.view(team.id, p);
    const { trust, band } = trustOf(league, team, p);
    ovr = own + clamp(trust * (view.ovr - own), -band, band);
    const viewGap = young ? Math.max(0, projectedCeiling(view.ovr, view.potMid, char()?.workEthic) - view.ovr) : 0;
    gap = realGap + clamp(trust * (viewGap - realGap), -2 * band, 2 * band);
  }
  // His own club's doctors read his body themselves. Anyone else goes on the injury reports, plus its
  // scouts' read for a young player it is reading anyway (a veteran's body shows in his history).
  const risk = injuryRisk(league, team.id, p, p.teamId === team.id ? undefined : young ? char() : null).tier;
  const futures = (ctx.futures ??= new Map());
  let future = futures.get(team.id);
  if (future === undefined) futures.set(team.id, (future = futureWeight(winNowOf(league, team))));
  const out = outlookOf(p.position, p.age, ovr, gap, risk, future);
  ctx.outlooks.set(key, out);
  return out;
}

/** Each team's coaching for a position, read once per pass. */
function coachingOf(ctx: TradeContext, teamId: number, pos: Position): Coaching {
  const key = teamId * 16 + POSITIONS.indexOf(pos);
  const memo = (ctx.coaching ??= new Map()).get(key);
  if (memo) return memo;
  const c = coachingFor(ctx.league, teamId, pos);
  ctx.coaching.set(key, c);
  return c;
}

/**
 * How well a player's game suits what the team's coordinators run: −1 … 1, his read of the skills
 * the scheme leans on at his position against his overall (three points either way is the most it
 * counts). A deep-passing offense pays more for a deep threat, a 3-4 front for an edge who sets the edge.
 */
function schemeFit(ctx: TradeContext, team: Team, p: Player, truth: boolean): number {
  const scheme = (ctx.schemes ??= new Map()).get(team.id) ?? teamScheme(ctx.league, team.id);
  ctx.schemes.set(team.id, scheme);
  const contests = fitContests(scheme, p.position);
  if (!contests.length) return 0;
  const exact = truth || p.teamId === team.id;
  const view = exact ? null : ctx.view(team.id, p);
  const rating = (a: Attribute) => (view ? view.ratings[a].value : p.ratings[a]);
  const values = contests.map((c) => {
    const w: Partial<Record<Attribute, number>> = CONTESTS[c].weights;
    return (Object.keys(w) as Attribute[]).reduce((sum, a) => sum + rating(a) * w[a]!, 0);
  });
  const ovr = view ? view.ovr : playerOvr(p);
  return clamp((values.reduce((a, b) => a + b, 0) / values.length - ovr) / 3, -1, 1);
}

/** How a room counts its player at a whole depth-chart rank (0 is the first starter). */
const roleAtRank = (k: number, pos: Position) =>
  k < STARTERS[pos] ? 1 : k === STARTERS[pos] ? BACKUP : k < ROSTER_TEMPLATE[pos] ? DEPTH : CLUTTER;

/**
 * How a room counts a player at a (fractional) depth-chart rank: in full as a starter, 0.35 as the
 * top backup, 0.2 deeper in a normal room, barely past it. The hottest call in a verdict, so it
 * makes no closure per call.
 */
function roleAt(rank: number, pos: Position): number {
  const k = Math.floor(rank);
  const at = roleAtRank(k, pos);
  return at + (roleAtRank(k + 1, pos) - at) * (rank - k);
}

/**
 * Overall points over which a depth-chart battle is a coin flip. Two players a fraction of a point
 * apart share the job in proportion, so a misread of a few tenths moves a player's value a little,
 * never across a cliff: shopping him to 31 teams can't find one that thinks he's a starter by a hair.
 */
const RANK_SPREAD = 0.75;

/**
 * What a room of players at one position is worth to its team: each player's play and the market's
 * pay for it in the role he'd have (his soft rank on its own read), less the salary owed whatever
 * his role, weighed by the team's `salaryWeight`. A starter on a cheap deal is a bargain; the same
 * deal on the bench is money spent on a backup.
 */
function roomValue(reads: readonly PlayerRead[], pos: Position, w: number, now = w): number {
  let value = 0;
  // The role it plans for him: where he's headed, not just where he is (a climbing 15 starts over a fading one).
  const ahead = reads.map((r) => r.outlook);
  for (let i = 0; i < reads.length; i++) {
    const r = reads[i];
    let rank = 0;
    for (let j = 0; j < reads.length; j++) if (j !== i) rank += 1 / (1 + Math.exp((ahead[i] - ahead[j]) / RANK_SPREAD));
    value +=
      roleAt(rank, pos) * ((r.base + r.extension) * r.lens + weighed(r.pay, r.payNow, w, now)) -
      weighed(r.cost, r.costNow, w, now);
  }
  return value;
}

/**
 * A room with newcomers (`join`) added to `stay`. A club can always keep a newcomer at the bottom of its
 * depth chart, so he never costs the room more than that: ranked on his outlook alone, a climber with
 * room to grow would push a fairly paid veteran down and bring less than the veteran's pay (the more
 * growth a club read in him, the less he'd be worth).
 */
function roomWith(stay: readonly PlayerRead[], join: readonly PlayerRead[], pos: Position, w: number, now = w): number {
  const ranked = roomValue([...stay, ...join], pos, w, now);
  if (!join.length) return ranked;
  let buried = roomValue(stay, pos, w, now);
  join.forEach(
    (r, i) =>
      (buried +=
        roleAt(stay.length + i, pos) * ((r.base + r.extension) * r.lens + weighed(r.pay, r.payNow, w, now)) -
        weighed(r.cost, r.costNow, w, now)),
  );
  return Math.max(ranked, buried);
}

/** A team's players at a position who are under contract, as it reads them. */
export function roomOf(ctx: TradeContext, team: Team, pos: Position, truth = false): PlayerRead[] {
  const season = ctx.league.season;
  return rosterOf(ctx, team.id)
    .filter((p) => p.position === pos && p.contract && !isExpired(p.contract, season))
    .map((p) => readPlayer(ctx, team, p, truth));
}

/**
 * A contract in points over (at most) the next four years, discounted 10% a year: `pay` is what the
 * market pays a player of his rank, `cost` the base salary still owed (the bonus stays behind in a
 * trade), both above the league minimum, this year only for what's left of it.
 */
function contractTerms(ctx: TradeContext, p: Player): { pay: number; cost: number; payNow: number; costNow: number } {
  const { league } = ctx;
  const c = p.contract;
  if (!c || isExpired(c, league.season)) return { pay: 0, cost: 0, payNow: 0, costNow: 0 };
  const market = marketApy(ctx.market, p);
  const min = minSalary(p.experience, ctx.market.cap);
  const share = seasonShare(league);
  const payNow = (market - min) * share;
  const costNow =
    (c.years.find((y) => y.season === league.season)?.base ?? 0) * (1 - paidShare(league, c)) - min * share;
  let pay = payNow;
  let cost = costNow;
  for (let i = 1; i < Math.min(4, yearsLeft(c, league.season)); i++) {
    const base = c.years.find((y) => y.season === league.season + i)?.base ?? 0;
    const d = 0.9 ** i;
    pay += (market - min) * d;
    cost += (base - min) * d;
  }
  return {
    pay: pay * POINTS_PER_K,
    cost: cost * POINTS_PER_K,
    payNow: payNow * POINTS_PER_K,
    costNow: costNow * POINTS_PER_K,
  };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * How much a dollar of salary weighs for a team, from its cap room this year and next against the
 * league's median: 1 for a typical team, down to 0.5 for one with room to burn, up to 2 for one
 * squeezed against the cap. A team in cap trouble pays to move a contract; a rich one takes it on for
 * a pick (the Osweiler trade).
 */
export function salaryWeight(ctx: TradeContext, teamId: number): number {
  if (!ctx.salaryWeights) {
    const { league } = ctx;
    // One median of both years' room, so the team in the middle weighs exactly 1: two medians taken apart
    // belong to different teams, and the middle one landed anywhere from 0.96 to 1.24.
    const room = league.teams.map((t) => 0.5 * capRoom(ctx, t.id) + 0.5 * capRoom(ctx, t.id, league.season + 1));
    const mid = median(room);
    const scale = 0.08 * league.caps[league.season];
    ctx.salaryWeights = room.map((r) => clamp(1 - (r - mid) / scale, 0.5, 2));
  }
  return ctx.salaryWeights[teamId];
}

/**
 * How much this league year's money weighs for a team (`salaryWeight` still weighs later years'). In
 * the offseason a squeezed team's room is worth more: what a cheap starter saves buys the next one in
 * free agency. In season there's nothing left to buy with it until the spring, so a tight cap counts
 * this year's dollars like anyone's, the pay a cheap starter saves and the salary a veteran brings
 * alike; at the deadline a capped contender was paying firsts for half a season of a rookie-deal
 * starter. A rich team still shrugs at them.
 */
export function nowWeight(ctx: TradeContext, teamId: number): number {
  const w = salaryWeight(ctx, teamId);
  return ctx.league.phase === 'regular' ? Math.min(1, w) : w;
}

/** A contract amount weighed by the team: this year's part at `now`, the years after at `w`. */
const weighed = (total: number, thisYear: number, w: number, now: number) => now * thisYear + w * (total - thisYear);

/**
 * What a player is worth to `team` in pick-chart points, as its front office sees him: the room at
 * his position with him against without him, plus his contract. `truth` values him on his real
 * ratings instead (for tests and analysis, never for AI decisions).
 */
export function playerValue(
  league: League,
  player: Player,
  team: Team,
  opts: { truth?: boolean; ctx?: TradeContext } = {},
): number {
  if (!player.contract || isExpired(player.contract, league.season)) return 0;
  const ctx = opts.ctx ?? tradeContext(league);
  const truth = !!opts.truth;
  const others = roomOf(ctx, team, player.position, truth).filter((r) => r.id !== player.id);
  const me = readPlayer(ctx, team, player, truth);
  const w = salaryWeight(ctx, team.id);
  const now = nowWeight(ctx, team.id);
  const v = roomWith(others, [me], player.position, w, now) - roomValue(others, player.position, w, now);
  // Brings His Guys Back: a man he drafted is worth a little more to him.
  const gm = habitOn(league, team, 'hisGuys') ? aiGm(league, team) : undefined;
  return gm && draftedBy(gm, player) ? v + (HIS_GUYS - 1) * Math.abs(v) : v;
}

/** Brings His Guys Back: the lift on a man the GM drafted. */
const HIS_GUYS = 1.08;

/**
 * A player's stakes to `team`: his play as a starter and what the market would pay for it, before his
 * own salary (a fixed bill whoever reads him). The scale a misread of him is measured against.
 */
export function grossWorth(ctx: TradeContext, team: Team, player: Player, truth = false): number {
  const r = readPlayer(ctx, team, player, truth);
  return r.base * r.lens + weighed(r.pay, r.payNow, salaryWeight(ctx, team.id), nowWeight(ctx, team.id));
}

/** How a team's player moves change its rooms and books: what it loses by sending `out`, and gains by taking `inc` in their place. */
export function playerSwing(
  ctx: TradeContext,
  team: Team,
  out: readonly number[],
  inc: readonly number[],
  truth = false,
): { loss: number; gain: number } {
  const { league } = ctx;
  const gone = new Set(out);
  const incoming = inc.map((id) => league.players[id]);
  const positions = new Set<Position>([
    ...out.map((id) => league.players[id].position),
    ...incoming.map((p) => p.position),
  ]);
  const w = salaryWeight(ctx, team.id);
  const now = nowWeight(ctx, team.id);
  let before = 0;
  let kept = 0;
  let after = 0;
  for (const pos of positions) {
    const room = roomOf(ctx, team, pos, truth);
    const stay = room.filter((r) => !gone.has(r.id));
    const arrive = incoming.filter((p) => p.position === pos).map((p) => readPlayer(ctx, team, p, truth));
    before += roomWith(
      stay,
      room.filter((r) => gone.has(r.id)),
      pos,
      w,
      now,
    );
    kept += roomValue(stay, pos, w, now);
    after += roomWith(stay, arrive, pos, w, now);
  }
  return { loss: before - kept, gain: after - kept };
}

/** How many of a list sorted high to low are above `x` (a binary search: market value ranks every player against the league). */
function countAbove(sorted: readonly number[], x: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] > x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * What the league would pay for a player, on `team`'s read of him (`truth`: on his real ratings): no
 * need, no contender's premium, a typical team's cap. A player good enough to start for most teams
 * counts as a starter; a backup anywhere counts as one.
 */
export function marketValue(ctx: TradeContext, team: Team, p: Player, truth = false): number {
  if (!p.contract || isExpired(p.contract, ctx.league.season)) return 0;
  const read = readPlayer(ctx, team, p, truth);
  const S = STARTERS[p.position];
  const rank = countAbove(ctx.market.ovrs[p.position], read.ovr + 1e-9);
  const role = BACKUP + (1 - BACKUP) * clamp((40 * S - rank) / (16 * S), 0, 1);
  return role * (read.base + read.pay) - read.cost;
}
