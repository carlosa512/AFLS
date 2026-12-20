/**
 * The head coach's weekly letter (docs/superpowers/specs/2026-11-09-storylines-design.md, section 3): the editor that
 * gathers what could be told from your club's open stories and the staff's notes, ranks it, and files at most one
 * letter every other step (`LETTER_GAP`), none in a quiet step. It replaces the separate player-talk, meeting-request,
 * meeting-result and staff-notes letters. Rebuilds are safe: a step's letter is filed once, and nothing here draws from
 * any stream.
 */
import {
  benchCard,
  benchCloseFact,
  benchFact,
  benchStory,
  holdsJob,
  clearedNotStarting,
  cutdownDone,
  listedWord,
  restoreCard,
  restoreKey,
} from './benching';
import { BENCH_BEFORE, BENCH_CLOSE, BENCH_STILL, BENCH_TOOK, CLEARED, JOBS_ROW, type JobsFact } from './benchVoice';
import { manSheet, momentSheet, coachSheet, headCoachStyle, type CoachSheet, type ManSheet } from './castSheet';
import { coachName, coachTitle, ROOM_LABEL, teamCoaches } from './coaching';
import {
  BEFORE,
  CLOCK,
  CLOSING,
  HEADLINE,
  LINK,
  OPENING,
  readsDown,
  SAME,
  STILL_WAITING,
  TEAMMATE_NOTE,
  ALONG,
  BYE,
  LEARNING,
  STANDOUT,
  ROOKIE_ROLE,
  PRACTICE_HEAD,
  type PracticeFact,
  type OpeningFact,
  type StoryFact,
} from './coachWeekVoice';
import { conductFact } from './conductMail';
import {
  CONDUCT_BEFORE,
  CONDUCT_DONE,
  CONDUCT_HEAD,
  CONDUCT_LEAD,
  CONDUCT_READ,
  CONDUCT_RULED,
  type NoteFact,
} from './conductVoice';
import { employed, managesTeam } from './employment';
import { reportTellsRooms } from './lockerReport';
import { lastTold } from './roomFacts';
import { NOTE_GAP } from './staffNotes';
import type { ChemRoom } from './chemistry';
import { dueRows, meetingCard, planId, planRow, resultRows, resultId } from './meetings/mail';
import { SCOPE_NOUN, styleOf } from './meetings/facts';
import { meetingsOf } from './meetings/suggest';
import { moraleContext, moraleClock, YEAR } from './morale';
import { roomAsks } from './playerTalks';
import { weightOf } from './standing';
import { unitOf as formUnit, type Unit as FormUnit } from './slump';
import { unitNoun } from './snnVoice';
import { teamPlayers } from './roster';
import { teammateWeek } from './snnConduct';
import { playerOfTheGame } from './awards';
import { activeLearning, familiarity } from './training';
import { unitOf } from './standing';
import { COVERAGE } from './coachWeekVoice';
import { POSITION_NAMES, STARTERS } from './positions';
import { growthSince, perceive } from './scouting';
import { TALK_SUBJECT } from './playerVoice';
import { headCoach, type Draft } from './senders';
import { LETTER_GAP } from './talkBasics';
import { staffRows } from './staffNotes';
import { COACH, markTold, openStory, storyById, talkStoryOn, untold } from './stories';
import { shareWord, tellable } from './storiesStep';
import { talkCard, talkRows } from './talkMail';
import {
  POSITIONS,
  type CoachRoom,
  type InboxMessage,
  type League,
  type MailSection,
  type Player,
  type TalkCause,
  type Story,
} from './types';
import { aroundShape, markLetter, type Line, sentencesOf, seasonSaid, say, toldKeys } from './voice';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const coachWeekId = (season: number, clock: number) => `coach:${season}:${clock}`;

export type Tier5 = 1 | 2 | 3 | 4 | 5;
type Row = MailSection['rows'][number];

export interface WeekItem {
  tier: Tier5;
  /** What `covered` records when the item is told. */
  key: string;
  section: 'since' | 'asks' | 'waiting' | 'rooms' | 'want' | 'plan' | 'staff' | 'practice';
  row: Row;
  storyId?: number;
  /** The step it came about: a tier 4 or 5 item that has waited `STALE` steps is dropped, not told stale. */
  born: number;
  /** Further keys the item tells (a room's note covers its turn, its chemistry and its warning). */
  covers?: string[];
  /** What its headline reads. */
  head?: StoryFact;
  /** A headline already worded (trouble has no story to read one from). */
  headText?: string;
  /** A room whose row says a man feeds it. */
  link?: NonNullable<OpeningFact['link']>;
  result?: true;
  /**
   * A result or a closing that files a letter alone: it owes something (a Negotiate row) or has waited `RESULT_WAIT`
   * steps. Without it, either rides in the next letter filed for another reason.
   */
  forces?: true;
  /** Which row of a meeting's result it is, for what to cut first. */
  part?: 'man' | 'told' | 'next' | 'talks';
  closing?: true;
  /** The depth-chart call: its note key rides on the letter, and only when this row is kept. */
  call?: true;
  /** Told only in the quiet week's letter, never riding in a busier one (the last game's standout). */
  quietOnly?: true;
}

/**
 * The quiet week (0.5.2): in season, when this many steps have passed since his last letter with nothing that files
 * one, his staff's practice notes file one of their own (no buttons). Two weeks without a letter, then this one.
 */
export const QUIET_AFTER = 3;
/** A young player coming along: at most this age. */
export const COMING = { age: 24 };
/** Steps between two notes about our rookie starters. */
export const ROOKIE_GAP = 6;
/** Practice notes on or off: tests about the letter's other rules turn them off (`STORIES.on` does the same). */
export const PRACTICE = { on: true };

/** Rows a letter may carry: what needs your answer always fits, and the rest is cut from the lowest tier up. */
export const MAX_ROWS = 6;
/**
 * The head coach writes at most every other step (`LETTER_GAP`, kept with the talks' basics so the benching chain reads
 * it without importing the letters): after a letter, the next step files none and what it gathered waits (items keep
 * their `born`). A suggestion to your club waits a step longer (`meetings/index.ts`), so it is carried.
 */
export { LETTER_GAP };
/**
 * Steps before a promise or a commitment comes due that its warning may be told (at `due` it is already judged). Two, so
 * a step the coach does not write (`LETTER_GAP`) cannot swallow it; it is told once either way.
 */
export const DUE_WINDOW = 2;
/** Steps a tier 4 or 5 item may wait before it is dropped. */
export const STALE = 3;
/** Steps a meeting's result or a story's closing waits for a letter filed for another reason before it files one itself. */
export const RESULT_WAIT = 2;
/** Waited long enough to file a letter alone (a result or a closing that rides until then). */
const waited = (clock: number, born: number) => clock - born >= RESULT_WAIT;
/** What files a letter: tiers one to three, except a result or a closing still riding (`forces` unset). */
const files = (i: WeekItem) => i.tier <= 3 && (!(i.result || i.closing) || !!i.forces);
/** Men a meeting's result names, besides its room row. */
export const RESULT_MEN = 2;
/** Steps a room's losing waits before it comes to you again (`playerTalks.ts` answers a man sooner as you did). */
export { LOSING_GAP } from './playerTalks';

