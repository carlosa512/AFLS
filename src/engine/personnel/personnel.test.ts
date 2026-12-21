import { rollGem, toCurve } from '../size';
import { beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { createLeague, SAVE_VERSION } from '../generate';
import { capSheet, releasePlayer } from '../finance/cap';
import { playGame, recordResult, startLiveGame } from '../league';
import { buildLineup } from '../match/lineup';
import { simulateGame } from '../match/gameSim';
import { migrateLeague } from '../migrate';
import { freeAgents, offerProblem, signPlayer } from '../offseason/negotiation';
import { rosterOf, tradeContext } from '../trade/context';
import { playerTradeBlocker } from '../trade/rules';
import {
  activeRoster,
  buildAutoDepthChart,
  isAvailable,
  practiceSquad,
  practicingPlayers,
  rosterList,
  starters,
  syncDepthChart,
  teamPlayers,
  teamRatings,
} from '../roster';
import type { GameResult, League, Player } from '../types';
import { initialPersonnelState, PERSONNEL_RULES } from './rules';
import { creditService, initialService, recordGameService, rollService, serviceSeasons } from './service';

const template = createLeague({ seed: 'personnel-foundation' });
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
/** v111: everyone in an older save keeps the original portrait rolls (`portraitVersion: 1`). */
const markOriginalFaces = (l: League) => {
  for (const people of [l.players, l.staff, l.coaches, l.retiredCoaches, l.medics, l.gms])
    for (const p of Object.values(people ?? {})) p.portraitVersion = 1;
};
let league: League;
beforeEach(() => {
  league = copy(template);
});
const rookie = (): Player => ({ ...copy(template.players[1]), experience: 0, service: initialService(0, 2025) });

describe('service is one counter: seasons with six games on the 53 or IR', () => {
  it('five games is no season, six is one', () => {
    const p = rookie();
    for (let w = 1; w <= 5; w++) creditService(p, 2026, w);
    expect(serviceSeasons(p, 2027)).toBe(0);
    creditService(p, 2026, 6);
    expect(serviceSeasons(p, 2027)).toBe(1);
    expect(serviceSeasons(p, 2026)).toBe(0); // the season in progress never counts
    expect(p.experience).toBe(0);
    expect(p.stats).toEqual({});
  });

  it('IR and elevated weeks count, squad weeks and byes do not', () => {
    const l = copy(template);
    const g = l.games.find((g) => g.week === 1)!;
    const [ir, up, squad] = activeRoster(l, g.homeId).slice(-3);
    const roster = [
      { playerId: ir.id, list: 'injuredReserve' as const },
      { playerId: up.id, list: 'elevated' as const },
    ];
    for (const p of [ir, up, squad]) p.service = initialService(0, 2025);
    for (let week = 1; week <= 6; week++) {
      g.week = week;
      g.serviceRoster = copy(roster);
      recordGameService(l, g);
    }
    expect(serviceSeasons(ir, 2027)).toBe(1);
    expect(serviceSeasons(up, 2027)).toBe(1);
    expect(serviceSeasons(squad, 2027)).toBe(0);
  });

  it('the same week twice counts once, and weeks outside 1–18 throw', () => {
    const p = rookie();
    for (let i = 0; i < 6; i++) creditService(p, 2026, 1);
    expect(serviceSeasons(p, 2027)).toBe(0);
    expect(() => creditService(p, 2026, 19)).toThrow();
    expect(() => creditService(p, 2026, 1.5)).toThrow();
  });

  it('starts from experience and never counts a season already in the baseline', () => {
    const p = rookie();
    p.service = initialService(4, 2025);
    for (let w = 1; w <= 6; w++) creditService(p, 2025, w);
    expect(p.service).toEqual([2025, 4, 0]);
    expect(serviceSeasons(p, 2026)).toBe(4);
  });

  it('rollService keeps the count and clears the weeks', () => {
    const p = rookie();
    for (let w = 1; w <= 6; w++) creditService(p, 2026, w);
    rollService(p, 2026);
    expect(p.service).toEqual([2026, 1, 0]);
    expect(serviceSeasons(p, 2027)).toBe(1);
    rollService(p, 2026);
    expect(p.service).toEqual([2026, 1, 0]);
    expect(copy(p.service)).toEqual(p.service);
  });

  it('playoff games credit nothing', () => {
    const l = copy(template);
    const g = { ...l.games[0], playoffRound: 'WC' as const, week: 19 };
    const p = activeRoster(l, g.homeId)[0];
    p.service = initialService(0, 2025);
    g.serviceRoster = [{ playerId: p.id, list: 'active' }];
    recordGameService(l, g);
    expect(p.service).toEqual([2025, 0, 0]);
  });
});

describe('roster boundaries', () => {
  it('keeps employment broad while separating the 53, squad and practice participants', () => {
    const [a, b, c] = teamPlayers(league, 0);
    a.squad = { kind: 'practiceSquad' };
    b.squad = { kind: 'practiceSquadInjured' };
    c.ir = { season: 2026, week: 1, weeks: 0 };
    expect(teamPlayers(league, 0)).toHaveLength(53);
    expect(activeRoster(league, 0)).toHaveLength(50);
    expect(practiceSquad(league, 0).map((p) => p.id)).toEqual([a.id]);
    expect(practicingPlayers(league, 0)).toContain(a);
    expect(practicingPlayers(league, 0)).not.toContain(b);
    expect(practicingPlayers(league, 0)).not.toContain(c);
    expect(capSheet(league, 0).rosterSize).toBe(50);
    expect(rosterList(c)).toBe('injuredReserve');
    expect(isAvailable(a)).toBe(false);
    expect(isAvailable(b)).toBe(false);
    expect(isAvailable(c)).toBe(false);
  });

  it.each([true, false])('removes squad entries from charts while retaining order (auto=%s)', (auto) => {
    const t = league.teams[0];
    t.autoDepth = auto;
    t.depthChart.WR.reverse();
    const before = [...t.depthChart.WR];
    const p = league.players[before[1]];
    p.squad = { kind: 'practiceSquad' };
    syncDepthChart(league, t);
    expect(t.depthChart.WR).not.toContain(p.id);
    if (!auto) expect(t.depthChart.WR).toEqual(before.filter((id) => id !== p.id));
    expect(buildAutoDepthChart(teamPlayers(league, 0)).WR).not.toContain(p.id);
    expect(starters(league, t, 'WR')).not.toContain(p);
  });

  it('rejects trade and extension shortcuts, even with a stale ordinary contract', () => {
    const p = teamPlayers(league, 0)[0];
    p.squad = { kind: 'practiceSquad' };
    expect(playerTradeBlocker(league, p)).toMatch(/squad/);
    expect(rosterOf(tradeContext(league), 0)).not.toContain(p);
    const snapshot = copy(league);
    expect(() => releasePlayer(league, p)).toThrow(/personnel/);
    expect(() => signPlayer(league, p, 0, { years: 1, apy: 1000, bonusPct: 0, gtdPct: 0, voidYears: 0 })).toThrow(
      /promotion/,
    );
    expect(league).toEqual(snapshot);
    expect(offerProblem(league, p, 0, { years: 1, apy: 1000, bonusPct: 0, gtdPct: 0, voidYears: 0 })).toMatch(
      /promotion/,
    );
    p.teamId = null;
    expect(freeAgents(league)).not.toContain(p);
    expect(isAvailable(p)).toBe(false);
    p.retired = true;
    expect(rosterList(p)).toBe('retired');
  });

  it('excludes squad players from dirty charts, returner picks and hurt fallback selection', () => {
    const t = league.teams[0];
    const p = league.players[t.depthChart.QB[0]];
    p.squad = { kind: 'practiceSquad' };
    t.returners = { kr: p.id, pr: p.id };
    // The remaining QB is marked hurt, forcing the emergency path rather than ordinary selection.
    for (const id of t.depthChart.QB.slice(1)) league.players[id].ir = { season: 2026, week: 1, weeks: 0 };
    const lineup = buildLineup(league, t);
    const selected = Object.values(lineup).flatMap((v) => (Array.isArray(v) ? v : [v]));
    expect(selected).not.toContain(p);
  });

  it('does not let a squad prospect change perceived roster strength', () => {
    const t = league.teams[0];
    const p = league.players[t.depthChart.WR.at(-1)!];
    p.squad = { kind: 'practiceSquad' };
    syncDepthChart(league, t);
    const before = teamRatings(league, t);
    for (const key of Object.keys(p.ratings) as (keyof Player['ratings'])[]) p.ratings[key] = 20;
    expect(teamRatings(league, t)).toEqual(before);
  });
});

describe('migration and collection', () => {
  it('defaults to disabled with the versioned two-protection house rule', () => {
    expect(league.personnel).toEqual(initialPersonnelState());
    expect(PERSONNEL_RULES.weeklyProtections).toBe(2);
    expect(PERSONNEL_RULES.automaticProtection).toBe('scoutedCeiling');
    expect(league.version).toBe(SAVE_VERSION);
  });

  it('upgrades a main v46 save to v47 without modifying roster, contract, ratings, chart or RNG data', () => {
    league.version = 46;
    delete league.personnel;
    for (const p of Object.values(league.players)) delete p.service;
    const t = league.teams[0];
    t.autoDepth = false;
    t.depthChart.WR.reverse();
    const p = league.players[t.depthChart.QB[0]];
    p.ir = { season: 2026, week: 1, weeks: 0 };
    const before = copy(league);
    // v55 moves builds onto the curves, v56 rolls the gem and v111 marks the original portrait rolls; nothing else changes.
    for (const p of Object.values(before.players)) {
      toCurve(p);
      if (rollGem(p)) p.playsBig = true;
    }
    markOriginalFaces(before);
    expect(migrateLeague(league)).toBe(league);
    const stripped = copy(league);
    delete stripped.personnel;
    for (const p of Object.values(stripped.players)) delete p.service;
    stripped.version = 46;
    expect(stripped).toEqual(before);
    expect(migrateLeague(league)).toEqual(copy(league));
    const loaded = copy(league);
    expect(migrateLeague(loaded)).toEqual(league);
  });

  it('a v47 save migrates to the current version untouched', () => {
    league.version = 47;
    const before = copy(league);
    for (const p of Object.values(before.players)) {
      toCurve(p);
      if (rollGem(p)) p.playsBig = true;
    }
    markOriginalFaces(before);
    migrateLeague(league);
    expect({ ...league, version: 47 }).toEqual(before);
    expect(league.version).toBe(SAVE_VERSION);
  });

  it('collects membership once on game completion without changing experience or statistical appearances', () => {
    const g = league.games[0];
    const p = activeRoster(league, g.homeId).at(-1)!;
    const before = p.experience;
    playGame(league, g);
    const service = copy(p.service);
    expect(p.service![2]).toBe(1 << (g.week - 1));
    expect(p.experience).toBe(before);
    recordResult(league, g, g.result!);
    expect(p.service).toEqual(service);
    expect(g.serviceRoster).toBeUndefined();
    const roundtrip = copy(league);
    expect(migrateLeague(roundtrip)).toEqual(league);
  });

  it('uses kickoff membership for live games and excludes playoffs from regular-season service', () => {
    const g = league.games[0];
    startLiveGame(league, g);
    const p = activeRoster(league, g.homeId)[0];
    p.teamId = null;
    // Settlement uses the saved kickoff snapshot, even if the employer changed while viewing the game.
    const result = simulateGame(copy(template), copy(template.games[0]), { keepPlays: false });
    recordResult(league, g, result);
    expect(p.service![2]).toBe(1 << (g.week - 1));
    const before = copy(p.service);
    const playoff = { ...g, id: -1, week: 19, playoffRound: 'WC' as const, result: undefined };
    recordResult(league, playoff, result);
    expect(p.service).toEqual(before);
  });

  /** The advanced numbers (`analytics.ts`) only count: strip them so the baseline still pins everything that plays. */
  const withoutAnalytics = (r: GameResult): GameResult => {
    const c = copy(r);
    delete c.home.adv;
    delete c.away.adv;
    // 2026-11-24 (0.5.0): what the league's weekly review reads (`conduct.ts`) is recorded, never drawn.
    delete c.personalFouls;
    delete c.ejections;
    for (const [id, line] of Object.entries(c.playerStats)) {
      for (const key of ['dropbacks', 'epa', 'successes', 'rushSnaps'] as const) delete line[key];
      if (!Object.keys(line).length) delete c.playerStats[Number(id)];
    }
    // Who each kept play was about (All-22, 0.2.29) and a wiped-out snap as it ran (0.2.31) are recorded, never
    // drawn: they play nothing.
    for (const e of c.plays ?? []) {
      delete e.who;
      delete e.ran;
    }
    return c;
  };
  it('leaves unrelated seeded generation and match results unchanged', () => {
    const l = createLeague({ seed: 'personnel-compat' });
    const result = simulateGame(l, l.games[0], { keepPlays: false });
    const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
    // Fields added after this baseline (service, origin, playsBig, morale, portraitVersion) are left out; everything
    // else must match main. `portraitVersion` (2026-12-19) only says which portrait rolls a new face uses: no draw.
    for (const p of Object.values(l.players)) {
      delete p.service;
      delete p.origin;
      delete p.playsBig;
      delete p.morale;
      delete p.portraitVersion;
    }
    // Special uniforms (0.2.40) stamp a game's set on their own stream: the schedule itself still matches main.
    for (const g of l.games) delete g.uniform;
    // Filled from origin/main's own output (no personnel code), not regenerated from the implementation under test.
    // `players` and `result` re-taken with player size (0.2.2): new builds reseed hidden traits; the stream, charts
    // and schedule still match main, which is what proves the size roll costs the same two draws. `result` again with
    // the DT's wrap-up at the line, and with the size edges. `charts` and `result` again with spot fit,
    // which lines the starters up by build. `players` and `result` again with personality (0.2.15): four more hidden
    // traits per player, and sportsmanship in place of temper on the dirty fouls; the stream, games and charts still
    // match, so the new traits cost no draw from the league's stream. `result` again with moods that matter (0.2.24):
    // the game-day edge moves play; the stream, players, games and charts still match, so it costs no draw. `result`
    // again with coaches' character (0.2.25): an adaptable coordinator bends his plan to his head coach's and a head
    // coach's discipline scales flags; the stream, players, games and charts still match. Everything again with parity
    // (0.2.36): a franchise's record lifts its starters only, backups roll deeper and a team's starter-roll luck is
    // dealt back, and a player's ratings draw by his quality, so the stream, players, schedule and charts move with
    // them; the passing game's shape and a team's day move the result. `result` again
    // with fewer sulkers (0.2.37): a fresh league's starters are happier against its mean. `players` again with numbers
    // of their own (0.2.42): a club numbers its players by their choices, on their own streams; the stream, games,
    // charts and result still match, so numbers cost no draw. `players` and `result` again with captains named when a
    // league is made (0.3.5): three captains' seasons a club, and the C in the room moves moods and so play; the
    // stream, games and charts still match, so naming them costs no draw. `players`, `charts` and `result`
    // again with real heights (0.3.6): builds from real rosters reseed hidden traits and line the starters up anew; the
    // stream and games still match, so the roll costs the same two draws. `result` again with coaches on Sunday (L4): a
    // side's coach and the head coach lift their rooms by quality and belief; the stream, players, games and charts
    // still match, so it costs no draw. `result` again with out of bounds as the carrier's choice (0.4.4): pushed or
    // stepped out from the play, the clock waiting for the spot; the stream, players, games and charts still match.
    // Everything but `charts` again with GM habits (0.4.5): three new GM archetypes join the pool, so the league's draws
    // for who runs each club move the stream, players, schedule and result; the charts still match. `result` again on
    // merging main's passing, fumbles and turnovers (0.4.6-0.4.8) with it: the same world, played differently.
    // Everything but `charts` again with the league-age work (2026-11-14): opening contracts follow the new aging table
    // (`dealYears`, `ageShift`), and they draw from the league's stream, so the stream, the schedule drawn after
    // them, the players' contracts and the result move; the charts, which no contract touches, still match.
    // `players` again with a founding league's young given less growth ahead (2026-11-14, FOUNDING_GROWTH): only their
    // ceilings are rolled differently, so the stream, games, charts and result still match (ratings and draws unchanged).
    // `players`, the stream, `games` and `result` again with deal lengths by worth (2026-11-15: `dealYears`): opening
    // contracts run for the years their pay and age give, they draw from the league's stream, so the stream, the
    // schedule drawn after it, the players' contracts and the result move; the charts, which no contract touches, still match.
    // `players` and `result` once more with the minimum deals' years refitted to a settled league's (2026-11-15): the same
    // draws, a minimum veteran's deal now runs a year (two when young), so only his contract and what it pays moves.
    // `players`, `charts` and `result` again with the final review fixes (2026-11-16): camp form reads no name (every chart moves)
    // and a longer deal at his price is never refused for length (contracts and play move); the stream and schedule still match.
    // `players`, `charts` and `result` again with the lineup lean and camp battles (2026-11-15: `startScore`): who starts at
    // each position moves (young players and high picks lean up, a camp form splits close jobs), so every chart and the game
    // played from them move; the stream and the schedule still match, so no draw moved.
    // `players`, `charts` and `result` again with a wider camp through the prime (0.4.56: `CAMP.prime`): who starts at
    // 25-28 moves, so the charts, what a player carries from them and the game move; the stream and schedule still match.
    // `players` again with agents (0.5.6): every active player carries his `agentId`, drawn on his own stream, so the
    // stream, games, result and charts still match.
    expect({
      // The class in college at kickoff is made after the founding league on its own stream: left out, the founders match.
      players: hash(Object.fromEntries(Object.entries(l.players).filter(([id]) => !l.draftClass.includes(Number(id))))),
      rng: l.rngState,
      games: hash(l.games),
      result: hash(withoutAnalytics(result)),
      charts: hash(l.teams.map((t) => t.depthChart)),
    }).toEqual(BASELINE);
  });
});

const BASELINE = {
  players: '18e112910ba6c81b33441dc0f8bbe2ee1cb44a9df89fe333437979fa0c46cb57',
  rng: [643924055, 2159163808, 1869990391, 1664091751],
  games: '235d4d3cc93e3f3a8eb0ae2fbff091c0cdeda0177c001c6b9b4b68b52404ba21',
  result: '2d89d090edc515665c6f400758a0dea63239541ae5695bcd39e2712c7f43df28',
  charts: '57d8d137fbfd73cd2dbca49a2aaee80a0f039f5e4e34e0737166a20ecc1ea6dd',
};
