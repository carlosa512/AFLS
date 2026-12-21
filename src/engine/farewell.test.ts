import { beforeAll, describe, expect, it } from 'vitest';
import { coachOfPlayer } from './coaching';
import { backupNote, farewellFacts, farewellVoice, heldRole, retirementLetter } from './farewell';
import { deliverMail } from './inbox';
import { FAREWELL_LINES, FAREWELL_PLAIN, type FarewellCase, type FarewellSlot } from './farewellLines';
import { letterBreaks } from './letterRules';
import { createLeague } from './generate';
import { simToEndOfSeason } from './league';
import { beginOffseason } from './offseason/index';
import { retireCastoffs } from './personnel/futures';
import { PERSONALITIES } from './playerQuote';
import { seasonsBeforeRecord } from './stats';
import type { League, Player, SeasonSummary } from './types';

let l: League;
beforeAll(() => {
  l = createLeague({ seed: 'farewell-1' });
  simToEndOfSeason(l);
  beginOffseason(l);
}, 120_000);

describe('the voice saved at retirement', () => {
  it('keeps the voice through slimming', () => {
    const gone = Object.values(l.players).filter((p) => p.retired);
    expect(gone.length).toBeGreaterThan(20);
    for (const p of gone) {
      expect(PERSONALITIES).toContain(p.farewell?.voice);
      expect(p.farewell?.season).toBe(l.season);
      expect(p.farewell?.camp).toBeUndefined();
      expect(p.traits).toBeUndefined();
    }
  });

  it('gives camp retirees a voice too', () => {
    const c = createLeague({ seed: 'farewell-camp' });
    const free = Object.values(c.players).filter((p) => !p.retired && p.teamId === null && !p.contract);
    expect(free.length).toBeGreaterThan(0);
    c.personnel!.enabled = true;
    c.personnel!.futures = { ...(c.personnel!.futures ?? {}), released: free.map((p) => p.id) } as never;
    const gone = retireCastoffs(c);
    expect(gone.length).toBeGreaterThan(0);
    for (const p of gone) {
      expect(PERSONALITIES).toContain(p.farewell?.voice);
      expect(p.farewell?.camp).toBe(true);
    }
  });

  it('reads null for an old save', () => {
    const p = Object.values(l.players).find((x) => x.retired)!;
    expect(farewellVoice({ ...p, farewell: undefined })).toBeNull();
    expect(farewellVoice(p)).toBe(p.farewell!.voice);
  });
});

const CASES: FarewellCase[] = ['hurt', 'coaching', 'oneTeam', 'title', 'captain', 'starter', 'drafted'];
const SLOTS: FarewellSlot[] = ['subject', 'open', 'moment', 'close', 'elected', 'electedMoment', 'electedClose'];
const plainOf = (entries: readonly unknown[] = []) => entries.filter((e) => typeof e === 'string');
const casesIn = (entries: readonly unknown[] = []) =>
  entries.filter((e): e is [string, string] => Array.isArray(e)).map((e) => e[0]);
/** A retiree written to the team he finished with. */
const lastTeam = (p: Player) => p.statTeams?.[l.season - 1]?.at(-1) ?? 0;

describe('the farewell words', () => {
  it('covers every voice and case', () => {
    for (const v of PERSONALITIES) {
      for (const slot of ['subject', 'open', 'close'] as const)
        expect(plainOf(FAREWELL_LINES[v][slot]).length, `${v} ${slot}`).toBeGreaterThan(0);
      // Health first in every voice: its own line, or the plain voice's.
      expect(casesIn(FAREWELL_LINES[v].open).includes('hurt') || casesIn(FAREWELL_PLAIN.open).includes('hurt')).toBe(
        true,
      );
    }
    for (const slot of SLOTS)
      expect(plainOf(FAREWELL_PLAIN[slot]).length + casesIn(FAREWELL_PLAIN[slot]).length).toBeGreaterThan(0);
    for (const slot of ['subject', 'open', 'close', 'elected', 'electedClose'] as const)
      expect(plainOf(FAREWELL_PLAIN[slot]).length, slot).toBeGreaterThan(0);
    const moments = [
      ...casesIn(FAREWELL_PLAIN.moment),
      ...PERSONALITIES.flatMap((v) => casesIn(FAREWELL_LINES[v].moment)),
    ];
    for (const c of CASES.filter((c) => c !== 'hurt')) expect(moments, c).toContain(c);
    expect(casesIn(FAREWELL_PLAIN.open)).toContain('hurt');
  });

  it('writes every built letter to the house rules', () => {
    const gone = Object.values(l.players).filter((p) => p.retired && p.statTeams?.[l.season - 1]);
    expect(gone.length).toBeGreaterThan(10);
    for (const voice of [...PERSONALITIES, null]) {
      let said: string[] = [];
      for (const [i, p] of gone.entries()) {
        // One team's retirements in a league year: a handful, each stepping around the ones before it.
        if (i % 6 === 0) said = [];
        const q = { ...p, farewell: voice ? { voice, season: l.season } : undefined };
        const { subject, body } = retirementLetter(l, q, lastTeam(p), said);
        const where = `${voice} ${p.id}: ${subject} / ${body}`;
        expect(letterBreaks(body, { quotes: true }), where).toEqual([]);
        expect(body, where).not.toMatch(/,,|\.\.|\{|\}/);
        expect(body.split('\n\n').length, where).toBeLessThanOrEqual(3);
        expect(subject, where).not.toContain(p.lastName);
        expect(body, where).toMatch(/\bI\b/);
        expect(body.split('\n\n')[0], where).toMatch(/retir|done|out\b/i);
        expect(body, where).not.toMatch(/\b(He|he) (was|played|retires|has)\b/);
      }
    }
  });

  it('puts health first', () => {
    const p = Object.values(l.players).find((x) => x.retired && x.statTeams?.[l.season - 1])!;
    for (const voice of PERSONALITIES) {
      const q = { ...p, retiredConcussions: 3, farewell: { voice, season: l.season } };
      const first = retirementLetter(l, q, lastTeam(p), []).body.split('\n\n')[0];
      expect(first, voice).toContain('three concussions');
    }
  });

  it('says coaching next only when he coaches', () => {
    for (const p of Object.values(l.players).filter((x) => x.retired && x.statTeams?.[l.season - 1]))
      expect(farewellFacts(l, p, lastTeam(p)).cases.includes('coaching')).toBe(!!coachOfPlayer(l, p.id));
  });

  it('writes one note for the backups', () => {
    const four = Object.values(l.players)
      .filter((p) => p.retired)
      .slice(0, 4);
    const note = backupNote(l, four, 0, true);
    expect(note.subject).toBe('Four more players retire');
    const first = note.body.split('. ')[0];
    for (const p of four) expect(first).toContain(`${p.firstName} ${p.lastName}`);
    expect(letterBreaks(note.body)).toEqual([]);
    const one = backupNote(l, four.slice(0, 1), 0);
    expect(one.subject).toBe(`${four[0].firstName} ${four[0].lastName} retires`);
    expect(one.body).toContain('has retired.');
    expect(letterBreaks(one.body)).toEqual([]);
  });
});

