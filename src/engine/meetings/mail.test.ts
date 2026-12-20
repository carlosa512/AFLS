import { describe, expect, it } from 'vitest';
import { teamCoaches } from '../coaching';
import { createLeague } from '../generate';
import { deliverMail } from '../inbox';
import { playWeek } from '../league';
import { beginOffseason } from '../offseason';
import { simToEndOfSeason } from '../league';
import { acceptGmOffer, beginGmSearch } from '../leadership';
import { endGmAppointment } from '../gm';
import type { Commitment, InboxMessage, League, MeetingRecord } from '../types';
import { noteCommitment } from './commitments';
import { answerMeeting, requestAddress, requestMeeting } from './index';
import { stepClock } from './suggest';
import { meetingCard, meetingNeedsYou, planId, planRow, resultRows, snnRumor, yearParagraphFor } from './mail';
import { setTrait } from '../coachTraits';
import { manSheet } from '../castSheet';
import { moraleContext } from '../morale';
import { teamPlayers } from '../roster';
import { unitOf } from '../standing';
import { echoes, seasonSaid, sentencesOf } from '../voice';

const base = (() => {
  const l = createLeague({ seed: 'meeting-mail' });
  playWeek(l);
  playWeek(l);
  deliverMail(l);
  return JSON.stringify(l);
})();
const fresh = (): League => {
  const l: League = JSON.parse(base);
  // The step before may have left a suggestion waiting (yours is held a step longer): these tests start with none.
  delete l.teams[l.userTeamId].meetings?.pending;
  return l;
};
const ids = (l: League, prefix: string) => (l.inbox ?? []).filter((m) => m.id.startsWith(prefix));
// The letters these tests file, not the one the base save already holds from its own last step.
const baseLetters = new Set(ids(JSON.parse(base) as League, 'coach:').map((m) => m.id));
const coach = (l: League) => ids(l, 'coach:').filter((m) => !baseLetters.has(m.id));
const rowsOf = (m: InboxMessage) => (m.sections ?? []).flatMap((x) => x.rows);
const hc = (l: League) => teamCoaches(l, l.userTeamId).find((c) => c.role === 'headCoach')!;