/** In the order he writes them: what needs you, then what does not. */
const SECTIONS: { section: WeekItem['section']; title: string }[] = [
  { section: 'asks', title: 'Who came to see me' },
  { section: 'waiting', title: 'Still waiting on you' },
  { section: 'want', title: 'What I want to do' },
  { section: 'plan', title: 'This week' },
  { section: 'since', title: 'Since last week' },
  { section: 'rooms', title: 'The rooms' },
  { section: 'staff', title: 'From the staff room' },
  { section: 'practice', title: 'From practice' },
];
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
/** What players who are waiting asked about, as one thing and as several. */
const WAITING_ON: Record<TalkCause, [string, string]> = {
  deal: ['his contract', 'their contracts'],
  snaps: ['his snaps', 'their snaps'],
  losing: ['the losing', 'the losing'],
  feud: ['the feud', 'the feud'],
  benched: ['his job', 'their jobs'],
  form: ['where he stands', 'where they stand'],
};
/** The one sentence over the players still waiting: who or how many, and about what when it is one thing. */
function waitingLead(league: League, rows: Row[]): string {
  const men = rows.flatMap((r) => (r.playerId === undefined ? [] : [league.players[r.playerId]])).filter(Boolean);
  const causes = [...new Set(men.map((p) => p.morale?.talk?.ask?.cause).filter((c): c is TalkCause => !!c))];
  if (men.length === 1 && causes.length === 1)
    return `${men[0].lastName} is still waiting on you about ${WAITING_ON[causes[0]][0]}.`;
  const count = COUNT[men.length] ?? String(men.length);
  return causes.length === 1
    ? `${count} players are still waiting on you about ${WAITING_ON[causes[0]][1]}.`
    : `${count} players are still waiting on an answer from you.`;
}
/** A row with something to press. */
const asksYou = (r: Row) => !!(r.talk || r.bench || r.meeting || r.negotiate || r.restore || r.conduct);

/** What goes first when a letter is over `MAX_ROWS`: the notes, then the rest of tier 3, closings, then a result's rows from its men inward. */
function dropOrder(i: WeekItem): number {
  if (i.tier === 1) return 0;
  if (i.part) return { man: 20, talks: 15, told: 12, next: 11 }[i.part];
  return i.tier === 5 ? 50 : i.tier === 4 ? 40 : i.tier === 3 ? 30 : 25;
}

/** The week's items as the letter holds them: stale notes gone, then cut from the lowest tier up to `MAX_ROWS` rows. */
export function fitItems(items: WeekItem[], clock: number): WeekItem[] {
  const live = items.filter((i) => i.tier <= 3 || clock - i.born < STALE);
  const cut = new Set<WeekItem>();
  // What is owed (a result's Negotiate row) is never cut, whatever else is.
  const order = live
    .filter((i) => i.tier > 1 && i.part !== 'talks')
    .sort((a, b) => dropOrder(b) - dropOrder(a) || b.born - a.born);
  for (const i of order) {
    if (live.length - cut.size <= MAX_ROWS) break;
    cut.add(i);
  }
  const kept = live.filter((i) => !cut.has(i));
  // A result is told, and so covered, only when its room's row or a man's row made the letter; the rest of it waits.
  const toldResults = new Set(
    kept.filter((i) => i.result && (i.part === 'man' || i.part === 'told')).map((i) => i.covers![0]),
  );
  return kept.map((i) =>
    i.result && !toldResults.has(i.covers![0])
      ? { ...i, key: i.key === i.covers![0] ? `${i.key}:part` : i.key, covers: [] }
      : i,
  );
}

const stepNow = (league: League) => league.moraleAt ?? moraleClock(league);
const nameOf = (p: Player) => `${p.firstName} ${p.lastName}`;
const lastBeat = (s: Story) => s.beats[s.beats.length - 1];
const isUnit = (u: Story['unit']): u is CoachRoom => !!u && u !== 'team' && u !== 'ST';
const nounOf = (s: Story) => (s.unit && s.unit !== 'ST' ? SCOPE_NOUN[s.unit] : undefined);

/** He (or the group letter of his step) was already asked about in a letter on file. */
const askTold = (told: Set<string>, season: number, at: number, id: number) =>
  told.has(`talk:${season}:${at}:${id}`) || told.has(`talk:${season}:${at}`);

/** A man has history with us when his letter has something to call back to. */
const hasHistory = (m: ManSheet) => m.asks !== 'first' || !!m.lastAnswer || m.kept || m.broken || m.dispute;

interface Gathered {
  items: WeekItem[];
  /** Stories the letter tells by another row (a room that recovered, in its meeting's result): told once it is filed. */
  quiet: Story[];
  coachNote?: Pick<InboxMessage, 'coachNoteKey' | 'coachNote'>;
}

