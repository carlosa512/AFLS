import { describe, expect, it } from 'vitest';
import { createLeague, SAVE_VERSION } from './generate';
import { deliverMail, mailSubject } from './inbox';
import { migrateLeague } from './migrate';
import { WINDOW } from './meetings/commitments';
import { moraleAdvance, moraleContext, moraleFactors, moraleTarget, YEAR } from './morale';
import { activeRoster, retirePlayer, RETIRED_KEEP } from './roster';
import { pickMark } from './draftGrade';
import { nameCaptains } from './personality';
import { playWeek } from './league';
import { emptyMarket } from './trade/execute';
import { defenseCallAt } from './playActors';
import type { InboxMessage, League, TradeOffer } from './types';

// v111 marks everyone in an older save with the original portrait rolls (`portraitVersion: 1`); a test that a save
// comes through untouched sets that one mark aside.
const noMark = (key: string, value: unknown) => (key === 'portraitVersion' ? undefined : value);

describe('save v65 and v66', () => {
  it('a v64 save loads at 65 with its inbox as it was', () => {
    const l = createLeague({ seed: 'v65' });
    deliverMail(l);
    const before = JSON.parse(JSON.stringify(l.inbox));
    l.version = 64;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.inbox).toEqual(before);
  });

  it('a v96 save loads at 97 with a mail id filed once: the first of its copies stays', () => {
    const l = createLeague({ seed: 'v97' });
    deliverMail(l);
    const [first] = l.inbox!;
    const copies = [1, 2].map((n) => ({ ...first, body: `copy ${n}` }));
    l.inbox = [first, ...copies, ...l.inbox!.slice(1)];
    const ids = l.inbox.map((m) => m.id);
    l.version = 96;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.inbox!.map((m) => m.id)).toEqual([...new Set(ids)]);
    expect(up.inbox![0].body).toBe(first.body);
  });
});

describe('save v67', () => {
  it('starts every rostered player at his target with no jolts, and no one else', () => {
    const l = createLeague({ seed: 'v67' });
    for (const p of Object.values(l.players)) delete p.morale;
    delete l.moraleAt;
    l.version = 66;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    const ctx = moraleContext(up);
    // Seeded before anyone has a mood: no voice pulls yet (L3).
    ctx.leans.clear();
    ctx.voices.clear();
    for (const p of Object.values(up.players)) {
      if (p.teamId === null) {
        expect(p.morale).toBeUndefined();
        continue;
      }
      expect(p.morale!.jolts).toBeUndefined();
      expect(p.morale!.level).toBeCloseTo(moraleTarget(moraleFactors(up, p, ctx)));
    }
    expect(Object.values(up.players).some((p) => p.morale!.level !== 0)).toBe(true);
  });
});

describe('save v67 mid-season', () => {
  it('invents no jolts from the year already played', () => {
    const l = createLeague({ seed: 'v67-mid' });
    l.phase = 'preseason';
    nameCaptains(l);
    l.phase = 'regular';
    for (let i = 0; i < 4; i++) playWeek(l);
    for (const p of Object.values(l.players)) delete p.morale;
    delete l.moraleAt;
    l.version = 66;
    const up = migrateLeague(l)!;
    // The next step with nothing new: a captaincy named in camp, a benching or a friend cut before the save was
    // upgraded is history, not news.
    moraleAdvance(up, up.moraleAt! + 1);
    const jolted = Object.values(up.players).filter((p) => p.morale?.jolts?.length);
    expect(jolted).toEqual([]);
  }, 60_000);
});

describe('save v68', () => {
  it('loads a v67 save with nothing added', () => {
    const l = createLeague({ seed: 'v68' });
    const before = JSON.stringify(Object.values(l.players).map((p) => p.morale ?? null));
    l.version = 67;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(JSON.stringify(Object.values(up.players).map((p) => p.morale ?? null))).toBe(before);
  });
});

