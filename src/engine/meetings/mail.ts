import { MONTHS } from '../awards';
import { employed } from '../employment';
import { moraleContext, YEAR, type MoraleContext } from '../morale';
import { captainsNow, weightOf } from '../standing';
import { type Draft } from '../senders';
import { computeRecords } from '../season/standings';
import type {
  Approach,
  CoachRoom,
  Backing,
  League,
  MailSection,
  MeetingSuggestion,
  Timing,
  MeetingRecord,
  MeetingScope,
  Player,
  TeamMeetings,
} from '../types';
import { headCoachStyle, manSheet } from '../castSheet';
import { readsDown, RESULT_MAN, RESULT_ROOM, SET_FOR, type ResultFact } from '../coachWeekVoice';
import { unitRead } from '../standing';
import { aroundShape, say } from '../voice';
import { credibilityRead, type CredibilityRead } from './credibility';
import { deadlineClock } from './commitments';
import { manFact, SCOPE_NOUN, suggestFact, type ManFact } from './facts';

import { gmAddressOpen } from './address';
import { COOLDOWN, headCoachOf, meetingsOf, membersOf, offCooldown, ROOMS, stepClock } from './suggest';
import {
  approachLabel,
  backingLabel,
  CANDID,
  CAPTAIN_CLOSE,
  CAPTAIN_OPEN,
  DUE,
  NEXT,
  promisePhrase,
  QUESTION,
  PLAN_BEHIND,
  PLAN_HOW,
  PLAN_WHO,
  PLAN_YOURS,
  type PlanFact,
  READ_LEAD,
  READ_WHY,
  READ_ROOM,
  SNN_RUMOR,
  TIMING_LABEL,
  TOOK,
  REPORT,
  yearParagraph,
  type YearFact,
} from './voice';

/**
 * The meetings' mail (L2, spec §5): the head coach's suggestion and a meeting's result are rows of his weekly letter
 * (`planRow`, `resultRows`; what a choice shows is read off the league as it is: `meetingCard`); a captain's word
 * after your address and SNN's rumor are letters of their own; and what the staff notes and the season's-end report add.
 */

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const suggestionId = (season: number, clock: number, scope: MeetingScope) =>
  `meeting:${season}:${clock}:${scope}`;
export const resultId = (season: number, clock: number, scope: MeetingScope) =>
  `meeting-result:${season}:${clock}:${scope}`;
export const captainId = (season: number, clock: number) => `meeting-captain:${season}:${clock}`;

const base = (league: League) => ({
  season: league.season,
  phase: league.phase,
  week: league.phase === 'regular' || league.phase === 'playoffs' ? league.week : 0,
  category: 'staff' as const,
});

/** His plan for a meeting he held this step: its row's key in the letter. */
export const planId = (season: number, clock: number, scope: MeetingScope) =>
  `meeting-plan:${season}:${clock}:${scope}`;

/**
 * His plan, a row of the weekly letter filed the step he held it (0.5.2): his read of a room in trouble, who and when,
 * how he'll put it, the snaps he promised, and whose call a contract is. Read off the record: the meeting is held, and
 * its result comes in a later letter.
 */
export function planRow(league: League, r: MeetingRecord, said: string[]): MailSection['rows'][number] {
  const s = pendingFrom(league, r);
  const base = suggestFact(league, league.userTeamId, s);
  const f: PlanFact = {
    ...base,
    dealMen: men(league, r.owed ?? []),
    approach: r.approach,
    backing: r.backing,
    timing: r.timing,
  };
  const id = planId(league.season, r.clock, r.scope);
  const key = { key: id, ...aroundShape(league, said) };
  const lead = r.kind === 'trouble' ? say(READ_LEAD, f, { ...key, slot: 'lead' }) : '';
  // Why the player driving it matters, only right after a lead that named him.
  const why = lead && f.driver && lead.includes(f.driver.last) ? say(READ_WHY, f, { ...key, slot: 'why' }) : '';
  const read = r.kind === 'trouble' ? [lead, why, say(READ_ROOM, f, { ...key, slot: 'room' })] : [];
  const note = [
    ...read,
    say(PLAN_WHO, f, { ...key, slot: 'who' }),
    say(PLAN_HOW, f, { ...key, slot: 'how' }),
    say(PLAN_BEHIND, f, { ...key, slot: 'behind' }),
    f.dealMen.length ? say(PLAN_YOURS, f, { ...key, slot: 'yours' }) : '',
  ]
    .filter(Boolean)
    .join(' ');
  return { cells: [cap(SCOPE_NOUN[r.scope]), 'This week'], note };
}