/** The week's candidate items, ranked and fitted to the budget; the words are chosen around `said`, which grows. */
function gather(league: League, told: Set<string>, said: string[], have: Set<string>): Gathered {
  // What this letter says from here on is its own: two rows of it are never one sentence with a name swapped.
  markLetter(said);
  const user = league.userTeamId;
  const clock = stepNow(league);
  const ctx = moraleContext(league);
  const sheet = (p: Player | undefined) => (p ? manSheet(league, p, ctx) : null);
  const items: WeekItem[] = [];
  const quiet: Story[] = [];
  const remember = (text?: string) => {
    if (text) said.push(...sentencesOf(text));
  };

  // ───── tier 1: asks, and an ask still waiting ─────
  // A deal ask is told in his contract thread (`threadStep.ts`), never as a row here.
  const askers = Object.values(league.players)
    .filter((p) => p.teamId === user && p.morale?.talk?.ask && p.morale.talk.ask.cause !== 'deal')
    .sort((a, b) => a.morale!.talk!.ask!.at - b.morale!.talk!.ask!.at || a.id - b.id);
  // The losing's asks are told again when no letter in the inbox holds their row (it was archived or deleted): the GM
  // always has somewhere to answer. A letter on file for this step holds one, so nothing is quoted twice in a step.
  const stranded = newestLosingLetter(league) === undefined;
  const fresh = (p: Player) =>
    (stranded && p.morale!.talk!.ask!.cause === 'losing') ||
    !askTold(told, league.season, p.morale!.talk!.ask!.at, p.id);
  const causeOfAsk = (p: Player) => p.morale!.talk!.ask!.cause;
  const askKey = (p: Player) => `talk:${league.season}:${p.morale!.talk!.ask!.at}:${p.id}`;
  // The losing is the club's: one row for the man asking with the most standing, the others named in a sentence, one answer.
  const heaviest = (men: Player[]) =>
    [...men].sort((a, b) => weightOf(league, b, ctx) - weightOf(league, a, ctx) || a.id - b.id)[0];
  const losers = askers.filter((p) => causeOfAsk(p) === 'losing');
  const freshLosers = losers.filter(fresh);
  const spokesman = freshLosers.length ? heaviest(freshLosers) : undefined;
  const waitingLoser = !spokesman && losers.length ? heaviest(losers) : undefined;
  const quoted = (p: Player) => causeOfAsk(p) !== 'losing' || p.id === spokesman?.id;
  for (const at of [...new Set(askers.map((p) => p.morale!.talk!.ask!.at))]) {
    const ids = new Set(askers.filter((p) => p.morale!.talk!.ask!.at === at && fresh(p) && quoted(p)).map((p) => p.id));
    if (!ids.size) continue;
    for (const row of talkRows(league, at, said)) {
      if (row.playerId === undefined || !ids.has(row.playerId)) continue;
      const p = league.players[row.playerId];
      const cause = p.morale!.talk!.ask!.cause;
      const man = sheet(p);
      const key = askKey(p);
      const out: Row = { ...row };
      // A benched ask is his job question's: the coach's line before it reads the question, not his history.
      const bench = row.bench ? benchFact(league, p, ctx) : null;
      if (bench) {
        const wording = aroundShape(league, said);
        out.before = say(BENCH_BEFORE, bench, { key, slot: 'before', ...wording }) || undefined;
        // The line is optional: said already this year, it is left out rather than said again.
        if (out.before && wording.skip(out.before)) out.before = undefined;
        if (!out.before) delete out.before;
        remember(out.before);
      } else if (man && hasHistory(man)) {
        out.before = say(BEFORE, { man, cause }, { key, slot: 'before', ...aroundShape(league, said) });
        remember(out.before);
      }
      remember(out.note);
      // The others who asked, named: they said the same, and one answer goes to them all.
      const speaks = p.id === spokesman?.id;
      const others = speaks ? freshLosers.filter((m) => m.id !== p.id) : [];
      if (speaks) {
        out.talkRoom = { unit: 'team', clock: at };
        if (others.length) {
          const same = say(
            SAME,
            { names: others.map((m) => m.lastName) },
            { key, slot: 'same', ...aroundShape(league, said) },
          );
          remember(same);
          out.note = `${out.note ?? ''} ${same}`.trim();
        }
      }
      const story = cause === 'benched' ? benchStory(league, p) : openStory(league, talkStoryOn(league, p, cause));
      const mate = story?.other === undefined ? undefined : league.players[story.other]?.lastName;
      items.push({
        tier: 1,
        key,
        section: 'asks',
        row: out,
        born: at,
        ...(others.length ? { covers: others.map(askKey) } : {}),
        ...(story ? { storyId: story.id } : {}),
        head: {
          kind: cause === 'losing' ? 'losing' : (story?.kind ?? cause),
          // The other man of a job question is asking about the job, not whether he is benched.
          beat: bench?.role === 'other' ? 'swapped' : 'asked',
          ...(man ? { man } : {}),
          ...(mate ? { mate } : {}),
        },
      });
    }
  }
  for (const p of askers) {
    const ask = p.morale!.talk!.ask!;
    // A benched ask waits as long as his question is open, in a note a week (below), never as a row that files a letter.
    if (fresh(p) || ask.at >= clock || ask.cause === 'benched') continue;
    // A room's losing waits as one row, its heaviest man's.
    if (ask.cause === 'losing' && waitingLoser?.id !== p.id) continue;
    const man = sheet(p);
    if (!man) continue;
    const key = `waiting:${clock}:${p.id}`;
    const note = say(
      STILL_WAITING,
      { man, style: headCoachStyle(league) },
      { key, slot: 'waiting', ...aroundShape(league, said) },
    );
    remember(note);
    const story = openStory(league, talkStoryOn(league, p, ask.cause));
    items.push({
      tier: 1,
      key,
      section: 'waiting',
      row: {
        playerId: p.id,
        cells: [nameOf(p), TALK_SUBJECT[ask.cause]],
        note,
        compact: true,
        talk: { playerId: p.id, clock: ask.at },
        ...(ask.cause === 'losing' ? { talkRoom: { unit: 'team', clock: ask.at } } : {}),
      },
      born: ask.at,
      ...(story ? { storyId: story.id } : {}),
      head: { kind: ask.cause === 'losing' ? 'losing' : (story?.kind ?? ask.cause), beat: 'asked', man },
    });
  }

  // ───── tier 1: a starter cleared and not back in his spot ─────
  for (const p of clearedNotStarting(league)) {
    const key = restoreKey(league, p.id, league.teams[user].jobs!.held[p.id].out!);
    const man = sheet(p);
    if (told.has(key) || !man) continue;
    const note = say(
      CLEARED,
      { man, listed: listedWord(league, p) },
      { key, slot: 'cleared', ...aroundShape(league, said) },
    );
    remember(note);
    items.push({
      tier: 1,
      key,
      section: 'want',
      row: { playerId: p.id, cells: [nameOf(p), 'Cleared'], note, restore: { playerId: p.id } },
      born: clock,
      head: { kind: 'benched', beat: 'cleared', man },
    });
  }

  // ───── tier 1: trouble on the team, waiting on your ruling ─────
  // An ask like a man's, with its three answers drawn live from the team's list (`conduct.ts`): it always stays, counts
  // toward the rows a letter holds and waits through the gap between letters. Left too long it is settled as Let it go.
  for (const r of league.teams[user].conduct?.pending ?? []) {
    const p = league.players[r.playerId];
    const key = `conduct:${r.clock}:${r.playerId}`;
    if (!p || p.retired || p.teamId !== user || told.has(key)) continue;
    const fact = conductFact(league, p, r.kind);
    const wording = (slot: string) => ({ key, slot, ...aroundShape(league, said) });
    const lead = say(CONDUCT_LEAD, fact, wording('lead'));
    if (!lead) continue;
    remember(lead);
    const before = say(CONDUCT_BEFORE, fact, wording('before'));
    // The history is optional: said already this year, it is left out rather than said again.
    const keepBefore = before && !wording('before').skip(before) ? before : undefined;
    remember(keepBefore);
    const note = say(CONDUCT_READ, fact, wording('read'));
    remember(note);
    items.push({
      tier: 1,
      key,
      section: 'asks',
      row: {
        playerId: p.id,
        cells: [nameOf(p), 'Team rules'],
        lead,
        ...(keepBefore ? { before: keepBefore } : {}),
        note,
        conduct: { playerId: p.id, clock: r.clock },
      },
      born: r.clock,
      headText: say(CONDUCT_HEAD, fact, { key, slot: 'head' }),
    });
  }

  // A meeting held last step is told in this letter: its rows, once.
  const job = league.gms[league.userGmId]?.appointments.at(-1);
  const arrived = job?.teamId === user ? (job.clock ?? -Infinity) : -Infinity;
  const due = meetingsOf(league.teams[user]).log.filter(
    (r) =>
      r.kind !== 'gm' &&
      Math.floor(r.clock / YEAR) === league.season &&
      r.clock > arrived &&
      clock > r.clock &&
      !told.has(resultId(league.season, r.clock, r.scope)),
  );

  // ───── tier 3: his plan for a meeting he held this step (0.5.2) ─────
  // Told only in the letter of the step he held it: a step with no letter leaves it to the result, never late.
  for (const r of meetingsOf(league.teams[user]).log) {
    const key = planId(league.season, r.clock, r.scope);
    if (r.kind === 'gm' || r.clock !== clock || r.clock <= arrived || told.has(key)) continue;
    const row = planRow(league, r, said);
    remember(row.note);
    const story = openStory(league, { kind: 'room', teamId: user, unit: r.scope });
    items.push({
      tier: 3,
      key,
      section: 'plan',
      row,
      born: clock,
      ...(story ? { storyId: story.id } : {}),
      head: { kind: 'room', beat: 'suggested', noun: SCOPE_NOUN[r.scope] },
    });
  }

  // ───── tier 2: a story closing ─────
  for (const s of league.stories?.closed ?? []) {
    if (!s.told?.coach || !untold(league, s, COACH).length) continue;
    // A room that recovered in the letter that tells its meeting: the result already says where it stands.
    if (s.kind === 'room' && lastBeat(s).kind === 'recovered' && due.some((r) => r.scope === s.unit)) {
      quiet.push(s);
      continue;
    }
    const b = lastBeat(s);
    const p = s.playerId === undefined ? undefined : league.players[s.playerId];
    const man = sheet(p);
    const mate = s.other === undefined ? undefined : league.players[s.other]?.lastName;
    const coach = s.coachId === undefined ? undefined : league.coaches[s.coachId];
    const key = `story:${s.id}:${s.beats.length - 1}`;
    const fact = {
      style: headCoachStyle(league),
      kind: s.kind,
      beat: b.kind,
      ...(man ? { man } : {}),
      ...(mate ? { mate } : {}),
      ...(nounOf(s) ? { noun: nounOf(s) } : {}),
      ...(coach ? { coach: coach.lastName } : {}),
    };
    const note =
      s.kind === 'benched'
        ? say(BENCH_CLOSE, benchCloseFact(league, s), { key, slot: 'closing', ...aroundShape(league, said) })
        : say(CLOSING, fact, { key, slot: 'closing', ...aroundShape(league, said) });
    remember(note);
    items.push({
      tier: 2,
      key,
      section: 'since',
      row: {
        ...(p ? { playerId: p.id } : {}),
        cells: [p ? nameOf(p) : coach ? coachName(coach) : cap(nounOf(s) ?? 'the team'), 'Closed'],
        note,
      },
      storyId: s.id,
      born: b.at,
      closing: true,
      // It needs no answer: it rides in the next letter, and files one alone once it has waited.
      ...(waited(clock, b.at) ? { forces: true as const } : {}),
      head: fact,
    });
  }

  // ───── tier 3: last step's meeting, told a step after it was held ─────
  for (const r of due) {
    const key = resultId(league.season, r.clock, r.scope);
    const rows = resultRows(league, r, said, RESULT_MEN);
    const story = openStory(league, { kind: 'room', teamId: user, unit: r.scope });
    rows.forEach((row, i) =>
      items.push({
        tier: 3,
        key: i === 0 ? key : `${key}:${i}`,
        section: 'since',
        row,
        born: r.clock,
        ...(story ? { storyId: story.id } : {}),
        // Every row carries the result's key: whichever the letter keeps tells it.
        covers: [key],
        ...(rows.some((x) => x.negotiate) || waited(clock, r.clock) ? { forces: true as const } : {}),
        result: true,
        part: row.negotiate ? 'talks' : 'told',
        head: { kind: 'room', beat: 'held', noun: SCOPE_NOUN[r.scope] },
      }),
    );
  }

  // ───── tier 3: a clock at halfway or due ─────
  for (const s of league.stories?.open ?? []) {
    if (s.teamId !== user || s.due === undefined) continue;
    const start = [...s.beats].reverse().find((b) => b.kind === 'promised' || b.kind === 'commitment');
    if (!start || s.due - start.at < 1) continue;
    const half = start.at + Math.ceil((s.due - start.at) / 2);
    const at = clock >= s.due - DUE_WINDOW ? 'due' : clock >= half && s.due - start.at >= 2 ? 'half' : null;
    if (!at) continue;
    // A commitment coming due is told from the club's open commitments (below), held by a story or not: never twice.
    if (at === 'due' && start.kind === 'commitment') continue;
    const key = `clock:${s.id}:${s.due}:${at}`;
    if (told.has(key)) continue;
    const p = s.playerId === undefined ? undefined : league.players[s.playerId];
    const man = sheet(p);
    const noun = nounOf(s);
    const manKind = s.kind !== 'room' && s.kind !== 'staff';
    if (manKind && !man) continue;
    const note = say(
      CLOCK,
      { style: headCoachStyle(league), kind: s.kind, at, ...(man ? { man } : {}), ...(noun ? { noun } : {}) },
      {
        key,
        slot: 'clock',
        ...aroundShape(league, said),
      },
    );
    remember(note);
    items.push({
      tier: 3,
      key,
      section: 'since',
      row: {
        ...(p ? { playerId: p.id } : {}),
        cells: [p ? nameOf(p) : cap(noun ?? 'the team'), 'The clock'],
        note,
        // A deal coming due is the moment to sit down with him.
        ...(s.kind === 'deal' && p ? { negotiate: { playerId: p.id } } : {}),
      },
      born: clock,
      head: { kind: s.kind, beat: start.kind, ...(man ? { man } : {}), ...(noun ? { noun } : {}) },
    });
  }

  // ───── tier 3: a commitment coming due, every one of them ─────
  for (const r of dueRows(league, told, said, DUE_WINDOW)) {
    const c = meetingsOf(league.teams[user]).open.find((x) => r.key === `due:${x.opened}:${x.scope}:${x.backing}`);
    const man = sheet(r.playerId === undefined ? undefined : league.players[r.playerId]);
    const deal = c?.backing === 'talks' && r.negotiate !== undefined && !!man;
    const noun = c ? SCOPE_NOUN[c.scope] : undefined;
    // Like a story's clock, it tells no story's beats: the room's turn or the man's deal is told in its own row.
    items.push({
      tier: 3,
      key: r.key,
      section: 'since',
      row: {
        ...(r.playerId !== undefined ? { playerId: r.playerId } : {}),
        cells: [r.label, 'The clock'],
        note: r.note,
        ...(r.negotiate !== undefined ? { negotiate: { playerId: r.negotiate } } : {}),
      },
      born: clock,
      head: deal ? { kind: 'deal', beat: 'commitment', man: man! } : { kind: 'room', beat: 'commitment', noun },
    });
  }

  // ───── tier 4: a job question, a week on ─────
  // Notes that ride along and never file a letter: how he took your answer, and a question still waiting on you.
  const jobs = league.teams[user].jobs;
  for (const q of jobs?.questions ?? []) {
    const holder = league.players[q.holder];
    if (!holder) continue;
    const story = benchStory(league, holder);
    // The holder asking again this step is his own row's: the note is for the weeks he has waited without one.
    const asksNow = items.some((i) => i.tier === 1 && i.row.bench?.playerId === q.holder);
    if (q.answered && clock > q.answered.at) {
      const p = league.players[q.answered.by];
      const key = `took:${league.season}:${q.answered.at}:${q.answered.by}`;
      const man = sheet(p);
      if (!told.has(key) && man) {
        const note = say(
          BENCH_TOOK,
          { man, reply: q.answered.reply, down: readsDown(man) },
          { key, slot: 'took', ...aroundShape(league, said) },
        );
        remember(note);
        items.push({
          tier: 4,
          key,
          section: 'since',
          row: { playerId: p.id, cells: [nameOf(p), 'How he took it'], note },
          born: q.answered.at,
          ...(story ? { storyId: story.id } : {}),
        });
      }
    } else if (!q.answered && q.since < clock && !asksNow) {
      const fact = benchFact(league, holder, ctx);
      if (!fact) continue;
      const key = `still:${league.season}:${clock}:${q.holder}`;
      const note = say(BENCH_STILL, fact, { key, slot: 'still', ...aroundShape(league, said) });
      remember(note);
      items.push({
        tier: 4,
        key,
        section: 'asks',
        row: {
          playerId: holder.id,
          cells: [nameOf(holder), TALK_SUBJECT.benched],
          note,
          bench: { playerId: holder.id, clock: holder.morale?.talk?.ask?.at ?? q.since },
        },
        born: clock,
        ...(story ? { storyId: story.id } : {}),
      });
    }
  }

  // ───── tier 4: what the head coach settled for you, and what the league ruled ─────
  // Notes that ride along: he answers by his own discipline when you let him, and the league's fines and suspensions
  // reach you in its own letter and again here in a sentence. They never file a letter alone.
  for (const p of teamPlayers(league, user))
    for (const [idx, e] of (p.discipline?.entries ?? []).entries()) {
      const isRuling = e.outcome === 'leagueFine' || e.outcome === 'suspended';
      if (e.season !== league.season || e.teamId !== user || !(e.byCoach || isRuling)) continue;
      const born = e.season * YEAR + e.week;
      const key = `conductnote:${e.season}:${e.week}:${p.id}:${idx}`;
      if (told.has(key) || clock - born >= STALE || clock < born) continue;
      const earlier = (p.discipline?.entries ?? []).filter(
        (x) => x !== e && x.season === e.season && x.week < e.week && x.kind === e.kind,
      ).length;
      const fact: NoteFact = {
        kind: e.kind,
        last: p.lastName,
        times: earlier,
        ...(isRuling
          ? { ruling: e.outcome as 'leagueFine' | 'suspended', ...(e.games ? { games: e.games } : {}) }
          : { answer: e.outcome as 'fine' | 'sat' | 'letGo' }),
      };
      const note = say(isRuling ? CONDUCT_RULED : CONDUCT_DONE, fact, {
        key,
        slot: 'note',
        ...aroundShape(league, said),
      });
      if (!note) continue;
      remember(note);
      items.push({
        tier: 4,
        key,
        section: 'since',
        row: { playerId: p.id, cells: [nameOf(p), isRuling ? 'The league' : 'Team rules'], note },
        born,
      });
    }

  // ───── tier 4 and 5: the rooms and the staff room ─────
  const inSeason = league.phase === 'regular' || league.phase === 'playoffs';
  const staff = inSeason
    ? staffRows(league, told, { leaveRooms: reportTellsRooms(league, have) })
    : { rooms: [], roomMeta: [], staff: [], staffKeys: [], covered: [] as string[], coachNote: undefined };
  const sender = headCoach(league);
  const roomItems: WeekItem[] = staff.rooms.map((row, i) => {
    const { unit, keys } = staff.roomMeta[i];
    const story = openStory(league, { kind: 'room', teamId: user, unit });
    const turned = story && [...story.beats].reverse().find((b) => b.kind === 'turned');
    return {
      tier: 4,
      key: keys[0] ?? `room:${unit}:${clock}`,
      section: 'rooms',
      row,
      covers: keys,
      born: turned?.at ?? clock,
      ...(story ? { storyId: story.id } : {}),
      head: { kind: 'room', beat: 'turned', noun: SCOPE_NOUN[unit] },
    };
  });
  // A room a man's story feeds: his share of it, and what it is about, in the room's own row.
  const memory = lastTold(told, user);
  for (const s of league.stories?.open ?? []) {
    if (s.teamId !== user || s.kind !== 'room' || !isUnit(s.unit) || !tellable(league, s, clock)) continue;
    const turn = [...s.beats].reverse().find((b) => b.kind === 'turned');
    if (!turn || (turn.how !== 'Down' && turn.how !== 'Split')) continue;
    if (!untold(league, s, COACH).some((b) => b.kind === 'turned')) continue;
    // A room is told about once in `NOTE_GAP` steps, its link too: one told inside the gap waits its turn.
    const last = [
      memory.units.get(s.unit)?.clock,
      memory.chem.get(s.unit as ChemRoom)?.clock,
      memory.belief.get(s.unit)?.clock,
    ];
    if (last.some((c) => c !== undefined && clock - c < NOTE_GAP)) continue;
    const feeder = (league.stories?.open ?? []).find((m) => m.feeds?.includes(s.id) && m.playerId !== undefined);
    const p = feeder && league.players[feeder.playerId!];
    const man = sheet(p);
    const share = p && shareWord(league, p, ctx);
    if (!feeder || !man || !share) continue;
    const noun = SCOPE_NOUN[s.unit];
    const note = say(
      LINK,
      { style: headCoachStyle(league), man, share, kind: feeder.kind, noun, word: turn.how },
      { key: `room:${s.unit}:${turn.at}`, slot: 'link', ...aroundShape(league, said) },
    );
    remember(note);
    const own = roomItems.find((i) => i.storyId === s.id);
    if (own) {
      own.row = { ...own.row, note: `${note} ${own.row.note ?? ''}`.trim() };
      own.link = { noun, man: man.last, word: turn.how };
      continue;
    }
    const pc = teamCoaches(league, user).find((c) => c.role === 'positionCoach' && c.room === s.unit);
    roomItems.push({
      tier: 4,
      key: `room:${s.unit}:${turn.at}`,
      section: 'rooms',
      row: {
        cells: [ROOM_LABEL[s.unit], pc ? `${coachName(pc)}, ${coachTitle(pc)}` : sender.from],
        note,
        ...(pc ? { coachId: pc.id } : {}),
      },
      storyId: s.id,
      born: turn.at,
      head: { kind: 'room', beat: 'turned', noun },
      link: { noun, man: man.last, word: turn.how },
    });
  }
  items.push(...roomItems);

  // ───── tier 5: a teammate everyone likes (0.5.2): SNN prints none, so the coach tells yours, once a league year ─────
  for (const id of inSeason ? teammateWeek(league, clock, user) : []) {
    const p = league.players[id];
    const key = `mate:${league.season}:${id}`;
    const man = sheet(p);
    if (!p || p.teamId !== user || told.has(key) || !man) continue;
    const unit = unitOf(p.position);
    const note = say(
      TEAMMATE_NOTE,
      {
        man,
        style: headCoachStyle(league),
        noun: unit === 'ST' ? 'the team' : SCOPE_NOUN[unit],
        rookie: p.experience === 0,
        veteran: p.experience >= 5,
      },
      { key, slot: 'mate', ...aroundShape(league, said) },
    );
    remember(note);
    items.push({
      tier: 5,
      key,
      section: 'rooms',
      row: { playerId: id, cells: [nameOf(p), 'Teammate'], note },
      born: clock,
    });
  }
  const callKey = staff.coachNote?.coachNoteKey;
  let callSeen = false;
  staff.staff.forEach((row, i) => {
    const keys = staff.staffKeys[i] ?? [];
    const isCall = keys.length === 0 && !callSeen && !!callKey;
    if (isCall) callSeen = true;
    // A depth-chart call puts a decision in front of you, so it files a letter alone; habit work is a note (tier 5).
    items.push({
      tier: isCall ? 3 : 5,
      key: isCall ? `call:${callKey}` : (keys[0] ?? `staff:${clock}:${i}`),
      section: 'staff',
      row,
      covers: keys,
      born: clock,
      ...(isCall ? { call: true as const } : {}),
    });
  });

  // ───── tier 5: who holds each job, as camp ends ─────
  const jobsKey = `jobs:${league.season}`;
  if (cutdownDone(league) && !told.has(jobsKey)) {
    const fact = jobsFact(league);
    const note = say(JOBS_ROW, fact, { key: jobsKey, slot: 'jobs', ...aroundShape(league, said) });
    remember(note);
    items.push({
      tier: 5,
      key: jobsKey,
      section: 'staff',
      row: { cells: ['The lineup', 'Who holds each job'], note },
      born: clock,
    });
  }

  // ───── tier 5: from practice (0.5.2): who is coming along, who is learning a spot, the last game, the bye ─────
  if (inSeason) items.push(...practiceItems(league, told, said, clock));

  // ───── tier 5: the coverage has been on one of our units ─────
  const coverage = coverageItem(league, told, said, ctx, clock);
  if (coverage) {
    remember(coverage.row.note);
    items.push(coverage);
  }

  const kept = fitItems(items, clock);
  const call = kept.some((i) => i.call);
  return { items: kept, quiet, ...(call && staff.coachNote ? { coachNote: staff.coachNote } : {}) };
}

