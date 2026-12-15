/**
 * The draft: a generated class with scouting grades (true ratings stay hidden), an order
 * from last season's standings and playoff exits, AI boards that blend talent, position
 * value and need, and slotted rookie contracts.
 */
import { capHit } from '../finance/contract';
import { sizeZ } from '../size';
import { sizeBias } from '../gmTraits';
import { pathwayClass } from './arrivals';
import { assignAgent } from '../agents';
import { rollCollegeSeason } from '../college';
import { employed } from '../employment';
import { clearWatchedProspects, seedWatch } from '../watch';
import { rollKickoffConsensus, rollReputation, writeCollegeRecords } from '../collegeBoard';
import { boardValue, CONSENSUS_SD } from '../consensus';
import { pickHonors } from '../collegeHonors';
import { bandForRank, collegeOrigin, filmScale } from '../origin';
import { recordRatings } from '../development';
import { logTransaction } from '../finance/cap';
import { createDraftPicks, generatePlayer, rookieContract } from '../generate';
import { DRAFT_ROUNDS, MAX_FUTURE_DRAFT_YEARS } from '../draftConstants';
import { favoriteJersey, numberOnArrival } from '../jerseys';
import { playerOvr, ROSTER_TEMPLATE, STARTERS } from '../positions';
import { clamp, Rng } from '../rng';
import { addPlayer, setTeam, syncDepthChart, teamPlayers } from '../roster';
import { characterRead, perceive, projectedCeiling, quirkWorth } from '../scouting';
import { POSITION_PREMIUM, specialistPenalty } from './positionValue';
import { computeRecords, winPct } from '../season/standings';
import type { DraftPick, League, Player, Position } from '../types';
import { POSITIONS } from '../types';
import { owedCompCount } from './comp';
import { habitOn, logMove } from '../gmHabits';
import { ensureService } from '../personnel/service';
import { tradeContext } from '../trade/context';
import { draftBoards, draftCalls, draftedInto, draftTrades, lapseUsedPicks } from '../trade/draft';

export const DRAFT_CLASS_SIZE = 260;
/**
 * What a draft class is made of (`generateDraftClass`), in overall points:
 * - `top`: the class's best before `raw`; set so the drafted league's starters hold their level (`npm run careers`)
 * - `fall`: how far the class's last pick sits under its first
 * - `shape`: how fast the class falls off from the top (a smaller power falls faster past the first round)
 * - `raw`: how far under his ready-to-play self a prospect comes in, given back as room to grow (0 since 2026-11-14:
 *   prospects come in near the player they'll be, as the NFL's rookies start sooner than ours did)
 * - `hype`: room to grow on top of that: the hype lean (`ceiling.ts`) takes back the biggest projections, and this gives
 *   the class's talent back
 * - `spread`: how far growth spreads (sd of a half-normal): most grow a little, a few a lot
 * - `ready`: by position, below
 * One object so a tuning script can set them; nothing in the game changes them.
 */
export const DRAFT_CLASS = {
  top: 13.45,
  fall: 7.4,
  shape: 0.75,
  raw: 0,
  hype: 0.2,
  spread: 1,
  /**
   * The share of the usual growth room a position comes in with (1 = all of it), the growth it doesn't need added to
   * where it starts. Empty today: each position's growth age and pace (`DEV_RULES.byPosition`) gave the NFL's peak ages
   * without it; kept so a tune can bring one position in sooner.
   */
  ready: {} as Partial<Record<Position, number>>,
  /**
   * The share of the growth room a ready position doesn't need that it starts with instead: under 1, because a player
   * who comes in near his ceiling reaches it, where one with all of his room still has some of it left at 26.
   */
  lift: 1,
};

/** A prospect's mean growth room, overall points (the draws below: half-normal, uniform, the rare boom). */
export const growthMean = () =>
  DRAFT_CLASS.raw + DRAFT_CLASS.hype + DRAFT_CLASS.spread * Math.sqrt(2 / Math.PI) + 0.4 + 0.06 * 3.25;
export { CONSENSUS_SD };

/** Share of a draft class at each position (kickers and punters are rare). */
const CLASS_MIX: [Position, number][] = POSITIONS.map((p) => [p, p === 'K' || p === 'P' ? 0.6 : ROSTER_TEMPLATE[p]]);

/** The year of the draft the incoming class is headed for: next year's from kickoff until the new league year. */
export function draftYear(league: League): number {
  return league.phase === 'regular' || league.phase === 'playoffs' || league.phase === 'complete'
    ? league.season + 1
    : league.season;
}

