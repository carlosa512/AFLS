import { generateAgents } from './agents';
import { moraleClock, seedMorale } from './morale';
import { STARTERS } from './positions';
import { seedFoundingTrees } from './trees';
import { slimRetired, teamRatings } from './roster';
import { concussionCount, concussionRetireChance } from './injuries';
import { lockRetiredVerdict, lockVerdicts } from './draftGrade';
import { fillOrigins } from './origin';
import { generateCoachQuirks, inheritCoachQuirk } from './coachQuirks';
/**
 * Save upgrades. Each step takes a league saved by an older build and reshapes it in place,
 * so careers survive engine changes instead of being thrown away.
 */
import { awardFinal, awardSeason } from './awards';
import { backfillMoves } from './gmMoves';
import { addSpecialTeamsCoordinators, generateCoachingWorld } from './coaching';
import { DIVISIONS, LEGACY_COLORS, LEGACY_FIRST_TEAM, TEAM_SEEDS } from './data/teams';
import { UNIFORMS } from './data/uniforms';
import { assignUniforms } from './season/uniforms';
import { buildContract } from './finance/contract';
import { minSalary } from './finance/market';
import { recordRatings } from './development';
import { generateMedicalWorld } from './medical';
import { careerDate, initializeGms } from './gm';
import { startHabits } from './gmHabits';
import { beginGmSearch, gmOfferTerms } from './leadership';
import { ownerBag, talentRanks } from './ownerBag';
import { captureManagement, creditManagement } from './service';
import { addQbProtection, generateCrews } from './officials';
import { rollGem, toCurve } from './size';
import { packTraits, rollCoachTraits, traitsFromPlayer } from './coachTraits';
import { createDraftPicks, generateGm, generatePersonality, MAX_FUTURE_DRAFT_YEARS, SAVE_VERSION } from './generate';
import { Rng } from './rng';
import { startDraftClass } from './offseason/draft';
import { revealThrough } from './collegeBoard';
import { COLLEGE_WEEKS } from './college';
import { generateCombine, SCOUT_POINTS_PER_YEAR } from './scouting';
import { generateStaffWorld, setOwnerBudgets } from './staff';
import { playoffSummary } from './records';
import { peopleAtLoad, renamePeople, type PeopleAtLoad } from './rename';
import { rollScheme } from './schemes';
import { assignKickoffs, assignPlayoffKickoffs } from './season/kickoff';
import { PLAYOFF_ROUNDS } from './season/playoffs';
import { addStats, statSeasons } from './stats';
import { generateQuirks } from './quirks';
import { generateTraits } from './traits';
import type { Injury, League, Position, StatLine, Team, TradeMarket } from './types';
import { POSITIONS } from './types';
import { initialPersonnelState, PERSONNEL_RULES } from './personnel/rules';
import { ensureService } from './personnel/service';
import { repairSignedTalks } from './meetings/commitments';

