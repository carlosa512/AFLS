import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import {
  ballotBar,
  electFrom,
  enshrined,
  HALL,
  hallMember,
  hallTeam,
  holdVote,
  playerCase,
  yesChance,
  type HallCandidate,
  type HallVote,
} from './hall';
import { playWeek, simToEndOfRegularSeason } from './league';
import { activePlayers, retirePlayer, setTeam } from './roster';
import { playoffGames } from './season/playoffs';
import type { Coach, League, Player, Position } from './types';

/**
 * A retired player whose last season is `last`, a starter every season, with `allLeague` first-team picks. At a
 * quarterback he leads the league's careers in passing yards, so a case of 4 per pick plus about 8.
 */
function retiree(l: League, last: number, allLeague: number, pos: Position = 'QB', seasons = 8): Player {
  const p = activePlayers(l).find((x) => x.position === pos && !x.retired && !Object.keys(x.stats).length)!;
  const teamId = p.teamId ?? 0;
  p.stats = {};
  p.statTeams = {};
  for (let s = last - seasons + 1; s <= last; s++) {
    p.stats[s] = { gp: 17, snaps: 1000, passYds: 4200, passTd: 30, sacks: pos === 'EDGE' ? 10 : 0 };
    p.statTeams[s] = [teamId];
  }
  p.experience = seasons;
  for (let i = 0; i < allLeague; i++)
    l.awards.push({ season: last - i, winners: {}, allLeague: [[{ playerId: p.id, teamId }], []] });
  setTeam(l, p, null);
  retirePlayer(l, p);
  return p;
}

const onBallot = (v: HallVote | null, kind: HallCandidate['kind'], id: number) =>
  v?.ballot.find((c) => c.kind === kind && c.id === id);

/** A head coach's or general manager's seasons, every one a title. */
const titles = (from: number, to: number, teamId: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    season: from + i,
    teamId,
    record: {
      fromWeek: 1,
      throughWeek: 22,
      regular: { w: 14, l: 3, t: 0 },
      playoffs: { w: 4, l: 0, round: 'FINAL' as const },
      champion: true,
    },
  }));

/** A retired head coach, built from one of the league's coaches. */
function retiredCoach(l: League, id: number, last: number, playerId?: number): Coach {
  const c = structuredClone(Object.values(l.coaches)[0]);
  c.id = id;
  c.teamId = null;
  c.career = titles(last - 7, last, 0).map((s) => ({ ...s, role: 'headCoach' as const }));
  if (playerId === undefined) delete c.playerId;
  else c.playerId = playerId;
  l.retiredCoaches[id] = c;
  return c;
}

