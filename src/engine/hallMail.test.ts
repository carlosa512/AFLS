import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { hallLine, hallMail } from './hallMail';
import type { HallCandidate } from './hall';
import { letterBreaks } from './letterRules';
import { activePlayers, retirePlayer, setTeam } from './roster';
import { cutDay, dayCandidates, type DayCandidate } from './snnDays';
import { writeDayStory } from './snnDayVoice';
import { ruleBreaks } from './storyRules';
import type { CoachSeason, League, Player, Position } from './types';

/** A retired starter whose last season is `last`, every season with `teamId`, with `allLeague` first-team picks. */
function retiree(l: League, teamId: number, last: number, allLeague: number, pos: Position = 'QB'): Player {
  const p = activePlayers(l).find((x) => x.position === pos && !Object.keys(x.stats).length && x.teamId !== null)!;
  p.stats = {};
  p.statTeams = {};
  for (let s = last - 7; s <= last; s++) {
    p.stats[s] = { gp: 17, snaps: 1000, passYds: 4200, passTd: 30, rushYds: 900, sacks: 9 };
    p.statTeams[s] = [teamId];
  }
  p.experience = 8;
  for (let i = 0; i < allLeague; i++)
    l.awards.push({ season: last - i, winners: {}, allLeague: [[{ playerId: p.id, teamId }], []] });
  setTeam(l, p, null);
  retirePlayer(l, p);
  return p;
}

const at = (p: Player, votes: number): HallCandidate => ({ kind: 'player', id: p.id, votes, year: 1 });

/** A league three seasons on from `last`, with a vote held: `ours` and `theirs` elected, `waiting` on the ballot. */
function scene() {
  const l = createLeague({ seed: 'hall-mail' });
  const last = l.season;
  const other = l.teams.find((t) => t.id !== l.userTeamId)!.id;
  const ours = retiree(l, l.userTeamId, last, 6);
  const theirs = retiree(l, other, last, 6, 'RB');
  const waiting = retiree(l, l.userTeamId, last, 1, 'EDGE');
  l.season = last + 3;
  const ballot = [at(ours, 47), at(theirs, 44), at(waiting, 5)];
  l.hall = [{ season: l.season, classOf: l.season + 1, ballot, elected: ballot.slice(0, 2) }];
  return { l, ours, theirs, waiting, classOf: l.season + 1 };
}

