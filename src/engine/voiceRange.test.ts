/**
 * The head coach's voice has range (0.5.2): each bank a weekly letter fills most weeks has at least three lines each of
 * his three styles can say in a typical case, and a terse coach and a warm one don't say the same things. The facts
 * below are the typical cases, written by hand.
 */
import { describe, expect, it } from 'vitest';
import { headCoachStyle, type CoachSheet, type ManSheet, type MomentSheet } from './castSheet';
import { createLeague } from './generate';
import { CLOCK, CLOSING, LINK, OPENING, RESULT_MAN, RESULT_ROOM, STILL_WAITING, TEAMMATE_NOTE } from './coachWeekVoice';
import type { ManFact, Style } from './meetings/facts';
import { CONDUCT_READ } from './conductVoice';
import { BENCH_STILL } from './benchVoice';
import { PLAN_BEHIND, PLAN_HOW, PLAN_WHO, PLAN_YOURS, REPORT, TOOK, type PlanFact } from './meetings/voice';
import { WHAT, WHO, type FormerFacts } from './formerVoice';
import type { Line } from './voice';

const STYLES: Style[] = ['terse', 'plain', 'warm'];

/** For a voice with one style (the director's): the lines `say` chooses among, those that fit at the most specific level. */
export function bankCount<C>(bank: readonly Line<C>[], fact: C): number {
  const fits = bank.filter((l) => !l.when || l.when(fact));
  const top = Math.max(...fits.map((l) => l.reads ?? 0));
  return fits.filter((l) => (l.reads ?? 0) === top).length;
}

/** For each style, the lines whose condition passes on the fact in that style; whether terse and warm differ. */
export function bankRange<C extends { style?: Style }>(
  bank: readonly Line<C>[],
  fact: C,
): { counts: Record<Style, number>; differs: boolean } {
  const fits = (st: Style) => bank.filter((l) => !l.when || l.when({ ...fact, style: st }));
  const counts = Object.fromEntries(STYLES.map((st) => [st, fits(st).length])) as Record<Style, number>;
  const terse = new Set(fits('terse'));
  const warm = fits('warm');
  return { counts, differs: warm.length !== terse.size || warm.some((l) => !terse.has(l)) };
}

const man: ManSheet = {
  id: 1,
  first: 'Matt',
  last: 'Barnes',
  pos: 'offensive lineman',
  years: 'a third-year player',
  role: 'starter',
  captain: false,
  personality: null,
  loud: false,
  calm: false,
  lean: null,
  tier: null,
  sound: null,
  friends: [],
  feud: null,
  mentor: null,
  mentee: null,
  habit: null,
  lastSeason: null,
  backFromInjury: false,
  finalYear: false,
  rookieDeal: false,
  underpaid: false,
  asks: 'first',
  lastAnswer: null,
  kept: false,
  broken: false,
  dispute: false,
  draftedHere: false,
  homecoming: false,
  grudgeGame: false,
  mood: null,
  reason: null,
};
const mf: ManFact = {
  id: 1,
  first: 'Matt',
  last: 'Barnes',
  years: 'a third-year player',
  starting: true,
  rookieDeal: false,
  finalYear: true,
};
const coach: CoachSheet = { name: 'Mike Kennedy', style: 'plain', motto: '', isNew: false, word: 'steady' };
const moment: MomentSheet = {
  record: 'losing',
  streak: { kind: 'lost', games: 'three' },
  lastGame: null,
  rival: false,
  seasonOver: false,
  week: 'regular',
};
const plan: PlanFact & Record<string, unknown> = {
  style: 'plain',
  scope: 'OL',
  noun: 'the offensive line',
  kind: 'trouble',
  topic: 'snaps',
  dealMen: [mf],
  snapsMan: mf,
  record: 'even',
  losingRun: false,
  credibility: 'steady',
  approach: 'straight',
  backing: 'snaps',
  timing: 'monday',
};