describe('save v69', () => {
  it('loads a v68 save with every open year as it was, and no tilt added', () => {
    const l = createLeague({ seed: 'v69' });
    const p = Object.values(l.players).find((x) => x.teamId !== null)!;
    p.dev = { season: l.season, games: 10, rate: 1, potential: p.potential, done: 0.6, applied: [1] };
    const before = JSON.stringify(Object.values(l.players).map((x) => x.dev ?? null));
    l.version = 68;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(JSON.stringify(Object.values(up.players).map((x) => x.dev ?? null))).toBe(before);
  });
});

describe('save v69: a broken promise that was never his club’s', () => {
  it("drops the hit a free agent carried in from his old club's promise, and keeps one his own club broke", () => {
    const l = createLeague({ seed: 'v69-broken' });
    const [walked, kept] = Object.values(l.players).filter((p) => p.teamId === l.userTeamId);
    const at = l.moraleAt!;
    walked.morale = {
      level: 0,
      jolts: [
        { kind: 'broken', size: -4, at },
        { kind: 'paid', size: 3, at: at + 1 },
      ],
      talk: { club: l.userTeamId },
    };
    kept.morale = { level: 0, jolts: [{ kind: 'broken', size: -4, at }], talk: { club: l.userTeamId, broken: 1 } };
    l.version = 68;
    const up = migrateLeague(l)!;
    expect(up.players[walked.id].morale!.jolts!.map((j) => j.kind)).toEqual(['paid']);
    expect(up.players[kept.id].morale!.jolts!.map((j) => j.kind)).toEqual(['broken']);
  });
});

describe('the new letters read back', () => {
  const m = (id: string): InboxMessage => ({
    id,
    season: 2028,
    phase: 'regular',
    week: 3,
    from: 'x',
    category: 'staff',
    subject: '',
    body: '',
    read: true,
    actions: [],
  });
  it('reads each new id to its kind, and old ids as before', () => {
    expect(mailSubject(m('locker:2028:camp'))).toEqual({ kind: 'lockerReport', season: 2028, checkin: 'camp' });
    expect(mailSubject(m('waivers:2028:regular:3'))).toEqual({ kind: 'waivers', season: 2028, week: 3 });
    expect(mailSubject(m('staffNotes:2028:4'))).toEqual({ kind: 'staffNotes', season: 2028, week: 4 });
    expect(mailSubject(m('positions:2028:regular:1'))).toEqual({ kind: 'positionMoves', season: 2028 });
    expect(mailSubject(m('feud:2028:1:2'))?.kind).toBe('locker');
  });
});

describe('save v71', () => {
  it('loads a v70 save; its games have no field record and keep their plays', () => {
    const l = createLeague({ seed: 'v71' });
    playWeek(l);
    for (const g of l.games) {
      if (!g.result) continue;
      delete g.result.field;
      for (const e of g.result.plays ?? []) delete e.who;
    }
    const plays = l.games.find((g) => g.result?.plays?.length)!.result!.plays!.length;
    l.version = 70;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    const game = up.games.find((g) => g.result?.plays?.length)!;
    expect(game.result!.field).toBeUndefined();
    expect(game.result!.plays!.length).toBe(plays);
  });
});

describe('save v72', () => {
  it('loads a v71 save: its flagged plays keep the walk-off without the play as it ran', () => {
    const l = createLeague({ seed: 'v72' });
    playWeek(l);
    let flagged = 0;
    for (const g of l.games)
      for (const e of g.result?.plays ?? [])
        if (e.ran) {
          flagged++;
          delete e.ran;
        }
    expect(flagged).toBeGreaterThan(0);
    l.version = 71;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.games.some((g) => g.result?.plays?.some((e) => e.kind === 'penalty' && !e.ran))).toBe(true);
  });
});

describe('save v73', () => {
  it("loads a v72 save: its kept games have no defensive calls, and every snap reads as the defense's base call", () => {
    const l = createLeague({ seed: 'v73' });
    playWeek(l);
    const kept = l.games.filter((g) => g.result?.field);
    expect(kept.some((g) => g.result!.field!.calls)).toBe(true);
    for (const g of kept) delete g.result!.field!.calls;
    l.version = 72;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    const game = up.games.find((g) => g.result?.field)!;
    expect(game.result!.plays!.every((_, i) => defenseCallAt(game.result!.field!, i) === 'base')).toBe(true);
  });
});

