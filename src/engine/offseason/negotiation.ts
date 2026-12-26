/**
 * Contract negotiation. A player's agent shows an ask (market APY plus greed, his preferred
 * term, a guarantee share) and keeps a hidden walk-away number. Offers are compared in
 * "APY-equivalent" value: guarantees, term fit, a contender's pitch and loyalty all move it.
 *
 * Lessons from Football Manager complaints (see docs/research): demands never inflate just
 * because you countered; patience is the only thing a lowball offer costs.
 */
import { assignAgent } from '../agents';
import { agentLean } from '../agentMemory';
import { contractLean, noteDeparture, snubCheck } from '../relationships';
import { moraleLevel } from '../morale';
import { moodLean } from '../moodScale';
import { accelerateProration, capSpace, logTransaction, paidFraction, paidShare, weeksPaid } from '../finance/cap';
import { buildContract, capHit, isExpired, remainingProration, yearOf, yearsLeft } from '../finance/contract';
import { dealYears, guaranteeAsk, leagueMarket, marketApy, minSalary } from '../finance/market';
import { rookieContract } from '../generate';
import { noteSigning } from '../gmMoves';
import { numberOnArrival } from '../jerseys';
import { clamp, Rng } from '../rng';
import { activeRoster, setTeam, syncDepthChart, teamRatings, unsignedPlayers } from '../roster';
import { promisedDeal } from '../disputeRead';
import type { Contract, League, Negotiation, Offer, OfferReason, Player } from '../types';
import { OFFSEASON_PHASES } from '../types';

export type { Offer } from '../types';

export interface Demand {
  market: number;
  askApy: number;
  askYears: number;
  askGtdPct: number;
  /** Hidden: lowest APY-equivalent value he'll accept today. */
  walkAway: number;
  patience: number;
}

export const OFFSEASON_ROSTER_MAX = 90;
export const ROSTER_MAX = 53;
export const rosterLimit = (league: League) =>
  OFFSEASON_PHASES.includes(league.phase) && league.phase !== 'preseason' ? OFFSEASON_ROSTER_MAX : ROSTER_MAX;

/** Unsigned players lower their sights as free agency wears on. */
export function marketPressure(league: League): number {
  switch (league.phase) {
    case 'freeAgency':
      return Math.min(0.2, (league.faDay - 1) * 0.05);
    case 'draft':
      return 0.25;
    case 'preseason':
      return 0.35;
    case 'regular':
    case 'playoffs':
      return 0.45;
    default:
      return 0;
  }
}

const contenderCache = new WeakMap<League, { key: string; scores: number[] }>();

/**
 * Forget cached contender scores. Called at the start of every calendar step so AI decisions
 * see the rosters as they stand then, whatever the UI happened to read earlier (and the same
 * after a save is reloaded).
 */
export const resetContenderCache = (league: League) => contenderCache.delete(league);

/**
 * Where a team sits among the league's rosters, 0 (worst) to 1 (best). Cached per calendar step:
 * one signing barely moves it, and recomputing it for every offer would dominate free agency.
 */
export function contenderScore(league: League, teamId: number): number {
  const key = `${league.season}:${league.phase}:${league.faDay}:${league.week}`;
  let hit = contenderCache.get(league);
  if (!hit || hit.key !== key) {
    const overall = league.teams.map((t) => teamRatings(league, t).overall);
    const scores = overall.map(
      (mine, id) => overall.filter((o, j) => j !== id && o < mine).length / (league.teams.length - 1),
    );
    hit = { key, scores };
    contenderCache.set(league, hit);
  }
  return hit.scores[teamId];
}

const isOwnTeam = (player: Player, teamId: number) => player.teamId === teamId;

/**
 * His mood at his own club (G2): an unhappy man makes it pay to keep him (up to 10% on his ask and walk-away), a happy
 * one gives a little back (up to 5%); a round of patience more past Very good, one less past Very poor. Another club and
 * a free agent's talks don't read it (what he thinks of clubs he left is `contractLean`'s).
 */
