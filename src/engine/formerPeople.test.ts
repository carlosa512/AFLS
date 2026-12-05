/**
 * Your key people (spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`, "Who is a key person"): scenes
 * built by hand on a fresh league, each season's starter reference made by giving every lineman a full season. A new
 * league has already read last season's reference (and cached it, empty), so a starter's season here is two or three back.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { FORMER, findCoach, keyPeople, personKey, yourSeasons, type KeyCoach, type KeyPlayer } from './formerPeople';
import { createLeague } from './generate';
import { noteDeparture } from './relationships';
import { retirePlayer, setTeam } from './roster';
import type { Coach, League, Player } from './types';

let l: League;
let you: number;
let other: number;
const S = () => l.season;

/** Every lineman a full season, so a lineman's snaps read against a starter's 1,000. */
function reference(season: number) {
  for (const p of Object.values(l.players)) if (p.position === 'OL') p.stats[season] = { gp: 17, snaps: 1000 } as never;
}
function line(p: Player, season: number, teamId: number, snaps: number) {
  p.stats[season] = { gp: 17, snaps } as never;
  (p.statTeams ??= {})[season] = [teamId];
}
const lineman = (teamId: number, n = 0) =>
  Object.values(l.players).filter((p) => p.teamId === teamId && p.position === 'OL')[n];
const gm = () => l.gms[l.userGmId];
const has = (id: number) => keyPeople(l).find((k) => k.kind === 'player' && k.id === id) as KeyPlayer | undefined;
const hasCoach = (id: number) => keyPeople(l).find((k) => k.kind === 'coach' && k.id === id) as KeyCoach | undefined;
const coachAt = (teamId: number, role: Coach['role']) =>
  Object.values(l.coaches).find((c) => c.teamId === teamId && c.role === role)!;

beforeEach(() => {
  l = createLeague({ seed: 'former' });
  you = l.userTeamId;
  other = (you + 1) % l.teams.length;
  // Your GM has run this team for three seasons before this one.
  gm().appointments[0].start = { season: S() - 3, phase: 'resign', week: 0 };
  for (const s of [S() - 1, S() - 2, S() - 3]) reference(s);
  FORMER.on = true;
});

describe('your seasons', () => {
  it('lists the seasons of your appointment', () => {
    expect(yourSeasons(l)).toEqual([S() - 3, S() - 2, S() - 1, S()].map((season) => ({ season, teamId: you })));
  });

  it('follows you to a new job', () => {
    const a = gm().appointments[0];
    a.end = { season: S() - 1, phase: 'resign', week: 0 };
    gm().appointments.push({
      teamId: other,
      start: { season: S() - 1, phase: 'resign', week: 0 },
      interim: false,
      through: S() + 2,
    });
    l.userTeamId = other;
    expect(yourSeasons(l)).toEqual([
      { season: S() - 3, teamId: you },
      { season: S() - 2, teamId: you },
      { season: S() - 1, teamId: other },
      { season: S(), teamId: other },
    ]);
  });
});

describe('players', () => {
  it('a starter for you two seasons, then traded, is a key person', () => {
    const p = lineman(you);
    line(p, S() - 3, you, 1000);
    line(p, S() - 2, you, 1000);
    noteDeparture(l, p, you, 'traded');
    setTeam(l, p, other);
    const k = has(p.id)!;
    expect(k).toMatchObject({ kind: 'player', how: 'traded', seasons: 2, teamId: you });
    expect(personKey(k)).toBe(`p${p.id}`);
  });

  it('a player still with you is not', () => {
    const p = lineman(you);
    line(p, S() - 2, you, 1000);
    line(p, S() - 1, you, 1000);
    expect(has(p.id)).toBeUndefined();
  });

  it('a one-season backup with nothing else is not', () => {
    const p = lineman(you);
    line(p, S() - 1, you, 100);
    noteDeparture(l, p, you, 'cut');
    setTeam(l, p, other);
    expect(has(p.id)).toBeUndefined();
  });

  it('your first-round pick who never started is', () => {
    const p = lineman(you);
    p.draft = { season: S() - 2, round: 1, pick: 12, teamId: you };
    noteDeparture(l, p, you, 'traded');
    setTeam(l, p, other);
    expect(has(p.id)).toMatchObject({ drafted: { round: 1 } });
  });

  it('a starter for your team before you came is not', () => {
    const p = lineman(you);
    reference(S() - 5);
    line(p, S() - 5, you, 1000);
    line(p, S() - 4, you, 1000);
    noteDeparture(l, p, you, 'walked');
    setTeam(l, p, other);
    expect(has(p.id)).toBeUndefined();
  });

  it('a split season counts only his part with you', () => {
    const p = lineman(you);
    line(p, S() - 2, you, 1000);
    p.statTeams![S() - 2] = [you, other];
    p.splitStats = { [S() - 2]: { [you]: { gp: 3, snaps: 150 } as never, [other]: { gp: 14, snaps: 850 } as never } };
    noteDeparture(l, p, you, 'traded');
    setTeam(l, p, other);
    expect(has(p.id)).toBeUndefined();
  });

  it('half a season starting for you before a trade is a starter season, a few games is not', () => {
    const p = lineman(you);
    line(p, S() - 2, you, 1000);
    p.statTeams![S() - 2] = [you, other];
    p.splitStats = { [S() - 2]: { [you]: { gp: 9, snaps: 530 } as never, [other]: { gp: 8, snaps: 470 } as never } };
    noteDeparture(l, p, you, 'traded');
    setTeam(l, p, other);
    expect(has(p.id)).toMatchObject({ seasons: 1 });
  });

  it('a starter you left behind when you changed jobs is', () => {
    const p = lineman(you);
    line(p, S() - 3, you, 1000);
    line(p, S() - 2, you, 1000);
    gm().appointments[0].end = { season: S(), phase: 'resign', week: 0 };
    gm().appointments.push({
      teamId: other,
      start: { season: S(), phase: 'resign', week: 0 },
      interim: false,
      through: S() + 2,
    });
    l.userTeamId = other;
    expect(has(p.id)).toMatchObject({ how: 'youLeft', teamId: you });
  });

  it('a player your old team let go after you left is still one you left', () => {
    const p = lineman(you);
    line(p, S() - 3, you, 1000);
    line(p, S() - 2, you, 1000);
    gm().appointments[0].end = { season: S(), phase: 'resign', week: 0 };
    gm().appointments.push({
      teamId: other,
      start: { season: S(), phase: 'resign', week: 0 },
      interim: false,
      through: S() + 2,
    });
    l.userTeamId = other;
    // This league year, after you had gone: not your doing.
    noteDeparture(l, p, you, 'cut');
    setTeam(l, p, null);
    expect(has(p.id)).toMatchObject({ how: 'youLeft' });
  });

  it('a player retired after last season is, one retired the season before is not', () => {
    const p = lineman(you);
    line(p, S() - 2, you, 1000);
    line(p, S() - 1, other, 1000);
    retirePlayer(l, p);
    expect(has(p.id)).toMatchObject({ how: null });
    delete p.stats[S() - 1];
    delete p.statTeams![S() - 1];
    p.stats[S() - 3] = { gp: 17, snaps: 1000 } as never;
    p.statTeams![S() - 3] = [you];
    expect(has(p.id)).toBeUndefined();
  });

  it('a player who retired off your roster is not: his own retirement letter told it', () => {
    const p = lineman(you);
    line(p, S() - 2, you, 1000);
    line(p, S() - 1, you, 1000);
    retirePlayer(l, p);
    expect(has(p.id)).toBeUndefined();
  });
});

