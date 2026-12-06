/**
 * What happened to a key person, from public facts (spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`,
 * "The yearly letter" and "The notes"). Scenes by hand on a fresh league; a season's starter reference is made by giving
 * every lineman a full season, two seasons back (a new league caches last season's reference when it is built).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import type { KeyCoach, KeyPlayer } from './formerPeople';
import { momentNow, NOTE_KINDS, seasonNews } from './formerNews';
import { createLeague } from './generate';
import { retirePlayer, setTeam, slimRetired } from './roster';
import { roleOnLine, seasonNote, standoutGap } from './scouting';
import type { Coach, League, Player } from './types';

let l: League;
let you: number;
let other: number;
let p: Player;
let k: KeyPlayer;
let Y: number;

const avg = { gp: 17, snaps: 1000, pressuresAllowed: 34, sacksAllowed: 4 };
function reference(season: number) {
  for (const x of Object.values(l.players)) if (x.position === 'OL') x.stats[season] = { ...avg } as never;
}
const keyOf = (x: Player, teamId = you): KeyPlayer => ({
  kind: 'player',
  id: x.id,
  weight: 6,
  teamId,
  seasons: 2,
  captain: false,
  how: 'traded',
});
const awards = (season: number, extra: object) =>
  l.awards.push({ season, winners: {}, allLeague: [[], []], ...extra } as never);
const history = (season: number, championId: number, playoffs: object = {}) =>
  l.history.push({ season, championId, runnerUpId: you, records: {}, playoffs } as never);

beforeEach(() => {
  l = createLeague({ seed: 'former-news' });
  you = l.userTeamId;
  other = (you + 1) % l.teams.length;
  Y = l.season - 2;
  reference(Y);
  p = Object.values(l.players).find((x) => x.teamId === you && x.position === 'OL')!;
  setTeam(l, p, other);
  (p.statTeams ??= {})[Y] = [other];
  k = keyOf(p);
});

describe('a season', () => {
  it('an award leads, and the note comes in the playoffs', () => {
    awards(Y, { winners: { mvp: { playerId: p.id, teamId: other } } });
    expect(seasonNews(l, k, Y)[0]).toMatchObject({ kind: 'award', award: 'mvp', teamId: other });
    awards(l.season, { winners: { dpoy: { playerId: p.id, teamId: other } } });
    l.phase = 'regular';
    expect(momentNow(l, k)).toBeNull();
    l.phase = 'playoffs';
    expect(momentNow(l, k)).toMatchObject({ kind: 'award', award: 'dpoy' });
  });

  it('first-team All-League counts, second team does not', () => {
    awards(Y, { allLeague: [[{ playerId: p.id, teamId: other }], []] });
    expect(seasonNews(l, k, Y).map((n) => n.kind)).toContain('allLeague');
    l.awards = [];
    awards(Y, { allLeague: [[], [{ playerId: p.id, teamId: other }]] });
    expect(seasonNews(l, k, Y).map((n) => n.kind)).not.toContain('allLeague');
  });

  it('a title, or a playoff run with its round', () => {
    history(Y, other, { [other]: { w: 4, l: 0, round: 'FINAL' } });
    expect(seasonNews(l, k, Y).map((n) => n.kind)).toContain('title');
    l.history = [];
    history(Y, you, { [other]: { w: 1, l: 1, round: 'DIV' } });
    expect(seasonNews(l, k, Y).find((n) => n.kind === 'playoffs')).toMatchObject({ round: 'DIV' });
  });

  it('a starter line well clear of the average stands out, an average one does not', () => {
    p.stats[Y] = { gp: 17, snaps: 1000, pressuresAllowed: 0, sacksAllowed: 0 } as never;
    expect(seasonNews(l, k, Y).find((n) => n.kind === 'standout')?.words).toMatch(/gave up 0 sacks/);
    p.stats[Y] = { ...avg } as never;
    expect(seasonNews(l, k, Y).map((n) => n.kind)).not.toContain('standout');
  });

  it('a comeback after a long injury the season before', () => {
    p.stats[Y] = { ...avg } as never;
    p.injuries = [{ type: 'ACL', severity: 'severe', season: Y - 1, week: 3, weeks: 30 } as never];
    expect(seasonNews(l, k, Y).map((n) => n.kind)).toContain('comeback');
  });

  it('a move to a new team', () => {
    p.statTeams![Y - 1] = [you];
    expect(seasonNews(l, k, Y).map((n) => n.kind)).toContain('moved');
  });

  it('a move during the season, to the team he finished it with', () => {
    const third = (other + 1) % l.teams.length;
    p.statTeams![Y - 1] = [other];
    p.statTeams![Y] = [other, third];
    expect(seasonNews(l, k, Y).find((n) => n.kind === 'moved')).toMatchObject({ teamId: third, midseason: true });
  });

  it('reads no ratings', () => {
    p.stats[Y] = { gp: 17, snaps: 1000, pressuresAllowed: 0, sacksAllowed: 0 } as never;
    awards(Y, { allLeague: [[{ playerId: p.id, teamId: other }], []] });
    const before = JSON.stringify(seasonNews(l, k, Y));
    for (const key of Object.keys(p.ratings)) (p.ratings as Record<string, number>)[key] = 1;
    expect(JSON.stringify(seasonNews(l, k, Y))).toBe(before);
    for (const key of Object.keys(p.ratings)) (p.ratings as Record<string, number>)[key] = 20;
    expect(JSON.stringify(seasonNews(l, k, Y))).toBe(before);
  });
});

describe('retired', () => {
  it('in the league year he retired, and a note in its offseason, slimmed or not', () => {
    p.stats[l.season - 1] = { ...avg } as never;
    p.statTeams![l.season - 1] = [other];
    retirePlayer(l, p);
    const r = { ...k, how: null };
    expect(seasonNews(l, r, l.season).map((n) => n.kind)).toContain('retired');
    l.phase = 'resign';
    expect(momentNow(l, r)).toMatchObject({ kind: 'retired' });
    slimRetired(p);
    expect(() => seasonNews(l, r, l.season)).not.toThrow();
    expect(momentNow(l, r)).toMatchObject({ kind: 'retired' });
  });
});

describe('coaches', () => {
  const coachAt = (teamId: number, role: Coach['role']) =>
    Object.values(l.coaches).find((c) => c.teamId === teamId && c.role === role)!;
  it('a former coach of yours with a new head coaching job', () => {
    const c = coachAt(other, 'headCoach');
    c.since = l.season;
    c.career = [
      { season: l.season - 1, teamId: you, role: 'defCoord' },
      { season: l.season, teamId: other, role: 'headCoach' },
    ];
    const kc: KeyCoach = { kind: 'coach', id: c.id, weight: 3, teamId: you, role: 'defCoord', seasons: 1 };
    expect(seasonNews(l, kc, l.season)[0]).toMatchObject({ kind: 'headCoach', teamId: other });
    l.phase = 'resign';
    expect(momentNow(l, kc)).toMatchObject({ kind: 'headCoach' });
  });

  it('a former player of yours hired onto a staff', () => {
    const c = coachAt(other, 'positionCoach');
    c.playerId = p.id;
    c.since = l.season;
    c.career = [{ season: l.season, teamId: other, role: 'positionCoach' }];
    retirePlayer(l, p);
    p.stats[l.season - 1] = { ...avg } as never;
    l.phase = 'freeAgency';
    const kinds = seasonNews(l, { ...k, how: null }, l.season).map((n) => n.kind);
    expect(kinds).toContain('joinedStaff');
    expect(NOTE_KINDS).toContain('joinedStaff');
  });
});

describe('your own staff, and a retired coach', () => {
  it('a former player hired onto your own staff is not news', () => {
    const c = Object.values(l.coaches).find((x) => x.teamId === you && x.role === 'positionCoach')!;
    c.playerId = p.id;
    c.since = l.season;
    c.career = [{ season: l.season, teamId: you, role: 'positionCoach' }];
    retirePlayer(l, p);
    p.stats[l.season - 1] = { ...avg } as never;
    l.phase = 'freeAgency';
    const r = { ...k, how: null };
    expect(seasonNews(l, r, l.season).map((n) => n.kind)).not.toContain('joinedStaff');
    expect(momentNow(l, r)?.kind).not.toBe('joinedStaff');
  });

  it('a former coach who retires gets his note in the offseason', () => {
    const c = Object.values(l.coaches).find((x) => x.teamId === other && x.role === 'defCoord')!;
    c.career = [
      { season: l.season - 2, teamId: you, role: 'defCoord' },
      { season: l.season - 1, teamId: other, role: 'defCoord' },
    ];
    delete l.coaches[c.id];
    c.teamId = null;
    l.retiredCoaches[c.id] = c;
    const kc: KeyCoach = { kind: 'coach', id: c.id, weight: 3, teamId: you, role: 'defCoord', seasons: 1 };
    l.phase = 'resign';
    expect(momentNow(l, kc)).toMatchObject({ kind: 'retired' });
  });
});

describe('a player you left behind', () => {
  it('faces your new team once, not again every season', () => {
    const gm = l.gms[l.userGmId];
    // You ran `you` until the season before last, then took over `other`.
    gm.appointments[0].start = { season: l.season - 3, phase: 'resign', week: 0 };
    gm.appointments[0].end = { season: l.season - 1, phase: 'resign', week: 0 };
    gm.appointments.push({
      teamId: other,
      start: { season: l.season - 1, phase: 'resign', week: 0 },
      interim: false,
      through: l.season + 2,
    });
    l.userTeamId = other;
    const q = Object.values(l.players).find((x) => x.teamId === you && x.position === 'OL')!;
    (l.teams[you].jobs ??= { held: {} }).held[q.id] = { pos: 'OL', since: l.season };
    const kq: KeyPlayer = { ...keyOf(q), how: 'youLeft' };
    l.phase = 'regular';
    l.week = 5;
    const g = l.games.find((x) => x.season === l.season && x.week === 5 && (x.homeId === other || x.awayId === other))!;
    g.homeId = other;
    g.awayId = you;
    expect(momentNow(l, kq)).toMatchObject({ kind: 'facesYou' });
    // Your new team already met his last season.
    l.games.push({
      ...g,
      id: 999_999,
      season: l.season - 1,
      week: 3,
      result: { homeScore: 20, awayScore: 17 },
    } as never);
    expect(momentNow(l, kq)).toBeNull();
  });
});

describe('he comes back to face you', () => {
  function nextGame(home: number, away: number) {
    l.phase = 'regular';
    l.week = 5;
    const g = l.games.find((x) => x.season === l.season && x.week === 5 && (x.homeId === you || x.awayId === you))!;
    g.homeId = home;
    g.awayId = away;
    return g;
  }
  it('the week before the first meeting since he left, when he holds a starting job there', () => {
    nextGame(other, you);
    p.left = [{ teamId: you, season: l.season - 1, how: 'traded' }];
    const jobs = (l.teams[other].jobs ??= { held: {} });
    delete jobs.held[p.id];
    expect(momentNow(l, k)).toBeNull();
    jobs.held[p.id] = { pos: 'OL', since: l.season };
    expect(momentNow(l, k)).toMatchObject({ kind: 'facesYou', teamId: other });
  });

  it('not after they have met once', () => {
    const g = nextGame(other, you);
    p.left = [{ teamId: you, season: l.season - 1, how: 'traded' }];
    (l.teams[other].jobs ??= { held: {} }).held[p.id] = { pos: 'OL', since: l.season };
    expect(momentNow(l, k)).toMatchObject({ kind: 'facesYou' });
    const earlier = l.games.find((x) => x.season === l.season && x.week === 2 && x.id !== g.id)!;
    earlier.homeId = you;
    earlier.awayId = other;
    earlier.result = { homeScore: 10, awayScore: 7 } as never;
    expect(momentNow(l, k)).toBeNull();
  });
});

describe('the stat bar, taken out of seasonNote', () => {
  it('reads the same sentence as before', () => {
    const q = Object.values(l.players).find((x) => x.teamId === you && x.position === 'OL')!;
    l.season = Y + 1;
    q.stats[Y] = { gp: 17, snaps: 1000, pressuresAllowed: 0, sacksAllowed: 0 } as never;
    expect(seasonNote(l, q)).toMatch(/^Last season he gave up 0 sacks and 0 pressures in 17 games, well above/);
    expect(standoutGap(l, q, Y, q.stats[Y])!.gap).toBeGreaterThanOrEqual(2.5);
  });
});

describe("a letter's read of the season being played", () => {
  it('is fresh each step and leaves the sim its own table', () => {
    for (const x of Object.values(l.players))
      if (x.position === 'OL') x.stats[l.season] = { gp: 4, snaps: 240 } as never;
    l.phase = 'regular';
    l.week = 5;
    const sim = roleOnLine(l, p, l.season, p.stats[l.season]);
    // Four games are too few for a league average: nothing to read against yet.
    expect(roleOnLine(l, p, l.season, p.stats[l.season], true)).toBeNull();
    for (const x of Object.values(l.players)) if (x.position === 'OL') x.stats[l.season] = { ...avg } as never;
    l.week = 10;
    expect(roleOnLine(l, p, l.season, p.stats[l.season], true)?.role).toBe('starter');
    expect(roleOnLine(l, p, l.season, p.stats[l.season])).toEqual(sim);
  });
});
