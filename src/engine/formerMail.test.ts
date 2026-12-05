/**
 * The director's yearly letter and his notes on big moments (spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`,
 * "The yearly letter" and "The notes"). Scenes by hand, as in `formerPeople.test.ts`: linemen who started two seasons
 * for you (three and two seasons back, read against a full season's reference) and were traded away.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { coverKey, formerLetterMail, formerNoteMail, LETTER, NOTES } from './formerMail';
import { keyPeople, type KeyPerson } from './formerPeople';
import { createLeague } from './generate';
import { mailSubject, needsYou } from './inbox';
import { letterBreaks, wordBreaks } from './letterRules';
import { noteDeparture } from './relationships';
import { retirePlayer, setTeam, slimRetired } from './roster';
import { director, type Draft } from './senders';
import type { Coach, League, Player } from './types';
import { sentencesOf } from './voice';

let l: League;
let you: number;
let other: number;
const S = () => l.season;

function reference(season: number) {
  for (const p of Object.values(l.players)) if (p.position === 'OL') p.stats[season] = { gp: 17, snaps: 1000 } as never;
}
/** A lineman who started two seasons for you and was traded to `other`, with this season played there. */
function former(): Player {
  const p = Object.values(l.players).find((x) => x.teamId === you && x.position === 'OL')!;
  // Every one of them weighs the same: two seasons as a starter, nothing else.
  delete p.draft;
  p.captainSeasons = [];
  for (const s of [S() - 3, S() - 2]) {
    p.stats[s] = { gp: 17, snaps: 1000 } as never;
    (p.statTeams ??= {})[s] = [you];
  }
  noteDeparture(l, p, you, 'traded');
  setTeam(l, p, other);
  p.statTeams![S()] = [other];
  return p;
}
const awards = () => {
  let a = l.awards.find((x) => x.season === S());
  if (!a) l.awards.push((a = { season: S(), winners: {}, allLeague: [[], []] } as never));
  return a!;
};
/** First-team All-League, each with his own team (`honors` reads the team off the entry). */
const allLeague = (p: Player) =>
  awards().allLeague[0].push({ playerId: p.id, teamId: (other + awards().allLeague[0].length) % 32 } as never);
const file = (drafts: Draft[]) => {
  for (const d of drafts) (l.inbox ??= []).push({ ...d, read: false });
  return drafts;
};
const have = () => new Set((l.inbox ?? []).map((m) => m.id));
const letter = () => file(formerLetterMail(l, have()));
const note = () => file(formerNoteMail(l, have()));
const rowsOf = (d: Draft) => d.sections![0].rows;
const key = (p: Player): KeyPerson => keyPeople(l).find((k) => k.kind === 'player' && k.id === p.id)!;

beforeEach(() => {
  l = createLeague({ seed: 'former-mail' });
  you = l.userTeamId;
  other = (you + 1) % l.teams.length;
  l.gms[l.userGmId].appointments[0].start = { season: S() - 3, phase: 'resign', week: 0 };
  for (const s of [S() - 1, S() - 2, S() - 3]) reference(s);
  l.inbox = [];
});