describe('the Hall of Fame vote', () => {
  it('waits three seasons', () => {
    const l = createLeague({ seed: 'hall-wait' });
    const p = retiree(l, l.season, 6);
    const last = l.season;
    l.season = last + 2;
    expect(onBallot(holdVote(l), 'player', p.id)).toBeUndefined();
    l.season = last + 3;
    expect(onBallot(holdVote(l), 'player', p.id)).toMatchObject({ year: 1 });
  });

  it('elects at 80 percent', () => {
    expect(yesChance(60)).toBeGreaterThan(0.999);
    expect(yesChance(HALL.mid)).toBe(0.5);
    const elected = electFrom([
      { kind: 'player', id: 1, votes: 39, year: 1, score: 25 },
      { kind: 'player', id: 2, votes: 38, year: 1, score: 40 },
    ]);
    expect(elected.map((c) => c.id)).toEqual([1]);
  });

  it('warms to a candidate with each ballot he has been on', () => {
    expect(yesChance(HALL.mid, 1)).toBeGreaterThan(yesChance(HALL.mid));
    // The same vote (one season, one stream, one name on it), with and without four earlier ballots behind him.
    const votesAfter = (earlier: number) => {
      const l = createLeague({ seed: 'hall-warm' });
      const p = retiree(l, l.season, 2);
      const first = l.season + HALL.wait;
      l.hall = Array.from({ length: earlier }, (_, i) => ({
        season: first + i,
        classOf: first + i + 1,
        ballot: [{ kind: 'player' as const, id: p.id, votes: 20, year: i + 1 }],
        elected: [],
      }));
      l.season = first + 4;
      return onBallot(holdVote(l), 'player', p.id)!.votes;
    };
    expect(votesAfter(4)).toBeGreaterThan(votesAfter(0));
  });

  it('sets the bar to make a ballot at the weakest case on a full one', () => {
    const l = createLeague({ seed: 'hall-bar' });
    expect(ballotBar(l)).toBe(HALL.floor);
    const last = l.season;
    const spots: Position[] = ['QB', 'RB', 'WR', 'EDGE'];
    const full = Array.from({ length: HALL.ballotPlayers }, (_, i) => retiree(l, last, 2 + (i % 3), spots[i % 4]));
    l.hall = [
      {
        season: last + 3,
        classOf: last + 4,
        ballot: full.map((p) => ({ kind: 'player' as const, id: p.id, votes: 10, year: 1 })),
        elected: [],
      },
    ];
    expect(ballotBar(l)).toBe(Math.min(...full.map((p) => playerCase(l, p))));
    expect(ballotBar(l)).toBeGreaterThan(HALL.floor);
  });

  it('caps a class at five players and breaks ties', () => {
    expect(HALL.classPlayers).toBe(5);
    const at = (id: number, votes: number, score: number) => ({ kind: 'player' as const, id, votes, year: 1, score });
    // Four clear the bar alone, then two tie for fifth: the stronger case goes in, the other waits.
    const ballot = [at(1, 48, 30), at(2, 47, 30), at(3, 46, 30), at(4, 45, 30)];
    const elected = electFrom([...ballot, at(6, 41, 22), at(5, 41, 28)]);
    expect(elected).toHaveLength(HALL.classPlayers);
    expect(elected.map((c) => c.id)).toEqual([1, 2, 3, 4, 5]);
    // An equal case: the lower id.
    expect(electFrom([...ballot, at(9, 41, 25), at(8, 41, 25)]).at(-1)!.id).toBe(8);
    // Coaches and general managers have their own cap.
    const staff = [1, 2, 3].map((id) => ({ kind: 'coach' as const, id, votes: 45, year: 1, score: 30 }));
    expect(electFrom([...ballot, ...staff]).filter((c) => c.kind === 'coach')).toHaveLength(HALL.classStaff);
  });

  it('drops a candidate under 5 percent and after ten years', () => {
    const l = createLeague({ seed: 'hall-drop' });
    const last = l.season;
    const p = retiree(l, last, 1);
    const earlier = (votes: number): HallVote => ({
      season: last + 3,
      classOf: last + 4,
      ballot: [{ kind: 'player', id: p.id, votes, year: 1 }],
      elected: [],
    });
    l.season = last + 4;
    l.hall = [earlier(2)];
    expect(onBallot(holdVote(l), 'player', p.id)).toBeUndefined();
    l.hall = [earlier(3)];
    expect(onBallot(holdVote(l), 'player', p.id)).toMatchObject({ year: 2 });
    // His tenth year is his last.
    l.hall = [];
    l.season = last + 3 + HALL.years - 1;
    expect(onBallot(holdVote(l), 'player', p.id)).toMatchObject({ year: HALL.years });
    l.hall = [];
    l.season = last + 3 + HALL.years;
    expect(onBallot(holdVote(l), 'player', p.id)).toBeUndefined();
  });

  it('never puts your own GM on the ballot', () => {
    const l = createLeague({ seed: 'hall-gm' });
    const last = l.season;
    const mine = l.gms[l.userGmId];
    const other = Object.values(l.gms).find((g) => g.id !== l.userGmId)!;
    for (const gm of [mine, other]) {
      gm.retired = true;
      gm.career = titles(last - 9, last, gm.teamId ?? 0);
    }
    l.season = last + 3;
    const v = holdVote(l);
    expect(onBallot(v, 'gm', other.id)).toBeDefined();
    expect(onBallot(v, 'gm', mine.id)).toBeUndefined();
    expect(hallMember(l, 'gm', mine.id)).toBeNull();
  });

  it('does not elect a player twice as a coach', () => {
    const l = createLeague({ seed: 'hall-coach' });
    const last = l.season;
    const p = retiree(l, last, 6);
    const him = { kind: 'player' as const, id: p.id, votes: 48, year: 1 };
    l.hall = [{ season: last + 3, classOf: last + 4, ballot: [him], elected: [him] }];
    const coach = retiredCoach(l, 900_001, last, p.id);
    const control = retiredCoach(l, 900_002, last);
    l.season = last + 4;
    const v = holdVote(l);
    expect(onBallot(v, 'coach', control.id)).toBeDefined();
    expect(onBallot(v, 'coach', coach.id)).toBeUndefined();
    expect(hallMember(l, 'player', p.id)).toMatchObject({ classOf: last + 4, firstBallot: true, share: 1 });
  });

  it('draws nothing the sim reads', () => {
    const l = createLeague({ seed: 'hall-isolated' });
    const last = l.season;
    for (let i = 0; i < 4; i++) retiree(l, last, 3 + i);
    l.season = last + 3;
    l.hall = [];
    const before = JSON.stringify({ ...l, hall: undefined });
    const v = holdVote(l)!;
    expect(v.ballot.length).toBeGreaterThan(0);
    expect(JSON.stringify({ ...l, hall: undefined })).toBe(before);
  });

  it('is read only by the season, the mail and the screens', () => {
    const root = join(process.cwd(), 'src/engine');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const path = join(dir, f);
        if (statSync(path).isDirectory()) walk(path);
        else if (f.endsWith('.ts') && !f.endsWith('.test.ts')) files.push(path);
      }
    };
    walk(root);
    const readers = files
      .filter((f) => /from '\.{1,2}\/hall'/.test(readFileSync(f, 'utf8')))
      .map((f) => f.slice(root.length + 1));
    const mailSide = /^(league|inbox|hall\w*|snn\w*|former\w*|farewell\w*|\w*Mail|\w*Voice)\.ts$/;
    expect(readers.filter((f) => !mailSide.test(f))).toEqual([]);
  });

  it('votes once a season, also when migrated in the final week', () => {
    const l = createLeague({ seed: 'hall-final' });
    simToEndOfRegularSeason(l);
    while (!playoffGames(l, 'FINAL').length) playWeek(l);
    // The week the final is set, the vote is held.
    expect(l.hall!.map((v) => v.season)).toEqual([l.season]);
    const again = holdVote(l);
    expect(l.hall).toHaveLength(1);
    expect(again).toBe(l.hall![0]);
    // A save upgraded after that step (v110 had no Hall) still votes once, when the season ends.
    l.hall = [];
    playWeek(l);
    expect(l.phase).toBe('complete');
    expect(l.hall.map((v) => v.season)).toEqual([l.season]);
  }, 240_000);
});