/** Returns the upgraded league, or null if the save is from a newer (unknown) version. */
export function migrateLeague(league: League): League | null {
  if (typeof league.version !== 'number' || league.version > SAVE_VERSION) return null;
  renameLegacyTeams(league);
  // who the save held as it loaded, before the steps below add anyone (the names pass, v27, reads it)
  const atLoad = league.version < 27 ? peopleAtLoad(league) : null;
  if (league.version < 2) toV2(league);
  if (league.version < 3) toV3(league);
  if (league.version < 4) toV4(league);
  if (league.version < 5) toV5(league);
  if (league.version < 6) toV6(league);
  if (league.version < 7) toV7(league);
  if (league.version < 8) toV8(league);
  if (league.version < 9) toV9(league);
  if (league.version < 10) toV10(league);
  if (league.version < 11) toV11(league);
  if (league.version < 12) league.version = 12; // v12: optional `form` on players and game results, nothing to fill in
  if (league.version < 13) toV13(league);
  if (league.version < 14) league.version = 14; // v14: optional `weather` on game results, nothing to fill in
  if (league.version < 15) toV15(league);
  if (league.version < 16) league.version = 16; // v16: declined and offsetting flags, players' penalties: optional, nothing to fill in
  if (league.version < 17) toV17(league);
  if (league.version < 18) league.version = 18; // v18: optional `returners` on teams and special-teams flags, nothing to fill in
  if (league.version < 19) toV19(league);
  if (league.version < 20) league.version = 20; // v20: optional `inbox`, filled (already read) on the first delivery
  if (league.version < 21) toV21(league);
  if (league.version < 22) toV22(league);
  if (league.version < 23) league.version = 23; // v23: optional `market` on the league and `stance` on teams, filled by the first market moment
  if (league.version < 24) league.version = 24; // v24: optional `archived` and `deleted` on inbox messages, set by the user
  if (league.version < 25) toV25(league);
  if (league.version < 26) league.version = 26; // v26: optional `woman` on scouts and medics, set at creation (absent = a man)
  if (atLoad) toV27(league, atLoad); // last: the earlier steps seed new fields from the old names
  if (league.version < 28) toV28(league);
  if (league.version < 29) league.version = 29; // v29: optional `protocol` on concussions and `held` on records, nothing to fill in
  if (league.version < 30) toV30(league);
  if (league.version < 31) toV31(league);
  if (league.version < 32) league.version = 32; // v32: optional `dev` on players (a year of development still landing) and `idle` on market coaches, scouts and medics, nothing to fill in
  if (league.version < 33) toV33(league);
  if (league.version < 34) league.version = 34; // v34: offers may be 'answered' and carry an optional `outcome` line, nothing to fill in
  if (league.version < 35) toV35(league);
  if (league.version < 36) league.version = 36; // v36: optional mailFloor, initialized conservatively on delivery
  if (league.version < 37) league.version = 37; // v37: optional rookieReport snapshots on new mail; existing letters keep their original text
  if (league.version < 38) league.version = 38; // v38: optional SNN standings and team-stat snapshots; existing letters keep their text
  if (league.version < 39) league.version = 39; // v39: optional trade-news snapshots on newly filed SNN articles
  if (league.version < 40) league.version = 40; // v40: optional news table choice and trade edition labels
  if (league.version < 41) {
    for (const c of [...Object.values(league.coaches), ...Object.values(league.retiredCoaches ?? {})]) {
      generateCoachQuirks(league.seed, c);
      const p = c.playerId !== undefined ? league.players[c.playerId] : undefined;
      if (p) inheritCoachQuirk(league.seed, c, p);
    }
    league.version = 41;
  }
  // v42–46: GM careers, written as v41–45 on their branch before main's v41 (coach habits) shipped. Every step
  // is safe to repeat, so a save from that branch replays them; v46 also gives it the coach habits it skipped.
  if (league.version < 42) toV42(league);
  if (league.version < 43) {
    // Existing saves receive no invented promises or changes to their current contracts.
    for (const team of league.teams) team.ownerMandates ??= [];
    league.version = 43;
  }
  if (league.version < 44) {
    league.leadership ??= { nextEventId: 1, events: [] };
    for (const m of league.inbox ?? []) if (m.category !== 'league') m.organizationId ??= league.userTeamId;
    // Old owner-retention headlines contained internal instructions. Public history keeps only the move.
    for (const tx of league.transactions)
      if (tx.kind === 'coach' && /owner retained/.test(tx.text)) tx.text = tx.text.split(': ')[0];
    league.version = 44;
  }
  if (league.version < 45) {
    for (const e of league.leadership.events) {
      if (e.kind !== 'coachInterim' || e.coachId === undefined) continue;
      const c = league.coaches[e.coachId] ?? league.retiredCoaches[e.coachId];
      if (
        c &&
        !c.interimAppointments?.some(
          (a) => a.season === e.date.season && a.teamId === e.teamId && a.week === e.date.week,
        )
      )
        (c.interimAppointments ??= []).push({ season: e.date.season, teamId: e.teamId, week: e.date.week });
    }
    for (const o of league.leadership.search?.offers ?? []) {
      o.expiresRound = 3;
      o.terms ??= gmOfferTerms(league, o);
    }
    if (
      league.phase === 'resign' &&
      league.gms[league.userGmId].teamId === null &&
      !league.leadership.search?.offers.length
    ) {
      delete league.leadership.search;
      beginGmSearch(league);
    }
    league.version = 45;
  }
  if (league.version < 46) {
    // Owners remember the losing runs already on file: each bag replays the current people's last three seasons.
    const ranks = talentRanks(league);
    for (const t of league.teams) ownerBag(league, t, ranks);
    for (const c of [...Object.values(league.coaches), ...Object.values(league.retiredCoaches ?? {})]) {
      generateCoachQuirks(league.seed, c);
      const p = c.playerId !== undefined ? league.players[c.playerId] : undefined;
      if (p) inheritCoachQuirk(league.seed, c, p);
    }
    league.version = 46;
  }
  if (league.version < 47) {
    // Practice squads, waivers and call-ups stay off for existing careers; every player gets a service record.
    league.personnel = initialPersonnelState(PERSONNEL_RULES.id);
    for (const p of Object.values(league.players)) ensureService(p, league.season);
    league.version = 47;
  }
  if (league.version < 48) league.version = 48; // v48: optional personnel.poaching, created when a career first settles a week
  // v49: optional `Coach.actingAs` and `InboxMessage.fromTeamId`; nothing to rewrite for an acting coordinator.
  if (league.version < 49) {
    // Mail from another club's front office learns which club, so the inbox can draw it in its colours.
    const clubs = new Map(league.teams.map((t) => [`${t.city} ${t.name} front office`, t.id]));
    for (const m of league.inbox ?? []) if (clubs.has(m.from)) m.fromTeamId = clubs.get(m.from);
    league.version = 49;
  }
  // v50: optional `GmJobOffer.extension` and `InboxMessage.carousel`; an older save's GM was already extended.
  if (league.version < 50) league.version = 50;
  // v51: optional `InboxMessage.advice`, the director's recommendations; filed market reports stay as they were.
  if (league.version < 51) league.version = 51;
  // v52: optional `TeamGameStats.adv` and the advanced stat keys; games played before have none (a dash).
  if (league.version < 52) league.version = 52;
  // v53: optional practice squad futures choices, the one-time switch-on offer and `Team.autoSquad`.
  if (league.version < 53) league.version = 53;
  // v54: `Player.origin` for everyone (seeded, from draft round or standing), optional `cflSeasons`; profile v2 is
  // for new careers only, so a migrated career keeps its own.
  if (league.version < 54) {
    fillOrigins(league);
    league.version = 54;
  }
  // v55: builds move from the old flat ranges onto each position's curve, every player keeping his rank (`toCurve`).
  if (league.version < 55) {
    for (const p of Object.values(league.players)) toCurve(p);
    league.version = 55;
  }
  // v56: optional `Player.playsBig`, rolled from each player's own stream as a new league rolls it.
  if (league.version < 56) {
    for (const p of Object.values(league.players)) if (rollGem(p)) p.playsBig = true;
    league.version = 56;
  }
  // v57: optional `Coach.coverOff`; a head coach covers an empty coordinator chair by default.
  if (league.version < 57) league.version = 57;
  // v58: optional `Player.ceilingShifts` and `DevYear.potential`; an open year without one reads the player's ceiling.
  if (league.version < 58) league.version = 58;
  // v59: optional `draft.verdict`, locked from today's read for every pick already past its third season.
  if (league.version < 59) {
    lockVerdicts(league);
    league.version = 59;
  }
  // v60: optional `draft.via`/`deal`, `DraftPick.moved` and the market's draft-day marks; `via` from the picks still kept.
  if (league.version < 60) {
    for (const pk of league.draftPicks) {
      const p = pk.playerId !== undefined ? league.players[pk.playerId] : undefined;
      if (p?.draft && pk.originalTeamId !== pk.ownerId) p.draft.via = pk.originalTeamId;
    }
    league.version = 60;
  }
  // v61: four more hidden traits (leadership, poise, controversy, sportsmanship), rolled from each player's own seed after
  // the others, as a new league rolls them.
  if (league.version < 61) {
    for (const p of Object.values(league.players))
      if (p.traits && p.traits.leads === undefined) {
        const t = generateTraits(p);
        Object.assign(p.traits, {
          leads: t.leads,
          poise: t.poise,
          controversy: t.controversy,
          sportsmanship: t.sportsmanship,
        });
      }
    league.version = 61;
  }
  // v62: mentoring (`Player.mentor`, `mentorWeeks`, `mentorSetByYou`, `shifts`, `mentorBank`, `mentoredBy`, `shiftedLast`,
  // `lostMentor`) and `Team.mentoringByYou`, `Team.captains`: all optional, nothing to fill in. Pairs form in week one.
  if (league.version < 62) league.version = 62;
  // v63: `Player.left` (how he left his last clubs) and `Player.ties` (friendships and feuds): optional, empty to start.
  if (league.version < 63) league.version = 63;
  // v64: coaching trees (`Coach.pastUnder`, optional): a few founding trees, seeded as a new league from this seed would.
  if (league.version < 64) {
    seedFoundingTrees(league, (id) => teamRatings(league, league.teams[id]).overall);
    league.version = 64;
  }
  // v65: optional `sections` and `covered` on inbox messages (the digest letters) and `League.mailTold`: nothing to
  // fill in.
  if (league.version < 65) league.version = 65;
  // v66: optional `Team.lettingWalk` (the re-sign window's walk list): nothing to fill in.
  if (league.version < 66) league.version = 66;
  // v67: `Player.morale` and `League.moraleAt`: every rostered player starts at his target, with no jolts (none are
  // invented from history).
  if (league.version < 67) {
    seedMorale(league);
    league.version = 67;
  }
  // v68: `Morale.talk` (players speaking up, G3) and the talk jolts: optional, absent to start.
  if (league.version < 68) league.version = 68;
  // v69: `DevYear.mood` (G2's growth tilt): optional, absent to start; a year rolled before it lands untilted.
  // Also v69: before 0.2.24 a free agent who walked with his old club's promise open took its "broken" hit, and kept it
  // when a new club signed him, so your screens blamed you. One his own club broke is on his record (`talk.broken`).
  if (league.version < 69) {
    for (const p of Object.values(league.players)) {
      const m = p.morale;
      if (!m?.jolts?.some((j) => j.kind === 'broken') || m.talk?.broken) continue;
      m.jolts = m.jolts.filter((j) => j.kind !== 'broken');
      if (!m.jolts.length) delete m.jolts;
    }
    league.version = 69;
  }
  // v70: `Coach.traits` (coaches with character): every coach gets what a new league from this seed would give him, a
  // former player his own character carried in.
  if (league.version < 70) {
    for (const c of [...Object.values(league.coaches), ...Object.values(league.retiredCoaches ?? {})]) {
      if (c.traits) continue;
      const p = c.playerId !== undefined ? league.players[c.playerId] : undefined;
      c.traits = packTraits(
        p?.traits && p.personality ? traitsFromPlayer(league.seed, c, p) : rollCoachTraits(league.seed, c),
      );
    }
    league.version = 70;
  }
  // v71: All-22's play actors (`PlayLogEntry.who`) and who was on the field (`GameResult.field`). Both are optional:
  // games played before simply have none, and their replays offer the broadcast view only.
  if (league.version < 71) league.version = 71;
  // v72: a snap a flag wiped out keeps the play as it ran (`PlayLogEntry.ran`), for All-22. Optional: older games'
  // flagged plays show the walk-off alone.
  if (league.version < 72) league.version = 72;
  // v73: the defense's call on each kept play (`FieldRecord.calls`) and the offense each side ran
  // (`FieldScheme.offense`), for All-22. Optional: in older games every snap shows the defense's base call, and each
  // offense moves before the snap at the league's rate.
  if (league.version < 73) league.version = 73;
  // v74: the gear you chose for a player's avatar (`Player.gear`, optional: none chosen yet) and each captain's
  // seasons (`Player.captainSeasons`): this season's captains get this season; earlier ones were never kept.
  if (league.version < 74) {
    for (const team of league.teams) {
      const c = team.captains;
      if (c?.season !== league.season) continue;
      for (const id of [c.offense, c.defense, c.specialTeams]) {
        const p = league.players[id];
        if (p && !p.captainSeasons?.length) p.captainSeasons = [c.season];
      }
    }
    league.version = 74;
  }
  // v75: helmets. Each default club gets its design from its seed, matched by abbreviation (`Team.helmet`); a club
  // no seed matches (a mod's) keeps none and wears the fallback built from its colours. `Gear.helmet`,
  // `Gear.wristband` and the padded sleeve lengths are optional or additive: nothing to rewrite.
  if (league.version < 75) {
    for (const team of league.teams) {
      const seed = TEAM_SEEDS.find((s) => s.abbrev === team.abbrev);
      if (!team.helmet && seed?.helmet) team.helmet = structuredClone(seed.helmet);
    }
    league.version = 75;
  }
  // v76: special uniforms. Each default club gets its colour rush, blackout and classic from the data by abbreviation
  // (`Team.uniforms`; a mod's club keeps none and is dressed from its colours), and this season's games their
  // `Game.uniform`, picked from the slots they were scheduled in, so a game flexed since keeps what it had.
  if (league.version < 76) {
    for (const team of league.teams) {
      if (!team.uniforms && UNIFORMS[team.abbrev]) team.uniforms = structuredClone(UNIFORMS[team.abbrev]);
    }
    // a season already dressed (a save made by this version, carried back) is left as it is: most games wear no
    // special set, so an unstamped game alone doesn't mean the season was never dressed
    const games = league.games.filter((g) => g.season === league.season && !g.playoffRound);
    if (games.length && !games.some((g) => g.uniform)) assignUniforms(league, games, league.season);
    league.version = 76;
  }
  // v77: numbers by the players' own choices (`jerseys.ts`). `Player.numberEdited` is optional, and nobody's number
  // changes on load: players move to their favourites as they come free, at each new league year.
  if (league.version < 77) league.version = 77;
  // v78: where a lost fumble came out (`PlayLogEntry.loose`, for All-22). Optional: older games keep their plays.
  if (league.version < 78) league.version = 78;
  // v79: disputes (G4): `Morale.dispute`, `disputeEnd`, `rust`, `Talk.sour`, `Talk.promise.dispute`,
  // `ContractYear.withheld`, `Player.lostAccrual` and `Morale.reported` are all optional and absent to start; a save from
  // before them has no dispute and nothing soured.
  if (league.version < 79) league.version = 79;
  // v80: trade requests (G4b): `Dispute.calm` and the market's `wantsOut` rumors are optional and absent to start.
  if (league.version < 80) league.version = 80;
  // v81: the open field on a run or a catch (`PlayLogEntry.open`, for All-22). Optional: older games keep their plays.
  if (league.version < 81) league.version = 81;
  // v82: team meetings (L2). Every club starts with no meetings and nothing promised, every head coach's word in the
  // middle (`Coach.credibility`). `MoraleJolt` gains `meeting` and `League.lockerBeats` is optional: nothing to rewrite.
  if (league.version < 82) {
    for (const team of league.teams) team.meetings ??= { log: [], open: [] };
    for (const c of Object.values(league.coaches)) if (c.role === 'headCoach') c.credibility ??= 0;
    league.version = 82;
  }
  // v83: what the meetings' letters remember (`TeamMeetings.settled`, `TeamMeetings.lastYear`): optional, and empty to
  // start. Nothing to rewrite.
  if (league.version < 83) league.version = 83;
  // v84: a talks commitment (L2) is kept by a raise signed inside its window, not only by talks still open at a step.
  // This year's broken ones whose man had signed are put right: his record with the club, and the room's dip.
  if (league.version < 84) {
    repairSignedTalks(league);
    league.version = 84;
  }
  // v85: the spatial engine's switch (`League.settings`, on: a career's games from here play their open field on it) and
  // its games' snapshot (`FieldRecord.snap`) and facts (`PlayLogEntry.field`). Optional: older games keep the drawn
  // replay.
  if (league.version < 85) {
    league.settings ??= { spatialField: true };
    league.version = 85;
  }
  // v86: a settled promise records who made it (`by: 'gm'` for your address), and the locker room's last part (L4):
  // rooms' belief in their coordinators (`Coach.belief`), a notice's coordinator, the doubts the coach has seen and a
  // relieved coordinator's event. Absent reads as the coach's promise, the middle, nothing seen: nothing to fill.
  if (league.version < 86) league.version = 86;
  // v87: the pocket on the field (slice two): a dropback's facts gain the pocket's outcome (`FieldFacts.pk`, `nb`, a
  // scramble's slide `sl`) and the snapshot's skills the pocket's four. Optional, nothing to rewrite.
  if (league.version < 87) league.version = 87;
  // v88: a GM appointment keeps the meetings' step clock it began at (`GmAppointment.clock`), so a new club's earlier
  // meetings file no letters. Optional: older appointments file as before (their letters were filed when they began).
  if (league.version < 88) league.version = 88;
  // v89: AI GMs' habits (`GeneralManager.habits`): each current GM starts on his archetype's first habit. Yours has none.
  if (league.version < 89) {
    toV89(league);
    league.version = 89;
  }
  // v90: a signing, re-signing or tag names its player (`Transaction.playerId`), so the off-the-market news can say who
  // was kept. Optional: older entries keep none and that window's news files nothing.
  if (league.version < 90) league.version = 90;
  // v91: standing with a GM comes from his moments with you (`gmMemory.ts`), not a stored trust. Every GM starts with none.
  if (league.version < 91) {
    toV91(league);
    league.version = 91;
  }
  // v92: storylines (`League.stories`). Optional, born with the first beat: nothing to rewrite.
  if (league.version < 92) league.version = 92;
  // v93: the benching chain (`Team.jobs`, `Team.kickoff`, `Team.lineupSet`). A save in season starts its job-holders from
  // the chart, a save from the preseason on has your lineup set so nobody is stopped at the door, an offseason save has
  // no jobs (cut-down day sets them).
  if (league.version < 93) {
    toV93(league);
    league.version = 93;
  }
  // v94: SNN's weekly edition (`InboxMessage.edition`). Optional, filed with the next completed week: nothing to
  // rewrite, and the separate SNN mails an old save holds still open as they were.
  // Also where a letter is filed when that is not its own date (`InboxMessage.filed`): stamped on mail as it
  // arrives, so letters an old save holds stay under the week they were dated.
  if (league.version < 94) league.version = 94;
  // v95: a talk about a man's form (`TalkCause` 'form', `Talk.form`) and a Column's evidence table and brief stories
  // (`EditionStory.table`, `.brief`): new values and optional fields, so nothing on an older save is rewritten.
  if (league.version < 95) league.version = 95;
  // v96: SNN's big-day editions (`Edition.day`, `.lists`) and the player a release or a pick is about
  // (`Transaction.playerId`): optional fields, written from here on. An older save's entries have no player, and the
  // editions skip them.
  if (league.version < 96) league.version = 96;
  // v97: `Team.interimCall` (the owner asks you about your interim head coach); and a mail id is filed once (a player
  // cut three times in a year spoke out three times under one id: the first stays).
  if (league.version < 97) {
    const seen = new Set<string>();
    league.inbox = (league.inbox ?? []).filter((m) => !seen.has(m.id) && seen.add(m.id));
    league.version = 97;
  }
  // v98: the final's most valuable player is an honor on the season's awards (`SeasonAwards.finalMvp`). A final whose
  // box score the save still keeps is read the way it would have been named that night; older ones have none.
  if (league.version < 98) {
    for (const g of league.games) if (g.playoffRound === 'FINAL' && g.result) awardFinal(league, g);
    league.version = 98;
  }
  // v99: a GM's notable moves (`GeneralManager.deals`, `gmMoves.ts`), kept from here on as trades and signings
  // happen. An older save gets the trades its history still holds whose picks can still be read, and no signings.
  if (league.version < 99) {
    backfillMoves(league);
    league.version = 99;
  }
  // v100: a development year remembers the rules it was rolled under (`DevYear.rules`). A year already open has none,
  // which reads as v1: it finishes under the rules it began with. Nothing to change.
  if (league.version < 100) league.version = 100;
  // v101: a retired player keeps only his career (`RETIRED_KEEP`, `slimRetired`). His draft grade locks first, read
  // as it reads now, since the scouting read it comes from goes with the rest.
  if (league.version < 101) {
    // A castoff cut this league year waits for the next new league year, as at runtime: this season still reads how
    // he left (a friend left behind misses him). That year's sweep slims him (`p.retired && p.ratings`).
    const retired = Object.values(league.players).filter(
      (p) => p.retired && !p.left?.some((d) => d.season === league.season),
    );
    for (const p of retired) lockRetiredVerdict(league, p);
    // A retirement letter not yet filed still says when his head made the call, as it read his injuries.
    for (const p of retired)
      if (concussionRetireChance(p, league.season) > 0) p.retiredConcussions = concussionCount(p);
    for (const p of retired) slimRetired(p);
    league.version = 101;
  }
  // v102: free agency's race (`League.faRace`, `offseason/race.ts`). Nothing to change: a save without one opens the
  // race at its next free-agency day (`raceDay`).
  if (league.version < 102) league.version = 102;
  // v103: compensatory picks (`League.compOwed`, `offseason/comp.ts`). Nothing to change: a save without any owes none,
  // and the next camp freezes the year's tally.
  if (league.version < 103) league.version = 103;
  // v104: discipline (`Player.discipline`, `Player.suspension`, `Team.conduct`, `GameResult.ejections`). All optional:
  // nothing to convert, a save without any has no trouble on record.
  if (league.version < 104) league.version = 104;
  // v105: who fights (`GameResult.ejections[].with`, `.started`). Optional: an old game's fight reads as started by its
  // man, alone (`startedFight`).
  if (league.version < 105) league.version = 105;
  // v106: your head coach holds your meetings himself (0.5.2). The switch that let him goes, and a suggestion of his
  // still waiting on your card lapses (he holds the next one himself). Your own address to the team stays.
  if (league.version < 106) {
    for (const team of league.teams) {
      const m = team.meetings as (Team['meetings'] & { byCoach?: boolean }) | undefined;
      if (!m) continue;
      delete m.byCoach;
      if (m.pending && m.pending.kind !== 'gm') delete m.pending;
    }
    league.version = 106;
  }
  // v107: the draft class arrives at kickoff with a college season and the GM keeps a watch list. A save in the season
  // gets its class now, revealed through the last week played; one still in the offseason keeps the class it made the old
  // way (no college season), and one in preseason gets it at kickoff. Nothing back-files: a letter's moment is an exact
  // week, so one already gone never comes due.
  if (league.version < 107) {
    toV107(league);
    league.version = 107;
  }
  // v108: a player keeps the parts of his face you changed (`Player.look`). Nothing to convert: the field is new.
  if (league.version < 108) league.version = 108;
  // v109: a coach, scout, medic or general manager keeps the parts of his look you changed (`look`). Nothing to
  // convert: the field is new.
  if (league.version < 109) league.version = 109;
  // v110: players' agents (`agents.ts`), made on their own streams as a new league of the seed makes them.
  if (league.version < 110) {
    if (!league.agents) generateAgents(league);
    league.version = 110;
  }
  // v111: a new person stores no portrait version (absent is the current rolls). Everyone from an older save keeps his
  // original face: marked 1. A 2 from an earlier build of the new rolls is dropped, as absent now means it.
  if (league.version < 111) {
    const people = [
      ...Object.values(league.players),
      ...Object.values(league.staff ?? {}),
      ...Object.values(league.coaches ?? {}),
      ...Object.values(league.retiredCoaches ?? {}),
      ...Object.values(league.medics ?? {}),
      ...Object.values(league.gms ?? {}),
    ] as { portraitVersion?: number }[];
    for (const p of people) {
      if (p.portraitVersion === 2) delete p.portraitVersion;
      else p.portraitVersion = 1;
    }
    league.version = 111;
  }
  // v112: the Hall of Fame (`hall.ts`). A save in the final's week that missed the vote holds it when its season ends.
  if (league.version < 112) {
    league.hall ??= [];
    league.version = 112;
  }
  return league;
}