function moodTerms(league: League, player: Player, own: boolean): { price: number; patience: number } {
  if (!own) return { price: 1, patience: 0 };
  const lean = moodLean(moraleLevel(league, player));
  return {
    price: lean < 0 ? 1 + 0.1 * -lean : 1 - 0.05 * lean,
    patience: lean <= -0.5 ? -1 : lean >= 0.5 ? 1 : 0,
  };
}

export function demand(league: League, player: Player, teamId: number): Demand {
  const m = leagueMarket(league);
  const market = marketApy(m, player);
  const p = player.personality;
  const own = isOwnTeam(player, teamId);
  const min = minSalary(player.experience, m.cap);
  const pressure = own ? 0 : marketPressure(league);
  const lean = contractLean(league, player, teamId);
  const mood = moodTerms(league, player, own);
  // His agent's memory of you, in your talks only (`agentMemory.ts`): neutral with no moments.
  const agent = agentLean(league, player, teamId);
  return {
    market,
    askApy: Math.max(min, Math.round(market * (1 + p.greed * 0.15) * lean.ask * mood.price * agent.price)),
    askYears: dealYears(player, market / m.cap),
    askGtdPct: Math.round(guaranteeAsk(m, player) * 100) / 100,
    walkAway: Math.max(
      min,
      market *
        (0.9 + 0.08 * p.greed) *
        (own ? 1 - 0.07 * p.loyalty : 1) *
        (1 - pressure) *
        lean.walkAway *
        mood.price *
        agent.price,
    ),
    patience: Math.max(1, 1 + Math.round(p.patience * 3) + mood.patience + agent.patience),
  };
}

/**
 * Whether `player` would sign for the league minimum with `teamId` today: only when the least he'll take is the
 * minimum. A player the market still values above it waits for a real deal (a star unsigned in free agency
 * doesn't come cheap in camp). The floor itself is the test, not `offerValue`: its knocks for a short,
 * unguaranteed deal would have a minimum-salary veteran turn down the only deal there is. A futures deal is a
 * minimum and practice-squad pay is less, so nobody above it takes either (a starter nobody had room for waits for
 * a contract; he doesn't take $20K a week to be called up).
 */
export const takesMinimum = (league: League, player: Player, teamId: number): boolean =>
  demand(league, player, teamId).walkAway <= minSalary(player.experience, league.caps[league.season]);

/** What an offer is worth to the player, in APY-equivalent $K. */
export function offerValue(
  league: League,
  player: Player,
  teamId: number,
  offer: Offer,
  d = demand(league, player, teamId),
  gtdWeight = 0.25,
): number {
  const p = player.personality;
  const gtd = 1 + clamp((offer.gtdPct - d.askGtdPct) * gtdWeight, -0.12, 0.08);
  // Short of the years he asked for costs him; more years at his price or better cost him nothing (a cheap player who
  // asks one year takes three at the same pay: a longer deal is never refused for its length alone). Under his price,
  // the extra years count against it too.
  const short = Math.max(0, d.askYears - offer.years);
  const long = offer.apy >= d.askApy ? 0 : Math.max(0, offer.years - d.askYears);
  const term = 1 - 0.03 * (short + long);
  const win = p.winning * (contenderScore(league, teamId) - 0.5) * 0.12;
  const loyal = isOwnTeam(player, teamId) ? p.loyalty * 0.05 : 0;
  return offer.apy * gtd * term * (1 + win + loyal) * contractLean(league, player, teamId).value;
}

/**
 * What your offer is worth to your own player in talks with you: `offerValue`, except that a player who represents
 * himself weighs the guarantees twice as much (spec 2026-12-15-contract-threads-and-agents, §4). Anyone else, and any
 * other team's offer, reads `offerValue` as it is.
 */
export function talkValue(league: League, p: Player, offer: Offer, d = demand(league, p, league.userTeamId)): number {
  const self = p.agentId === null && p.teamId === league.userTeamId;
  return offerValue(league, p, league.userTeamId, offer, d, self ? 0.5 : 0.25);
}

