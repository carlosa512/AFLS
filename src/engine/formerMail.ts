/**
 * "Where are they now" (spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`): your scouting director
 * keeps track of your key people (`formerPeople.ts`) and tells you what happened to them, from public facts
 * (`formerNews.ts`). One letter a league year after the title game, three to six people, the biggest news first; and a
 * short note the week one of a few big moments happens, at most one a step and `NOTES.perYear` a league year. A moment a
 * note told is kept out of the letter; a moment that lost its step to a bigger one waits for the letter. Mail-side only:
 * nothing here draws, and nothing in the sim reads it. Words in `formerVoice.ts`.
 */
import { coachTitle, ROOM_COACH } from './coaching';
import { AWARD_NAMES, AWARD_SHORT } from './awards';
import { employed } from './employment';
import { findCoach, keyPeople, personKey, yourSeasons, type KeyPerson } from './formerPeople';
import { momentNow, seasonNews, type FormerNews, type NewsKind } from './formerNews';
import { ALSO, NOTE_OPEN, WHAT, WHO, type FormerFacts, type NoteKind } from './formerVoice';
import { director, type Draft } from './senders';
import type { CoachRole, CoachRoom, League, MailSection, Player, PlayoffRound, Position } from './types';
import { aroundShape, markLetter, say, seasonSaid, sentencesOf, toldKeys, type Line } from './voice';

/** The letter tells three to six people: fewer when fewer had news, never more. */
export const LETTER = { min: 3, max: 6 };
/** Notes a league year, at most. */
export const NOTES = { perYear: 4 };

const NUMBER = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
const count = (n: number) => NUMBER[n] ?? String(n);
/** "A", "A and B", "A, B and C". */
const listed = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const seasons = (n: number) => `${count(n)} season${n === 1 ? '' : 's'}`;

const POSITION: Record<Position, string> = {
  QB: 'quarterback',
  RB: 'running back',
  WR: 'wide receiver',
  TE: 'tight end',
  OL: 'offensive lineman',
  DT: 'defensive tackle',
  EDGE: 'edge rusher',
  LB: 'linebacker',
  CB: 'cornerback',
  S: 'safety',
  K: 'kicker',
  P: 'punter',
};
const ROLE: Record<CoachRole, string> = {
  headCoach: 'head coach',
  offCoord: 'offensive coordinator',
  defCoord: 'defensive coordinator',
  stCoord: 'special teams coordinator',
  positionCoach: 'position coach',
  strengthCoach: 'strength coach',
};
/** A coach's job on your staff in words: a position coach by the room he ran ("running backs coach"). */
const coachJob = (role: CoachRole, room?: CoachRoom) =>
  role === 'positionCoach' && room ? ROOM_COACH[room].toLowerCase() : ROLE[role];
const REACHED: Record<PlayoffRound, string> = {
  WC: 'the wild-card round',
  DIV: 'the divisional round',
  CONF: 'their conference final',
  FINAL: 'the final',
};
const LABEL: Record<NewsKind, string> = {
  award: 'Award',
  finalMvp: 'Final MVP',
  title: 'Champion',
  allLeague: 'All-League',
  playoffs: 'Playoffs',
  standout: 'Standout season',
  headCoach: 'Head coach',
  promoted: 'Promoted',
  joinedStaff: 'Coaching',
  moved: 'New team',
  retired: 'Retired',
  comeback: 'Comeback',
  facesYou: 'Faces us',
};

/** What a letter told about him, kept in its `covered` (a note keeps it too, so the letter leaves it out). */
export const coverKey = (season: number, k: KeyPerson, kind: NewsKind) => `former:${season}:${personKey(k)}:${kind}`;
/** A note's id, and a key it covers so the league year's count outlives the note leaving a full inbox. */
const noteId = (season: number, k: KeyPerson, kind: NewsKind) => `former:${season}:n:${personKey(k)}:${kind}`;
/** A moment that lost its step to a bigger one: no note for it, the letter tells it. */
const waitKey = (season: number, k: KeyPerson, kind: NewsKind) => `former:${season}:w:${personKey(k)}:${kind}`;

const nameOf = (x: { firstName: string; lastName: string }) => `${x.firstName} ${x.lastName}`;

function personOf(league: League, k: KeyPerson): { name: string; teamId: number | null; retired: boolean } | null {
  if (k.kind === 'player') {
    const p = league.players[k.id];
    return p ? { name: nameOf(p), teamId: p.retired ? null : p.teamId, retired: !!p.retired } : null;
  }
  const c = findCoach(league, k.id);
  return c ? { name: nameOf(c), teamId: c.teamId ?? null, retired: !!league.retiredCoaches?.[c.id] } : null;
}