const CASES: [string, readonly Line<never>[], { style: Style } & Record<string, unknown>][] = [
  ['OPENING', OPENING as never, { style: 'plain', moment, coach, items: 2, asks: 0, result: false, closing: false }],
  [
    'LINK',
    LINK as never,
    { style: 'plain', man, share: 'part', kind: 'deal', noun: 'the offensive line', word: 'Down' },
  ],
  ['CLOCK', CLOCK as never, { style: 'plain', kind: 'deal', at: 'half', man }],
  ['CLOSING', CLOSING as never, { style: 'plain', kind: 'deal', beat: 'kept', man }],
  ['STILL_WAITING', STILL_WAITING as never, { style: 'plain', man }],
  [
    'RESULT_MAN',
    RESULT_MAN as never,
    { style: 'plain', man, outcome: 'lands', named: false, nowDown: false, topic: 'none' },
  ],
  ['RESULT_ROOM', RESULT_ROOM as never, { style: 'plain', noun: 'the offensive line', then: 'Down', now: 'Settled' }],
  ['REPORT', REPORT as never, { ...plan, topic: 'none', backing: 'words', word: 'Down' }],
  ['TOOK', TOOK as never, { style: 'plain', names: 'Collins and Ruiz', many: true, how: 'well' }],
  ['PLAN_WHO', PLAN_WHO as never, plan],
  ['PLAN_HOW', PLAN_HOW as never, plan],
  ['PLAN_BEHIND', PLAN_BEHIND as never, plan],
  ['PLAN_YOURS', PLAN_YOURS as never, plan],
  [
    'TEAMMATE_NOTE',
    TEAMMATE_NOTE as never,
    { style: 'plain', man, noun: 'the offensive line', rookie: false, veteran: false },
  ],
  [
    'CONDUCT_READ',
    CONDUCT_READ as never,
    {
      style: 'plain',
      kind: 'curfew',
      last: 'Holmes',
      times: 0,
      clean: true,
      starter: true,
      rookie: false,
      veteran: false,
      inSeason: true,
    },
  ],
  [
    'BENCH_STILL',
    BENCH_STILL as never,
    {
      style: 'plain',
      man,
      other: null,
      by: 'you',
      backFromInjury: false,
      role: 'holder',
      weeksOpen: 'one',
      otherAsked: false,
      better: false,
    },
  ],
];

describe("the head coach's range", () => {
  it.each(CASES)('%s has three lines a style, and the styles differ', (_, bank, fact) => {
    const r = bankRange(bank as readonly Line<{ style?: Style }>[], fact);
    expect(r.counts.terse).toBeGreaterThanOrEqual(3);
    expect(r.counts.plain).toBeGreaterThanOrEqual(3);
    expect(r.counts.warm).toBeGreaterThanOrEqual(3);
    expect(r.differs).toBe(true);
  });

  it('has a plain style with the chair empty', () => {
    const l = createLeague({ seed: 'range' });
    const hc = Object.values(l.coaches).find((c) => c.teamId === l.userTeamId && c.role === 'headCoach')!;
    hc.teamId = null;
    expect(headCoachStyle(l)).toBe('plain');
  });
});

const former: FormerFacts = {
  name: 'Marcus Hall',
  who: 'Marcus Hall',
  whom: 'Marcus Hall',
  coach: false,
  job: 'offensive lineman',
  city: 'Buffalo',
  years: 'three seasons',
  starts: 3,
  round: null,
  captain: false,
  how: 'traded',
  retired: false,
  career: 'nine seasons',
  withYou: 'three',
  withN: 3,
  whole: false,
  team: 'Barracudas',
  teamCity: 'Miami',
  award: 'Defensive Player of the Year',
  reached: 'the divisional round',
  words: 'gave up 2 sacks and 11 pressures in 17 games',
  role: 'defensive coordinator',
  midseason: false,
};

describe("the director's range on former players", () => {
  it.each([
    ['a starter traded away', WHO, former],
    ['your pick who started', WHO, { ...former, round: 'first' }],
    ['a captain', WHO, { ...former, captain: true }],
    ['your pick who never started', WHO, { ...former, round: 'second', starts: 0 }],
    ['a retired player', WHO, { ...former, retired: true, how: null }],
    ['a retired player who only played for you', WHO, { ...former, retired: true, how: null, whole: true }],
    ['a coach', WHO, { ...former, coach: true, job: 'defensive coordinator' }],
    ['a standout season', WHAT.standout, former],
    ['a move during the season', WHAT.moved, { ...former, midseason: true }],
    ['a title', WHAT.title, former],
    ['first-team All-League', WHAT.allLeague, former],
  ] as const)('%s has three lines', (_, bank, fact) => {
    expect(bankCount(bank as readonly Line<FormerFacts>[], fact)).toBeGreaterThanOrEqual(3);
  });
});
