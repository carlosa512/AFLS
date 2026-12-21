/**
 * A player's farewell: the retirement letter he writes you and the note for the backups (spec
 * `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md`, Part 1). His voice is his personality as
 * he retired, saved on him (`Player.farewell`) because he is slimmed in the same step and his traits go with it.
 * Mail-side only: nothing in the sim reads any of it.
 */
import { playerHonors } from './awards';
import { coachOfPlayer } from './coaching';
import {
  FAREWELL_LINES,
  FAREWELL_PLAIN,
  type FarewellCase,
  type FarewellCond,
  type FarewellEntry,
  type FarewellSlot,
} from './farewellLines';
import { personalityOf, trueCharacter, type PersonalityName } from './personality';
import { seasonRole } from './scouting';
import { seasonsBeforeRecord } from './stats';
import type { Coach, CoachRole, CoachRoom, League, Player } from './types';
import { around, say, seasonSaid, sentencesOf, type Line } from './voice';

export type { FarewellCase, FarewellSlot } from './farewellLines';

/** Keeps his voice and the league year he retired, before `slimRetired` takes his traits. */
export function saveFarewell(league: League, p: Player, camp = false): void {
  p.farewell = {
    voice: personalityOf(trueCharacter(p)),
    season: league.season,
    ...(camp ? { camp: true as const } : {}),
  };
}

/** The voice his letters are written in: null for an old save's retiree, who writes in the plain voice. */
export const farewellVoice = (p: Pick<Player, 'farewell'>): PersonalityName | null => p.farewell?.voice ?? null;

// ───────── what a letter may say ─────────