/** Seasons he played for your teams, in all your seasons. */
function withYou(league: League, p: Player): number {
  const mine = new Map(yourSeasons(league).map((r) => [r.season, r.teamId]));
  return Object.entries(p.statTeams ?? {}).filter(([s, teams]) => teams.includes(mine.get(Number(s)) ?? -1)).length;
}

function factsOf(league: League, k: KeyPerson, n: FormerNews | null, inNote: boolean): FormerFacts | null {
  const who = personOf(league, k);
  if (!who) return null;
  const p = k.kind === 'player' ? league.players[k.id] : undefined;
  const coach = k.kind === 'coach' ? findCoach(league, k.id) : undefined;
  const team = n?.teamId === null || n?.teamId === undefined ? undefined : league.teams[n.teamId];
  const played = p ? Object.values(p.stats ?? {}).filter((s) => (s?.gp ?? 0) > 0).length : 0;
  const mine = p ? withYou(league, p) : 0;
  return {
    name: who.name,
    who: inNote ? 'He' : who.name,
    whom: inNote ? 'him' : who.name,
    coach: k.kind === 'coach',
    job: k.kind === 'coach' ? coachJob(k.role, k.room) : p ? POSITION[p.position] : 'player',
    // The city only when your GM has run more than one team: otherwise it goes without saying.
    city: new Set(yourSeasons(league).map((r) => r.teamId)).size > 1 ? league.teams[k.teamId].city : '',
    years: seasons(k.seasons),
    starts: k.kind === 'player' ? k.seasons : 0,
    round: k.kind === 'player' && k.drafted ? (ORDINAL[k.drafted.round] ?? null) : null,
    captain: k.kind === 'player' && k.captain,
    how: k.kind === 'player' ? k.how : null,
    // A retired player is told by his career only when he played for you: otherwise how he came to you.
    retired: who.retired && k.kind === 'player' && mine > 0,
    // His years in the league, which this save may not have seen all of (`experience` ticks before he retires).
    career: seasons(Math.max(played, p?.experience ?? 0)),
    withYou: count(mine),
    withN: mine,
    whole: mine >= Math.max(played, p?.experience ?? 0),
    team: team?.name ?? '',
    teamCity: team?.city ?? '',
    award: n?.award ? listed([n.award, ...(n.also ?? [])].map((key) => AWARD_NAMES[key])) : '',
    reached: n?.round ? REACHED[n.round] : '',
    words: n?.words ?? '',
    role: coach?.role ? ROLE[coach.role] : '',
    midseason: !!n?.midseason,
  };
}

/** Where he is now: his team, and for a coach his job on its staff ("Receivers coach, Barracudas"). */
function where(league: League, k: KeyPerson, teamId: number): string {
  const team = league.teams[teamId].name;
  const c = k.kind === 'coach' ? findCoach(league, k.id) : undefined;
  return c ? `${coachTitle(c)}, ${team}` : team;
}

function writer(league: League, id: string) {
  const sender = director(league);
  const said = seasonSaid(league, sender.from, 'former:');
  markLetter(said);
  const write = <C>(bank: readonly Line<C>[], c: C, slot: string) => {
    const text = say(bank, c, { key: id, slot, ...aroundShape(league, said) });
    said.push(...sentencesOf(text));
    return text;
  };
  return { sender, write, said };
}

const stepOf = (league: League) => (league.phase === 'regular' || league.phase === 'playoffs' ? league.week : 0);

/**
 * The director's letter after the title game: the key people with the biggest untold news this season, weighted by how
 * much they mattered to you, one row each. None while you have no job, none when nobody has news.
 */
