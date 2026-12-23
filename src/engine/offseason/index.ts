import { endJobs, setJobs } from '../benching';
import { habitsNewYear } from '../gmHabitsYear';
import { memoryNewYear } from '../gmMemory';
import { agentsNewYear } from '../agentMemory';
import { beliefNewYear } from '../belief';
import { meetingsStep } from '../meetings';
import { storiesStep } from '../storiesStep';
import { storiesNewYear } from '../stories';
import { conductNewYear, troubleWeek } from '../conduct';
import { moraleStep } from '../morale';
import { lockRetiredVerdict, lockVerdicts } from '../draftGrade';
import { cflArrivals } from './arrivals';
import { formPracticeSquads } from '../personnel/squadMarket';
import { settleSquadPayroll } from '../personnel/payroll';
import { expireSquadContracts } from '../personnel/squads';
import { freezeFuturesPicks, retireCastoffs } from '../personnel/futures';
/**
 * The offseason calendar. `beginOffseason` opens the new league year (cap growth, ageing,
 * the draft order); `advanceOffseason` moves one step at a time:
 *
 *   resign → free agency (day 1 … FA_DAYS) → draft → preseason (cut to 53) → regular season
 *
 * AI teams act at each step. The user's team acts through the UI, or is auto-managed by the
 * same AI when simulating straight through (`simOffseason`).
 */
import { retireChance } from '../aging';
import { severeInjuryIn } from '../cliffs';
import { ageGms } from '../gm';
import { employed, withLeagueAi } from '../employment';
import {
  advanceGmHiringRound,
  enforceCoachChanges,
  leadershipNewYear,
  settleInterim,
  pendingGmOffers,
  userExtensionOffer,
} from '../leadership';
import {
  coachingForPlayer,
  coachWindowCloses,
  developCoaches,
  ensureCoached,
  noteCoachOverspend,
  ownerRetentionReviews,
} from '../coaching';
import { beginYear, developBlock, playedShare, recordRatings, trueUp } from '../development';
import {
  concussionCount,
  concussionRetireChance,
  delegates,
  injuriesNewYear,
  injuryRetireChance,
  manageInjuries,
} from '../injuries';
import { developMedics, ensureMedical, medicalWindowCloses } from '../medical';
import { crewsNewYear } from '../officials';
import { accelerateProration, capSheet, capSpace, logTransaction, nextCap } from '../finance/cap';
import { minSalary } from '../finance/market';
import { isExpired, trimPast } from '../finance/contract';
import { playerOvr, STARTERS } from '../positions';
import { Rng } from '../rng';
import { activeRoster, inCollege, retirePlayer, setTeam, slimRetired, syncDepthChart, teamPlayers } from '../roster';
import { saveFarewell } from '../farewell';
import { quirkOffseason } from '../quirks';
import { resetScouting } from '../scouting';
import { developStaff, ensureStaffed, staffWindowCloses } from '../staff';
import { generateSchedule } from '../season/schedule';
import { runThrough } from '../steps';
import { bodyAs, completeMoves, learnBlock, planMoves } from '../training';
import { expireOffers, marketMoment, recheckOffers, TRADE_DEADLINE_WEEK } from '../trade';
import { divisionStandings } from '../season/standings';
import type { League, Phase, Player } from '../types';
import { FA_DAYS, POSITIONS } from '../types';
import {
  aiCapCompliance,
  aiFreeAgencyDay,
  aiResignWindow,
  aiTrainingCamp,
  expiringPlayers,
  fillCampRoster,
  campStarterSignings,
  payAhead,
  springCuts,
  startedLastSeason,
} from './ai';
import { clockOffers } from '../trade/draft';
import { awardComp, freezeComp } from './comp';
import {
  aiDraftChoice,
  draftComplete,
  draftPlayer,
  finishDraft,
  startDraftClass,
  nextPick,
  setDraftOrder,
  simDraft,
} from './draft';
import { OFFSEASON_ROSTER_MAX, resetContenderCache, ROSTER_MAX } from './negotiation';
import { closeRace, openRace, pendingWarnings, raceDay } from './race';
import { rollService } from '../personnel/service';
import { settleFinished } from '../ceiling';
import { revealThrough, settleConsensus } from '../collegeBoard';
import { mentoringYearEnd, settleMentoring } from '../mentoring';
import { endTie, relationshipMarbles, tiesOffseason } from '../relationships';
import { nameCaptains } from '../personality';
import { personnelClock } from '../personnel/calendar';
import { settleOffseasonWaivers, staffHandlesSquad, syncPersonnel, waiversPending } from '../personnel/flow';
import { ensureWaivers } from '../personnel/waivers';
import { numberSwitches } from '../jerseys';