/** What his letter may read: plain facts about his years with the team he writes to, in words and plain numbers. */
export interface FarewellFacts {
  voice: PersonalityName | null;
  /** The moments that are true, most specific first (`FarewellCase`'s order). */
  cases: FarewellCase[];
  /** Cases a part of the letter already told: the rest of it steps around them. */
  used: FarewellCase[];
  seasons: number;
  withUs: number;
  city: string;
  team: string;
  draftYear?: number;
  titleYear?: number;
  captainYear?: number;
  /** His seasons as your starter. */
  starts: number;
  starterYear?: number;
  concussions?: number;
  role?: string;
  coachCity?: string;
  /** No title in any season on the record, and no season before the record (so none could be missing). */
  noTitle: boolean;
}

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
const NUMBER_TEENS = ['thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const count = (n: number) => NUMBER[n] ?? NUMBER_TEENS[n - 13] ?? String(n);
const counted = (n: number, noun: string) => `${count(n)} ${noun}${n === 1 ? '' : 's'}`;
const listed = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** "coaching linebackers": the work of the coaching job he went into. */
const COACH_WORK: Record<CoachRole, string> = {
  headCoach: 'a head coach',
  offCoord: 'running an offense',
  defCoord: 'running a defense',
  positionCoach: 'coaching',
  strengthCoach: 'coaching strength and conditioning',
  stCoord: 'coaching special teams',
};
const ROOM_WORK: Record<CoachRoom, string> = {
  QB: 'coaching quarterbacks',
  RB: 'coaching running backs',
  WR: 'coaching receivers',
  OL: 'coaching the offensive line',
  DL: 'coaching the defensive line',
  LB: 'coaching linebackers',
  DB: 'coaching the secondary',
};
const coachWork = (c: Coach) =>
  c.role === 'positionCoach' && c.room
    ? ROOM_WORK[c.room]
    : c.role === 'headCoach'
      ? 'a head coach'
      : COACH_WORK[c.role];

/** The seasons on his record, oldest first. */
const recordSeasons = (p: Player) =>
  Object.keys(p.statTeams ?? {})
    .map(Number)
    .sort((a, b) => a - b);
const withTeam = (p: Player, teamId: number) => recordSeasons(p).filter((s) => p.statTeams![s].includes(teamId));
const champion = (league: League, season: number) => league.history.find((h) => h.season === season)?.championId;
const played = (p: Player, season: number) => (p.stats[season]?.gp ?? 0) > 0;

/** Honors a season gives, not a week or a month. */
const SEASON_HONOR = (label: string) => label !== 'Player of the Week' && label !== 'Player of the Month';

/**
 * He held a role for this team (spec, "Who gets what"): a season as its starter, a season honor in a season he ended
 * there, a captaincy there, or four or more seasons there. Without one he is named in the head coach's note instead.
 */
export function heldRole(league: League, p: Player, teamId: number): boolean {
  const ours = withTeam(p, teamId);
  if (ours.length >= 4) return true;
  if (ours.some((s) => seasonRole(league, p, s)?.role === 'starter')) return true;
  if ((p.captainSeasons ?? []).some((s) => p.statTeams?.[s]?.includes(teamId))) return true;
  return playerHonors(league, p.id).some((h) => SEASON_HONOR(h.label) && p.statTeams?.[h.season]?.at(-1) === teamId);
}

/** The facts his letter to this team may read. `retiring` adds the moments of the day he retired (his health, coaching). */
export function farewellFacts(league: League, p: Player, teamId: number, retiring = true): FarewellFacts {
  const team = league.teams[teamId];
  const all = recordSeasons(p);
  const ours = withTeam(p, teamId);
  const before = seasonsBeforeRecord(league, p) > 0;
  const seasons = Math.max(all.length + seasonsBeforeRecord(league, p), 1);
  const drafted = p.draft?.teamId === teamId ? p.draft.season : undefined;
  const titles = ours.filter((s) => champion(league, s) === teamId && played(p, s));
  const captains = (p.captainSeasons ?? []).filter((s) => p.statTeams?.[s]?.includes(teamId));
  const starts = ours.filter((s) => seasonRole(league, p, s)?.role === 'starter');
  const coach = retiring ? coachOfPlayer(league, p.id) : undefined;
  const oneTeam =
    all.length > 0 &&
    all.every((s) => p.statTeams![s].every((t) => t === teamId)) &&
    (!before || drafted !== undefined);
  const cases: FarewellCase[] = [];
  if (retiring && (p.retiredConcussions ?? 0) > 0) cases.push('hurt');
  if (coach) cases.push('coaching');
  if (oneTeam) cases.push('oneTeam');
  if (titles.length) cases.push('title');
  if (captains.length) cases.push('captain');
  if (starts.length) cases.push('starter');
  if (drafted !== undefined) cases.push('drafted');
  return {
    voice: farewellVoice(p),
    cases,
    used: [],
    seasons,
    withUs: Math.max(ours.length, 1),
    city: team.city,
    team: team.name,
    draftYear: drafted,
    titleYear: titles.at(-1),
    captainYear: captains.at(-1),
    starts: starts.length,
    starterYear: starts.length === 1 ? starts[0] : undefined,
    concussions: retiring ? p.retiredConcussions || undefined : undefined,
    role: coach ? coachWork(coach) : undefined,
    coachCity: coach && coach.teamId !== null ? league.teams[coach.teamId].city : undefined,
    noTitle: !before && !all.some((s) => p.statTeams![s].includes(champion(league, s) ?? -1) && played(p, s)),
  };
}

// ───────── the lines as a bank ─────────

const SLOTS: Record<string, (f: FarewellFacts) => string | undefined> = {
  city: (f) => f.city,
  team: (f) => f.team,
  seasons: (f) => counted(f.seasons, 'season'),
  withUs: (f) => counted(f.withUs, 'season'),
  draftYear: (f) => (f.draftYear === undefined ? undefined : String(f.draftYear)),
  titleYear: (f) => (f.titleYear === undefined ? undefined : String(f.titleYear)),
  captainYear: (f) => (f.captainYear === undefined ? undefined : String(f.captainYear)),
  starterYear: (f) => (f.starterYear === undefined ? undefined : String(f.starterYear)),
  starts: (f) => (f.starts > 1 ? counted(f.starts, 'season') : undefined),
  concussions: (f) => (f.concussions ? counted(f.concussions, 'concussion') : undefined),
  role: (f) => f.role,
  coachCity: (f) => f.coachCity,
};
const slotsIn = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
const fill = (text: string, f: FarewellFacts) =>
  text
    .replace(/\{(\w+)\}/g, (_, k: string) => SLOTS[k](f) ?? '')
    .replace(/(^|[.?!] )([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase());
const fits = (text: string, f: FarewellFacts) => slotsIn(text).every((k) => SLOTS[k]?.(f) !== undefined);

const CASES: readonly FarewellCase[] = ['hurt', 'coaching', 'oneTeam', 'title', 'captain', 'starter', 'drafted'];
const isCase = (c: FarewellCond): c is FarewellCase => (CASES as readonly string[]).includes(c);
const holds = (c: FarewellCond, f: FarewellFacts) =>
  isCase(c)
    ? f.cases.includes(c) && !f.used.includes(c)
    : c === 'noTitle'
      ? f.noTitle
      : c === 'long'
        ? f.seasons >= 10
        : f.withUs < f.seasons;

/**
 * A voice's lines for one slot as a bank for `say`, his own ahead of the plain voice's: a line for his health first
 * (reads 5 his own, 4 plain), then a case (3, 2), then a plain fact that only restricts (2, 1), then the rest (1, 0).
 * `only` keeps a moment's bank to one case. `seen` is told which case each filled text came from.
 */
export function farewellBank(
  voice: PersonalityName | null,
  slot: FarewellSlot,
  only?: FarewellCase,
  seen?: Map<string, FarewellCond | undefined>,
): Line<FarewellFacts>[] {
  const make = (e: FarewellEntry, own: boolean): Line<FarewellFacts> | null => {
    const [cond, text] = typeof e === 'string' ? [undefined, e] : e;
    if (only && cond !== only) return null;
    const lean = cond === 'hurt' ? 4 : cond && isCase(cond) ? 2 : cond ? 1 : 0;
    return {
      reads: lean + (own ? 1 : 0),
      when: (f) => fits(text, f) && (!cond || holds(cond, f)),
      text: (f) => {
        const out = fill(text, f);
        seen?.set(out, cond);
        return out;
      },
    };
  };
  const own = voice ? (FAREWELL_LINES[voice][slot] ?? []) : [];
  return [...own.map((e) => make(e, true)), ...FAREWELL_PLAIN[slot].map((e) => make(e, false))].filter(
    (l): l is Line<FarewellFacts> => l !== null,
  );
}

/**
 * A letter in his voice: an opening, up to `moments` lines on what was true (two at most across the letter, counting a
 * case the opening already told), and a close. Every sentence steps around `said` (this league year's letters of the
 * kind, kept by the caller) and is added to it. Paragraphs are split by a blank line.
 */
function writeLetter(
  league: League,
  f: FarewellFacts,
  key: string,
  parts: { subject: FarewellSlot; open: FarewellSlot; moment: FarewellSlot; close: FarewellSlot; always?: true },
  said: string[],
): { subject: string; body: string } {
  const { skip } = around(league, said);
  const seen = new Map<string, FarewellCond | undefined>();
  const pick = (slot: FarewellSlot, only?: FarewellCase, avoid = true) => {
    const text = say(farewellBank(f.voice, slot, only, seen), f, {
      key,
      slot: `farewell:${slot}${only ? `:${only}` : ''}`,
      ...(avoid ? { skip } : {}),
    });
    if (!text || (avoid && skip(text))) return '';
    const cond = seen.get(text);
    if (cond && isCase(cond)) f.used.push(cond);
    if (avoid) said.push(...sentencesOf(text));
    return text;
  };
  const subject = pick(parts.subject, undefined, false) || "I'm retiring";
  // A letter always opens with its news: past a spent bank, a line said before rather than none.
  const open = pick(parts.open) || pick(parts.open, undefined, false);
  const moments: string[] = [];
  for (const c of f.cases) {
    if (f.used.length >= 2 || moments.length >= 2) break;
    if (c === 'hurt' || f.used.includes(c)) continue;
    const line = pick(parts.moment, c);
    if (line) moments.push(line);
  }
  // A letter that must say what you shared (the Hall's) falls back on a plain line when no case had one.
  if (parts.always && !moments.length) {
    const line = pick(parts.moment);
    if (line) moments.push(line);
  }
  const close = pick(parts.close);
  return { subject, body: [open, moments.join(' '), close].filter(Boolean).join('\n\n') };
}

/** This league year's sentences of every letter whose id starts so: one voice for a kind of letter, whoever signs it. */
export const saidIn = (league: League, idPrefix: string) => seasonSaid(league, '\u0000', idPrefix);

/** His retirement letter to the team he finished with (spec, "The letter"). `said` is kept across a batch. */
export function retirementLetter(
  league: League,
  p: Player,
  teamId: number,
  said: string[] = saidIn(league, 'retirement:'),
): { subject: string; body: string } {
  return writeLetter(
    league,
    farewellFacts(league, p, teamId),
    `retirement:${league.season}:${p.id}`,
    { subject: 'subject', open: 'open', moment: 'moment', close: 'close' },
    said,
  );
}

/**
 * His letter the day he is elected to the Hall of Fame (spec, "The moments" 2), to a team he held a role on: the news,
 * a moment or two you shared, and a close, in the voice saved when he retired. `said` is kept across a batch.
 */
export function electedLetter(
  league: League,
  p: Player,
  teamId: number,
  key: string,
  said: string[] = saidIn(league, 'hall:'),
): string {
  return writeLetter(
    league,
    farewellFacts(league, p, teamId, false),
    key,
    { subject: 'subject', open: 'elected', moment: 'electedMoment', close: 'electedClose', always: true },
    said,
  ).body;
}

/**
 * The head coach's one note for the players who retired without a role here: "Ty Reynolds, Drake Roberts, Eli Parker
 * and Zavier Newton have retired. All four were backups with us in 2026." `more` when players with a role have their
 * own letters this year.
 */
export function backupNote(
  league: League,
  players: Player[],
  teamId: number,
  more = false,
): { subject: string; body: string } {
  const last = league.season - 1;
  const names = players.map((p) => `${p.firstName} ${p.lastName}`);
  const backups = players.every(
    (p) => p.statTeams?.[last]?.includes(teamId) && seasonRole(league, p, last)?.role === 'backup',
  );
  const one = players.length === 1;
  const subject = one
    ? `${names[0]} retires`
    : `${count(players.length).replace(/^./, (c) => c.toUpperCase())} ${more ? 'more ' : ''}players retire`;
  const first = `${listed(names)} ${one ? 'has' : 'have'} retired.`;
  const second = backups
    ? one
      ? `He was a backup with us in ${last}.`
      : `${players.length === 2 ? 'Both' : `All ${count(players.length)}`} were backups with us in ${last}.`
    : one
      ? 'He never started a season for us.'
      : 'None of them started a season for us.';
  return { subject, body: `${first} ${second}` };
}