/**
 * Kickoff: the incoming class is made, on its own stream so no other draw in the league moves with it (and later
 * changes to the class can't reshuffle the world again).
 */
export function startDraftClass(league: League): void {
  const rng = new Rng(`${league.seed}:class:${league.season}`);
  generateDraftClass(league, rng);
  league.college = rollCollegeSeason(league, rng);
  // Name recognition, then the honors that read it (spec: the roll order), on the same stream.
  rollKickoffConsensus(league, league.college, rng);
  league.college.honors = pickHonors(league, league.college, rng);
  // Hype from the honors, the run and the big games, and the draft-day consensus it makes (spec: the roll order).
  rollReputation(league, league.college, rng);
  // The director's starting ten for an employed GM; no draws.
  if (employed(league)) seedWatch(league);
}

export function generateDraftClass(league: League, rng: Rng): void {
  league.draftClass = [];
  // A compensatory pick is a pick more than 224: the class grows by as many prospects, on the same curve (the quality
  // is read against `DRAFT_CLASS_SIZE`), so a draft with none is the class it always was. The picks aren't awarded
  // until the new league year, so at kickoff the frozen tally is the count.
  const size = DRAFT_CLASS_SIZE + owedCompCount(league);
  const year = draftYear(league);
  for (let i = 0; i < size; i++) {
    // A steep top, a long flat middle: a few day-one starters, many projects.
    // A class a little stronger than a new league's roster would need on its own (14.1 at the top): once the
    // generated veterans have retired, the draft alone carries the league, and at 13.5 it settled starters about
    // 0.3 below where a new league starts (`npm run careers`, starter OVR by season). Settling ceilings and hype
    // (`ceiling.ts`) take a little back, which the quarter point over the old 13.7 returned; at 13.95 the drafted
    // league settled at 12.67, two hundredths over the floor, so any reshuffle of who goes where (a draft-day
    // trade) tipped it under. 14.1 settles it near 12.8 (seasons 10-16, eight seeds). Since prospects come in nearer
    // their ceilings (2026-11-14: no `raw`, less hype room and spread) the top is 13.45, the league's starters 12.9–13.2.
    // A ceiling that settles under a prospect (`ceiling.ts`) is a bust, not a starter who stopped improving: what's left
    // to grow (`DRAFT_CLASS.raw`, `hype`) is what a bust never reaches.
    const quality = clamp(
      DRAFT_CLASS.top -
        DRAFT_CLASS.raw -
        DRAFT_CLASS.fall * (i / (DRAFT_CLASS_SIZE - 1)) ** DRAFT_CLASS.shape +
        rng.normal(0, 0.9),
      4,
      16,
    );
    const position = rng.weighted(CLASS_MIX, ([, w]) => w)[0];
    // A position that's ready sooner (`DRAFT_CLASS.ready`) comes in that much nearer his ceiling, the same ceiling.
    const ready = DRAFT_CLASS.ready[position] ?? 1;
    const p = generatePlayer(rng, {
      id: league.nextPlayerId++,
      position,
      quality: clamp(quality + (1 - ready) * DRAFT_CLASS.lift * growthMean(), 4, 16),
      age: rng.int(21, 23),
      teamId: null,
      jerseysUsed: new Set(),
    });
    p.experience = 0;
    // The generator makes the class best first, so the loop index is his rank (the consensus below reads origin).
    p.origin = collegeOrigin(league.seed, p.id, bandForRank(i + 1));
    p.jersey = favoriteJersey(league.seed, p);
    ensureService(p, year);
    // Most prospects grow a point or three; a few boom, some never move.
    const growth =
      ready *
      (DRAFT_CLASS.raw +
        DRAFT_CLASS.hype +
        Math.abs(rng.normal(0, 1)) * DRAFT_CLASS.spread +
        rng.float(0, 0.8) +
        (rng.chance(0.06) ? rng.float(2, 4.5) : 0));
    p.potential = Math.round(clamp(playerOvr(p) + growth, playerOvr(p), 20) * 10) / 10;
    // Scouts see a noisy grade and an even noisier ceiling; noisier still on less film (a small school, the Pathway).
    const film = Math.sqrt(filmScale(p));
    p.scouting = {
      grade: Math.round((playerOvr(p) + rng.normal(0, CONSENSUS_SD.grade / film)) * 2) / 2,
      ceiling: Math.round((p.potential + rng.normal(0, CONSENSUS_SD.ceiling / film)) * 2) / 2,
    };
    recordRatings(p, year);
    addPlayer(league, p);
    league.draftClass.push(p.id);
  }
}