export function formerLetterMail(league: League, have: Set<string>): Draft[] {
  if (league.phase !== 'complete' || !employed(league)) return [];
  const season = league.season;
  const id = `former:${season}`;
  if (have.has(id)) return [];
  const told = toldKeys(league);
  const candidates = keyPeople(league)
    .map((k) => ({ k, news: seasonNews(league, k, season).filter((x) => !told.has(coverKey(season, k, x.kind))) }))
    .filter((x) => x.news.length)
    .sort(
      (a, b) =>
        b.news[0].size * b.k.weight - a.news[0].size * a.k.weight || personKey(a.k).localeCompare(personKey(b.k)),
    );
  if (!candidates.length) return [];

  const { sender, write, said } = writer(league, id);
  // Six players on one champion share one piece of news: once its lines are all said, a player is told by his next
  // news, or left for someone else, rather than in a sentence the letter already has.
  const fresh = (kind: NewsKind, f: FormerFacts) =>
    WHAT[kind].some((l) => sentencesOf(l.text(f)).every((x) => !said.includes(x)));
  const picks: { k: KeyPerson; n: FormerNews }[] = [];
  const rows: MailSection['rows'] = [];
  for (const { k, news } of candidates) {
    if (picks.length >= LETTER.max) break;
    const n = news.find((x) => fresh(x.kind, factsOf(league, k, x, false)!));
    if (!n) continue;
    const f = factsOf(league, k, n, false)!;
    const who = personOf(league, k)!;
    const key = personKey(k);
    picks.push({ k, n });
    rows.push({
      ...(k.kind === 'player' ? { playerId: k.id } : { coachId: k.id }),
      cells: [
        who.name,
        who.retired ? 'Retired' : who.teamId === null ? 'No team' : where(league, k, who.teamId),
        n.kind === 'award' && n.award
          ? [n.award, ...(n.also ?? [])].map((key) => AWARD_SHORT[key]).join(', ')
          : LABEL[n.kind],
      ],
      note: `${write(WHO, f, `who:${key}`)} ${write(WHAT[n.kind], f, `what:${key}:${n.kind}`)}`,
    });
  }
  if (!picks.length) return [];
  const players = picks.some((x) => x.k.kind === 'player');
  const coaches = picks.some((x) => x.k.kind === 'coach');
  const group = players && coaches ? 'players and coaches' : players ? 'players' : 'coaches';
  return [
    {
      id,
      season,
      phase: league.phase,
      week: stepOf(league),
      ...sender,
      category: 'scouting',
      subject: `Where your former ${group} are now`,
      // The rows are the news: no line above them about the letter.
      body: '',
      sections: [{ title: 'Your former people', layout: 'report', rows }],
      covered: picks.map(({ k, n }) => coverKey(season, k, n.kind)),
      actions: [],
    },
  ];
}

const SUBJECT: Record<NoteKind, (f: FormerFacts) => string> = {
  award: (f) => `${f.name} was named ${f.award}`,
  allLeague: (f) => `${f.name} made first-team All-League`,
  retired: (f) => `${f.name} has retired`,
  headCoach: (f) => `The ${f.team} hired ${f.name} as head coach`,
  joinedStaff: (f) => `${f.name} is coaching for the ${f.team}`,
  facesYou: (f) => `${f.name} faces us this week`,
};

/**
 * A note on one big moment for a key person, the step it happens: at most one a step and `NOTES.perYear` a league year,
 * none after the title game (the letter's step). The biggest moment files and the others wait for the letter.
 */
export function formerNoteMail(league: League, have: Set<string>): Draft[] {
  if (league.phase === 'complete' || !employed(league)) return [];
  const season = league.season;
  const told = toldKeys(league);
  const prefix = `former:${season}:n:`;
  if ([...told].filter((key) => key.startsWith(prefix)).length >= NOTES.perYear) return [];
  // One a step, however many times the mail is delivered in it.
  const step = stepOf(league);
  if ((league.inbox ?? []).some((m) => m.id.startsWith(prefix) && m.phase === league.phase && m.week === step))
    return [];
  const moments = keyPeople(league)
    .map((k) => ({ k, n: momentNow(league, k) }))
    .filter((x): x is { k: KeyPerson; n: FormerNews } => !!x.n)
    .filter(
      ({ k, n }) =>
        !told.has(coverKey(season, k, n.kind)) &&
        !told.has(waitKey(season, k, n.kind)) &&
        !have.has(noteId(season, k, n.kind)),
    )
    .sort((a, b) => b.n.size * b.k.weight - a.n.size * a.k.weight || personKey(a.k).localeCompare(personKey(b.k)));
  if (!moments.length) return [];
  const [{ k, n }, ...rest] = moments;
  // Every former player starting for this week's opponent goes in the one note: the game will not wait for the letter.
  const same = rest.filter((w) => n.kind === 'facesYou' && w.n.kind === 'facesYou' && w.n.gameId === n.gameId);
  const waiting = rest.filter((w) => !same.includes(w));
  const id = noteId(season, k, n.kind);
  const f = factsOf(league, k, n, true);
  if (!f) return [];
  const { sender, write } = writer(league, id);
  const kind = n.kind as NoteKind;
  const names = same.map((w) => personOf(league, w.k)?.name).filter((x): x is string => !!x);
  const also = names.length ? ` ${write(ALSO, { names: listed(names), many: names.length > 1 }, 'also')}` : '';
  const body = `${write(NOTE_OPEN[kind], f, 'open')} ${write(WHO, f, 'who')}${also}`;
  return [
    {
      id,
      season,
      phase: league.phase,
      week: step,
      ...sender,
      category: 'scouting',
      subject: SUBJECT[kind](f),
      body,
      covered: [
        id,
        coverKey(season, k, n.kind),
        ...same.map((w) => coverKey(season, w.k, w.n.kind)),
        ...waiting.map((w) => waitKey(season, w.k, w.n.kind)),
      ],
      actions: [k.kind === 'player' ? { kind: 'player', playerId: k.id } : { kind: 'coaches' }],
    },
  ];
}