describe('save v74', () => {
  it("loads a v73 save: no gear chosen yet, and this season's captains get this season as their first", () => {
    const l = createLeague({ seed: 'v74' });
    const team = l.teams[0];
    const [offense, defense, specialTeams] = Object.values(l.players)
      .filter((p) => p.teamId === team.id)
      .slice(0, 3);
    team.captains = { season: l.season, offense: offense.id, defense: defense.id, specialTeams: specialTeams.id };
    for (const p of Object.values(l.players)) {
      delete p.captainSeasons;
      delete p.gear;
    }
    l.version = 73;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.players[offense.id].captainSeasons).toEqual([l.season]);
    expect(up.players[specialTeams.id].captainSeasons).toEqual([l.season]);
    expect(Object.values(up.players).some((p) => p.gear)).toBe(false);
  });
});

describe('save v77', () => {
  it("a v76 save loads with every player's number as it was: numbers move only at the new league year", () => {
    const l = createLeague({ seed: 'v77' });
    l.version = 76;
    const before = Object.fromEntries(Object.values(l.players).map((p) => [p.id, p.jersey]));
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    for (const p of Object.values(up.players)) expect(p.jersey).toBe(before[p.id]);
  });
});

describe('save v78', () => {
  it("a v77 save loads at 78 with its games as they were (a fumble's spot is new and optional)", () => {
    const l = createLeague({ seed: 'v78' });
    l.version = 77;
    const before = JSON.stringify(l.games);
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(JSON.stringify(up.games)).toBe(before);
  });
});

describe('save v82: meetings', () => {
  it('loads a v81 save with empty meeting logs and every head coach at credibility 0', () => {
    const l = createLeague({ seed: 'v82' });
    for (const t of l.teams) delete t.meetings;
    for (const c of Object.values(l.coaches)) delete c.credibility;
    l.version = 81;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    for (const t of up.teams) expect(t.meetings).toEqual({ log: [], open: [] });
    const heads = Object.values(up.coaches).filter((c) => c.role === 'headCoach');
    expect(heads.length).toBeGreaterThan(0);
    for (const c of heads) expect(c.credibility).toBe(0);
  });
  it('a new league starts the same, and stays plain JSON', () => {
    const l = createLeague({ seed: 'v82-new' });
    for (const t of l.teams) expect(t.meetings).toEqual({ log: [], open: [] });
    for (const c of Object.values(l.coaches).filter((c) => c.role === 'headCoach')) {
      expect(c.credibility).toBe(0);
      expect(c.newVoice).toBeUndefined();
    }
    expect(JSON.parse(JSON.stringify(l))).toEqual(l);
  });
});

describe('save v84: talks kept by a signing', () => {
  /** Week 2's receivers meeting promised talks with one man's agent; the window closed on it as broken. */
  function brokenTalks(signedWeek: number) {
    const l = createLeague({ seed: 'v84' });
    l.phase = 'regular';
    l.week = 9;
    const opened = l.season * YEAR + 8 + 1;
    const closes = opened + WINDOW.talks;
    l.moraleAt = closes + 3;
    const team = l.teams[l.userTeamId];
    const [wr, other] = activeRoster(l, team.id).filter((p) => p.position === 'WR');
    wr.contract!.signedSeason = l.season;
    wr.contract!.signedWeek = signedWeek;
    wr.morale = { level: -1, jolts: [{ kind: 'broken', size: -1.5, at: closes }], talk: { club: team.id, broken: 1 } };
    other.morale = { level: 0, jolts: [{ kind: 'broken', size: -1.5, at: closes }] };
    team.meetings = {
      log: [
        {
          clock: opened,
          scope: 'WR',
          kind: 'trouble',
          approach: 'standard',
          backing: 'talks',
          timing: 'monday',
          outcomes: { lands: [wr.id, other.id], bristles: [] },
        },
      ],
      open: [],
      settled: [{ clock: opened, scope: 'WR', backing: 'talks', kept: false, named: [wr.id] }],
    };
    l.version = 83;
    const up = migrateLeague(l)!;
    return { up, wr: up.players[wr.id], other: up.players[other.id], team: up.teams[team.id] };
  }

  it('re-signed inside the window: kept, his record says so, and the room loses the dip', () => {
    const { up, wr, other, team } = brokenTalks(2);
    expect(up.version).toBe(SAVE_VERSION);
    expect(team.meetings!.settled![0].kept).toBe(true);
    expect(wr.morale!.talk!.broken).toBeUndefined();
    expect(wr.morale!.talk!.kept).toBe(1);
    expect(wr.morale!.jolts).toBeUndefined();
    expect(other.morale!.jolts).toBeUndefined();
  });

  it('signed only after the window closed: it stays broken', () => {
    const { wr, team } = brokenTalks(8);
    expect(team.meetings!.settled![0].kept).toBe(false);
    expect(wr.morale!.talk!.broken).toBe(1);
    expect(wr.morale!.jolts?.[0].kind).toBe('broken');
  });
});