export { FA_DAYS };

/**
 * You've decided to let an expiring player walk (or changed your mind). Nothing in the sim reads it: a player you don't
 * re-sign walks when free agency opens either way. It records the decision, so the contracts letter stops asking and
 * the Re-sign screen says so. Kept with its league year: last year's list reads as empty.
 */
export function setLettingWalk(league: League, playerId: number, on: boolean): void {
  const team = league.teams[league.userTeamId];
  if (league.phase !== 'resign' || !expiringPlayers(league, team.id).some((p) => p.id === playerId))
    throw new Error('Only an expiring player, in the re-sign window.');
  const list = team.lettingWalk?.season === league.season ? team.lettingWalk.ids : [];
  const ids = list.filter((id) => id !== playerId);
  if (on) ids.push(playerId);
  team.lettingWalk = { season: league.season, ids };
}

/** Every expiring player with no decision yet goes on the let-walk list: one answer for the rest of the list. */
export function letRestWalk(league: League, playerIds: number[]): void {
  for (const id of playerIds) setLettingWalk(league, id, true);
}

export const lettingWalk = (league: League, playerId: number): boolean => {
  const w = league.teams[league.userTeamId].lettingWalk;
  return w?.season === league.season && w.ids.includes(playerId);
};

/** The new league year: cap, carryover, ageing and retirements, the draft order and class, the schedule. */
export function beginOffseason(league: League): void {
  if (league.phase !== 'complete') throw new Error('The season is not finished');
  // A ceiling a season-end pass missed (an older save, a player who arrived late) settles before anyone ages.
  settleFinished(league);
  // The class's college season is told in full (a short playoff would not have reached the title game's week), then
  // some hype fades on the way to draft day.
  revealThrough(league, 20);
  settleConsensus(league, 'newYear');
  settleOffseasonWaivers(league);
  // Futures picks freeze before anyone ages: the list the director's mail promised is the list that signs.
  freezeFuturesPicks(league);
  settleSquadPayroll(league);
  expireOffers(league);
  resetContenderCache(league);
  const rng = new Rng(league.rngState);
  const last = league.season;
  const order = divisionStandings(league).map((d) => d.teams.map((r) => r.teamId));
  const carry = league.teams.map((t) => Math.max(0, capSheet(league, t.id).space));

  league.season++;
  // Jobs clear at the new league year and are set again on cut-down day.
  endJobs(league);
  ageGms(league);
  // Rooms' belief in their coordinators carries into the new year at half (L4).
  beliefNewYear(league);
  // The cap's path is drawn on its own stream: on the shared one, any change in what a season draws
  // reshuffled every later cap (a revenue shock landing or not), and the offseason audit's numbers with it.
  league.caps[league.season] = nextCap(new Rng(`${league.seed}:cap:${league.season}`), league.caps[last]);
  for (const team of league.teams) {
    team.carryover = carry[team.id];
    team.postJune1Used = 0;
    team.taggedId = null;
    team.deadMoney = team.deadMoney.filter((d) => d.season >= last);
  }
  // Last year's compensatory picks join the draft before the order is set (they go last in their rounds).
  awardComp(league);
  setDraftOrder(league, last);
  noteCoachOverspend(league);

  // Every mentoring pair's season is banked and re-centred before anyone's year is rolled.
  mentoringYearEnd(league);
  // A trade is judged on the season just played, before anyone retires: a man who started and then hung it up in this
  // very step still counts as a starter (a deal that fell through to a retiree isn't "gone"). Expiring deals keep their
  // club until free agency, and picks are pruned only at finishDraft, so both still read here.
  memoryNewYear(league);
  agentsNewYear(league);
  const retirees: Player[] = [];
  // Who started the season just played: a starter still on the field leans away from retiring (`retireChance`).
  const started = startedLastSeason(league, last);
  for (const p of Object.values(league.players)) {
    // A prospect is still in college: no pro year, no aging, no retiring (the class is his own world until the draft).
    if (p.retired || inCollege(league, p)) continue;
    // Close the season's service before calendar experience advances; service is not experience.
    rollService(p, last);
    // Each player's year runs on his own stream: tuning development never reshuffles drafts or
    // schedules, and one player's year doesn't depend on who was developed before him. His coaches
    // are the ones he finished the season with (their deals may be up, but they coached him).
    const own = new Rng(`${league.seed}:dev:${league.season}:${p.id}`);
    // Whatever of last year hadn't landed lands first; then this year is rolled and its March share released.
    trueUp(league, p);
    // What mentors taught him lands now: after last year's development has landed, before this year's is rolled.
    settleMentoring(league, p);
    beginYear(league, own, p, {
      playedShare: playedShare(p, last),
      ...coachingForPlayer(league, p),
      bodyAs: bodyAs(p),
      hurt: severeInjuryIn(p, last),
    });
    p.age++;
    p.experience++;
    delete p.cflSeasons; // a league year down here, signed or not: his experience now carries the film
    // Age and form, or a body (`injuryRetireChance`) or a head (`concussionRetireChance`) that can't take any more, in one roll.
    const body = injuryRetireChance(p, league.season);
    const head = concussionRetireChance(p, league.season);
    const worn = 1 - (1 - body) * (1 - head);
    if (own.chance(1 - (1 - retireChance(p, playerOvr(p), started.has(p.id))) * (1 - worn))) {
      if (p.teamId !== null) {
        // Retiring under contract: every remaining bonus dollar accelerates.
        accelerateProration(league, p, p.teamId, 'Retired');
        if (playerOvr(p) >= 14 || (worn > 0 && p.teamId === league.userTeamId))
          logTransaction(
            league,
            'retire',
            [p.teamId],
            `${league.teams[p.teamId].abbrev} ${p.position} ${p.firstName} ${p.lastName} retired${head > body ? ' (concussions)' : worn > 0 ? ' (injuries)' : ''}`,
          );
      }
      setTeam(league, p, null);
      p.contract = null;
      saveFarewell(league, p);
      retirePlayer(league, p);
      // His letter says when his head made the call; his injuries go when he is slimmed below.
      if (head > 0) p.retiredConcussions = concussionCount(p);
      // A retired player keeps his record (stats, awards, injuries, draft, habits) and his last ratings for his card;
      // what only a developing player needs goes, or the save grows with every class that ages out.
      delete p.quirkBag;
      delete p.learning;
      delete p.dev;
      delete p.ratingHistory;
      delete p.mentor;
      delete p.mentorWeeks;
      delete p.mentorSetByYou;
      delete p.mentorBank;
      delete p.tagCount;
      for (const t of [...(p.ties ?? [])]) endTie(league, p, t.with);
      retirees.push(p);
      continue;
    }
    // Deals that just ran out keep their final year (the franchise tag is priced off it) until
    // free agency opens and clears them.
    if (p.contract && !isExpired(p.contract, league.season)) trimPast(p.contract, league.season);
    recordRatings(p, league.season);
    quirkOffseason(league, p);
    // His coaches, his old club and his feuds lean the new bag.
    relationshipMarbles(league, p);
  }
  // Friendships and feuds: old ones settle or end, rooms roll for new ones.
  tiesOffseason(league);
  // Picks three league years back get their verdict now: the year's development is in, their ceilings have settled.
  lockVerdicts(league);
  // Numbers change hands now, as in March: a favourite a retiree or a teammate left behind is taken.
  numberSwitches(league);
  expireSquadContracts(league);
  // Careers from before practice squads get one offer to switch them on (the squad desk, until camp).
  if (league.personnel && !league.personnel.enabled && league.personnel.offered === undefined)
    league.personnel.offered = league.season;
  injuriesNewYear(league);
  developStaff(league);
  developCoaches(league, retirees);
  // His draft grade has locked and a club may have hired him to coach, just above: from here his card shows his career
  // only, and the rest of what he carried goes (`slimRetired`).
  // Last camp's castoffs who left football go with them (still whole: their season is over too). Every grade locks
  // before anyone is slimmed: the league's reference still reads the depth charts they sit on.
  const slim = new Set(retirees);
  for (const p of Object.values(league.players)) if (p.retired && p.ratings) slim.add(p);
  for (const p of slim) lockRetiredVerdict(league, p);
  for (const p of slim) slimRetired(p);
  developMedics(league);
  crewsNewYear(league);

  habitsNewYear(league);
  storiesNewYear(league);
  cflArrivals(league);
  league.games = league.games.filter((g) => g.season >= last);
  // Last season's games keep their box scores and scoring plays; full replays are for the season being played.
  for (const g of league.games)
    if (g.result?.plays) {
      g.result.plays = g.result.plays.filter((p) => p.scoring);
      delete g.result.field;
    }
  league.games.push(...generateSchedule(league, rng, order));
  league.week = 1;
  league.phase = 'resign';
  if (league.personnel?.enabled) ensureWaivers(league);
  league.faDay = 0;
  league.negotiations = {};
  for (const team of league.teams) syncDepthChart(league, team);
  league.rngState = rng.getState();
  // Promised coaches are contracted before the player or any AI GM reaches the staffing window.
  ownerRetentionReviews(league);
  leadershipNewYear(league);
  // The new league year opens the trade market: deals agreed over the winter, cap casualties, stars on the move.
  withLeagueAi(league, () => marketMoment(league, 'leagueYear'));
  // Then the spring's cap casualties nobody traded for: AI clubs release overpaid veterans (`springCuts`).
  withLeagueAi(league, () => {
    for (const team of league.teams) springCuts(league, team);
  });
  // The new league year's moods: who was passed in his room, who left, what the winter's deals say.
  conductNewYear(league);
  troubleWeek(league, 'offseason');
  moraleStep(league);
  // Then the step's meetings (L2): the season's end in the re-sign window, camp, commitments judged.
  meetingsStep(league);
  storiesStep(league);
}