/** The offer that matches the agent's ask exactly. */
export function askOffer(d: Demand): Offer {
  return {
    years: d.askYears,
    apy: d.askApy,
    bonusPct: Math.round(d.askGtdPct * 0.6 * 100) / 100,
    gtdPct: d.askGtdPct,
    voidYears: 0,
  };
}

export function contractFromOffer(
  league: League,
  player: Player,
  offer: Offer,
  kind: Contract['kind'] = 'veteran',
): Contract {
  const cap = league.caps[league.season];
  const min = minSalary(player.experience, cap);
  const total = offer.apy * offer.years;
  const bonus = total * clamp(offer.bonusPct, 0, 1);
  const gtdBase = Math.max(0, total * clamp(offer.gtdPct, 0, 1) - bonus);
  const inSeason = league.phase === 'regular' || league.phase === 'playoffs';
  const c = buildContract(
    { years: offer.years, total, signingBonus: bonus, guaranteedBase: gtdBase, voidYears: offer.voidYears },
    league.season,
    offer.apy <= min * 1.05 ? 'minimum' : kind,
    min,
    inSeason ? league.week : 0,
  );
  if (inSeason) {
    // Signed mid-season: only the remaining weekly checks are paid this year.
    const y = c.years[0];
    const left = 1 - paidFraction(league);
    y.base = Math.round(y.base * left);
    y.guaranteed = Math.min(y.guaranteed, y.base);
    y.paidBefore = weeksPaid(league);
  }
  return c;
}

/** Salary of the player's current deal already paid this season (it stays on the cap when the deal is replaced). */
function paidUnderCurrentDeal(league: League, player: Player): number {
  const c = player.contract;
  const y = c && yearOf(c, league.season);
  if (!y) return 0;
  // A holdout's withheld game checks were never paid (G4).
  const held = y.withheld ? (y.base * y.withheld) / 18 : 0;
  return Math.max(0, y.base * paidShare(league, c) - held);
}

/**
 * How much of the player's current charge this year disappears when a new deal replaces it.
 * An extension keeps the salary already paid; a deal that ran out leaves all its remaining bonus
 * money behind as dead money.
 */
function replacedCharge(league: League, player: Player, teamId: number): number {
  const c = player.teamId === teamId ? player.contract : null;
  if (!c) return 0;
  const now = capHit(c, league.season);
  return isExpired(c, league.season)
    ? now - remainingProration(c, league.season)
    : now - paidUnderCurrentDeal(league, player);
}

/**
 * Whether a player traded to `teamId` in the offseason, with a year or less left, would sign an
 * extension with it at once (the trade-and-extend: Adams, Hill and Brown in 2022). Some want to see
 * the market first, the less loyal the likelier, as in the re-sign window. It's settled per player,
 * team and league year, so the buying GM knows it from the agent before he trades and prices it in.
 */
export function willExtend(league: League, p: Player, teamId: number): boolean {
  const c = p.contract;
  if (!OFFSEASON_PHASES.includes(league.phase) || !c || isExpired(c, league.season) || yearsLeft(c, league.season) > 1)
    return false;
  if (c.kind === 'rookie' && p.experience < 3) return false;
  return !new Rng(`${league.seed}:extend:${league.season}:${p.id}:${teamId}`).chance(0.3 * (1 - p.personality.loyalty));
}

/** A player under contract can be extended in the last two years of his deal (rookies after three seasons). */
export function extensionBlocker(league: League, player: Player): string | null {
  const c = player.contract;
  if (!c || isExpired(c, league.season)) return null;
  if (c.kind === 'rookie' && player.experience < 3) return 'Rookie deals can be extended after three seasons.';
  if (c.kind === 'tag') return null;
  if (yearsLeft(c, league.season) > 2) return 'Extensions open in the final two years of a deal.';
  return null;
}