/** v107: see `migrateLeague`. */
function toV107(league: League): void {
  league.watch ??= [];
  const inSeason = league.phase === 'regular' || league.phase === 'playoffs' || league.phase === 'complete';
  // A class already there (not expected: last spring's was drafted) is left as it is.
  if (!inSeason || league.draftClass.length) return;
  startDraftClass(league);
  // The week about to be played is `league.week`, so the last one played is the one before; a finished season has seen all 20.
  revealThrough(league, league.phase === 'complete' ? COLLEGE_WEEKS.final : league.week - 1);
}

/** v93: see `migrate`. A man in a chart's starting spot who has played three games holds the job; no questions open. */
function toV93(league: League): void {
  if (league.phase === 'regular' || league.phase === 'playoffs') {
    const since = moraleClock(league);
    for (const team of league.teams) {
      const held: NonNullable<Team['jobs']>['held'] = {};
      for (const pos of Object.keys(team.depthChart) as Position[]) {
        for (const id of team.depthChart[pos].slice(0, STARTERS[pos])) {
          const p = league.players[id];
          if (p && p.teamId === team.id && !p.retired && (p.stats[league.season]?.gp ?? 0) >= 3)
            held[id] = { pos, since };
        }
      }
      // A club with nobody yet (week 1) starts none: `benchKickoff` sets its jobs the first time it is noted.
      if (Object.keys(held).length) team.jobs = { held };
    }
  } else if (league.phase === 'preseason') {
    league.teams[league.userTeamId].lineupSet = league.season;
  }
}