describe('meetings: the letters', () => {
  it('asking for a meeting hands it to the coach: no card, no meeting letter of its own', () => {
    const l = fresh();
    l.moraleAt = stepClock(l) + 2; // past the letter the base filed: the coach writes every other step
    const r = requestMeeting(l, 'DL');
    expect(r).toMatchObject({ scope: 'DL', kind: 'trouble' });
    expect(['words', 'snaps']).toContain(r!.backing);
    expect(l.teams[l.userTeamId].meetings!.pending).toBeUndefined();
    deliverMail(l);
    expect(ids(l, 'meeting:')).toHaveLength(0);
    expect(
      coach(l)
        .flatMap(rowsOf)
        .some((x) => x.meeting),
    ).toBe(false);
  });

  it('tells the result in a later letter, in rows that say what he told them', () => {
    const l = fresh();
    l.moraleAt = stepClock(l) + 2; // past the letter the base filed: the coach writes every other step
    const r = requestMeeting(l, 'DL')!;
    deliverMail(l);
    expect(ids(l, 'meeting-result:')).toHaveLength(0);
    // A result with nothing owed waits for a letter, two steps at most.
    l.moraleAt += 2;
    deliverMail(l);
    deliverMail(l);
    const rows = rowsOf(coach(l).at(-1)!).filter((x) => x.cells[0] === 'The D-line');
    const how = rows.find((x) => x.cells[1] === 'How it went')!;
    expect(how.note).toMatch(/D-line/);
    if (r.backing !== 'words') expect(how.note).toMatch(/within|before|by the/);
    expect(ids(l, 'meeting-result:')).toHaveLength(0);
  });

  it("a commitment's last week adds a due row to the weekly letter, once", () => {
    const l = fresh();
    l.moraleAt = stepClock(l) + 2; // past the letter the base filed: the coach writes every other step
    const team = l.teams[l.userTeamId];
    const wr = l.players[team.depthChart.WR[0]];
    // A held meeting's talks commitment, opened three steps ago and due in three: its deal story's clock runs with it.
    const c: Commitment = {
      backing: 'talks',
      scope: unitOf('WR') as Commitment['scope'],
      opened: stepClock(l) - 3,
      closes: stepClock(l) + 3,
      named: [wr.id],
      boughtIn: [],
      by: 'coach',
    };
    (team.meetings ??= { open: [], log: [] } as never).open.push(c);
    noteCommitment(l, team.id, c);
    const due = () =>
      coach(l)
        .flatMap(rowsOf)
        .filter((r) => r.cells[1] === 'The clock' && r.playerId === wr.id);
    for (let i = 0; i < 4; i++) {
      deliverMail(l);
      l.moraleAt!++;
    }
    // Halfway (the story's clock), then due (the commitment's row): each told once, and the man has his Negotiate button.
    expect(due()).toHaveLength(2);
    expect(due().at(-1)!.note).toMatch(new RegExp(wr.lastName));
    expect(due().at(-1)!.negotiate?.playerId).toBe(wr.id);
  });

  it("a change in the coach's word adds his candid line once", () => {
    const l = fresh();
    hc(l).credibility = -0.6;
    const found = () =>
      (l.inbox ?? [])
        .flatMap((m) => m.sections ?? [])
        .flatMap((s) => s.rows)
        .filter((r) => /worn thin/.test(r.note ?? ''));
    // Your coach holds his own meetings now (0.5.2), and a busy letter can carry the note a week later: play on until
    // it has been said, then on, to see it is said once.
    for (let w = 0; w < 6 && !found().length; w++) {
      hc(l).credibility = Math.min(hc(l).credibility ?? 0, -0.6);
      playWeek(l);
      deliverMail(l);
    }
    playWeek(l);
    deliverMail(l);
    const candid = found();
    expect(candid).toHaveLength(1);
    // The row says what it's about, and so does the letter when it's the only thing in it.
    expect(candid[0].cells[0]).toBe('My word with the players');
    expect(candid[0].note).toMatch(/team meeting/);
    const letter = (l.inbox ?? []).find((m) => m.sections?.some((s) => s.rows.includes(candid[0])))!;
    if (letter.sections!.flatMap((s) => s.rows).length === 1)
      expect(letter.subject).toBe('From me: my word with the players');
  });

  it('your address to the team files a captain’s letter', () => {
    const l = fresh();
    // Open the address: four straight losses is the crisis.
    const team = l.teams[l.userTeamId];
    for (const g of l.games
      .filter((g) => g.season === l.season && (g.homeId === team.id || g.awayId === team.id))
      .slice(0, 4))
      g.result = {
        ...(l.games.find((x) => x.result)!.result as object),
        homeScore: g.homeId === team.id ? 3 : 30,
        awayScore: g.homeId === team.id ? 30 : 3,
      } as never;
    const s = requestAddress(l);
    expect(s).not.toBeNull();
    answerMeeting(l, { approach: 'ownIt', backing: 'words', timing: 'monday' });
    deliverMail(l);
    const letters = ids(l, 'meeting-captain:');
    expect(letters).toHaveLength(1);
    expect(letters[0].from).toMatch(/captain/i);
  });

  it('SNN has a rumor on a coach losing his room, once a season, for its weekly edition to tell', () => {
    const l = fresh();
    const other = l.teams.find((t) => t.id !== l.userTeamId)!;
    const coach = teamCoaches(l, other.id).find((c) => c.role === 'headCoach')!;
    coach.credibility = -0.8;
    for (const g of l.games.filter(
      (g) => g.season === l.season && g.result && (g.homeId === other.id || g.awayId === other.id),
    ))
      g.result = {
        ...(g.result as object),
        homeScore: g.homeId === other.id ? 3 : 30,
        awayScore: g.homeId === other.id ? 30 : 3,
      } as never;
    const games = l.games
      .filter((g) => g.season === l.season && !g.result && (g.homeId === other.id || g.awayId === other.id))
      .slice(0, 1);
    for (const g of games)
      g.result = {
        ...(l.games.find((x) => x.result)!.result as object),
        homeScore: g.homeId === other.id ? 3 : 30,
        awayScore: g.homeId === other.id ? 30 : 3,
      } as never;
    const rumor = snnRumor(l, new Set())!;
    expect(rumor).toMatchObject({ teamId: other.id, coachId: coach.id });
    expect(rumor.text).toMatch(new RegExp(`Word out of ${other.city}`));
    expect(rumor.text).not.toMatch(/\d/);
    // Told once a season: with its key among what SNN has told, it is not offered again.
    expect(snnRumor(l, new Set([rumor.key]))?.key).not.toBe(rumor.key);
    // It is a story of the weekly edition now (`snnWeek.ts`), never a mail of its own.
    deliverMail(l);
    expect(ids(l, 'rumor:')).toHaveLength(0);
  });

  it("the season's-end report tells the year's meetings", () => {
    const l = createLeague({ seed: 'meeting-year' });
    simToEndOfSeason(l);
    beginOffseason(l);
    deliverMail(l);
    const team = l.teams[l.userTeamId];
    const report = ids(l, `locker:${l.season - 1}:end`).at(-1);
    expect(team.meetings?.lastYear?.held).toBeGreaterThan(0);
    expect(report?.body ?? '').toMatch(/We held a team meeting/);
  });
});