/**
 * Whether your club can talk contract with him at all: one of your own (not on the practice squad or waivers) whose
 * deal can be extended (the last two years, a rookie after three seasons) or has run out. The calendar may still keep
 * talks shut (`contractTalkBlocker`); this is who a screen offers the button to.
 */
export function talksOpen(league: League, player: Player): boolean {
  if (player.teamId !== league.userTeamId || player.squad || player.waiver || player.retired || !player.contract)
    return false;
  return !extensionBlocker(league, player);
}

/** Why talks with one of your eligible players can't open right now, or null when they can. */
export function contractTalkBlocker(league: League, _player: Player): string | null {
  if (league.phase === 'playoffs' || league.phase === 'complete') return 'Talks open when the new league year begins.';
  return null;
}

/**
 * The contract as it would stand after signing. An extension replaces the remaining years but
 * the old bonus proration keeps counting on schedule, as it does in the NFL.
 */
export function prospectiveContract(
  league: League,
  player: Player,
  teamId: number,
  offer: Offer,
  kind: Contract['kind'] = 'veteran',
): Contract {
  const c = contractFromOffer(league, player, offer, kind);
  const prior = player.teamId === teamId ? player.contract : null;
  if (prior && !isExpired(prior, league.season)) c.bonuses.unshift(...prior.bonuses);
  return c;
}

/** What signing `offer` adds to the team's cap this league year: the new deal's charge less the one it replaces. */
export function offerCharge(league: League, player: Player, teamId: number, offer: Offer): number {
  return (
    capHit(prospectiveContract(league, player, teamId, offer), league.season) - replacedCharge(league, player, teamId)
  );
}

/** Problems that make an offer impossible regardless of the player's opinion. */
export function offerProblem(league: League, player: Player, teamId: number, offer: Offer): string | null {
  if (player.retired) return 'He has retired.';
  if (player.waiver) return 'He must clear waivers before negotiating a new contract.';
  if (player.squad) return 'Practice squad players need a roster promotion, not a regular contract extension.';
  if (league.draftClass.includes(player.id)) return 'Draft prospects can only be drafted.';
  if (player.teamId !== null && player.teamId !== teamId) return 'He is under contract with another team.';
  if (league.phase === 'playoffs' || league.phase === 'complete')
    return 'Signings reopen when the new league year begins.';
  const min = minSalary(player.experience, league.caps[league.season]);
  if (offer.years < 1 || offer.years > 5) return 'Contracts run one to five years.';
  if (offer.apy < min) return `The minimum for his experience is $${(min / 1000).toFixed(2)}M.`;
  const own = player.teamId === teamId;
  if (own) {
    const ext = extensionBlocker(league, player);
    if (ext) return ext;
  }
  if (!own && activeRoster(league, teamId).length >= rosterLimit(league))
    return `Your roster is full (${rosterLimit(league)}). Release someone first.`;
  const hit = capHit(prospectiveContract(league, player, teamId, offer), league.season);
  const space = capSpace(league, teamId);
  if (hit - replacedCharge(league, player, teamId) > space)
    return `Not enough cap room. This year's hit is $${(hit / 1000).toFixed(1)}M, you have $${(Math.max(0, space) / 1000).toFixed(1)}M.`;
  return null;
}

export function negotiationFor(league: League, player: Player, teamId: number): Negotiation {
  if (player.waiver) return { playerId: player.id, teamId, patience: 0, status: 'open' };
  const existing = league.negotiations[player.id];
  if (existing && existing.teamId === teamId) {
    // Talks that broke down reopen in the next phase of the calendar.
    if (existing.status === 'broken' && existing.brokenPhase !== league.phase) {
      existing.status = 'open';
      existing.patience = demand(league, player, teamId).patience;
      existing.message = undefined;
    }
    return existing;
  }
  const n: Negotiation = {
    playerId: player.id,
    teamId,
    patience: demand(league, player, teamId).patience,
    status: 'open',
  };
  league.negotiations[player.id] = n;
  return n;
}