describe('an old save', () => {
  it('writes an old save veteran in the plain voice', () => {
    const p = Object.values(l.players).find((x) => x.retired && x.statTeams?.[l.season - 1])!;
    const veteran = { ...p, farewell: undefined, experience: 11 };
    const { subject, body } = retirementLetter(l, veteran, lastTeam(p), []);
    expect(letterBreaks(body, { quotes: true })).toEqual([]);
    expect(`${subject} ${body}`).not.toMatch(/,,/);
    expect(farewellFacts(l, veteran, lastTeam(p)).seasons).toBe(11);
  });
});

describe('the new league year mail', () => {
  it('files a letter for each player with a role and one note for the rest', () => {
    const last = l.season - 1;
    const gone = Object.values(l.players).filter((p) => p.retired && p.statTeams?.[last]);
    // A team that lost both kinds of player.
    const teamId = l.teams.findIndex((t) => {
      const ours = gone.filter((p) => p.statTeams![last].at(-1) === t.id);
      return ours.some((p) => heldRole(l, p, t.id)) && ours.some((p) => !heldRole(l, p, t.id));
    });
    expect(teamId).toBeGreaterThanOrEqual(0);
    const m = structuredClone(l);
    m.userTeamId = teamId;
    m.inbox = [];
    deliverMail(m);
    const ours = gone.filter((p) => p.statTeams![last].at(-1) === teamId);
    const role = ours.filter((p) => heldRole(l, p, teamId));
    const letters = m.inbox!.filter((x) => x.id.startsWith('retirement:'));
    expect(letters.map((x) => x.id).sort()).toEqual(role.map((p) => `retirement:${l.season}:${p.id}`).sort());
    for (const x of letters) expect(x.from).toMatch(/, [A-Z]+$/);
    const note = m.inbox!.filter((x) => x.id === `retired:${l.season}`);
    expect(note).toHaveLength(1);
    expect(note[0].subject).toMatch(/more players? retire|retires$/);
    for (const p of ours.filter((p) => !role.includes(p))) expect(note[0].body).toContain(p.lastName);
  });
});

describe('review fixes (0.5.13)', () => {
  it('closes on a line that stands alone, whatever the letter told before it', () => {
    const closes = [FAREWELL_PLAIN.close, ...Object.values(FAREWELL_LINES).map((v) => v.close)].flat();
    for (const c of closes) expect(typeof c === 'string' ? c : c?.[1]).not.toMatch(/\bthem\b/);
  });

  it('counts a year out of football as no season, and only a founding career as begun before the record', () => {
    const l = createLeague({ seed: 'before-record' });
    const first = l.season;
    l.history.push({ season: first } as SeasonSummary);
    const [vet, pick] = Object.values(l.players).filter((x) => !x.retired && x.position === 'LB');
    // A founding veteran with five seasons behind him: four with the league, retired at its fifth new league year.
    vet.experience = 9;
    vet.stats = {};
    vet.statTeams = {};
    for (let s = first; s < first + 4; s++) {
      vet.stats[s] = { gp: 17 };
      vet.statTeams[s] = [l.userTeamId];
    }
    vet.farewell = { voice: 'Born Leader', season: first + 4 } as Player['farewell'];
    expect(seasonsBeforeRecord(l, vet)).toBe(5);
    // Drafted in the league's second year, out of football in its third, back in its fourth: two seasons, none before.
    pick.experience = 3;
    pick.stats = { [first + 1]: { gp: 17 }, [first + 3]: { gp: 17 } };
    pick.statTeams = { [first + 1]: [l.userTeamId], [first + 3]: [l.userTeamId] };
    pick.farewell = { voice: 'Born Leader', season: first + 4 } as Player['farewell'];
    expect(seasonsBeforeRecord(l, pick)).toBe(0);
    l.season = first + 4;
    expect(farewellFacts(l, pick, l.userTeamId).seasons).toBe(2);
  });
});