/**
 * The staff's notes from practice (0.5.2), notes that ride in any letter and file the quiet week's: a young player of
 * ours coming along this year (growth released so far, `Player.dev`, read as words by our own staff), a player learning
 * a new position by how far along he is (`familiarity`, as the roster shows it), the last game's standout of ours
 * (`playerOfTheGame`), and the bye. Each once: a player coming along once a league year, a learner once a stage.
 */
function practiceItems(league: League, told: Set<string>, said: string[], clock: number): WeekItem[] {
  if (!PRACTICE.on) return [];
  const user = league.userTeamId;
  // Only while we have games to play, and after the first: nothing from practice for a team whose year is over.
  const played = league.games.some(
    (g) => g.season === league.season && g.result && (g.homeId === user || g.awayId === user),
  );
  if (!played || momentSheet(league).seasonOver) return [];
  const style = headCoachStyle(league);
  const out: WeekItem[] = [];
  const ctx = moraleContext(league);
  const named = new Set<number>();
  const note = <F extends PracticeFact>(
    bank: readonly Line<F>[],
    fact: F,
    key: string,
    cells: string[],
    head: string,
    playerId?: number,
  ) => {
    // A player is named once in a report.
    if (playerId !== undefined && named.has(playerId)) return;
    const text = say(bank, { style, ...fact }, { key, slot: 'practice', ...aroundShape(league, said) });
    if (!text) return;
    said.push(text);
    if (playerId !== undefined) named.add(playerId);
    out.push({
      tier: 5,
      key,
      section: 'practice',
      row: { ...(playerId !== undefined ? { playerId } : {}), cells, note: text },
      born: clock,
      headText: head,
    });
  };
  const mine = teamPlayers(league, user).filter((p) => !p.retired && !p.squad);
  // Coming along: a young player our staff sees has taken a step since a year ago (`growthSince`, the words his
  // last-season line uses), the bigger step first. Once a league year.
  const step = (p: Player) => growthSince(p, league.season - 1);
  const along = mine
    .filter(
      (p) =>
        p.age <= COMING.age &&
        (step(p) === 'taken a real step' || step(p) === 'come on a little') &&
        !told.has(`along:${league.season}:${p.id}`),
    )
    .sort(
      (a, b) => Number(step(b) === 'taken a real step') - Number(step(a) === 'taken a real step') || a.id - b.id,
    )[0];
  const man = along && manSheet(league, along, ctx);
  if (along && man)
    note(
      ALONG,
      { man, big: step(along) === 'taken a real step' },
      `along:${league.season}:${along.id}`,
      [nameOf(along), 'Coming along'],
      PRACTICE_HEAD.along(along.lastName),
      along.id,
    );
  // Rookies of ours who hold a starting job (`holdsJob`), named together, each once a league year and a note at most
  // every `ROOKIE_GAP` steps.
  const team = league.teams[user];
  const lastRookies = Math.max(
    -Infinity,
    ...[...told].flatMap((k) => {
      const m = k.match(/^rookies:(\d+):(\d+)$/);
      return m && Number(m[1]) === league.season ? [Number(m[2])] : [];
    }),
  );
  const rookies = mine
    .filter(
      (p) =>
        p.experience === 0 && holdsJob(team, p.id) && !named.has(p.id) && !told.has(`rookie:${league.season}:${p.id}`),
    )
    .sort((a, b) => a.id - b.id)
    .slice(0, 3);
  if (rookies.length && clock - lastRookies >= ROOKIE_GAP) {
    const names =
      rookies.length === 1
        ? nameOf(rookies[0])
        : `${rookies
            .slice(0, -1)
            .map((p) => p.lastName)
            .join(', ')} and ${rookies.at(-1)!.lastName}`;
    const before = out.length;
    note(
      ROOKIE_ROLE,
      { names, many: rookies.length > 1 },
      `rookies:${league.season}:${clock}`,
      [names, 'Rookie'],
      PRACTICE_HEAD.rookie(rookies.length === 1 ? rookies[0].lastName : 'Our rookies'),
      rookies.length === 1 ? rookies[0].id : undefined,
    );
    if (out.length > before) {
      out.at(-1)!.covers = rookies.map((p) => `rookie:${league.season}:${p.id}`);
      for (const p of rookies) named.add(p.id);
    }
  }
  // Learning a new position: once a stage.
  for (const p of mine) {
    const l = activeLearning(p);
    const f = familiarity(p);
    if (!l || !f || f === 'Awkward' || f === 'Unconvincing') continue;
    const key = `learn:${league.season}:${p.id}:${f}`;
    const m = manSheet(league, p, ctx);
    if (told.has(key) || !m) continue;
    note(
      LEARNING,
      { man: m, learning: { pos: POSITION_NAMES[l.to].toLowerCase(), ready: f === 'Ready' } },
      key,
      [nameOf(p), 'Learning'],
      PRACTICE_HEAD.learning(p.lastName, POSITION_NAMES[l.to].toLowerCase()),
      p.id,
    );
    break;
  }
  // The last game's standout of ours.
  const last = league.games
    .filter((g) => g.season === league.season && g.result && (g.homeId === user || g.awayId === user))
    .sort((a, b) => b.week - a.week)[0];
  const best = last && playerOfTheGame(league, last);
  const star = best !== null && best !== undefined ? league.players[best] : undefined;
  const starKey = last && `star:${league.season}:${last.id}`;
  const sm = star && star.teamId === user && manSheet(league, star, ctx);
  if (last && star && sm && !told.has(starKey!)) {
    const opp = league.teams[last.homeId === user ? last.awayId : last.homeId];
    note(
      STANDOUT,
      { man: sm, opp: `the ${opp.name}` },
      starKey!,
      [nameOf(star), 'Last game'],
      PRACTICE_HEAD.star(star.lastName),
      star.id,
    );
    // The recap already told the game: the standout is only the quiet week's.
    if (out.at(-1)?.key === starKey) out.at(-1)!.quietOnly = true;
  }
  // The bye.
  const byeKey = `bye:${league.season}`;
  if (momentSheet(league).week === 'bye' && !told.has(byeKey))
    note(BYE, {}, byeKey, ['The team', 'The bye'], PRACTICE_HEAD.bye());
  return out;
}