export interface OfferResponse {
  accepted: boolean;
  /** Why, for the agent's words in a thread. */
  reason: OfferReason;
  message: string;
  negotiation: Negotiation;
}

/**
 * The chance a good player of yours whose deal ends wants to see the market before he re-signs, before his loyalty
 * (the owner, 2026-11-16: "some chance, lower but non zero"). AI clubs' players have their own (`TESTS_MARKET`).
 */
export const USER_TESTS_MARKET = 0.08;

/**
 * Whether your player wants to test the market this league year: a good player (his market 2% of the cap or more) on
 * your team whose deal has ended, never one you promised a deal; a pure draw on his own stream, so it reads the same
 * every time and nothing is saved. He signs with you only once free agency opens.
 */
export function wantsMarket(league: League, p: Player): boolean {
  if (p.teamId !== league.userTeamId || !p.contract || !isExpired(p.contract, league.season) || promisedDeal(p))
    return false;
  if (marketApy(leagueMarket(league), p) < 0.02 * league.caps[league.season]) return false;
  return new Rng(`${league.seed}:testsMarket:${league.season}:${p.id}`).chance(
    USER_TESTS_MARKET * (1 - p.personality.loyalty),
  );
}

/** The user makes an offer. Accepted deals are signed on the spot. */
export function makeOffer(league: League, player: Player, teamId: number, offer: Offer): OfferResponse {
  const n = negotiationFor(league, player, teamId);
  if (league.phase === 'resign' && wantsMarket(league, player))
    return {
      accepted: false,
      reason: 'market',
      message: 'He wants to see what the market says first.',
      negotiation: n,
    };
  if (n.status === 'broken')
    return {
      accepted: false,
      reason: 'brokenAlready',
      message: 'His agent isn’t taking calls right now. Try again later in the offseason.',
      negotiation: n,
    };
  const problem = offerProblem(league, player, teamId, offer);
  if (problem) return { accepted: false, reason: 'problem', message: problem, negotiation: n };
  const d = demand(league, player, teamId);
  const worth = (o: Offer) =>
    teamId === league.userTeamId && player.teamId === teamId
      ? talkValue(league, player, o, d)
      : offerValue(league, player, teamId, o, d);
  const value = worth(offer);
  if (value >= d.walkAway) {
    signPlayer(league, player, teamId, offer);
    return { accepted: true, reason: 'signed', message: 'Deal! He has signed.', negotiation: n };
  }
  let reason: OfferReason;
  const insult = offer.apy < d.market * 0.75;
  n.patience -= insult ? 2 : 1;
  const gap = 1 - value / d.walkAway;
  if (n.patience <= 0) {
    n.status = 'broken';
    n.brokenPhase = league.phase;
    n.message = 'His agent has ended talks for now.';
    reason = 'broken';
  } else if (insult) {
    n.message = 'That offer is an insult. Come back with something serious.';
    reason = 'insult';
  }
  // The money works and only the length doesn't: say so, not "more money".
  else if (worth({ ...offer, years: d.askYears }) >= d.walkAway) {
    n.message = `The money works. He wants ${d.askYears} year${d.askYears === 1 ? '' : 's'}.`;
    reason = 'years';
  } else if (gap < 0.06) {
    n.message = 'Close. A little more money or guarantees should get it done.';
    reason = 'close';
  } else if (gap < 0.15) {
    n.message = 'We’re still apart. Look at the money and the guarantees.';
    reason = 'apart';
  } else {
    n.message = 'That’s well short of what we’re looking for.';
    reason = 'short';
  }
  return { accepted: false, reason, message: n.message, negotiation: n };
}