/** How far each team got in `season`'s playoffs (0 = missed them; 6 = champion). */
export function playoffDepth(league: League, season: number): Map<number, number> {
  const depth = new Map<number, number>();
  const tier = { WC: 2, DIV: 3, CONF: 4, FINAL: 5 } as const;
  for (const g of league.games) {
    if (g.season !== season || !g.playoffRound || !g.result) continue;
    const r = g.result;
    const loser = r.homeScore > r.awayScore ? g.awayId : g.homeId;
    const winner = loser === g.homeId ? g.awayId : g.homeId;
    depth.set(loser, tier[g.playoffRound]);
    if (g.playoffRound === 'FINAL') depth.set(winner, 6);
    else depth.set(winner, Math.max(depth.get(winner) ?? 0, tier[g.playoffRound] + 1));
  }
  return depth;
}

/** Worst record picks first; playoff teams follow in order of elimination, the champion last. */
export function setDraftOrder(league: League, lastSeason: number): void {
  const records = computeRecords(league, lastSeason);
  const depth = playoffDepth(league, lastSeason);
  const order = [...league.teams]
    .map((t) => {
      const r = records.get(t.id)!;
      return { id: t.id, depth: depth.get(t.id) ?? 0, pct: winPct(r.w, r.l, r.t), diff: r.pf - r.pa };
    })
    .sort((a, b) => a.depth - b.depth || a.pct - b.pct || a.diff - b.diff || a.id - b.id)
    .map((x) => x.id);
  // A round's regular picks by the order, then its compensatory picks (best paid first), numbered straight through.
  const picks = league.draftPicks.filter((p) => p.season === league.season);
  let overall = 0;
  for (let round = 1; round <= DRAFT_ROUNDS; round++) {
    const inRound = picks.filter((p) => p.round === round);
    const regular = inRound
      .filter((p) => !p.comp)
      .sort((a, b) => order.indexOf(a.originalTeamId) - order.indexOf(b.originalTeamId));
    const comp = inRound
      .filter((p) => p.comp)
      .sort((a, b) => (b.compApy ?? 0) - (a.compApy ?? 0) || a.originalTeamId - b.originalTeamId || a.id - b.id);
    for (const pick of [...regular, ...comp]) pick.overall = ++overall;
  }
}

export function draftOrder(league: League): DraftPick[] {
  return league.draftPicks
    .filter((p) => p.season === league.season && p.overall !== undefined)
    .sort((a, b) => a.overall! - b.overall!);
}

export const nextPick = (league: League) => draftOrder(league).find((p) => p.playerId === undefined);

/** The `n` picks after the one on the clock, in order. */
export function picksAhead(league: League, n: number): DraftPick[] {
  return draftOrder(league)
    .filter((p) => p.playerId === undefined)
    .slice(1, n + 1);
}

export function availableProspects(league: League): Player[] {
  return league.draftClass
    .map((id) => league.players[id])
    .filter((p) => p && p.teamId === null && !p.waiver && p.draft?.season !== league.season);
}

export { POSITION_PREMIUM };

/** Each available prospect's consensus rank among those still on the board (1 = best): about where he'll go from here. */
export function availableRanks(league: League): Map<number, number> {
  return new Map(
    availableProspects(league)
      .map((p) => ({ id: p.id, v: boardValue(p) }))
      .sort((a, b) => b.v - a.v || a.id - b.id)
      .map((x, i) => [x.id, i + 1]),
  );
}

/** A team's overalls by position, best first. */
export function positionDepth(league: League, teamId: number): Record<Position, number[]> {
  const out = Object.fromEntries(POSITIONS.map((pos) => [pos, [] as number[]])) as Record<Position, number[]>;
  for (const p of teamPlayers(league, teamId)) out[p.position].push(playerOvr(p));
  for (const list of Object.values(out)) list.sort((a, b) => b - a);
  return out;
}

export { boardValue };

/** Where the consensus ranks a prospect in his class (1 = best), which is roughly where he'll go. */
export function consensusRank(league: League, p: Player): number {
  const mine = boardValue(p);
  let rank = 1;
  for (const id of league.draftClass) {
    const x = league.players[id];
    if (x?.scouting && x.id !== p.id && boardValue(x) > mine) rank++;
  }
  return rank;
}

export interface Board {
  grade: number;
  ceiling: number;
}