describe('meetings: one letter per suggestion', () => {
  it('after you pass on his suggestion, you cannot ask for another the same week', () => {
    const l = fresh();
    const m = l.teams[l.userTeamId].meetings ?? (l.teams[l.userTeamId].meetings = { log: [], open: [] });
    m.lastOffer = stepClock(l);
    expect(requestMeeting(l, 'team')).toBeNull();
  });

  it('your address never takes over the coach’s meeting for the same week and scope', () => {
    const l = fresh();
    const r = requestMeeting(l, 'team')!;
    deliverMail(l);
    // A crisis opens the address the same week.
    const m = l.teams[l.userTeamId].meetings!;
    m.pending = {
      clock: r.clock,
      scope: 'team',
      kind: 'gm',
      topic: 'losing',
      approaches: ['ownIt', 'raiseBar'],
      backings: ['jobs', 'words'],
      timings: ['monday'],
      named: [],
    };
    expect(meetingCard(l, { clock: r.clock, scope: 'team' }).state).toBe('held');
    expect(meetingNeedsYou(l, { clock: r.clock, scope: 'team' })).toBe(false);
    answerMeeting(l, { approach: 'ownIt', backing: 'words', timing: 'monday' });
    expect(meetingCard(l, { clock: r.clock, scope: 'team' }).state).toBe('held');
  });
});