describe('the yearly letter', () => {
  it('files once after the title game, one row a person, from the director', () => {
    const ps = [former(), former(), former(), former()];
    for (const p of ps) allLeague(p);
    l.phase = 'complete';
    const [d] = letter();
    expect(d).toMatchObject({ id: `former:${S()}`, category: 'scouting', from: director(l).from });
    expect(d.sections![0].layout).toBe('report');
    // The rows are the news, and one team's city goes without saying.
    expect(d.body).toBe('');
    for (const r of rowsOf(d)) expect(r.note).not.toContain(l.teams[you].city);
    expect(
      rowsOf(d)
        .map((r) => r.playerId)
        .sort(),
    ).toEqual(ps.map((p) => p.id).sort());
    expect(d.covered).toEqual(expect.arrayContaining(ps.map((p) => coverKey(S(), key(p), 'allLeague'))));
    expect(letter()).toEqual([]);
    l.phase = 'playoffs';
    l.inbox = [];
    expect(formerLetterMail(l, have())).toEqual([]);
  });

  it('tells at most six, the biggest news for who mattered most first', () => {
    const ps = Array.from({ length: 8 }, () => former());
    for (const p of ps.slice(1)) allLeague(p);
    awards().winners.mvp = { playerId: ps[0].id, teamId: other } as never;
    const c = Object.values(l.coaches).find((x) => x.teamId === other && x.role === 'headCoach')!;
    c.since = S();
    c.career = [
      { season: S() - 1, teamId: you, role: 'defCoord' },
      { season: S(), teamId: other, role: 'headCoach' },
    ] as Coach['career'];
    l.phase = 'complete';
    const rows = rowsOf(letter()[0]);
    expect(rows).toHaveLength(LETTER.max);
    expect(rows[0].playerId).toBe(ps[0].id);
  });

  it('a coach is a row with his face', () => {
    const c = Object.values(l.coaches).find((x) => x.teamId === other && x.role === 'headCoach')!;
    c.since = S();
    c.career = [
      { season: S() - 2, teamId: you, role: 'defCoord' },
      { season: S() - 1, teamId: you, role: 'defCoord' },
      { season: S(), teamId: other, role: 'headCoach' },
    ] as Coach['career'];
    l.phase = 'complete';
    const rows = rowsOf(letter()[0]);
    expect(rows).toHaveLength(1);
    expect(rows[0].coachId).toBe(c.id);
    expect(rows[0].note).toMatch(/defensive coordinator/);
    // His job on the new staff, beside the team.
    expect(rows[0].cells[1]).toBe(`Head coach, ${l.teams[other].name}`);
  });

  it('a position coach is told by the room he ran for you', () => {
    const c = Object.values(l.coaches).find((x) => x.teamId === other && x.role === 'headCoach')!;
    c.since = S();
    c.career = [
      { season: S() - 1, teamId: you, role: 'positionCoach', room: 'RB' },
      { season: S(), teamId: other, role: 'headCoach' },
    ] as Coach['career'];
    l.phase = 'complete';
    expect(rowsOf(letter()[0])[0].note).toMatch(/running backs coach/);
  });

  it('a short letter for one, none when nobody has news or there is nobody', () => {
    const [a] = [former(), former()];
    l.phase = 'complete';
    expect(letter()).toEqual([]);
    allLeague(a);
    expect(rowsOf(letter()[0])).toHaveLength(1);
    l.inbox = [];
    l.gms[l.userGmId].appointments[0].start = { season: S(), phase: 'resign', week: 0 };
    expect(keyPeople(l)).toEqual([]);
    expect(letter()).toEqual([]);
  });

  it('leaves out what a note told, unless he has other news', () => {
    const [a, b] = [former(), former()];
    allLeague(a);
    allLeague(b);
    l.history.push({ season: S(), championId: other, runnerUpId: you, records: {}, playoffs: {} } as never);
    l.mailTold = { [coverKey(S(), key(a), 'allLeague')]: S(), [coverKey(S(), key(b), 'title')]: S() };
    l.phase = 'complete';
    const rows = rowsOf(letter()[0]);
    expect(rows.find((r) => r.playerId === a.id)?.cells[2]).toBe('Champion');
    expect(rows.find((r) => r.playerId === b.id)?.cells[2]).toBe('All-League');
  });

  it('a slimmed retired player is told by his career', () => {
    const p = former();
    p.stats[S() - 1] = { gp: 17, snaps: 1000 } as never;
    p.statTeams![S() - 1] = [other];
    delete p.stats[S()];
    delete p.statTeams![S()];
    retirePlayer(l, p);
    slimRetired(p);
    l.phase = 'complete';
    const [row] = rowsOf(letter()[0]);
    expect(row.cells[1]).toBe('Retired');
    expect(row.note).toMatch(/seasons/);
    expect(row.note).toMatch(/two of them|two of his/);
  });
});