/**
 * A team's own board entry: the consensus, moved toward its scouts' read by how far it trusts
 * them. Trust follows precision: a sharp department that watched a prospect closely leans on its
 * own read, a poor one leans on the consensus. So no front office drafts worse than the consensus
 * would, but each disagrees with it in its own places, and good scouts find the sleepers.
 */
export function boardOf(league: League, teamId: number, p: Player): Board {
  const v = perceive(league, teamId, p);
  const c = p.scouting!;
  const trustGrade = CONSENSUS_SD.grade ** 2 / (CONSENSUS_SD.grade ** 2 + v.ovrSd ** 2);
  const trustCeiling = CONSENSUS_SD.ceiling ** 2 / (CONSENSUS_SD.ceiling ** 2 + v.potSd ** 2);
  // Habits are the team's own homework too: only the ones its scouts have seen on film count.
  const grade = c.grade + trustGrade * (v.ovr - c.grade) + quirkWorth(league, teamId, p);
  const ceiling = c.ceiling + trustCeiling * (v.potMid - c.ceiling);
  // Makeup is the team's own homework (the consensus doesn't rate it): a grinder it has sat down
  // with gets more of his ceiling, a coaster less.
  return { grade, ceiling: projectedCeiling(grade, ceiling, characterRead(league, teamId, p)?.workEthic) };
}

/** Boards built during one draft, by team then prospect: a view doesn't change while picks are made. */
export type BoardMemo = Map<number, Map<number, Board>>;

function boardFrom(memo: BoardMemo, league: League, teamId: number, p: Player): Board {
  let mine = memo.get(teamId);
  if (!mine) memo.set(teamId, (mine = new Map()));
  let b = mine.get(p.id);
  if (!b) mine.set(p.id, (b = boardOf(league, teamId, p)));
  return b;
}

/**
 * A front office's board score for a prospect: its read of talent and upside, position value, need. With no `rng` it
 * leaves out the pick-day noise (a trade call weighs the board as it stands), in the same order, so picks don't move.
 */
export function boardScore(
  depth: Record<Position, number[]>,
  p: Player,
  board: Board,
  rng: Rng | null,
  round: number,
  sizeBias = 0,
  needWeight = 1,
): number {
  let score = 0.6 * board.grade + 0.4 * board.ceiling + POSITION_PREMIUM[p.position] + (rng ? rng.normal(0, 0.6) : 0);
  // A GM who wants measurables marks the undersized prospect down, the further under the more: a point of board
  // value at most, so a great small player still goes early.
  const z = sizeZ(p);
  score -= sizeBias * clamp(-Math.min(z.h, z.w) - 1.3, 0, 1);
  const mine = depth[p.position];
  // A Draft and Develop GM's best-available habit (`bpa`) weighs need at 0.4.
  if (mine.length < STARTERS[p.position] + 1) score += needWeight;
  else if ((mine[STARTERS[p.position] - 1] ?? 0) < Math.min(11, board.grade)) score += 0.8 * needWeight;
  if (mine.length >= ROSTER_TEMPLATE[p.position] + 1) score -= 1.5 * needWeight;
  score -= specialistPenalty(p.position, round);
  return score;
}