/** v91: talks lose `trust`; pending offers and cooldowns stay. */
function toV91(league: League): void {
  for (const t of Object.values(league.market?.talks ?? {})) delete (t as { trust?: number }).trust;
}

/** v89: every club's current GM starts his habits (a no-op for yours). */
function toV89(league: League): void {
  for (const t of league.teams) if (t.gmId !== null && league.gms[t.gmId]) startHabits(league, league.gms[t.gmId]);
}

/** v42: give the fixed-franchise user's known career a person; other incumbents start being observed now. */
function toV42(league: League): void {
  // Tests and mod tools can downgrade a newer document; never erase records already present.
  if (!league.gms?.[league.userGmId]) {
    initializeGms(league);
    const user = league.gms[league.userGmId];
    user.career = league.history
      .filter((h) => h.records[league.userTeamId])
      .map((h) => ({ season: h.season, teamId: league.userTeamId }));
    const first = user.career[0]?.season ?? league.season;
    if (first < league.season) user.appointments[0].start = { season: first, phase: 'regular', week: 1 };
    // The legacy game allowed staff changes only in the offseason. Its current coaches' roles are
    // therefore known for this season, but we cannot identify the historical AI GMs from team traits.
    if (!league.history.some((h) => h.season === league.season)) {
      for (const game of league.games
        .filter((g) => g.season === league.season && g.result)
        .sort((a, b) => a.week - b.week || a.id - b.id)) {
        const management = captureManagement(league, game);
        for (const side of [management.home, management.away]) if (side.gmId !== league.userGmId) side.gmId = null;
        creditManagement(league, game);
      }
    }
  }
  for (const s of Object.values(league.staff))
    if (s.teamId !== null && !s.appointments)
      s.appointments = [{ teamId: s.teamId, role: s.role, start: careerDate(league) }];
  league.version = 42;
}