describe('a backup who only dressed (0.5.13 review)', () => {
  /** A ten-season backup quarterback who dressed every game; `snaps` 0, or absent as the box score leaves it. */
  function backupCase(snaps: 0 | undefined, starterBeside: boolean): number {
    const l = createLeague({ seed: 'hall-backup' });
    const last = l.season;
    if (starterBeside) retiree(l, last, 0, 'RB', 10);
    const p = retiree(l, last, 0, 'QB', 10);
    for (const s of Object.keys(p.stats).map(Number)) p.stats[s] = snaps === undefined ? { gp: 17 } : { gp: 17, snaps };
    return playerCase(l, p);
  }

  it('gets no starter season in a league that counted snaps', () => {
    expect(backupCase(undefined, true)).toBe(backupCase(0, true));
  });

  it('keeps the games-played reading for a season kept before snaps were counted', () => {
    expect(backupCase(undefined, false)).toBeGreaterThan(backupCase(0, false));
  });
});

describe('the gold jacket', () => {
  it("goes on at cut-down day of the class's league year, as SNN tells it, and stays on", () => {
    const l = createLeague({ seed: 'hall-jacket' });
    const at = (season: number, phase: League['phase'], cutdown = false) =>
      enshrined(
        {
          ...l,
          season,
          phase,
          personnel: cutdown ? ({ clock: { season, cutdown } } as League['personnel']) : undefined,
        },
        2030,
      );
    // Elected the week of the final, a class waits for its year.
    expect(at(2029, 'playoffs')).toBe(false);
    expect(at(2029, 'complete')).toBe(false);
    for (const phase of ['resign', 'freeAgency', 'draft', 'preseason'] as const) expect(at(2030, phase)).toBe(false);
    expect(at(2030, 'preseason', true)).toBe(true);
    expect(at(2030, 'regular')).toBe(true);
    expect(at(2030, 'complete')).toBe(true);
    expect(at(2031, 'resign')).toBe(true);
  });

  it('dresses a player in the team he played the most seasons for, a tie to the later team', () => {
    const l = createLeague({ seed: 'hall-jacket' });
    const p = retiree(l, 2025, 0);
    p.statTeams = { 2020: [3], 2021: [3], 2022: [5], 2023: [5] };
    expect(hallTeam(l, 'player', p.id)).toBe(5);
    p.statTeams = { 2020: [3], 2021: [3], 2022: [3, 5], 2023: [9] };
    expect(hallTeam(l, 'player', p.id)).toBe(3);
    p.statTeams = {};
    expect(hallTeam(l, 'player', p.id)).toBeNull();
  });

  it('dresses a head coach in the team he led the most seasons, and a general manager in the one he ran', () => {
    const l = createLeague({ seed: 'hall-jacket' });
    const coach: Coach = { ...Object.values(l.coaches).find((c) => c.role === 'headCoach')!, teamId: null };
    coach.career = [
      ...[2010, 2011, 2012, 2013, 2014].map((season) => ({ season, teamId: 7, role: 'offCoord' as const })),
      ...[2015, 2016, 2017].map((season) => ({ season, teamId: 2, role: 'headCoach' as const })),
    ];
    l.retiredCoaches[coach.id] = coach;
    expect(hallTeam(l, 'coach', coach.id)).toBe(2);
    const gm = Object.values(l.gms).find((g) => g.id !== l.userGmId)!;
    gm.career = [2010, 2011, 2012].map((season, i) => ({ season, teamId: i ? 4 : 6 }));
    expect(hallTeam(l, 'gm', gm.id)).toBe(4);
  });
});