describe('meetings: whose promise the year tells', () => {
  it('tells a promise from your own address as yours', () => {
    const l = fresh();
    const m = l.teams[l.userTeamId].meetings ?? (l.teams[l.userTeamId].meetings = { log: [], open: [] });
    m.lastYear = {
      season: l.season - 1,
      held: 1,
      settled: [{ clock: (l.season - 1) * 32 + 14, scope: 'team', backing: 'jobs', kept: false, named: [], by: 'gm' }],
    };
    expect(yearParagraphFor(l)).toMatch(/You told them nobody's job was safe/);
    expect(yearParagraphFor(l)).not.toMatch(/I said/);
  });
});

describe('meetings: letters from a new club', () => {
  it('tells no result for a meeting held before you took the job, and tells one held after', () => {
    const l = fresh();
    l.phase = 'resign';
    l.moraleAt = stepClock(l) + 2; // past the letter the base filed: the coach writes every other step
    const held = (clock: number): MeetingRecord => ({
      clock,
      scope: 'team',
      kind: 'trouble',
      approach: 'straight',
      backing: 'words',
      timing: 'monday',
      outcomes: { lands: [], bristles: [] },
    });
    // The club held a meeting this step, before you arrived.
    l.teams[1].meetings!.log.push(held(stepClock(l)));
    endGmAppointment(l, l.userGmId, 'dismissed');
    endGmAppointment(l, l.teams[1].gmId!, 'dismissed');
    beginGmSearch(l);
    l.leadership.search!.offers = [{ teamId: 1, through: l.season + 2, expiresRound: 2 }];
    acceptGmOffer(l, 1);
    l.moraleAt = stepClock(l) + 1;
    deliverMail(l);
    const told = () =>
      coach(l)
        .flatMap(rowsOf)
        .filter((r) => r.cells[1] === 'How it went');
    expect(told()).toHaveLength(0);
    // The next one is yours, and is told a step on.
    l.teams[1].meetings!.log.push(held(stepClock(l)));
    deliverMail(l);
    expect(told()).toHaveLength(0);
    l.moraleAt! += 2;
    deliverMail(l);
    expect(told()).toHaveLength(1);
  });
});

describe('meetings: a result told a week on', () => {
  const dl = (l: League) => teamPlayers(l, l.userTeamId).filter((p) => unitOf(p.position) === 'DL');
  /** A meeting held with the room, then its record in hand. */
  const held = (l: League, backing: 'talks' | 'words' = 'words') => {
    const r = requestMeeting(l, 'DL')!;
    // Your coach never promises talks (0.5.2): an old save's meeting may have, and its rows still read.
    if (backing === 'talks') {
      r.backing = 'talks';
      const man = dl(l)[0];
      l.teams[l.userTeamId].meetings!.open.push({
        backing: 'talks',
        scope: 'DL',
        opened: r.clock,
        closes: r.clock + 4,
        named: [man.id],
        boughtIn: [],
        by: 'coach',
      });
    }
    return r;
  };

  it('tells a result from where each man is now', () => {
    const l = fresh();
    const r = held(l);
    const a = dl(l)[0];
    r.outcomes = { lands: [a.id], bristles: [] };
    // He is poor now, and his deal is the reason.
    a.contract!.apy = 1;
    a.morale!.level = -2;
    const man = manSheet(l, a, moraleContext(l))!;
    expect(man.mood).toBe('Poor');
    const rows = resultRows(l, r, []);
    const how = rows.find((x) => x.cells[1] === 'How it went')!;
    expect(man.reason).toBe('Wants a new deal');
    // A player who is down now is told on his own, with what is bothering him.
    expect(how.note).toMatch(new RegExp(`${a.lastName}[^.]*deal`));
    expect(JSON.stringify(rows)).not.toMatch(/shrug/i);
  });

  it('says the room is steadier when it read Down then and is not now', () => {
    const l = fresh();
    const r = held(l);
    r.word = 'Down';
    for (const p of dl(l)) p.morale!.level = 3;
    const rows = resultRows(l, r, []);
    const row = rows.find((x) => x.cells[1] === 'How it went')!;
    expect(row.note).toMatch(/steadier|tight now|were down|was down|doing better/i);
    expect(row.note).not.toMatch(/[“”]/);
  });

  it('names the players a commitment owes, with the Negotiate row', () => {
    const l = fresh();
    const r = held(l, 'talks');
    const rows = resultRows(l, r, []);
    expect(rows.find((x) => x.cells[1] === 'How it went')!.note).toMatch(/expect/);
    if (r.backing === 'talks') expect(rows.some((x) => x.negotiate)).toBe(true);
  });

  it('four meetings in a season are four different paragraphs', () => {
    const l = fresh();
    const r = held(l);
    const said: string[] = seasonSaid(l, 'x');
    const told = [0, 1, 2, 3].map((i) => {
      const rec = { ...r, clock: r.clock + i };
      return resultRows(l, rec, said).find((x) => x.cells[1] === 'How it went')!.note!;
    });
    expect(new Set(told).size).toBe(4);
  });
});

describe("meetings: the coach's plan in his letter", () => {
  const thisWeek = (m: InboxMessage) => rowsOf(m).filter((r) => r.cells[1] === 'This week');

  it('tells his plan in the letter of the step he held it', () => {
    const l = fresh();
    l.moraleAt = stepClock(l) + 2; // past the letter the base filed: the coach writes every other step
    const r = requestMeeting(l, 'DL')!;
    deliverMail(l);
    const letters = coach(l);
    expect(letters).toHaveLength(1);
    const rows = thisWeek(letters[0]);
    expect(rows).toHaveLength(1);
    expect(rows[0].note).toMatch(/the D-line/i);
    expect(rows[0].note).not.toMatch(/\d/);
    expect(rows[0].meeting).toBeUndefined();
    expect(letters[0].covered).toContain(planId(l.season, r.clock, 'DL'));
  });

  it('says money is yours when the trouble is a contract', () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    const man = teamPlayers(l, l.userTeamId).find((p) => unitOf(p.position) === 'DL')!;
    const said = seasonSaid(l, 'x');
    expect(planRow(l, { ...r, owed: [man.id] }, said).note).toMatch(/your call/i);
    expect(planRow(l, { ...r, owed: [man.id] }, said).note).toContain(man.lastName);
    expect(planRow(l, { ...r, owed: undefined }, said).note).not.toMatch(/your call/i);
  });

  it('never tells a plan late', () => {
    const l = fresh();
    l.moraleAt = stepClock(l) + 2;
    // A letter this step (his plan for the D-line), so next step files none.
    requestMeeting(l, 'DL');
    deliverMail(l);
    l.moraleAt += 1;
    // A meeting held in a step with no letter.
    const late = requestMeeting(l, 'team');
    deliverMail(l);
    expect(coach(l)).toHaveLength(1);
    l.moraleAt += 1;
    deliverMail(l);
    const all = coach(l);
    if (late) {
      expect(all.flatMap(thisWeek).some((x) => x.cells[0] === 'The team')).toBe(false);
      expect(all.some((m) => m.covered?.includes(planId(l.season, late.clock, 'team')))).toBe(false);
    }
  });

  it('reads by his style', () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    const notes = [16, 10, 4].map((d) => {
      setTrait(hc(l), 'discipline', d);
      return planRow(l, r, []).note;
    });
    expect(new Set(notes).size).toBe(3);
  });
});