describe('save v85', () => {
  it('upgrades v84: your games on the field, games kept', () => {
    const l = createLeague({ seed: 'v85' });
    delete l.settings;
    l.version = 84;
    const before = JSON.stringify(l.games);
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.settings).toEqual({ spatialField: true });
    expect(JSON.stringify(up.games)).toBe(before);
  });
});

describe('save v87', () => {
  it('upgrades v86: games kept', () => {
    const l = createLeague({ seed: 'v87' });
    l.version = 86;
    const before = JSON.stringify(l.games);
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(JSON.stringify(up.games)).toBe(before);
  });
});

describe('save v88', () => {
  it('upgrades v87: appointments kept as they were (no arrival clock invented)', () => {
    const l = createLeague({ seed: 'v88' });
    for (const g of Object.values(l.gms)) {
      delete g.habits;
      for (const a of g.appointments) delete a.clock;
    }
    l.version = 87;
    const before = JSON.stringify(l.gms);
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    // v89 then gives each AI GM his habit: appointments are what this step is about.
    for (const g of Object.values(up.gms)) delete g.habits;
    expect(JSON.stringify(up.gms, noMark)).toBe(before);
  });
});

describe('save v89', () => {
  it('gives every AI GM his archetype’s first habit and leaves yours alone', () => {
    const l = createLeague({ seed: 'v89' });
    for (const g of Object.values(l.gms)) {
      delete g.habits;
      delete g.habitLog;
      delete g.habitMarbles;
    }
    l.version = 88;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    for (const t of up.teams) if (t.id !== up.userTeamId) expect(Object.keys(up.gms[t.gmId!].habits!)).toHaveLength(1);
    expect(up.gms[up.userGmId].habits).toBeUndefined();
  });
});

describe('save v90', () => {
  it('v89 saves load as v90 with their transactions untouched', () => {
    const l = createLeague({ seed: 'v90' });
    const before = JSON.parse(JSON.stringify(l.transactions));
    l.version = 89;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.transactions).toEqual(before);
  });
});

describe('save v91', () => {
  it('drops trust from talks and keeps pending offers', () => {
    const l = createLeague({ seed: 'v91' });
    l.version = 90;
    const offer = { id: 7, teamId: 3 } as unknown as TradeOffer;
    l.market = emptyMarket();
    l.market.offers = [offer];
    (l.market!.talks as Record<number, unknown>)[3] = { moment: 2, asks: 1, trust: 0.4, cooldowns: {} };
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect('trust' in up.market!.talks[3]).toBe(false);
    expect(up.market!.talks[3].asks).toBe(1);
    expect(up.market!.offers).toHaveLength(1);
    for (const g of Object.values(up.gms)) expect(g.withYou).toBeUndefined();
  });
});

describe('save v92', () => {
  it('v91 saves load as v92 with no stories', () => {
    const l = createLeague({ seed: 'v92' });
    l.version = 91;
    const up = migrateLeague(l)!;
    expect(up.version).toBeGreaterThanOrEqual(92);
    expect(up.stories).toBeUndefined();
  });
});