describe('the notes', () => {
  it('one a step, the biggest; the other waits for the letter', () => {
    const [a, b] = [former(), former()];
    l.phase = 'playoffs';
    l.week = 19;
    awards().winners.mvp = { playerId: a.id, teamId: other } as never;
    allLeague(b);
    const [n] = note();
    expect(n.id).toBe(`former:${S()}:n:p${a.id}:award`);
    expect(note()).toEqual([]);
    l.week = 20;
    expect(note()).toEqual([]);
    l.phase = 'complete';
    const rows = rowsOf(letter()[0]);
    expect(rows.map((r) => r.playerId)).toEqual([b.id]);
    expect(rows[0].cells[2]).toBe('All-League');
  });

  it('two awards in a season are one note that names both, and the letter does not tell either again', () => {
    const [a, b] = [former(), former()];
    l.phase = 'playoffs';
    l.week = 19;
    awards().winners.mvp = { playerId: a.id, teamId: other } as never;
    awards().winners.opoy = { playerId: a.id, teamId: other } as never;
    const [n] = note();
    expect(n.subject).toMatch(/Most Valuable Player/);
    expect(n.subject).toMatch(/Offensive Player of the Year/);
    allLeague(b);
    l.phase = 'complete';
    // Both awards were told in the note: the letter has only the other player.
    expect(rowsOf(letter()[0]).map((r) => r.playerId)).toEqual([b.id]);
  });

  it('two former players starting against you share one note that names both', () => {
    const [a, b] = [former(), former()];
    const held = (l.teams[other].jobs ??= { held: {} } as never).held;
    for (const p of [a, b]) held[p.id] = { pos: 'OL', since: S() } as never;
    l.phase = 'regular';
    l.week = 5;
    const g = l.games.find((x) => x.season === S() && x.week === 5 && (x.homeId === you || x.awayId === you))!;
    g.homeId = other;
    g.awayId = you;
    const [n] = note();
    for (const p of [a, b]) expect(n.body).toContain(`${p.firstName} ${p.lastName}`);
    expect(n.covered).toEqual(expect.arrayContaining([a, b].map((p) => coverKey(S(), key(p), 'facesYou'))));
    expect(letterBreaks(n.body)).toEqual([]);
  });

  it(`no more than ${NOTES.perYear} a league year`, () => {
    const ps = Array.from({ length: 5 }, () => former());
    for (const p of ps) {
      p.stats[S() - 1] = { gp: 17, snaps: 1000 } as never;
      p.statTeams![S() - 1] = [other];
      delete p.stats[S()];
      delete p.statTeams![S()];
    }
    const phases = ['resign', 'freeAgency', 'draft', 'preseason'] as const;
    for (const [i, phase] of phases.entries()) {
      l.phase = phase;
      retirePlayer(l, ps[i]);
      expect(note()).toHaveLength(1);
    }
    l.phase = 'playoffs';
    l.week = 19;
    retirePlayer(l, ps[4]);
    ps[4].retired = false;
    awards().winners.dpoy = { playerId: ps[4].id, teamId: other } as never;
    expect(note()).toEqual([]);
  });

  it('nothing from either while you have no job', () => {
    const p = former();
    allLeague(p);
    l.gms[l.userGmId].teamId = null;
    l.phase = 'playoffs';
    expect(formerNoteMail(l, have())).toEqual([]);
    l.phase = 'complete';
    expect(formerLetterMail(l, have())).toEqual([]);
  });
});

describe('the mail', () => {
  it('asks nothing, and reads back as its subject', () => {
    const [a, b, c] = [former(), former(), former()];
    l.phase = 'playoffs';
    l.week = 19;
    awards().winners.mvp = { playerId: a.id, teamId: other } as never;
    allLeague(b);
    allLeague(c);
    note();
    l.phase = 'complete';
    letter();
    expect(l.inbox).toHaveLength(2);
    for (const m of l.inbox!) {
      expect(needsYou(l, m)).toBe(false);
      expect(mailSubject(m)).toEqual({ kind: 'former', season: S() });
    }
  });

  it('is written to the house rules, no sentence twice', () => {
    const ps = Array.from({ length: 6 }, () => former());
    ps[0].draft = { season: S() - 3, round: 1, pick: 9, teamId: you };
    ps[1].captainSeasons = [S() - 2];
    l.phase = 'playoffs';
    l.week = 19;
    awards().winners.mvp = { playerId: ps[0].id, teamId: other } as never;
    for (const p of ps.slice(1)) allLeague(p);
    note();
    l.phase = 'complete';
    l.history.push({ season: S(), championId: other, runnerUpId: you, records: {}, playoffs: {} } as never);
    letter();
    const texts = l.inbox!.flatMap((m) => [m.body, ...(m.sections?.[0].rows.map((r) => r.note!) ?? [])]);
    const all = texts.flatMap((t) => sentencesOf(t));
    expect(all.length).toBeGreaterThan(8);
    for (const t of texts) {
      expect(letterBreaks(t), t).toEqual([]);
      expect(wordBreaks(t), t).toEqual([]);
    }
    for (const m of l.inbox!) {
      const said = [m.body, ...(m.sections?.[0].rows.map((r) => r.note!) ?? [])].flatMap((t) => sentencesOf(t));
      expect(new Set(said).size, said.join('\n')).toBe(said.length);
    }
  });
});