/** Problems the user must fix before the calendar can move on (the season's weeks included). */
export function offseasonBlockers(league: League): string[] {
  if (userExtensionOffer(league)) return ["Answer the owner's extension offer before leaving the staffing window."];
  if (pendingGmOffers(league))
    return ['Review your GM offers. Accept a position or choose to sit out before leaving the staffing window.'];
  if (!employed(league)) return [];
  const issues: string[] = [];
  const teamId = league.userTeamId;
  const leadership = league.teams[teamId].leadershipReview;
  if (
    league.phase === 'resign' &&
    leadership?.season === league.season &&
    leadership.outcome === 'coachChange' &&
    Object.values(league.coaches).some(
      (c) => c.id === leadership.coachId && c.teamId === teamId && c.role === 'headCoach',
    )
  )
    issues.push('The owner requires a different head coach before free agency opens.');
  // A team must be under the cap every week of the season, not just at kickoff. (The playoffs pay nothing more
  // and sign nobody, so a team that got there under the cap isn't stopped there.) Restructures wait for the
  // offseason; a release frees what's left of a deal that isn't guaranteed.
  if (league.phase === 'regular' && capSpace(league, teamId) < 0) {
    const fix =
      league.week <= TRADE_DEADLINE_WEEK
        ? 'Release or trade a player'
        : 'Release a player (the trade deadline has passed)';
    issues.push(`You're $${(-capSpace(league, teamId) / 1000).toFixed(1)}M over the cap. ${fix} before playing on.`);
  }
  if (league.phase === 'resign' && capSpace(league, teamId) < 0)
    issues.push('Get under the cap before free agency opens. Release, restructure or trade.');
  if (league.phase === 'preseason') {
    // Injured reserve doesn't count toward the 53.
    const roster = activeRoster(league, teamId);
    if (roster.length > ROSTER_MAX) issues.push(`Cut down to ${ROSTER_MAX} players (you have ${roster.length}).`);
    for (const pos of POSITIONS) {
      const n = roster.filter((p) => p.position === pos).length;
      if (n < STARTERS[pos]) issues.push(`You need at least ${STARTERS[pos]} ${pos} (you have ${n}).`);
    }
    if (capSpace(league, teamId) < 0) issues.push('Get under the cap before the season starts.');
  }
  return issues;
}