const WEEKS = ['', 'a week', 'two weeks', 'three weeks', 'four weeks', 'five weeks', 'six weeks'];

/** The window in words, with its preposition: "within four weeks", "by the deadline". */
function windowWords(opened: number, closes: number): string {
  if (closes === deadlineClock(Math.floor(opened / YEAR))) return 'by the deadline';
  return `within ${WEEKS[closes - opened] ?? 'a few weeks'}`;
}

const men = (league: League, ids: number[]): ManFact[] =>
  ids.flatMap((id) => (league.players[id] ? [manFact(league, league.players[id])] : []));

/** The commitment a held meeting opened, while it is still open. */
const commitmentOf = (league: League, r: MeetingRecord) =>
  meetingsOf(league.teams[league.userTeamId]).open.find((x) => x.opened === r.clock && x.scope === r.scope);

/** The men a result names, each with how he took it: the commitment's, then two who landed and one who bristled. */
function namedByResult(
  league: League,
  r: MeetingRecord,
  ctx: MoraleContext,
): { p: Player; outcome: ResultFact['outcome'] }[] {
  const c = commitmentOf(league, r);
  // Who to name: the room's heaviest first.
  const byWeight = (ids: number[]) =>
    ids
      .map((pid) => league.players[pid])
      .filter((p): p is Player => !!p)
      .sort((a, b) => weightOf(league, b, ctx) - weightOf(league, a, ctx) || a.id - b.id);
  const outcomeOf = (p: Player): ResultFact['outcome'] =>
    r.outcomes.lands.includes(p.id) ? 'lands' : r.outcomes.bristles.includes(p.id) ? 'bristles' : 'none';
  const picked = [
    ...byWeight(c?.named ?? []),
    ...byWeight(r.outcomes.lands).slice(0, 2),
    ...byWeight(r.outcomes.bristles).slice(0, 1),
  ];
  return picked.filter((p, i) => picked.indexOf(p) === i).map((p) => ({ p, outcome: outcomeOf(p) }));
}

/** The players a list names: "Collins", "Collins and Ruiz", "Collins, Ruiz and Hart". */
const names = (ps: Player[]) =>
  ps.length === 1
    ? ps[0].lastName
    : `${ps
        .slice(0, -1)
        .map((p) => p.lastName)
        .join(', ')} and ${ps.at(-1)!.lastName}`;

/**
 * A meeting's result, a step or two after it was held (0.5.2: one paragraph of facts, the owner's call): what he told
 * them in his own report, tied to the meeting's trouble (`REPORT`, never a stock quote), who took it how (players who
 * took it the same way and are fine now named together, `TOOK`; one who is down now in his own sentence, with what is
 * bothering him, `RESULT_MAN`), the room now against when they met (`RESULT_ROOM`), and a look ahead only when a promise
 * stands behind it (`NEXT`). `said` is what the sender said this league year, and grows as it is written.
 */