describe("the Hall's letters", () => {
  it('names the class in one letter from the league office', () => {
    const { l, ours, theirs, waiting, classOf } = scene();
    const mail = hallMail(l, new Set());
    const letters = mail.filter((m) => m.id === `hallclass:${l.season}`);
    expect(letters).toHaveLength(1);
    const [m] = letters;
    expect(m.from).toBe('League office');
    for (const p of [ours, theirs]) expect(m.body).toContain(`${p.firstName} ${p.lastName}`);
    expect(m.body).toContain(String(classOf));
    // Your former player still on the ballot gets his own sentence.
    expect(m.body).toContain(`${waiting.firstName} ${waiting.lastName}`);
    expect(letterBreaks(m.body)).toEqual([]);
    expect(m.sections?.[0].rows).toHaveLength(3);
    // Filed once.
    expect(hallMail(l, new Set(mail.map((x) => x.id)))).toEqual([]);
  });

  it('marks a coach or a general manager on the ballot by his job', () => {
    const { l } = scene();
    const coach = structuredClone(Object.values(l.coaches)[0]);
    coach.id = 9001;
    coach.teamId = null;
    coach.career = [{ season: l.season - 4, teamId: 0, role: 'headCoach' } as CoachSeason];
    l.retiredCoaches[coach.id] = coach;
    const gm = Object.values(l.gms)[0];
    l.hall![0].ballot.push(
      { kind: 'coach', id: coach.id, votes: 4, year: 1 },
      { kind: 'gm', id: gm.id, votes: 3, year: 1 },
    );
    const [m] = hallMail(l, new Set()).filter((x) => x.id === `hallclass:${l.season}`);
    const names = m.sections![0].rows.map((r) => r.cells[0]);
    expect(names).toContain(`HC ${coach.firstName} ${coach.lastName}`);
    expect(names).toContain(`GM ${gm.firstName} ${gm.lastName}`);
  });

  it('says both, not all two, when a class of two goes in on the first ballot', () => {
    const { l } = scene();
    const [m] = hallMail(l, new Set()).filter((x) => x.id === `hallclass:${l.season}`);
    expect(m.body).toContain('Both were elected on their first ballot.');
    expect(m.body).not.toContain('All two');
  });

  it('says so when no one is elected', () => {
    const { l } = scene();
    l.hall![0].elected = [];
    const [m] = hallMail(l, new Set()).filter((x) => x.id.startsWith('hallclass:'));
    expect(m.body).toMatch(/80%/);
    expect(letterBreaks(m.body)).toEqual([]);
    expect(m.sections?.[0].rows).toHaveLength(3);
  });

  it('files nothing while nobody is eligible yet', () => {
    const { l } = scene();
    l.hall![0].ballot = [];
    l.hall![0].elected = [];
    expect(hallMail(l, new Set())).toEqual([]);
  });

  it('brings a letter from your former player, in his own words, and none from a stranger', () => {
    const { l, ours, theirs, classOf } = scene();
    const mail = hallMail(l, new Set());
    const mine = mail.filter((m) => m.id === `hall:${classOf}:player:${ours.id}`);
    expect(mine).toHaveLength(1);
    expect(mine[0].body).toMatch(/^(I got the call today|The Hall of Fame called)/);
    expect(mine[0].from).toContain(ours.lastName);
    expect(letterBreaks(mine[0].body, { quotes: true })).toEqual([]);
    expect(mail.some((m) => m.id === `hall:${classOf}:player:${theirs.id}`)).toBe(false);
  });

  it("reads a player's place on his card", () => {
    const { l, ours, waiting, classOf } = scene();
    expect(hallLine(l, ours)).toBe(`Hall of Fame, Class of ${classOf}`);
    expect(hallLine(l, waiting)).toBe(`On the ballot for the Class of ${classOf}`);
    // Retired last season with a case: his class is known.
    const fresh = retiree(l, l.userTeamId, l.season - 1, 5, 'WR');
    expect(hallLine(l, fresh)).toBe(`Eligible for the Class of ${l.season - 1 + 3 + 1}`);
    const active = activePlayers(l).find((p) => !p.retired)!;
    expect(hallLine(l, active)).toBeNull();
  });
});

describe('the gold jackets', () => {
  it('runs one tile on cut-down day of the class year, never the lead', () => {
    const { l, ours, theirs, classOf } = scene();
    l.season = classOf;
    const hall = dayCandidates(l, 'cuts', new Set()).filter((c) => c.angle === 'hall');
    expect(hall).toHaveLength(1);
    expect(hall[0]).toMatchObject({ key: `hall:${classOf}:enshrined`, tier: 3 });
    const story = writeDayStory(l, hall[0], { editionId: 'snn:test', said: [] });
    expect(story.headline).toContain('gold jackets');
    expect(story.paragraphs.join(' ')).toContain(ours.lastName);
    expect(story.paragraphs.join(' ')).toContain(theirs.lastName);
    expect(ruleBreaks(l, story)).toEqual([]);
    // Never a lead: alone it makes no page, beside another story it is a tile.
    expect(cutDay(hall, l.userTeamId)).toBeNull();
    const lead: DayCandidate = {
      key: 'x',
      day: 'cuts',
      angle: 'cut',
      tier: 1,
      clubId: l.teams.find((t) => t.id !== l.userTeamId && t.id !== hall[0].clubId)!.id,
      teams: [],
      stakes: 1,
    };
    const page = cutDay([lead, ...hall], l.userTeamId)!;
    expect(page.lead).toBe(lead);
    expect(page.tiles).toContain(hall[0]);
  });
});