describe('coaches', () => {
  const career = (c: Coach, teamId: number, role: Coach['role'], season: number) =>
    (c.career ??= []).push({ season, teamId, role });

  it('your coordinator, now on another staff, is a key person', () => {
    const c = coachAt(other, 'defCoord');
    career(c, you, 'defCoord', S() - 2);
    career(c, you, 'defCoord', S() - 1);
    const k = hasCoach(c.id)!;
    expect(k).toMatchObject({ kind: 'coach', role: 'defCoord', teamId: you, seasons: 2 });
    expect(personKey(k)).toBe(`c${c.id}`);
    expect(findCoach(l, c.id)).toBe(c);
  });

  it('a position coach under you is one only once he is a head coach or coordinator', () => {
    const head = coachAt(other, 'headCoach');
    career(head, you, 'positionCoach', S() - 1);
    expect(hasCoach(head.id)).toBeDefined();
    const pos = coachAt(other, 'positionCoach');
    career(pos, you, 'positionCoach', S() - 1);
    expect(hasCoach(pos.id)).toBeUndefined();
  });

  it('a coordinator who left you, coached elsewhere and retired is one the league year he retires', () => {
    const c = coachAt(other, 'defCoord');
    c.career = [
      { season: S() - 3, teamId: you, role: 'defCoord' },
      { season: S() - 2, teamId: other, role: 'defCoord' },
      { season: S() - 1, teamId: other, role: 'defCoord' },
    ];
    delete l.coaches[c.id];
    c.teamId = null;
    l.retiredCoaches[c.id] = c;
    expect(hasCoach(c.id)).toMatchObject({ role: 'defCoord', teamId: you });
  });

  it('a coach who retired off your staff is not', () => {
    const c = coachAt(you, 'defCoord');
    c.career = [
      { season: S() - 2, teamId: you, role: 'defCoord' },
      { season: S() - 1, teamId: you, role: 'defCoord' },
    ];
    delete l.coaches[c.id];
    c.teamId = null;
    l.retiredCoaches[c.id] = c;
    expect(hasCoach(c.id)).toBeUndefined();
  });

  it('a coach still on your staff is not', () => {
    const c = coachAt(you, 'offCoord');
    career(c, you, 'offCoord', S() - 1);
    expect(hasCoach(c.id)).toBeUndefined();
  });
});

describe('the list', () => {
  it('holds at most the cap, and nothing when off', () => {
    for (let n = 0; n < 6; n++)
      for (const t of [you]) {
        const ps = Object.values(l.players).filter((p) => p.teamId === t && p.position !== 'K' && p.position !== 'P');
        const p = ps[n * 4];
        p.draft = { season: S() - 1, round: 1, pick: n + 1, teamId: you };
        noteDeparture(l, p, you, 'traded');
        setTeam(l, p, other);
      }
    for (let n = 0; n < 12; n++) {
      const p = lineman(you, 0);
      if (!p) break;
      line(p, S() - 1, you, 1000);
      line(p, S() - 2, you, 1000);
      noteDeparture(l, p, you, 'cut');
      setTeam(l, p, null);
    }
    expect(keyPeople(l).length).toBeLessThanOrEqual(FORMER.cap);
    FORMER.on = false;
    expect(keyPeople(l)).toEqual([]);
  });
});