function resultParagraph(league: League, r: MeetingRecord, said: string[], limit = Infinity) {
  const teamId = league.userTeamId;
  const ctx = moraleContext(league);
  const key = resultId(league.season, r.clock, r.scope);
  const c = commitmentOf(league, r);
  const noun = SCOPE_NOUN[r.scope];
  const style = headCoachStyle(league);
  const wording = (slot: string) => ({ key, slot, ...aroundShape(league, said) });
  const add = (text: string) => {
    if (text) said.push(text);
    return text;
  };
  const base = suggestFact(league, teamId, pendingFrom(league, r), ctx);
  const owed = [...new Set([...(r.owed ?? []), ...(c?.backing === 'talks' ? c.named : [])])];
  const report = add(
    say(
      REPORT,
      { ...base, style, dealMen: men(league, owed), approach: r.approach, backing: r.backing, timing: r.timing },
      wording('report'),
    ),
  );
  // Who took it how: the fine ones grouped by how they took it, a player who is down now told on his own.
  const fine: Record<'well' | 'bristled', Player[]> = { well: [], bristled: [] };
  const alone: string[] = [];
  for (const { p, outcome } of namedByResult(league, r, ctx).slice(0, limit)) {
    const man = manSheet(league, p, ctx);
    if (!man || outcome === 'none') continue;
    if (!readsDown(man)) {
      fine[outcome === 'lands' ? 'well' : 'bristled'].push(p);
      continue;
    }
    alone.push(
      add(
        say(
          RESULT_MAN,
          { style, man, outcome, named: !!c?.named.includes(p.id), nowDown: true, topic: r.topic ?? 'none' },
          wording(`man:${p.id}`),
        ),
      ),
    );
  }
  const took = (['well', 'bristled'] as const).flatMap((how) =>
    fine[how].length
      ? [add(say(TOOK, { style, names: names(fine[how]), many: fine[how].length > 1, how }, wording(`took:${how}`)))]
      : [],
  );
  const now = r.scope === 'team' ? null : (unitRead(league, teamId, r.scope as CoachRoom, ctx)?.word ?? null);
  const room = add(say(RESULT_ROOM, { style, noun, then: r.word ?? null, now }, wording('room')));
  const ahead =
    c && r.backing !== 'words'
      ? add(
          say(
            NEXT,
            { style, backing: r.backing, noun, named: men(league, c.named), window: windowWords(c.opened, c.closes) },
            wording('next'),
          ),
        )
      : '';
  const talks: MailSection['rows'] =
    r.backing === 'talks' && c
      ? men(league, c.named).map((n) => ({
          playerId: n.id,
          cells: [`${n.first} ${n.last}`],
          note: `Talks with his agent, ${windowWords(c.opened, c.closes)}.`,
          negotiate: { playerId: n.id },
        }))
      : [];
  const note = [report, ...took, ...alone, room, ahead].filter(Boolean).join(' ');
  return { noun, note, talks };
}

/**
 * A meeting's result as rows of the weekly letter: one paragraph that says how it went (`resultParagraph`), then the
 * Negotiate rows for what we owe. `said` is what the sender said this league year (`seasonSaid`), and grows as it is
 * written.
 */
export function resultRows(league: League, r: MeetingRecord, said: string[], men = Infinity): MailSection['rows'] {
  const { noun, note, talks } = resultParagraph(league, r, said, men);
  return [{ cells: [cap(noun), 'How it went'], note }, ...talks];
}

/** After your address: the captain the room listens to most, for the players. */
function captainLetter(league: League, r: MeetingRecord): Draft | null {
  const teamId = league.userTeamId;
  const team = league.teams[teamId];
  const c = captainsNow(league, team);
  if (!c) return null;
  const ctx = moraleContext(league);
  const capt = [c.offense, c.defense]
    .map((id) => league.players[id])
    .filter((p): p is Player => !!p && p.teamId === teamId)
    .sort((a, b) => weightOf(league, b, ctx) - weightOf(league, a, ctx))[0];
  if (!capt) return null;
  const lands = r.outcomes.lands.length;
  const bristles = r.outcomes.bristles.length;
  const room = Math.max(1, membersOf(league, teamId, 'team').length);
  const went = bristles > lands ? 'flopped' : lands >= 2 * bristles && lands / room >= 0.3 ? 'landed' : 'mixed';
  const rec = computeRecords(league).get(teamId);
  const record = rec && rec.l > rec.w ? 'losing' : rec && rec.w > rec.l ? 'winning' : 'even';
  const id = captainId(league.season, r.clock);
  const open = say(CAPTAIN_OPEN, { approach: r.approach, backing: r.backing, went, record }, { key: id, slot: 'open' });
  const side = c.defense === capt.id ? 'Defensive captain' : 'Offensive captain';
  return {
    ...base(league),
    id,
    from: `${capt.firstName} ${capt.lastName}, ${side}`,
    subject: 'About what you said',
    body: [open, went === 'flopped' ? '' : CAPTAIN_CLOSE[r.backing]].filter(Boolean).join(' '),
    actions: [{ kind: 'player', playerId: capt.id }],
  };
}