/** Saves made before the switch to real NFL markets (same ids and divisions). */
function renameLegacyTeams(league: League) {
  const first = league.teams[0];
  if (first?.city === LEGACY_FIRST_TEAM.city && first.name === LEGACY_FIRST_TEAM.name) {
    league.teams.forEach((team, i) => {
      const seed = TEAM_SEEDS[i];
      Object.assign(team, { city: seed.city, name: seed.name, abbrev: seed.abbrev, colors: [...seed.colors] });
    });
    league.divisions.forEach((d, i) => (d.name = DIVISIONS[i].name));
  }
}

/** v1 → v2: year-by-year contracts, cap ledger, GM traits, draft picks, transactions. */
function toV2(league: League) {
  const rng = new Rng(`${league.seed}:migrate-v2`);
  const legacy = league as unknown as { salaryCap?: number };
  const cap = legacy.salaryCap ?? 301_200;
  delete legacy.salaryCap;
  league.caps = { [league.season]: cap };
  for (const team of league.teams) {
    team.deadMoney = [];
    team.carryover = 0;
    team.postJune1Used = 0;
    team.taggedId = null;
    team.gm = generateGm(rng);
  }
  for (const p of Object.values(league.players)) {
    const old = p.contract as unknown as { salary: number; years: number } | null;
    p.personality = generatePersonality(rng);
    if (p.teamId === null || !old) {
      // v1 had no free agency: anyone without a team had retired.
      p.retired = true;
      p.contract = null;
      continue;
    }
    const years = Math.max(1, old.years);
    p.contract = buildContract(
      { years, total: old.salary * years, signingBonus: 0, guaranteedBase: 0, voidYears: 0, escalator: 0 },
      league.season,
      p.experience < 4 ? 'rookie' : 'veteran',
      minSalary(p.experience, cap),
    );
    p.contract.signedSeason = league.season - 1;
  }
  league.draftPicks = [];
  league.nextPickId = 1;
  for (let y = 1; y <= MAX_FUTURE_DRAFT_YEARS; y++) createDraftPicks(league, league.season + y);
  league.draftClass = [];
  league.transactions = [];
  league.negotiations = {};
  league.faDay = 0;
  league.version = 2;
}

