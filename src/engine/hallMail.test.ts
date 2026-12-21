import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { hallLine, hallMail } from './hallMail';
import type { HallCandidate } from './hall';
import { letterBreaks } from './letterRules';
import { activePlayers, retirePlayer, setTeam } from './roster';
import { cutDay, dayCandidates, type DayCandidate } from './snnDays';
import { writeDayStory } from './snnDayVoice';
import { writeStory } from './snnVoice';
import { cutEdition, hallVoteCandidates, rankCandidates, type Candidate } from './snnWeek';
import { ruleBreaks } from './storyRules';
import { sentencesOf } from './voice';
import type { Coach, CoachSeason, EditionStory, Game, League, Player, Position } from './types';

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
    expect(hall[0]).toMatchObject({ key: `hall:${classOf}:enshrined`, tier: 3, clubId: -1 });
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

  it('names a big class in short sentences, its top players before its coaches', () => {
    const { l, players, coaches, classOf } = bigClass();
    l.season = classOf;
    const [c] = dayCandidates(l, 'cuts', new Set()).filter((x) => x.angle === 'hall');
    const story = writeDayStory(l, c, { editionId: 'snn:test', said: [] });
    expect(ruleBreaks(l, story)).toEqual([]);
    expect(story.paragraphs[0]).toContain(`${players[0].lastName} went into the Hall of Fame today with six others`);
    // The three who drew the most votes get a sentence each, in the vote's order.
    const at = (x: { lastName: string }) => story.paragraphs[1].indexOf(x.lastName);
    expect(at(players[0])).toBe(0);
    expect(at(players[1])).toBeGreaterThan(0);
    expect(at(players[2])).toBeGreaterThan(at(players[1]));
    for (const x of [...players, ...coaches]) expect(tellings(story, `${x.firstName} ${x.lastName}`)).toBe(1);
    expect(longest(story)).toBeLessThanOrEqual(30);
  });
});

/** Five players and two head coaches elected: the biggest class the vote allows, most votes first. */
function bigClass() {
  const l = createLeague({ seed: 'hall-big' });
  const last = l.season;
  const teams = l.teams.filter((t) => t.id !== l.userTeamId).map((t) => t.id);
  const players = (['QB', 'RB', 'EDGE', 'CB', 'S'] as const).map((pos, i) => retiree(l, teams[i], last, 6 - i, pos));
  const coaches = Object.values(l.coaches)
    .filter((c) => c.role === 'headCoach' && c.teamId !== l.userTeamId)
    .slice(0, 2)
    .map((c): Coach => {
      const career = [{ season: last, teamId: c.teamId!, role: 'headCoach', record: { w: 12, l: 5, t: 0 } }];
      const out = { ...c, teamId: null, career: career as unknown as CoachSeason[] };
      delete l.coaches[c.id];
      l.retiredCoaches[c.id] = out;
      return out;
    });
  l.season = last + 3;
  const elected: HallCandidate[] = [
    ...players.map((p, i) => ({ ...at(p, 48 - i), year: i + 1 })),
    ...coaches.map((c, i) => ({ kind: 'coach' as const, id: c.id, votes: 42 - i, year: 1 })),
  ];
  l.hall = [{ season: l.season, classOf: l.season + 1, ballot: elected, elected }];
  return { l, players, coaches, classOf: l.season + 1 };
}
const tellings = (s: EditionStory, name: string) => s.paragraphs.join(' ').split(name).length - 1;
const longest = (s: EditionStory) =>
  Math.max(...s.paragraphs.flatMap((p) => sentencesOf(p)).map((x) => x.split(/\s+/).length));

describe('the class voted in, on SNN', () => {
  /** The league with a playoff round of `week` on the schedule. */
  const inRound = (l: League, week: number, playoffRound: 'DIV' | 'CONF' | 'FINAL') => {
    l.games = [{ id: 1, season: l.season, week, homeId: 0, awayId: 1, playoffRound } as Game];
    return l;
  };
  const tell = (l: League) => {
    const [c] = hallVoteCandidates(inRound(l, 21, 'CONF'), 21, new Set());
    return writeStory(l, c, { editionId: 'snn:test', said: [] });
  };

  it("is told in the edition before the final, once, and in the final's when that one was missed", () => {
    const { l } = scene();
    const key = `hallvote:${l.season}`;
    expect(hallVoteCandidates(inRound(l, 21, 'CONF'), 21, new Set())).toMatchObject([
      { key, kind: 'hall', tier: 3, clubId: -1 },
    ]);
    expect(hallVoteCandidates(inRound(l, 22, 'FINAL'), 22, new Set())).toHaveLength(1);
    expect(hallVoteCandidates(inRound(l, 22, 'FINAL'), 22, new Set([key]))).toEqual([]);
    expect(hallVoteCandidates(inRound(l, 20, 'DIV'), 20, new Set())).toEqual([]);
    l.hall![0].elected = [];
    expect(hallVoteCandidates(inRound(l, 21, 'CONF'), 21, new Set())).toEqual([]);
  });

  it('names the player with the most votes, then everyone elected with him', () => {
    const { l, players, coaches, classOf } = bigClass();
    const story = tell(l);
    const top = players[0];
    expect(ruleBreaks(l, story)).toEqual([]);
    expect(story.headline).toContain(`leads the Hall of Fame's Class of ${classOf}`);
    expect(story.paragraphs[0]).toContain(
      `${top.firstName} ${top.lastName} was elected to the Hall of Fame on his first ballot with 100% of the vote.`,
    );
    expect(story.picture).toEqual({ playerId: top.id });
    for (const x of [...players, ...coaches]) expect(tellings(story, `${x.firstName} ${x.lastName}`)).toBe(1);
    expect(longest(story)).toBeLessThanOrEqual(30);
  });

  it('tells a class of one, a player or a coach, and one of two', () => {
    const two = scene();
    const pair = tell(two.l);
    expect(ruleBreaks(two.l, pair)).toEqual([]);
    expect(pair.headline).toBe(`${two.ours.lastName} and ${two.theirs.lastName} are elected to the Hall of Fame`);
    const one = scene();
    one.l.hall![0].elected.length = 1;
    const alone = tell(one.l);
    expect(ruleBreaks(one.l, alone)).toEqual([]);
    expect(alone.headline).toContain('is elected to the Hall of Fame');
    expect(alone.paragraphs[1]).toContain('the only member');
    const { l, coaches } = bigClass();
    l.hall![0].elected = l.hall![0].elected.slice(5, 6);
    const coach = tell(l);
    expect(ruleBreaks(l, coach)).toEqual([]);
    expect(coach.paragraphs[0]).toContain(`Head coach ${coaches[0].firstName} ${coaches[0].lastName} was elected`);
    expect(coach.picture).toEqual({ coachId: coaches[0].id });
  });

  it('has a tile by right and never leads', () => {
    const { l } = scene();
    const [c] = hallVoteCandidates(inRound(l, 21, 'CONF'), 21, new Set());
    const game = (id: number): Candidate => ({
      key: `game:${id}`,
      kind: 'game',
      angle: `a${id}`,
      tier: 1,
      clubId: id,
      teams: [id, id + 10],
      stakes: 1,
    });
    const week = rankCandidates([c, ...[1, 2, 3, 4, 5].map(game)], 'x');
    const page = cutEdition(week, null)!;
    expect(page.lead.kind).toBe('game');
    expect(page.tiles).toContain(c);
    expect(page.tiles).toHaveLength(3);
    // Low on everything, with the reader's team in the only game: his game leads.
    expect(cutEdition([c, game(1)], 1)!.lead.kind).toBe('game');
  });
});