/** Contracts that ran out and weren't re-signed: their void years accelerate and the players hit the market. */
function openFreeAgency(league: League): void {
  for (const p of Object.values(league.players)) {
    if (p.teamId === null || !p.contract || !isExpired(p.contract, league.season)) continue;
    accelerateProration(league, p, p.teamId);
    setTeam(league, p, null);
    p.contract = null;
  }
  for (const team of league.teams) syncDepthChart(league, team);
  league.negotiations = {};
}

/** Move the offseason one step. With `autoUser`, the user's team is run by the AI too. */
export function advanceOffseason(league: League, opts: { autoUser?: boolean } = {}): Phase {
  if (!opts.autoUser && pendingGmOffers(league))
    throw new Error(
      userExtensionOffer(league)
        ? "Answer the owner's extension offer before leaving the staffing window."
        : 'Review your GM offers before leaving the staffing window.',
    );
  return withLeagueAi(league, () => advanceOffseasonControlled(league, opts));
}
function advanceOffseasonControlled(league: League, opts: { autoUser?: boolean }): Phase {
  const auto = !!opts.autoUser || !employed(league);
  // An agent's warning waits for your answer (a staff-run team never stops).
  if (league.phase === 'freeAgency' && !auto && pendingWarnings(league).length)
    throw new Error('Answer the agents first.');
  if (league.personnel?.enabled && league.phase === 'preseason' && !opts.autoUser) {
    const blockers = offseasonBlockers(league);
    if (blockers.length) throw new Error(blockers.join(' '));
  }
  if (league.phase !== 'preseason') settleOffseasonWaivers(league, !!opts.autoUser);
  // Offers you didn't answer lapse at the next calendar step.
  expireOffers(league);
  resetContenderCache(league);
  const rng = new Rng(league.rngState);
  const ai = league.teams.filter((t) => auto || t.id !== league.userTeamId);
  switch (league.phase) {
    case 'resign':
      while (league.leadership.search && league.leadership.search.round < 3) {
        advanceGmHiringRound(league, { autoUser: !!opts.autoUser });
      }
      // An interim head coach you never answered for: the owner decides, as he does at every other team.
      settleInterim(league);
      enforceCoachChanges(league, auto);
      for (const team of ai) aiResignWindow(league, team, rng);
      if (!auto) {
        // Undecided options lapse at the deadline.
        for (const p of teamPlayers(league, league.userTeamId))
          if (p.contract?.fifthYearOption === 'eligible' && p.contract.years.at(-1)!.season === league.season)
            p.contract.fifthYearOption = 'declined';
      }
      // Expiring staff and coaches are decided with the players; open chairs are filled from the markets.
      staffWindowCloses(league, { autoUser: auto });
      coachWindowCloses(league, { autoUser: auto });
      medicalWindowCloses(league, { autoUser: auto });
      openFreeAgency(league);
      // The void years that just accelerated land after the window's compliance pass: an AI team they put
      // over the cap gets under before the market opens, as the league year demands.
      for (const team of ai) if (capSpace(league, team.id) < 0) aiCapCompliance(league, team);
      league.phase = 'freeAgency';
      league.faDay = 1;
      // Every AI team's opening offers are in before you see the market; nobody signs yet.
      openRace(league, rng, { includeUser: auto });
      break;
    case 'freeAgency':
      raceDay(league, rng, { includeUser: auto });
      marketMoment(league, 'faDay');
      if (league.faDay < FA_DAYS) league.faDay++;
      else {
        league.phase = 'draft';
        settleConsensus(league, 'draft');
        closeRace(league);
        // The draft can open on your pick.
        clockOffers(league);
      }
      break;
    case 'draft':
      simDraft(league, rng, { stopAtUser: false });
      finishDraft(league);
      // The market doesn't shut after its first week: veterans still unsigned sign after the draft, at its prices,
      // and the last of them as camp opens (camp still carries 90; cut-down's 53 comes later).
      aiFreeAgencyDay(league, rng, { includeUser: auto });
      league.phase = 'preseason';
      aiFreeAgencyDay(league, rng, { includeUser: auto, rosterMax: OFFSEASON_ROSTER_MAX, lastCall: true });
      // Camp has opened: free agency's tally is final and will be paid in next year's draft.
      freezeComp(league);
      // Camp opens: anyone still hurt going into week 1 can go on reserve, off the 53 (yours too, unless you manage injuries).
      for (const team of league.teams) if (delegates(league, team)) manageInjuries(league, team, rng);
      // Coaches pick the position moves they'll teach, then the spring program's learning (docs/TRAINING.md §4).
      planMoves(league);
      learnBlock(league, 'program');
      developBlock(league, 'program');
      break;
    case 'preseason':
      if (league.personnel?.enabled && personnelClock(league).cutdown) {
        settleOffseasonWaivers(league, auto);
        // Holds can make the first camp fill unaffordable. Fund the final NFL places after clearance;
        // any additional cap cut receives its own notice before the squad market uses the remainder.
        for (let guard = 0; guard < 16; guard++) {
          for (const team of ai) {
            const missing = Math.max(0, 53 - activeRoster(league, team.id).length);
            if (missing) aiCapCompliance(league, team, missing * minSalary(1, league.caps[league.season]));
          }
          if (!waiversPending(league)) break;
          settleOffseasonWaivers(league, auto);
        }
        for (const team of ai) fillCampRoster(league, team, rng);
      } else {
        // Camp's learning, then cut-down day's position changes, before any camp deal or cut sees the rosters.
        learnBlock(league, 'camp');
        developBlock(league, 'camp');
        completeMoves(league);
        // Camp: teams with surplus deal it before the cut to 53.
        marketMoment(league, 'camp');
        // Last season's starters still unsigned go to a club with the need, before the cut to 53.
        campStarterSignings(league, startedLastSeason(league, league.season - 1));
        for (const team of ai) aiTrainingCamp(league, team, rng);
        ensureStaffed(league, { autoUser: auto });
        ensureCoached(league, { autoUser: auto });
        ensureMedical(league, { autoUser: auto });
        // With the 53 set, each club names its captains.
        nameCaptains(league);
        if (league.personnel?.enabled) {
          personnelClock(league).cutdown = true;
          break; // Give the manager the complete league-wide cutdown wire before awarding anyone.
        }
      }
      // Camp's last word on the market: a good free agent cut late or never placed, a full club swapping its weakest
      // minimum man for him (`fundedRoom`), before the squads take what's left.
      // A pass a club signs once a day in (`dailyLimit`): again while it still places someone, three at most.
      for (let pass = 0; pass < 3; pass++)
        if (!aiFreeAgencyDay(league, rng, { includeUser: auto, rosterMax: ROSTER_MAX, lastCall: true })) break;
      // Then the young stars still unsigned, and a club may break its whole in-season reserve for one (the owner's rule).
      aiFreeAgencyDay(league, rng, { includeUser: auto, rosterMax: ROSTER_MAX, lastCall: true, starsOnly: true });
      if (league.personnel?.enabled) {
        formPracticeSquads(league, auto || staffHandlesSquad(league));
        // Camp's pay-ahead held room for a full squad of veterans; whatever the squad didn't cost is paid ahead now.
        for (const team of ai) payAhead(league, team);
        // Camp is over: last year's squad castoffs nobody wanted may leave football. They are slimmed at the next new
        // league year, not now: this season still reads how they left (a friend left behind misses one).
        retireCastoffs(league);
      }
      league.phase = 'regular';
      league.week = 1;
      // Kickoff: a fresh scouting budget and the incoming class arrives (the draft year reads the phase, set above).
      resetScouting(league);
      startDraftClass(league);
      league.faDay = 0;
      league.negotiations = {};
      for (const team of league.teams) syncDepthChart(league, team);
      // The men in the starting spots now hold the jobs.
      setJobs(league);
      break;
    default:
      throw new Error(`Not in the offseason (${league.phase})`);
  }
  // Offers filed at this step's market moment are judged again on the state you'll accept in: camp's cuts,
  // signings and the phase switch (roster limits in season) can turn a bid its own team made into a refusal.
  recheckOffers(league);
  syncPersonnel(league);
  league.rngState = rng.getState();
  // A signing, a release or the C lands on a mood the step it happens.
  troubleWeek(league, 'offseason');
  moraleStep(league);
  // Then the step's meetings (L2): the season's end in the re-sign window, camp, commitments judged.
  meetingsStep(league);
  storiesStep(league);
  return league.phase;
}