/** v2 → v3: scouting knowledge and budget, combine results, and a first ratings snapshot. */
function toV3(league: League) {
  league.knowledge = {};
  league.scoutPoints = SCOUT_POINTS_PER_YEAR;
  for (const p of Object.values(league.players)) {
    p.combine ??= generateCombine(p);
    if (!p.retired) recordRatings(p, league.season);
  }
  league.version = 3;
}

/** v3 → v4: scouting departments for every team, and the staff market. */
function toV4(league: League) {
  if (!league.staff || !Object.keys(league.staff).length) {
    league.staff = {};
    league.nextStaffId = 1;
    generateStaffWorld(league);
  }
  league.version = 4;
}

/** v5: hidden traits (work ethic, durability, temperament), seeded per player so an upgraded save matches a new one. */
function toV5(league: League) {
  for (const p of Object.values(league.players)) p.traits ??= generateTraits(p);
  league.version = 5;
}

/**
 * v6: coaching staffs for every team, and the coaching market, from their own seeded streams (the
 * league's stream is untouched). A save still in its opening season gets exactly a new league's
 * staffs; a later one gets staffs of the same kind, signed from its current league year.
 */
function toV6(league: League) {
  if (!league.coaches || !Object.keys(league.coaches).length) {
    league.coaches = {};
    league.nextCoachId = 1;
    generateCoachingWorld(league);
  }
  for (const team of league.teams) team.coachDead ??= [];
  league.version = 6;
}