/** The captain's word for your address to the team this league year, once each (results are the weekly letter's). */
function heldLetters(league: League, have: Set<string>): Draft[] {
  const out: Draft[] = [];
  // A meeting at or before the step you took the job was held before you came: it isn't yours to hear about.
  const job = league.gms[league.userGmId]?.appointments.at(-1);
  const arrived = job?.teamId === league.userTeamId ? (job.clock ?? -Infinity) : -Infinity;
  for (const r of meetingsOf(league.teams[league.userTeamId]).log) {
    if (Math.floor(r.clock / YEAR) !== league.season || r.clock <= arrived) continue;
    if (r.kind !== 'gm') continue;
    const id = captainId(league.season, r.clock);
    if (have.has(id)) continue;
    const letter = captainLetter(league, r);
    if (letter) out.push(letter);
  }
  return out;
}

/** The meetings' own letters for your club. */
export function meetingMail(league: League, have: Set<string>): Draft[] {
  if (!employed(league)) return [];
  // SNN's rumor on a coach losing his room is a story of the weekly edition now (`snnRumor`, read by `snnWeek.ts`).
  const out = [...heldLetters(league, have)];
  for (const d of out) have.add(d.id);
  return out;
}

export interface MeetingCardView {
  /** Open: it waits on your call. Held: what you went ahead with. Passed: you said not now, or it lapsed. */
  state: 'open' | 'held' | 'passed';
  questions?: { approach: string; backing: string; timing: string };
  approaches?: { value: Approach; label: string }[];
  backings?: { value: Backing; label: string }[];
  timings?: { value: Timing; label: string }[];
  /** Your own address to the team: yours to give, not the coach's. */
  gm?: boolean;
  /** The time it's held when there's no choosing (a moment, your address). */
  timing?: Timing;
  /** What you went ahead with, in a sentence. */
  said?: string;
  /** Held: when it is set for, in the coach's words. The result comes in a later letter, never here. */
  setFor?: string;
}

/**
 * What a meeting's card shows now, read off the league: your club only. Your own address (`kind: 'gm'`) is the only
 * card that still asks; an old letter's card for one of the coach's meetings shows what was held. The two never stand
 * in for each other, though they can share a week and a scope.
 */
export function meetingCard(
  league: League,
  s: { clock: number; scope: MeetingScope; kind?: MeetingSuggestion['kind'] },
): MeetingCardView {
  const teamId = league.userTeamId;
  const m = league.teams[teamId]?.meetings;
  if (!m || !employed(league)) return { state: 'passed' };
  const address = s.kind === 'gm';
  const held = m.log.find((r) => r.clock === s.clock && r.scope === s.scope && (r.kind === 'gm') === address);
  const p = (m.pending?.kind === 'gm') === address ? m.pending : undefined;
  const sugg = held ? pendingFrom(league, held) : p && p.clock === s.clock && p.scope === s.scope ? p : null;
  const f = sugg ? suggestFact(league, teamId, sugg) : null;
  if (held && f) {
    // The labels as you picked them (a name or a day keeps its capital).
    const parts = [approachLabel(held.approach, f), backingLabel(held.backing, f)];
    if (held.kind === 'trouble') parts.push(TIMING_LABEL[held.timing]);
    return {
      state: 'held',
      said: `You went ahead: ${parts.join(' · ')}`,
      setFor: say(
        SET_FOR,
        { timing: held.timing, scope: held.scope, noun: SCOPE_NOUN[held.scope], backing: held.backing },
        { key: `setFor:${held.clock}:${held.scope}`, slot: 'setFor' },
      ),
    };
  }
  if (!p || p.clock !== s.clock || p.scope !== s.scope || !f) return { state: 'passed' };
  const gm = p.kind === 'gm';
  return {
    state: 'open',
    questions: {
      approach: gm ? QUESTION.gmApproach : QUESTION.approach,
      backing: gm ? QUESTION.gmBacking : QUESTION.backing,
      timing: QUESTION.timing,
    },
    approaches: p.approaches.map((value) => ({ value, label: approachLabel(value, f) })),
    backings: p.backings.map((value) => ({ value, label: backingLabel(value, f) })),
    // One time on offer (your address is Monday's) isn't a question.
    timings: p.timings.length > 1 ? p.timings.map((value) => ({ value, label: TIMING_LABEL[value] })) : [],
    timing: p.timings[0] ?? 'monday',
    ...(gm ? { gm: true } : {}),
  };
}