// v93's job entries also carry `out` and `cleared` (the cleared starter's reminder and grace): optional and added on this
// branch's own v93 before it shipped, so no step reads or writes them and no version moved.
describe('save v93', () => {
  it('a v92 save in week 6 holds the chart starters with three games as job-holders, no questions', () => {
    const l = createLeague({ seed: 'v93-wk' });
    l.phase = 'preseason';
    nameCaptains(l);
    l.phase = 'regular';
    for (let i = 0; i < 5; i++) playWeek(l);
    for (const t of l.teams) delete t.jobs;
    l.version = 92;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    let held = 0;
    for (const t of up.teams) {
      expect(t.jobs?.questions).toBeUndefined();
      for (const sid of Object.keys(t.jobs!.held)) {
        const p = up.players[Number(sid)];
        expect(p.teamId).toBe(t.id);
        expect(p.stats[up.season]?.gp ?? 0).toBeGreaterThanOrEqual(3);
        held++;
      }
    }
    expect(held).toBeGreaterThan(0);
  }, 60_000);

  it('a v92 save in the preseason has your lineup set, and in the offseason no jobs', () => {
    const l = createLeague({ seed: 'v93-pre' });
    l.phase = 'preseason';
    delete l.teams[l.userTeamId].lineupSet;
    l.version = 92;
    expect(migrateLeague(l)!.teams[l.userTeamId].lineupSet).toBe(l.season);
    const o = createLeague({ seed: 'v93-off' });
    o.phase = 'resign';
    o.version = 92;
    const up = migrateLeague(o)!;
    expect(up.teams.some((t) => t.jobs)).toBe(false);
    expect(up.teams[up.userTeamId].lineupSet).toBeUndefined();
  });
});

describe('save v99', () => {
  it('a v98 save loads at 99 with the trades its picks still describe on the GMs who made them', () => {
    const l = createLeague({ seed: 'v99' });
    while (l.week <= 10) playWeek(l);
    const live = Object.values(l.gms).flatMap((g) => (g.deals ?? []).map((m) => ({ gm: g.id, ...m })));
    expect(live.length).toBeGreaterThan(0);
    const old = JSON.parse(JSON.stringify(l)) as typeof l;
    for (const g of Object.values(old.gms)) delete g.deals;
    old.version = 98;
    const up = migrateLeague(old)!;
    expect(up.version).toBe(SAVE_VERSION);
    const filled = Object.values(up.gms).flatMap((g) => (g.deals ?? []).map((m) => ({ gm: g.id, ...m })));
    // Trades only (a signing's terms were never kept in a readable form), each as the live league recorded it.
    expect(filled.every((m) => m.kind === 'trade')).toBe(true);
    expect(filled).toEqual(live.filter((m) => m.kind === 'trade'));
    // Loading it again changes nothing.
    expect(migrateLeague(JSON.parse(JSON.stringify(up)))).toEqual(up);
  });
});

describe('save v101', () => {
  it('a v100 save loads with its retired players slimmed, their grades read as before, the rest untouched', () => {
    const l = createLeague({ seed: 'v101' });
    const gone = Object.values(l.players)
      .filter((p) => p.teamId !== null)
      .slice(0, 40);
    for (const p of gone) retirePlayer(l, p);
    const marks = Object.fromEntries(gone.map((p) => [p.id, pickMark(l, p)]));
    const active = Object.values(l.players).filter((p) => !p.retired);
    const before = JSON.parse(JSON.stringify(active));
    l.version = 100;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    for (const p of gone) {
      const q = up.players[p.id];
      for (const k of Object.keys(q)) expect(RETIRED_KEEP, `${q.id} ${k}`).toContain(k);
      expect(pickMark(up, q), `${q.id}`).toEqual(
        marks[p.id] && marks[p.id]!.verdict ? { verdict: marks[p.id]!.verdict, locked: true } : null,
      );
    }
    // Through JSON as a save is: a grade of -0 reads 0 once saved.
    expect(
      JSON.parse(
        JSON.stringify(
          active.map((p) => up.players[p.id]),
          noMark,
        ),
      ),
    ).toEqual(before);
  });
});