/**
 * v7: season awards. Every finished regular season is voted from the stats the save already keeps;
 * clubs come from the box scores where they survive (the last two seasons), else a player's current
 * team if he was signed by then.
 */
function toV7(league: League) {
  league.awards ??= [];
  const done = league.phase === 'regular' ? league.season - 1 : league.season;
  for (const season of statSeasons(league).reverse()) if (season <= done) awardSeason(league, season);
  league.version = 7;
}

/** v8: players of the week and month. Only winners are stored, and older saves simply start without any. */
function toV8(league: League) {
  league.weeklyAwards ??= [];
  league.version = 8;
}

/**
 * v8 → v9: team colours that follow the real clubs (unless a mod set its own), stats by team, playoff runs and coaching careers. Only the seasons whose games are still on
 * file (the last one or two) can be rebuilt exactly; earlier seasons stay without a team rather than guessing.
 * Coaches get their current chair back to the year they joined (`since`), the best the old save knows.
 */
function toV9(league: League) {
  for (const team of league.teams) {
    const legacy = LEGACY_COLORS[team.abbrev];
    const seed = TEAM_SEEDS.find((t) => t.abbrev === team.abbrev);
    if (legacy && seed && team.colors[0] === legacy[0] && team.colors[1] === legacy[1]) team.colors = [...seed.colors];
  }
  for (const h of league.history)
    if (!h.playoffs && league.games.some((g) => g.season === h.season && g.playoffRound && g.result))
      h.playoffs = playoffSummary(league, h.season);

  const byPlayer = new Map<number, Map<number, Map<number, StatLine>>>();
  for (const g of [...league.games].sort((a, b) => a.season - b.season || a.week - b.week)) {
    if (!g.result || g.playoffRound) continue;
    for (const [id, line] of Object.entries(g.result.playerStats)) {
      const teamId = g.result.playerTeams[Number(id)];
      if (teamId === undefined) continue;
      const seasons = byPlayer.get(Number(id)) ?? byPlayer.set(Number(id), new Map()).get(Number(id))!;
      const teams = seasons.get(g.season) ?? seasons.set(g.season, new Map()).get(g.season)!;
      addStats(teams.get(teamId) ?? teams.set(teamId, {}).get(teamId)!, line);
    }
  }
  for (const [id, seasons] of byPlayer) {
    const p = league.players[id];
    if (!p) continue;
    for (const [season, teams] of seasons) {
      (p.statTeams ??= {})[season] = [...teams.keys()];
      if (teams.size > 1) (p.splitStats ??= {})[season] = Object.fromEntries(teams);
    }
  }

  for (const c of Object.values(league.coaches)) {
    if (c.teamId === null || c.since === undefined) continue;
    const seasons = league.history.filter((h) => h.season >= c.since!);
    if (seasons.length)
      c.career = seasons.map((h) => ({
        season: h.season,
        teamId: c.teamId!,
        role: c.role,
        ...(c.room ? { room: c.room } : {}),
      }));
  }
  league.version = 9;
}