/**
 * The coverage note (spec 2 §3): when one of SNN's last two editions ran a Column calling one of our units a problem,
 * the head coach says the unit's senior man has seen it, and how he has taken it. The man is the one the Column named,
 * else the job-holder of that unit with the most standing. Once a man a season, one a letter, nothing to answer. This
 * is mail reading mail (what the edition printed): nothing in the sim moves.
 */
function coverageItem(
  league: League,
  told: Set<string>,
  said: string[],
  ctx: ReturnType<typeof moraleContext>,
  clock: number,
): WeekItem | null {
  const user = league.userTeamId;
  const recent = (league.inbox ?? [])
    .filter((m) => m.edition && m.season === league.season && m.phase === 'regular')
    .slice(-2)
    .reverse();
  for (const m of recent)
    for (const s of m.edition!.tiles) {
      const unit = s.kind === 'column' && s.clubId === user ? /^column:\d+:unit:\d+:(.+):1-$/.exec(s.key)?.[1] : null;
      if (!unit) continue;
      const named = s.cast.map((id) => league.players[id]).find((p) => p?.teamId === user);
      // The unit's men, its starters first where the jobs are on file (before cut-down day they are not).
      const held = league.teams[user].jobs?.held ?? {};
      const group = teamPlayers(league, user).filter((x) => formUnit(x.position) === unit);
      const starters = group.filter((x) => held[x.id]);
      const p =
        named ??
        (starters.length ? starters : group).sort(
          (a, b) => weightOf(league, b, ctx) - weightOf(league, a, ctx) || a.id - b.id,
        )[0];
      const sheet = p ? manSheet(league, p, ctx) : null;
      const key = p ? `coverage:${league.season}:${p.id}` : '';
      if (!p || !sheet || told.has(key)) continue;
      const note = say(
        COVERAGE,
        {
          last: p.lastName,
          noun: unitNoun(unit as FormUnit),
          calm: sheet.calm,
          loud: sheet.loud,
          captain: sheet.captain,
        },
        { key, slot: 'coverage', ...aroundShape(league, said) },
      );
      if (!note) continue;
      return {
        tier: 5,
        key,
        section: 'since',
        row: { playerId: p.id, cells: [nameOf(p), 'In the papers'], note },
        born: clock,
      };
    }
  return null;
}