/** A held meeting's suggestion as far as its labels need it: who was named, from the commitment it opened. */
function pendingFrom(league: League, r: MeetingRecord): MeetingSuggestion {
  const c = league.teams[league.userTeamId].meetings?.open.find((x) => x.opened === r.clock && x.scope === r.scope);
  const settled = league.teams[league.userTeamId].meetings?.settled?.find(
    (x) => x.clock === r.clock && x.scope === r.scope,
  );
  const named = c?.named ?? settled?.named ?? [];
  return {
    clock: r.clock,
    scope: r.scope,
    kind: r.kind,
    topic: r.topic ?? 'none',
    approaches: [r.approach],
    backings: [r.backing],
    timings: [r.timing],
    named,
    ...(r.backing !== 'words' ? { namedFor: { [r.backing]: named } } : {}),
    ...(r.approach === 'callout' && r.speaker !== undefined ? { driver: r.speaker } : {}),
    ...(r.approach === 'leader' && r.speaker !== undefined ? { leader: r.speaker } : {}),
  };
}

/** A suggestion letter still asks while its suggestion is the one waiting. */
export function meetingNeedsYou(league: League, s: { clock: number; scope: MeetingScope }): boolean {
  const p = league.teams[league.userTeamId]?.meetings?.pending;
  return !!p && p.kind !== 'gm' && p.clock === s.clock && p.scope === s.scope;
}

// ───────── the Locker Room screen ─────────

export interface RoomMeetingView {
  scope: MeetingScope;
  /** You can ask the head coach to meet with them now. */
  canAsk: boolean;
  /** Why not, in words, when you can't. */
  why?: string;
  /** What we told them and still owe, a sentence each, with the men it names (a screen links them). */
  owed: { text: string; named: number[] }[];
}

export interface MeetingsView {
  rooms: RoomMeetingView[];
  /** Why no room can be asked right now, said once (a room's own `why` is only its cooldown). */
  blocked?: string;
  /** A crisis has opened your address to the team, and nothing else waits on you. */
  address: boolean;
  /** Your address to the team waiting on your call, if it is. */
  pending?: { clock: number; scope: MeetingScope; kind: 'gm' };
}