/** v9 → v10: coordinators get their schemes, the same ones a new league would roll for them. */
function toV10(league: League) {
  for (const c of Object.values(league.coaches ?? {})) {
    const scheme = rollScheme(league.seed, c);
    if (scheme && !c.scheme) c.scheme = scheme;
  }
  league.version = 10;
}

/** v10 → v11: quirks, rolled from each player's own seed, the same history a new league would give him. */
function toV11(league: League) {
  for (const p of Object.values(league.players)) if (!p.retired && !p.quirkBag) generateQuirks(p);
  league.version = 11;
}

/** v33: a retired player drops the ratings-by-year log (retirement now does this), so old saves shrink too. */
function toV33(league: League) {
  for (const p of Object.values(league.players)) if (p.retired) delete p.ratingHistory;
  league.version = 33;
}

/**
 * v30 → v31: position moves (`learning`, `moves`, `training`: optional, nothing to fill in) and the
 * versatility trait, rolled from each player's own seed after the others, so he gets what a new league
 * would give him.
 */
function toV31(league: League) {
  for (const p of Object.values(league.players))
    if (p.traits && p.traits.versatility === undefined) p.traits.versatility = generateTraits(p).versatility;
  league.version = 31;
}

/**
 * v35: "Play at…" is remembered on the team (`playingAt`), so auto-sort keeps it too. A hand-sorted chart's
 * players listed away from their own position were put there by the user.
 */
function toV35(league: League) {
  for (const team of league.teams) {
    if (team.autoDepth) continue;
    for (const pos of POSITIONS)
      for (const id of team.depthChart[pos] ?? []) {
        const p = league.players[id];
        if (p && p.position !== pos) (team.playingAt ??= {})[id] = { pos, by: 'user' };
      }
  }
  league.version = 35;
}

/**
 * v12 → v13: injuries. Two more hidden traits, rolled from each player's own seed after the old ones
 * (so those don't move and he gets what a new league would give him), and a medical staff for every
 * team from its own stream. Everyone starts healthy and fresh.
 */
function toV13(league: League) {
  for (const p of Object.values(league.players)) {
    // A slimmed retired player has no traits to fill (`slimRetired`).
    if (!p.traits || p.traits.injuryResistance !== undefined) continue;
    const t = generateTraits(p);
    p.traits.injuryResistance = t.injuryResistance;
    p.traits.naturalFitness = t.naturalFitness;
  }
  if (!league.medics) {
    league.medics = {};
    league.nextMedicId = 1;
    generateMedicalWorld(league);
  }
  league.version = 13;
}

/**
 * v14 → v15: officiating crews, the same ones a new league would get from this seed. Games already
 * played keep no crew and no penalties by kind, so the crews' numbers start with the next game.
 */
function toV15(league: League) {
  if (!league.crews?.length) generateCrews(league);
  league.version = 15;
}

/** v16 → v17: the crews' fourth tendency, QB Protection, as a new league from this seed would roll it. */
function toV17(league: League) {
  addQbProtection(league);
  league.version = 17;
}

/** v18 → v19: the special teams coordinator, a new chair: every team hires one, and the market gets candidates. */
function toV19(league: League) {
  addSpecialTeamsCoordinators(league);
  league.version = 19;
}

/** v20 → v21: a drafted player keeps his consensus rank; fill it in from the picks not yet pruned. */
function toV21(league: League) {
  for (const pk of league.draftPicks) {
    const d = pk.playerId !== undefined ? league.players[pk.playerId]?.draft : undefined;
    if (d && pk.consRank !== undefined) d.rank = pk.consRank;
  }
  league.version = 21;
}

/**
 * v21 → v22: an archive for coaches leaving football (those who left before this build are already gone), and owners
 * who spend what their markets earn (`ownerBudgets`), the user's own included, where older saves rolled them at
 * random. Coaches may now carry a `playerId` (former players) and teams a `coachOverspent` year: nothing to fill in.
 */
function toV22(league: League) {
  league.retiredCoaches ??= {};
  setOwnerBudgets(league);
  league.version = 22;
}

/** v25: offers to you, your players' statuses and your dealings with each GM join the market (empty to start). */
function toV25(league: League): void {
  const market = league.market as (Partial<TradeMarket> & Pick<TradeMarket, 'moment'>) | undefined;
  if (market)
    Object.assign(market, {
      nextOfferId: market.nextOfferId ?? 1,
      offers: market.offers ?? [],
      status: market.status ?? {},
      talks: market.talks ?? {},
      shopped: market.shopped ?? {},
    });
  league.version = 25;
}

/** v27: the names pass. Everyone the old pools named is renamed from the heritage pools, the stored text with them. */
function toV27(league: League, atLoad: PeopleAtLoad): void {
  renamePeople(league, atLoad);
  league.version = 27;
}

/** v30: kickoff times. This season's games get their slots; earlier seasons' stay as they were played. */
function toV30(league: League): void {
  const season = league.games.filter((g) => g.season === league.season);
  assignKickoffs(
    league,
    season.filter((g) => !g.playoffRound),
    league.season,
  );
  for (const round of PLAYOFF_ROUNDS) {
    const games = season.filter((g) => g.playoffRound === round);
    if (games.length) assignPlayoffKickoffs(league, games, round);
  }
  league.version = 30;
}

/** v28: treatments. Playing through an injury on injections was a flag; it is now one treatment of three. */
function toV28(league: League): void {
  for (const p of Object.values(league.players)) {
    const inj = p.injury as (Injury & { injected?: boolean }) | undefined;
    if (!inj || !('injected' in inj)) continue;
    if (inj.injected) inj.treatment = 'injection';
    delete inj.injected;
  }
  league.version = 28;
}