/** Within this many points on our scouts' read the next man is close to the last starter (words only on the page). */
const CLOSE_CALL = 0.5;

/** Who starts at camp's end by room, and the one spot where our scouts read the next man closest to the last starter. */
export function jobsFact(league: League): JobsFact {
  const team = league.teams[league.userTeamId];
  const parts: string[] = [];
  let close: JobsFact['close'];
  let gap = Infinity;
  for (const pos of POSITIONS) {
    const chart = team.depthChart[pos]
      .map((id) => league.players[id])
      .filter((p): p is Player => !!p && p.teamId === team.id);
    const starting = chart.slice(0, STARTERS[pos]);
    if (!starting.length) continue;
    parts.push(`${POSITION_NAMES[pos]}: ${starting.map((p) => p.lastName).join(', ')}.`);
    const last = starting.at(-1)!;
    const next = chart[STARTERS[pos]];
    if (!next || starting.length < STARTERS[pos]) continue;
    const lastRead = perceive(league, team.id, last).ovr;
    const nextRead = perceive(league, team.id, next).ovr;
    const diff = Math.abs(lastRead - nextRead);
    if (diff <= CLOSE_CALL && diff < gap) {
      gap = diff;
      // `ahead`: the scouts read the second man above the starter, which the line must not call "behind" him.
      close = {
        pos: POSITION_NAMES[pos].toLowerCase(),
        first: last.lastName,
        second: next.lastName,
        ahead: nextRead > lastRead,
      };
    }
  }
  return { lineup: parts.join(' '), ...(close ? { close } : {}) };
}