/** What the Locker Room shows of meetings: each room's ask and what we owe it. Your club only. */
export function meetingsView(league: League): MeetingsView | null {
  const teamId = league.userTeamId;
  const team = league.teams[teamId];
  if (!team || !employed(league)) return null;
  const m = team.meetings;
  const clock = stepClock(league);
  const hc = headCoachOf(league, teamId);
  const metThisWeek = !!m?.log.some((r) => clock - r.clock < COOLDOWN.week);
  const blocked = !hc
    ? "We don't have a head coach to hold one."
    : m?.pending
      ? 'Your word to the team is waiting first.'
      : metThisWeek
        ? "We've already had a meeting this week."
        : m?.lastOffer !== undefined && clock - m.lastOffer < COOLDOWN.week
          ? 'The coach brought you one this week already.'
          : undefined;
  const rooms = ([...ROOMS, 'team'] as MeetingScope[]).map((scope): RoomMeetingView => {
    const why = blocked
      ? undefined
      : !offCooldown(league, teamId, scope)
        ? scope === 'team'
          ? 'The team met not long ago.'
          : 'They met not long ago.'
        : undefined;
    const owed = (m?.open ?? [])
      .filter((c) => c.scope === scope)
      .map((c) => {
        const left = c.closes - clock;
        const when =
          c.closes === deadlineClock(league.season)
            ? 'at the deadline'
            : left <= 1
              ? 'this week'
              : `in ${WEEKS[left] ?? 'a few weeks'}`;
        return {
          text: `We told them ${promisePhrase(c.backing, men(league, c.named))}, and it comes due ${when}.`,
          named: [...c.named],
        };
      });
    return { scope, canAsk: !blocked && !why, ...(why ? { why } : {}), owed };
  });
  return {
    rooms,
    ...(blocked ? { blocked } : {}),
    address: !m?.pending && gmAddressOpen(league, teamId),
    ...(m?.pending?.kind === 'gm'
      ? { pending: { clock: m.pending.clock, scope: m.pending.scope, kind: 'gm' as const } }
      : {}),
  };
}

// ───────── what the staff notes add ─────────

export interface StaffRow {
  key: string;
  playerId?: number;
  label: string;
  note: string;
  negotiate?: number;
}

const CRED_RANK: Record<CredibilityRead, number> = { wornThin: 0, heardBefore: 1, steady: 2, believes: 3 };

/** A commitment's due row: its key (told once), who it names, and the head coach's warning. */
export interface DueRow {
  key: string;
  playerId?: number;
  label: string;
  note: string;
  negotiate?: number;
}

/**
 * Your club's open commitments within `window` steps of coming due, each once (`due:` keys): every one of them, whether
 * or not a story holds it, since most have none. Its words are chosen around `said`, which grows.
 */
export function dueRows(league: League, told: Set<string>, said: string[], window: number): DueRow[] {
  const teamId = league.userTeamId;
  const clock = stepClock(league);
  const inSeason = league.phase === 'regular' || league.phase === 'playoffs';
  const rows: DueRow[] = [];
  for (const c of league.teams[teamId].meetings?.open ?? []) {
    const left = c.closes - clock;
    if (left < 1 || left > window) continue;
    const key = `due:${c.opened}:${c.scope}:${c.backing}`;
    if (told.has(key)) continue;
    const named = men(league, c.named);
    // Steps are weeks in the season; away from it they are the calendar's moments, so "soon" is all that is true.
    const when = !inSeason ? 'soon' : left === 1 ? 'next week' : 'in two weeks';
    const note = say(
      DUE,
      { backing: c.backing, noun: SCOPE_NOUN[c.scope], named, when, ...(c.by === 'gm' ? { you: true } : {}) },
      { key, slot: 'due', ...aroundShape(league, said) },
    );
    if (!note) continue;
    said.push(note);
    rows.push({
      key,
      ...(named[0] ? { playerId: named[0].id } : {}),
      label: named.length === 1 ? `${named[0].first} ${named[0].last}` : cap(SCOPE_NOUN[c.scope]),
      note,
      ...(c.backing === 'talks' && named.length === 1 ? { negotiate: named[0].id } : {}),
    });
  }
  return rows;
}