describe('save v101 mid-season', () => {
  it('a castoff cut this league year keeps how he left until the next new league year (a friend still misses him)', () => {
    const l = createLeague({ seed: 'v101-castoff' });
    const [cut, old] = Object.values(l.players).filter((p) => p.teamId !== null);
    for (const p of [cut, old]) retirePlayer(l, p);
    cut.left = [{ teamId: 3, season: l.season, how: 'cut' }];
    old.left = [{ teamId: 3, season: l.season - 1, how: 'cut' }];
    l.version = 100;
    const up = migrateLeague(l)!;
    expect(up.players[cut.id].left).toEqual([{ teamId: 3, season: l.season, how: 'cut' }]);
    expect(up.players[cut.id].ratings).toBeDefined();
    expect(up.players[old.id].left).toBeUndefined();
  });
});

describe('save v103', () => {
  it('loads a v102 save: nothing owed, nothing frozen', () => {
    const l = createLeague({ seed: 'v103' });
    delete l.compOwed;
    delete l.compFrozen;
    l.version = 102;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(103);
    expect(up.compOwed).toBeUndefined();
  });
});

describe('save v106', () => {
  const pending = (kind: 'trouble' | 'gm') => ({
    clock: 300,
    scope: 'team' as const,
    kind,
    topic: 'losing' as const,
    approaches: ['straight' as const],
    backings: ['words' as const],
    timings: ['monday' as const],
    named: [],
  });
  it('v106: the coach runs your meetings', () => {
    const l = createLeague({ seed: 'v106' });
    const m = (l.teams[l.userTeamId].meetings ??= { log: [], open: [] });
    (m as unknown as Record<string, unknown>).byCoach = true;
    m.pending = pending('trouble');
    l.version = 105;
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.teams[l.userTeamId].meetings).not.toHaveProperty('byCoach');
    expect(up.teams[l.userTeamId].meetings!.pending).toBeUndefined();
  });
  it('keeps your own address waiting', () => {
    const l = createLeague({ seed: 'v106' });
    const m = (l.teams[l.userTeamId].meetings ??= { log: [], open: [] });
    m.pending = pending('gm');
    l.version = 105;
    expect(migrateLeague(l)!.teams[l.userTeamId].meetings!.pending?.kind).toBe('gm');
  });
});

describe('save v107', () => {
  /** A league at a phase and week, stripped to a v106 shape: no college season, no watch list, no class (v106 made it at the new league year). */
  function v106(seed: string, phase: League['phase'], week: number, keepClass = false): League {
    const l = createLeague({ seed });
    l.phase = phase;
    l.week = week;
    if (!keepClass) {
      for (const id of l.draftClass) delete l.players[id];
      l.draftClass = [];
    }
    delete l.college;
    delete l.watch;
    l.version = 106;
    return l;
  }

  it('a v106 save at week 7 gets a class revealed through week 6', () => {
    const up = migrateLeague(v106('v107-a', 'regular', 7))!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(up.draftClass.length).toBeGreaterThan(200);
    expect(up.college).toBeDefined();
    expect(up.college!.revealed).toBe(6);
  });

  it('a v106 save at the divisional round gets a class and files no kickoff or week-5 letter', () => {
    const l = v106('v107-b', 'playoffs', 20);
    const up = migrateLeague(l)!;
    expect(up.college!.revealed).toBe(19);
    deliverMail(up);
    const ids = (up.inbox ?? []).map((m) => m.id);
    expect(ids.some((id) => id.startsWith('draftnotes:'))).toBe(false);
  });

  it.each([
    ['the conference final', 'playoffs', 22],
    ['the final', 'playoffs', 23],
    ['a finished season', 'complete', 24],
  ] as const)('a v106 save in %s files no draft letter', (_, phase, week) => {
    const up = migrateLeague(v106(`v107-late-${week}`, phase, week))!;
    expect(up.college!.revealed).toBe(20);
    deliverMail(up);
    expect((up.inbox ?? []).some((m) => m.id.startsWith('draftnotes:'))).toBe(false);
  });

  it('a v106 save in the draft phase keeps its class with no college season', () => {
    const l = createLeague({ seed: 'v107-c' });
    l.phase = 'draft';
    const before = [...l.draftClass];
    delete l.college;
    delete l.watch;
    l.version = 106;
    const up = migrateLeague(l)!;
    expect(up.draftClass).toEqual(before);
    expect(up.college).toBeUndefined();
  });

  it('a v106 save in preseason gets no class until kickoff', () => {
    const up = migrateLeague(v106('v107-d', 'preseason', 1))!;
    expect(up.draftClass).toEqual([]);
    expect(up.college).toBeUndefined();
  });

  it('every upgraded save has a watch list', () => {
    for (const [phase, week] of [
      ['preseason', 1],
      ['regular', 3],
      ['draft', 1],
    ] as const) {
      const up = migrateLeague(v106(`v107-w-${phase}`, phase, week, phase === 'draft'))!;
      expect(Array.isArray(up.watch)).toBe(true);
    }
  });
});