/** The week's items, in the order the letter reads them: ranked, budgeted, words chosen around what he said this year. */
export function weekItems(league: League, told: Set<string>, said: string[]): WeekItem[] {
  return gather(league, told, said, new Set()).items;
}

const AGAIN = ['again', 'still', 'once more', 'one more time'];

const MORE = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
/** A headline after "and": a common word at its start goes lower case, a name keeps its capital. */
export const lowerLead = (h: string): string =>
  /^(A|An|The|My|Our|We)\b/.test(h) ? h.charAt(0).toLowerCase() + h.slice(1) : h;
/** The longest subject that names two things. */
const SUBJECT_MAX = 60;
/**
 * The subject: two things are both named ("Holmes broke curfew, and a word with the D-line"); more is the top item's
 * headline and how many more ("Rhodes's deal, and two more"). Never one already used this year.
 */
export function subjectFor(league: League, heads: string[]): string {
  const used = new Set(
    (league.inbox ?? []).filter((m) => m.id.startsWith('coach:') && m.season === league.season).map((m) => m.subject),
  );
  const unique = [...new Set(heads)];
  if (!unique.length) unique.push('This week');
  // Two heads about one thing ("A word with the secondary" and "The secondary") are not two things: the first alone.
  const same = (a: string, b: string) => lowerLead(a).toLowerCase().includes(lowerLead(b).toLowerCase());
  if (unique.length === 2 && (same(unique[0], unique[1]) || same(unique[1], unique[0]))) unique.pop();
  const more = unique.length - 1;
  // A second head that is only a group's name ("The linebackers") reads as a note on it, not as a second thing.
  const groups = new Set(Object.values(SCOPE_NOUN).map((n) => n.toLowerCase()));
  const bare = more === 1 && groups.has(unique[1].toLowerCase());
  const both =
    more !== 1
      ? ''
      : bare
        ? `${unique[0]}, plus a note on ${lowerLead(unique[1])}`
        : `${unique[0]}, and ${lowerLead(unique[1])}`;
  const cands = [
    ...(both && both.length <= SUBJECT_MAX ? [both] : []),
    ...(more > 0 ? [`${unique[0]}, and ${MORE[more] ?? more} more`] : []),
    ...unique,
    ...unique.slice(1).map((h, n) => `${h}, and ${MORE[n + 1] ?? n + 1} more`),
  ];
  // Never "and one more": one more thing is named, or the subject is the top one alone.
  const free = cands.find((c) => !used.has(c) && !c.endsWith(', and one more'));
  if (free) return free;
  for (const w of AGAIN) if (!used.has(`${unique[0]}: ${w}`)) return `${unique[0]}: ${w}`;
  return unique[0];
}