/** The head coach's word with the players, when it has moved since he last said (`cred:` keys). */
export function meetingStaffRows(league: League, told: Set<string>, said?: string[]): StaffRow[] {
  const teamId = league.userTeamId;
  const clock = stepClock(league);
  const rows: StaffRow[] = [];
  const hc = headCoachOf(league, teamId);
  if (hc) {
    const read = credibilityRead(hc);
    // What he last said about his word, if anything: `cred:<coach>:<read>:<clock>`.
    const last = [...told]
      .filter((k) => k.startsWith(`cred:${hc.id}:`))
      .map((k) => k.split(':'))
      .sort((a, b) => Number(b[3]) - Number(a[3]))[0];
    const lastRead = last?.[2] as CredibilityRead | undefined;
    const changed = lastRead ? lastRead !== read : read !== 'steady';
    if (changed) {
      const key = `cred:${hc.id}:${read}:${clock}`;
      rows.push({
        key,
        label: 'My word with the players',
        note: say(
          CANDID,
          { read, better: !!lastRead && CRED_RANK[read] > CRED_RANK[lastRead] },
          { key, slot: 'candid', ...(said ? aroundShape(league, said) : {}) },
        ),
      });
      if (said) said.push(rows.at(-1)!.note);
    }
  }
  return rows.filter((r) => r.note);
}

// ───────── the season's-end report ─────────

const monthOfClock = (clock: number): string => {
  const week = (clock % YEAR) - 8;
  if (week < 1) return clock % YEAR === 7 ? 'camp' : 'the spring';
  return (MONTHS.find((x) => week >= x.weeks[0] && week <= x.weeks[1])?.label ?? 'January').replace(
    'December/January',
    'December',
  );
};

/** The year's meetings at your club, for the re-sign window's report. */
export function yearFact(league: League): YearFact | null {
  const y: TeamMeetings['lastYear'] = league.teams[league.userTeamId].meetings?.lastYear;
  if (!y || y.season !== league.season - 1 || !y.held) return null;
  const kept = y.settled.find((x) => x.kept);
  const broken = y.settled.find((x) => !x.kept);
  const named = (ids: number[]) => men(league, ids);
  return {
    held: y.held,
    ...(kept
      ? {
          kept: {
            noun: SCOPE_NOUN[kept.scope] === 'the D-line' ? 'the line' : SCOPE_NOUN[kept.scope],
            month: monthOfClock(kept.clock),
            promise: promisePhrase(kept.backing, named(kept.named)),
            ...(kept.named.length === 1 ? { named: 'he' } : {}),
            ...(kept.by === 'gm' ? { you: true } : {}),
          },
        }
      : {}),
    ...(broken
      ? {
          broken: {
            when: broken.backing === 'move' ? 'the deadline' : monthOfClock(broken.clock),
            promise: promisePhrase(broken.backing, named(broken.named)),
            ...(broken.by === 'gm' ? { you: true } : {}),
          },
        }
      : {}),
  };
}

export const yearParagraphFor = (league: League): string => {
  const f = yearFact(league);
  return f ? yearParagraph(f) : '';
};

// ───────── SNN: a rumor for a coach clearly losing his room ─────────

const RUN = ['', '', '', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/**
 * One club this week whose head coach's word has worn thin while it loses, not yet rumored this season: rare by design,
 * once a coach a season. SNN's weekly edition tells it.
 */
export function snnRumor(
  league: League,
  told: Set<string>,
): { key: string; text: string; teamId: number; coachId: number } | null {
  if (league.phase !== 'regular') return null;
  const records = computeRecords(league);
  for (const team of league.teams) {
    if (team.id === league.userTeamId) continue;
    const hc = headCoachOf(league, team.id);
    if (!hc || credibilityRead(hc) !== 'wornThin') continue;
    const r = records.get(team.id);
    const streak = r?.streak ?? '';
    const n = streak[0] === 'L' ? Number(streak.slice(1)) : 0;
    if (n < 3) continue;
    const key = `rumor:${league.season}:${hc.id}`;
    if (told.has(key)) continue;
    return {
      key,
      teamId: team.id,
      coachId: hc.id,
      text: say(
        SNN_RUMOR,
        {
          city: team.city,
          nickname: team.name,
          coach: `${hc.firstName} ${hc.lastName}`,
          winless: !!r && r.w === 0 && r.t === 0,
          run: RUN[n] ?? 'more than ten',
        },
        { key, slot: 'rumor' },
      ),
    };
  }
  return null;
}