describe('meetings: a result names each player his own way', () => {
  it('never tells two players in one sentence with the name swapped', () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    const men = teamPlayers(l, l.userTeamId)
      .filter((p) => unitOf(p.position) === 'DL')
      .slice(0, 3);
    for (const p of men) p.morale!.level = 2;
    r.outcomes = { lands: men.map((p) => p.id), bristles: [] };
    for (let i = 0; i < 40; i++) {
      setTrait(hc(l), 'discipline', [16, 10, 4][i % 3]);
      const note = resultRows(l, { ...r, clock: r.clock + i }, [], 3)[0].note!;
      const said = sentencesOf(note);
      const echo = said.flatMap((a, j) => said.slice(j + 1).filter((b) => echoes(a, b)));
      expect(echo, note).toEqual([]);
    }
  });
});

describe('meetings: the result is one paragraph of facts', () => {
  const dlMen = (l: League) => teamPlayers(l, l.userTeamId).filter((p) => unitOf(p.position) === 'DL');
  const paragraph = (l: League, r: MeetingRecord) => resultRows(l, r, []).find((x) => x.cells[1] === 'How it went')!;

  it('tells how it went in one row, names players who took it the same way together, and quotes nobody', () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    const [a, b] = dlMen(l);
    for (const p of [a, b]) p.morale!.level = 2;
    r.outcomes = { lands: [a.id, b.id], bristles: [] };
    const rows = resultRows(l, r, []);
    expect(rows.filter((x) => x.playerId === undefined && !x.negotiate)).toHaveLength(1);
    const note = paragraph(l, r).note!;
    expect(note).toMatch(/D-line/);
    expect(note).toMatch(new RegExp(`(${a.lastName} and ${b.lastName}|${b.lastName} and ${a.lastName})`));
    expect(note).not.toMatch(/[“”]/);
    expect(note).not.toMatch(/buys us|a little time|a little room|some patience/);
    expect(note).not.toMatch(/\d/);
  });

  it('says whose contract the trouble was about', () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    const [p] = dlMen(l);
    const note = paragraph(l, { ...r, topic: 'deal', approach: 'straight', owed: [p.id] }).note!;
    expect(note).toContain(p.lastName);
    expect(note).toMatch(/contract/);
  });

  it('looks ahead only when a promise stands behind it', () => {
    const l = fresh();
    const r = requestMeeting(l, 'DL')!;
    expect(paragraph(l, { ...r, backing: 'words' }).note).not.toMatch(/expects?/);
    const [p] = dlMen(l);
    l.teams[l.userTeamId].meetings!.open.push({
      backing: 'snaps',
      scope: 'DL',
      opened: r.clock,
      closes: r.clock + 3,
      named: [p.id],
      boughtIn: [],
      by: 'coach',
    });
    expect(paragraph(l, { ...r, backing: 'snaps', topic: 'snaps' }).note).toMatch(
      new RegExp(`${p.lastName} expects more snaps`),
    );
  });
});