describe('save v108', () => {
  it('a v107 save loads unchanged at 108', () => {
    const l = createLeague({ seed: 'v108-a' });
    l.version = 107;
    const before = JSON.stringify({ ...l, version: SAVE_VERSION });
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(JSON.stringify(up, noMark)).toBe(before);
    expect(Object.values(up.players).every((p) => p.look === undefined)).toBe(true);
  });
});

describe('save v109', () => {
  it('a v108 save loads unchanged at 109', () => {
    const l = createLeague({ seed: 'v109-a' });
    l.version = 108;
    const before = JSON.stringify({ ...l, version: SAVE_VERSION });
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(JSON.stringify(up, noMark)).toBe(before);
    expect(Object.values(up.staff).every((s) => s.look === undefined)).toBe(true);
  });
});

describe('save v110', () => {
  it('a v109 save gets the agents a new league of its seed would have', () => {
    const fresh = createLeague({ seed: 'v110-a' });
    const old = createLeague({ seed: 'v110-a' });
    delete old.agents;
    for (const p of Object.values(old.players)) delete p.agentId;
    old.version = 109;
    const up = migrateLeague(old)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(Object.keys(up.agents!)).toHaveLength(Object.keys(fresh.agents!).length);
    for (const p of Object.values(fresh.players)) expect(up.players[p.id].agentId).toBe(p.agentId);
  });
});

describe('save v111', () => {
  const people = (l: League) => [
    ...Object.values(l.players),
    ...Object.values(l.staff),
    ...Object.values(l.coaches),
    ...Object.values(l.retiredCoaches),
    ...Object.values(l.medics),
    ...Object.values(l.gms),
  ];

  it('a new league stores no portrait version: absent is the current portraits', () => {
    const l = createLeague({ seed: 'v111-a' });
    expect(people(l).every((p) => !('portraitVersion' in p))).toBe(true);
  });

  it("a v110 save keeps everyone's original rolls, and drops the 2 an earlier build stored", () => {
    const old = createLeague({ seed: 'v111-a' });
    old.version = 110;
    const early = Object.values(old.players)[0] as { portraitVersion?: number };
    early.portraitVersion = 2;
    const up = migrateLeague(old)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(111);
    for (const p of people(up)) if (p !== early) expect(p.portraitVersion).toBe(1);
    expect('portraitVersion' in early).toBe(false);
  });
});

describe('save v112', () => {
  it('a v111 save gets an empty Hall of Fame and nothing else', () => {
    const l = createLeague({ seed: 'v112-a' });
    delete l.hall;
    l.version = 111;
    const before = JSON.stringify({ ...l, version: SAVE_VERSION, hall: [] });
    const up = migrateLeague(l)!;
    expect(up.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBe(112);
    expect(up.hall).toEqual([]);
    expect(JSON.stringify(up)).toBe(before);
  });
});