export function aiDraftChoice(
  league: League,
  teamId: number,
  rng: Rng,
  round: number,
  boards: BoardMemo = new Map(),
): Player {
  const pool = availableProspects(league);
  const depth = positionDepth(league, teamId);
  const gmId = league.teams[teamId].gmId;
  // Your own auto-pick reads the board as your scouts do, with no hidden taste of the GM chair.
  const bias = gmId == null || teamId === league.userTeamId ? 0 : sizeBias(league.seed, gmId);
  const needWeight = habitOn(league, league.teams[teamId], 'bpa') ? 0.4 : 1;
  let best = pool[0];
  let bestScore = -Infinity;
  for (const p of pool) {
    const score = boardScore(depth, p, boardFrom(boards, league, teamId, p), rng, round, bias, needWeight);
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

export function draftPlayer(league: League, pick: DraftPick, player: Player): void {
  if (pick.playerId !== undefined || player.teamId !== null || player.waiver || player.draft?.season === league.season)
    throw new Error('Pick already used or player taken');
  const team = league.teams[pick.ownerId];
  pick.playerId = player.id;
  pick.consRank = consensusRank(league, player);
  const via = pick.originalTeamId !== pick.ownerId ? pick.originalTeamId : undefined;
  // Read before he joins the roster: the habit log asks what the room looked like when the pick was made.
  const depth = positionDepth(league, team.id)[player.position];
  setTeam(league, player, team.id);
  player.contract = rookieContract(pick.overall!, league.season, league.caps[league.season], pick.round);
  assignAgent(league, player, capHit(player.contract, league.season) / league.caps[league.season]);
  player.draft = {
    season: league.season,
    round: pick.round,
    pick: pick.overall!,
    slot: pick.overall! - league.draftPicks.filter((p) => p.season === pick.season && p.round < pick.round).length,
    teamId: team.id,
    rank: pick.consRank,
    ...(via !== undefined ? { via } : {}),
    ...(pick.moved ? { deal: pick.moved } : {}),
  };
  numberOnArrival(league, player);
  syncDepthChart(league, team);
  logTransaction(
    league,
    'draft',
    [team.id],
    `${team.abbrev} drafted ${player.position} ${player.firstName} ${player.lastName} (round ${pick.round}, No. ${pick.overall}${
      via !== undefined ? `, via ${league.teams[via].abbrev}` : ''
    })`,
    player.id,
  );
  // GM habits: a first-round quarterback bought with a trade-up, a top-two-round pick taken over a settled room.
  const pos = player.position;
  if (
    pick.round === 1 &&
    pos === 'QB' &&
    league.market?.history.some(
      (r) =>
        r.kind === 'draft' &&
        r.season === league.season &&
        r.sides[0].teamId === team.id &&
        r.sides[1].picks.includes(pick.id),
    )
  )
    logMove(league, team, 'tradeUpQb', { playerId: player.id });
  if (
    pick.round <= 2 &&
    depth.length >= STARTERS[pos] + 1 &&
    (depth[STARTERS[pos] - 1] ?? 0) >= Math.min(11, player.scouting!.grade)
  )
    logMove(league, team, 'bpa', { playerId: player.id });
  // Offers to you that hang on this pick end with it.
  lapseUsedPicks(league);
}

/** Make picks until it's the user's turn, `limit` picks are made, or the draft ends. Returns the picks made. */
export function simDraft(league: League, rng: Rng, opts: { stopAtUser: boolean; limit?: number }): DraftPick[] {
  const made: DraftPick[] = [];
  // The boards the phones read are the ones the picks are made from: one read of each prospect a team.
  const boards: BoardMemo = draftTrades.off ? new Map() : draftBoards(league);
  // One trade context for the run: picks only add a rookie to a roster (`draftedInto`), trades refresh it.
  const ctx = draftTrades.off ? null : tradeContext(league);
  for (let pick = nextPick(league); pick; pick = nextPick(league)) {
    if (opts.stopAtUser && pick.ownerId === league.userTeamId) break;
    if (made.length === opts.limit) break;
    // Before an AI pick the phones ring, on their own stream: the draft's own picks don't move unless a trade does.
    const call =
      ctx && pick.ownerId !== league.userTeamId
        ? draftCalls(ctx, new Rng(`${league.seed}:draft-trades:${league.season}:${pick.overall}`))
        : null;
    const now = nextPick(league)!;
    const player = call ? league.players[call.target] : aiDraftChoice(league, now.ownerId, rng, now.round, boards);
    draftPlayer(league, now, player);
    if (ctx) draftedInto(ctx, now.ownerId, player);
    made.push(now);
  }
  return made;
}

export const draftComplete = (league: League) => !nextPick(league);

/** Taken a round of the board ahead of his consensus rank is a reach; that far behind it, a steal. */
export function reachOrSteal(d: { pick: number; rank?: number }): 'reach' | 'steal' | null {
  if (d.rank === undefined) return null;
  const gap = d.rank - d.pick;
  return gap >= 12 ? 'reach' : gap <= -12 ? 'steal' : null;
}

/** Undrafted prospects and the Pathway class join the free-agent pool; the next far-future draft's picks are created. */
export function finishDraft(league: League): void {
  // The class keeps a compact college record, then the season itself is let go.
  writeCollegeRecords(league);
  league.college = undefined;
  clearWatchedProspects(league);
  for (const id of league.draftClass) {
    const p = league.players[id];
    if (p && p.teamId === null) delete p.scouting;
  }
  league.draftClass = [];
  // The Pathway class signs after its pro day, with the undrafted.
  pathwayClass(league);
  if (!league.draftPicks.some((p) => p.season === league.season + MAX_FUTURE_DRAFT_YEARS))
    createDraftPicks(league, league.season + MAX_FUTURE_DRAFT_YEARS);
  league.draftPicks = league.draftPicks.filter((p) => p.season > league.season - 2);
}

export const ROUNDS = DRAFT_ROUNDS;