/** Put a player under a new contract with `teamId` (used by the user and the AI alike). */
export function signPlayer(
  league: League,
  player: Player,
  teamId: number,
  offer: Offer,
  kind: Contract['kind'] = 'veteran',
): void {
  if (player.squad) throw new Error('Practice squad players need a roster promotion.');
  if (player.waiver) throw new Error('This player is still on waivers.');
  const own = player.teamId === teamId;
  const extension = own && !!player.contract && !isExpired(player.contract, league.season);
  // Re-signing after a deal ran out: its remaining bonus money (void years included) is dead.
  if (own && !extension) accelerateProration(league, player, teamId);
  // Extending mid-season: the old salary already paid this year stays on this year's cap.
  const paid = extension ? Math.round(paidUnderCurrentDeal(league, player)) : 0;
  if (paid > 0)
    league.teams[teamId].deadMoney.push({
      season: league.season,
      amount: paid,
      playerId: player.id,
      note: 'Salary paid before extension',
    });
  // A free agent signing somewhere new walked away from his last club, unless it cut or traded him.
  const walkedFrom = own ? undefined : walkedAway(player, teamId);
  if (walkedFrom !== undefined) noteDeparture(league, player, walkedFrom, 'walked');
  player.contract = prospectiveContract(league, player, teamId, offer, kind);
  setTeam(league, player, teamId);
  // A player new to the league (a street free agent) gets his agent here, weighted by the deal he just signed: reading
  // the pay market instead would fill its cache mid-phase and move what the AI's later pay reads see.
  assignAgent(league, player, offer.apy / league.caps[league.season]);
  // Paid over a starter in his room who's still on an older deal: it may not go down well.
  if (own && kind !== 'tag') snubCheck(league, player);
  if (kind !== 'tag') player.tagCount = 0; // a new deal ends any run of consecutive tags
  delete league.negotiations[player.id];
  const team = league.teams[teamId];
  if (!own) numberOnArrival(league, player);
  syncDepthChart(league, team);
  // A big signing from outside goes on the GM's record (`gmMoves.ts`).
  if (!own && kind !== 'tag') noteSigning(league, player, teamId, offer.years, offer.apy * offer.years);
  const money = `${offer.years} yr, $${((offer.apy * offer.years) / 1000).toFixed(1)}M`;
  const verb = extension ? 'extended' : own ? 're-signed' : 'signed';
  logTransaction(
    league,
    own ? 'resign' : 'sign',
    [teamId],
    `${team.abbrev} ${verb} ${player.position} ${player.firstName} ${player.lastName} (${money})`,
    player.id,
    walkedFrom === undefined ? undefined : { from: walkedFrom, apy: offer.apy },
  );
}

/** The club a free agent walked away from if he signs with `teamId` (his last, unless it cut or traded him). */
export function walkedAway(player: Player, teamId: number): number | undefined {
  const seasons = Object.keys(player.statTeams ?? {}).map(Number);
  const last = seasons.length ? player.statTeams![Math.max(...seasons)].at(-1) : undefined;
  return last !== undefined && last !== teamId && !player.left?.some((d) => d.teamId === last) ? last : undefined;
}

/** Free agents: unsigned, not retired, not in the draft class. */
export function freeAgents(league: League): Player[] {
  const prospects = new Set(league.draftClass);
  return unsignedPlayers(league).filter((p) => p.teamId === null && !p.squad && !p.waiver && !prospects.has(p.id));
}

/**
 * What this year's picks a team still holds will take of its cap once they're signed: their rookie deals' first-year
 * cap hits ($K). A rookie deal's first year charges 89-96% of its APY (the bonus spread over four years, salaries
 * climbing 8% a year); a reserve at 0.8x the APY left a front office short of the room it planned to keep.
 */
export function rookieCost(league: League, teamId: number): number {
  const season = league.season;
  return league.draftPicks
    .filter((p) => p.season === season && p.ownerId === teamId && p.playerId === undefined)
    .reduce((s, p) => s + capHit(rookieContract(p.overall ?? 100, season, league.caps[season], p.round), season), 0);
}

/** Cap room a team keeps aside before the draft for this offseason's rookie class. */
export function rookieReserve(league: League, teamId: number): number {
  if (league.phase !== 'resign' && league.phase !== 'freeAgency') return 0;
  return rookieCost(league, teamId);
}