/** The head coach's sheet, or a plain one when the chair is empty (no line reads it, but the fact asks for one). */
function coachFact(league: League): CoachSheet {
  const c = teamCoaches(league, league.userTeamId).find((x) => x.role === 'headCoach');
  return c
    ? coachSheet(league, c)
    : { name: 'Coaching staff', style: styleOf(10.5), motto: '', isNew: false, word: 'steady' };
}

/**
 * At most one letter every other step: filed once (a rebuild after your answer files nothing and changes nothing), none
 * in a quiet step or the step after a letter.
 */
export function coachWeekMail(league: League, have: Set<string>): Draft[] {
  if (!employed(league)) return [];
  const clock = stepNow(league);
  const id = coachWeekId(league.season, clock);
  // First, before building anything: rows are never worded again against their own filed sentences.
  if (have.has(id)) return [];
  const told = toldKeys(league);
  if (told.has(id)) return [];
  const sender = headCoach(league);
  const said = seasonSaid(league, sender.from, 'coach:');
  const { items, quiet, coachNote } = gather(league, told, said, have);
  // Notes alone never make a letter: something to answer, a clock, or a result or a closing that cannot wait does, and
  // the rest ride along. A result with nothing owed, or a story closing, waits for the next letter, two steps at most.
  // The quiet week: nothing files a letter, but two weeks have gone by without one and practice has something to tell.
  const quietWeek =
    (league.phase === 'regular' || league.phase === 'playoffs') &&
    !Array.from({ length: QUIET_AFTER - 1 }, (_, k) => coachWeekId(league.season, clock - 1 - k)).some((k) =>
      told.has(k),
    ) &&
    items.some((i) => i.section === 'practice');
  if (!items.some(files) && !quietWeek) return [];
  // A busier letter leaves the quiet week's own notes out.
  if (items.some(files)) items.splice(0, items.length, ...items.filter((i) => !i.quietOnly));
  // Every other step: a letter filed last step holds this one's items (an ask is not ignored, a suggestion not lapsed, before it).
  if (told.has(coachWeekId(league.season, clock - (LETTER_GAP - 1)))) return [];

  const ranked = [...items].sort((a, b) => a.tier - b.tier);
  // A busier letter's subject is about what files it: practice names the subject only of the quiet week's letter.
  const busy = items.some(files);
  const heads = ranked
    .filter((i) => !busy || i.section !== 'practice')
    .flatMap((i, n) =>
      i.head ? [say(HEADLINE, i.head, { key: id, slot: `head:${n}` })] : i.headText ? [i.headText] : [],
    )
    .filter(Boolean);
  const subject = subjectFor(league, heads.length ? heads : ['From the staff room']);
  const top = ranked.find((i) => i.head)?.head;
  const asks = items.filter((i) => (i.section === 'asks' || i.section === 'want') && i.tier === 1).length;
  const link = items.find((i) => i.link)?.link;
  const fact: OpeningFact = {
    style: coachFact(league).style,
    moment: momentSheet(league),
    coach: coachFact(league),
    items: items.length - asks,
    asks,
    ...(link ? { link } : {}),
    ...(top
      ? { top: { kind: top.kind, ...(top.man ? { man: top.man.last } : {}), ...(top.noun ? { noun: top.noun } : {}) } }
      : {}),
    result: items.some((i) => i.result),
    closing: items.some((i) => i.closing),
  };
  // The letter opens on a fact of the week when there is one it has not said this year, and otherwise on its first
  // item: a line that only announces the letter is left out.
  const opener = say(OPENING, fact, { key: id, slot: 'opening', ...aroundShape(league, said) });
  const body = opener && !aroundShape(league, said).skip(opener) ? opener : '';

  const sections: MailSection[] = SECTIONS.flatMap(({ section, title }) => {
    const rows = items.filter((i) => i.section === section).map((i) => i.row);
    if (!rows.length) return [];
    const lead = section === 'waiting' ? waitingLead(league, rows) : undefined;
    return [{ title, rows, layout: 'letter' as const, ...(lead ? { lead } : {}) }];
  });
  // After what needs you, the first part that asks nothing says so.
  const rest = sections.findIndex((sec) => !sec.rows.some(asksYou));
  if (rest > 0 && sections.slice(0, rest).some((sec) => sec.rows.some(asksYou)) && !sections[rest].lead)
    sections[rest].lead = 'The rest needs nothing from you.';
  // Told: each story's beats so far belong to this outlet now, and the letter keeps a `told:` key for each story in it
  // (what the season's replay counts as the stories the coach told, a silent close aside).
  const storyIds = [...new Set(items.flatMap((i) => (i.storyId === undefined ? [] : [i.storyId])))];
  const covered = [
    ...new Set([id, ...items.flatMap((i) => [i.key, ...(i.covers ?? [])]), ...storyIds.map((sid) => `told:${sid}`)]),
  ];
  for (const sid of storyIds) {
    const s = storyById(league, sid);
    if (s) markTold(s, COACH);
  }
  for (const s of quiet) markTold(s, COACH);
  return [
    {
      id,
      season: league.season,
      phase: league.phase,
      // Once the season is over the letter keeps the week it ended on: week 0 sorted it before the final's mail.
      week: league.phase === 'regular' || league.phase === 'playoffs' || league.phase === 'complete' ? league.week : 0,
      ...sender,
      category: 'staff',
      subject,
      body,
      sections,
      covered,
      ...(coachNote ?? {}),
      actions: [{ kind: 'locker' }],
    },
  ];
}

/** The newest coach letter holding the losing's row: its buttons answer every open losing ask, and older rows only say what was said. */
export function newestLosingLetter(league: League): string | undefined {
  const held = (league.inbox ?? []).filter(
    (m) =>
      m.id.startsWith('coach:') &&
      !m.archived &&
      !m.deleted &&
      m.sections?.some((sec) => sec.rows.some((r) => r.talkRoom)),
  );
  return held.at(-1)?.id;
}

/** His row still waits on your ruling: the team's list holds it. */
export const conductOpen = (league: League, s: { playerId: number; clock: number }) =>
  managesTeam(league, league.userTeamId) &&
  league.players[s.playerId]?.teamId === league.userTeamId &&
  !!league.teams[league.userTeamId].conduct?.pending?.some((r) => r.playerId === s.playerId && r.clock === s.clock);

/** The letter still asks while any of its rows waits on your answer: a man's ask, or the meeting request. */
export function coachWeekNeedsYou(league: League, m: InboxMessage): boolean {
  return !!m.sections?.some((sec) =>
    sec.rows.some(
      (r) =>
        (r.talk && !r.talkRoom && talkCard(league, r.talk).state === 'open') ||
        (r.bench && benchCard(league, r.bench).state === 'open') ||
        (r.restore && restoreCard(league, r.restore.playerId).state === 'open') ||
        (r.conduct && conductOpen(league, r.conduct)) ||
        (r.talkRoom && newestLosingLetter(league) === m.id && roomAsks(league, r.talkRoom.unit).length > 0) ||
        (r.meeting && meetingCard(league, r.meeting).state === 'open'),
    ),
  );
}