/** `simOffseason` a step of the calendar at a time, handing back between them, for a screen that shows where it is. */
export function* offseasonSteps(league: League, stopForJobs = false): Generator<void> {
  const beforeTeam = league.gms[league.userGmId]?.teamId;
  if (league.phase === 'complete') {
    beginOffseason(league);
    yield;
  }
  // Personnel careers take more steps: free-agency days and cutdown waiver notices.
  for (let guard = 0; guard < 256 && league.phase !== 'regular'; guard++) {
    if (stopForJobs && league.gms[league.userGmId]?.teamId !== beforeTeam) return;
    if (stopForJobs && league.leadership.search?.offers.length && league.leadership.search.round < 2) return;
    advanceOffseason(league, { autoUser: true });
    yield;
  }
}

/** From the end of a season to week 1 of the next, with every team (yours too) run by the AI. */
export function simOffseason(league: League, stopForJobs = false): void {
  runThrough(offseasonSteps(league, stopForJobs));
}

/** Run an RNG-using step with the league's own generator, saving its state afterwards. */
function withRng<T>(league: League, fn: (rng: Rng) => T): T {
  const rng = new Rng(league.rngState);
  const out = fn(rng);
  league.rngState = rng.getState();
  return out;
}

/** Draft room controls for the user. */
// When the draft stops at your pick, the teams that want to move up call (`clockOffers`): once a pick, never while
// the rest is simmed.
export const draftNextPick = (league: League) => {
  const made = withRng(league, (rng) => simDraft(league, rng, { stopAtUser: true, limit: 1 }));
  clockOffers(league);
  return made;
};
export const draftToUserPick = (league: League) => {
  const made = withRng(league, (rng) => simDraft(league, rng, { stopAtUser: true }));
  clockOffers(league);
  return made;
};
export const draftToEnd = (league: League) => withRng(league, (rng) => simDraft(league, rng, { stopAtUser: false }));
export function draftForUser(league: League, playerId?: number): void {
  const pick = nextPick(league);
  if (!pick || pick.ownerId !== league.userTeamId) throw new Error('You are not on the clock');
  const player =
    playerId !== undefined
      ? league.players[playerId]
      : withRng(league, (rng) => aiDraftChoice(league, pick.ownerId, rng, pick.round));
  draftPlayer(league, pick, player);
  clockOffers(league);
}

/** Training camp shortcut: let the AI make your cuts (and sign fill-ins at the minimum). */
export const autoCutdown = (league: League) =>
  withRng(league, (rng) => aiTrainingCamp(league, league.teams[league.userTeamId], rng));

export { draftComplete };
