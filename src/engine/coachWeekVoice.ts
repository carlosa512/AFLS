/**
 * The head coach's weekly letter in his own words (docs/superpowers/specs/2026-11-09-storylines-design.md, section 3):
 * the headline of a story, how the week ties together, what came before with a man, a man's story feeding his room,
 * a clock running down, a story closing, an ask still open, the meeting set, and how a meeting went from where each
 * man is now. Banks read through `say`: the most specific line that fits wins, and every line is true to the facts its
 * `when` reads. An NFL head coach writing to his GM: short, flat, direct, dry, never chatty. No numerals, no engine
 * words, nothing about ratings, and no line says a meeting fixed anything. Types only from the cast sheet, so this
 * file stays a leaf.
 */
import { talkAnswer, type CoachSheet, type ManSheet, type MomentSheet } from './castSheet';
import { verb } from './meetings/voice';
import type { Style } from './meetings/facts';
import { CAUSE_OF } from './playerTalks';
import type { UnitWord } from './standing';
import type { Backing, BeatKind, MeetingScope, MeetingTopic, StoryKind, TalkCause, Timing } from './types';
import type { Line } from './voice';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const poss = (name: string) => `${name}'s`;
/** "the D-line is", "the receivers are". */
const isOf = (noun: string) => verb(noun, 'is', 'are');
const wasOf = (noun: string) => verb(noun, 'was', 'were');

const WORDS = [
  'zero',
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
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
  'twenty-one',
  'twenty-two',
];
/** The cast sheet's "in week 8" as the coach says it: no numeral in a letter. */
const whenOf = (when: string) => when.replace(/week (\d+)/, (_, n) => `week ${WORDS[Number(n)] ?? 'later'}`);

/** What a man's grievance is about, in the coach's words. */
const THING: Record<TalkCause, string> = {
  deal: 'his deal',
  snaps: 'his snaps',
  losing: 'the losing',
  feud: 'the feud',
  benched: 'his job',
  form: 'where he stands',
};
/** The grievance behind his top mood reason, when it is one of the four he can ask about. */
const causeOf = (man: ManSheet): TalkCause | null => (man.reason ? (CAUSE_OF[man.reason] ?? null) : null);
const FLOOR = new Set(['Poor', 'Very poor', 'Abysmal']);
/** He reads Poor or worse now. */
export const readsDown = (man: ManSheet): boolean => !!man.mood && FLOOR.has(man.mood);

// ───────── the headline: a story and its newest beat, in a few words ─────────

export interface StoryFact {
  kind: StoryKind;
  beat: BeatKind;
  /** The beat's short reason or reply (a room's word, a dispute's kind). */
  how?: string;
  man?: ManSheet;
  /** A feud's other man, by last name. */
  mate?: string;
  /** A room as the coach names it: "the D-line". */
  noun?: string;
  /** A coach, by last name. */
  coach?: string;
}

const MAN_KINDS: readonly StoryKind[] = ['deal', 'snaps', 'benched', 'losing', 'form'];
const isMan = (f: StoryFact) => MAN_KINDS.includes(f.kind) && !!f.man;
const on = (kind: StoryKind, beat: BeatKind, text: (f: StoryFact) => string): Line<StoryFact> => ({
  when: (f) => f.kind === kind && f.beat === beat && (kind === 'room' || kind === 'staff' || !!f.man),
  reads: 2,
  text,
});
const last = (f: StoryFact) => f.man!.last;
const room = (f: StoryFact) => f.noun ?? 'the room';
const coachOf = (f: StoryFact) => f.coach ?? 'The coach';

export const HEADLINE: readonly Line<StoryFact>[] = [
  on('deal', 'asked', (f) => `${poss(last(f))} deal`),
  on('deal', 'answered', (f) => `${poss(last(f))} deal: your answer`),
  on('deal', 'promised', (f) => `${poss(last(f))} deal: your word`),
  on('deal', 'commitment', (f) => `${poss(last(f))} deal: the talks`),
  on('deal', 'kept', (f) => `${poss(last(f))} deal: kept`),
  on('deal', 'broken', (f) => `${poss(last(f))} deal: broken`),
  on('deal', 'settled', (f) => `${last(f)} signed`),
  on('snaps', 'asked', (f) => `${poss(last(f))} snaps`),
  on('snaps', 'answered', (f) => `${poss(last(f))} snaps: your answer`),
  on('snaps', 'promised', (f) => `${poss(last(f))} snaps: your word`),
  on('snaps', 'commitment', (f) => `${poss(last(f))} snaps: the plan`),
  on('snaps', 'kept', (f) => `${last(f)} got his snaps`),
  on('snaps', 'broken', (f) => `${poss(last(f))} snaps: broken`),
  on('snaps', 'swapped', (f) => `${poss(last(f))} job`),
  on('benched', 'sat', (f) => `${last(f)} benched`),
  on('benched', 'satAgain', (f) => `${last(f)} sits again`),
  on('benched', 'backIn', (f) => `${last(f)} is back in`),
  on('benched', 'swapped', (f) => `${poss(last(f))} job`),
  on('benched', 'asked', (f) => `${poss(last(f))} job`),
  on('benched', 'cleared', (f) => `${last(f)} is cleared`),
  on('benched', 'settled', (f) => `${poss(last(f))} job is settled`),
  on('form', 'asked', (f) => `Where ${last(f)} stands`),
  on('form', 'answered', (f) => `Where ${last(f)} stands: your answer`),
  on('losing', 'asked', (f) => `${last(f)} on the losing`),
  on('losing', 'answered', (f) => `${last(f)} on the losing: your answer`),
  on('losing', 'lifted', (f) => `${last(f)} is past the losing`),
  // A dispute is the man's, whichever of his stories it landed on.
  {
    when: (f) => isMan(f) && f.beat === 'dispute' && f.how === 'holdIn',
    reads: 3,
    text: (f) => `${last(f)} is holding in`,
  },
  {
    when: (f) => isMan(f) && f.beat === 'dispute' && f.how === 'holdOut',
    reads: 3,
    text: (f) => `${last(f)} is holding out`,
  },
  {
    when: (f) => isMan(f) && f.beat === 'dispute' && f.how === 'trade',
    reads: 3,
    text: (f) => `${last(f)} wants a trade`,
  },
  {
    when: (f) => isMan(f) && f.beat === 'leaked' && f.how === 'agent',
    reads: 3,
    text: (f) => `${poss(last(f))} agent went public`,
  },
  { when: (f) => isMan(f) && f.beat === 'leaked', reads: 2, text: (f) => `${poss(last(f))} request is public` },
  { when: (f) => isMan(f) && f.beat === 'disputeEnd', reads: 2, text: (f) => `${poss(last(f))} dispute is over` },
  { when: (f) => isMan(f) && f.beat === 'left', reads: 2, text: (f) => `${last(f)} has left` },
  on('feud', 'started', (f) => `${last(f)} and ${f.mate ?? 'a teammate'}`),
  on('feud', 'asked', (f) => `${last(f)} and ${f.mate ?? 'a teammate'}: the feud`),
  on('feud', 'ended', (f) => `${last(f)} and ${f.mate ?? 'a teammate'}: over`),
  on('feud', 'left', (f) => `${last(f)} and ${f.mate ?? 'a teammate'}: one has left`),
  on('room', 'turned', (f) => cap(room(f))),
  on('room', 'eased', (f) => `${cap(room(f))}: easing`),
  on('room', 'recovered', (f) => `${cap(room(f))} ${isOf(room(f))} back`),
  on('room', 'suggested', (f) => `A word with ${room(f)}`),
  on('room', 'held', (f) => `${cap(room(f))}: we met`),
  on('room', 'passed', (f) => `${cap(room(f))}: not now`),
  on('room', 'commitment', (f) => `${cap(room(f))}: what we told them`),
  on('room', 'kept', (f) => `${cap(room(f))}: we kept our word`),
  on('room', 'broken', (f) => `${cap(room(f))}: we broke our word`),
  on('room', 'ended', (f) => `${cap(room(f))}: quiet now`),
  { when: (f) => f.kind === 'staff' && f.beat === 'worn', reads: 3, text: () => 'My word with the players' },
  {
    when: (f) => f.kind === 'staff' && f.beat === 'doubt' && f.how === 'lost',
    reads: 3,
    text: (f) => `${coachOf(f)} has lost his players`,
  },
  on('staff', 'doubt', (f) => `Doubts about ${coachOf(f)}`),
  on('staff', 'warned', (f) => `${coachOf(f)}: a warning`),
  on('staff', 'notice', (f) => `${coachOf(f)}: on notice`),
  on('staff', 'stood', (f) => `${coachOf(f)}: we stood behind him`),
  on('staff', 'recovered', (f) => `${coachOf(f)} has his players back`),
  on('staff', 'relieved', (f) => `${coachOf(f)} relieved`),
  on('staff', 'left', (f) => `${coachOf(f)} has left`),
  // The plainest thing that names the subject, for a beat no line above knows.
  { when: (f) => isMan(f), reads: 1, text: (f) => `${poss(last(f))} ${f.kind === 'deal' ? 'deal' : 'situation'}` },
  { when: (f) => f.kind === 'feud' && !!f.man, reads: 1, text: (f) => `${last(f)} and ${f.mate ?? 'a teammate'}` },
  { when: (f) => f.kind === 'room', reads: 1, text: (f) => cap(room(f)) },
  { when: (f) => f.kind === 'staff', reads: 1, text: (f) => `${coachOf(f)} and the staff` },
  { text: () => 'This week' },
];

// ───────── the opening: the week tied together ─────────

export interface OpeningFact {
  moment: MomentSheet;
  coach: CoachSheet;
  /** Items the letter tells besides its asks. */
  items: number;
  /** Asks in it that wait on your answer. */
  asks: number;
  /** Two of the week's stories are linked: a room and the man feeding it. */
  link?: { noun: string; man: string; word: 'Down' | 'Split' };
  /** The top story's kind and the man or room it is about. */
  top?: { kind: StoryKind; man?: string; noun?: string };
  /** Last step's meeting is told in this letter. */
  result: boolean;
  /** A story closed this week. */
  closing: boolean;
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

/** A room's read in the letter's words: a Split room is "divided", as the position coaches and the Locker Room say it. */
const lowerWord = (w: 'Down' | 'Split') => (w === 'Split' ? 'divided' : 'down');

export const OPENING: readonly Line<OpeningFact>[] = [
  {
    when: (f) => !!f.link,
    reads: 4,
    text: (f) =>
      `${cap(f.link!.noun)} ${isOf(f.link!.noun)} ${lowerWord(f.link!.word)}, and part of it is ${f.link!.man}.`,
  },
  {
    when: (f) => !!f.link,
    reads: 4,
    text: (f) => `${f.link!.man} is part of why ${f.link!.noun} ${isOf(f.link!.noun)} ${lowerWord(f.link!.word)}.`,
  },
  {
    when: (f) => !!f.link && f.moment.streak?.kind === 'lost',
    reads: 5,
    text: (f) =>
      `We've lost ${f.moment.streak!.games} straight, and ${f.link!.noun} ${isOf(f.link!.noun)} ${lowerWord(f.link!.word)}. Part of that is ${f.link!.man}.`,
  },
  {
    when: (f) => f.moment.week === 'deadline' && f.top?.kind === 'deal' && !!f.top.man,
    reads: 3,
    text: (f) => `It's deadline week, and ${poss(f.top!.man!)} deal can't wait.`,
  },
  {
    when: (f) => f.moment.week === 'deadline' && f.asks > 0,
    reads: 2,
    text: () => `It's deadline week, and some of this needs an answer from you.`,
  },
  {
    when: (f) => f.moment.week === 'deadline',
    reads: 1,
    text: () => `It's deadline week.`,
  },
  {
    when: (f) => f.moment.seasonOver && f.asks > 0,
    reads: 3,
    text: () => `The season is over, and some players still need an answer from you.`,
  },
  {
    when: (f) => f.moment.seasonOver,
    reads: 2,
    text: () => `The season is over, and a few things are still open.`,
  },
  {
    when: (f) => f.moment.seasonOver,
    reads: 2,
    text: () => `Our season is done, and some things are still open with the players.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'lost',
    reads: 2,
    text: (f) => `We've lost ${f.moment.streak!.games} straight.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'lost',
    reads: 2,
    text: (f) => `That's ${f.moment.streak!.games} losses in a row.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'won',
    reads: 2,
    text: (f) => `We've won ${f.moment.streak!.games} straight.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'won',
    reads: 2,
    text: (f) => `That's ${f.moment.streak!.games} wins in a row.`,
  },
  {
    when: (f) => f.moment.week === 'camp',
    reads: 2,
    text: () => `Camp is under way.`,
  },
  {
    when: (f) => f.moment.week === 'bye',
    reads: 2,
    text: () => `It's the bye week.`,
  },
  {
    when: (f) => f.moment.rival,
    reads: 1,
    text: () => `We play a division rival next.`,
  },

  // His style on the commonest openings (0.5.2).
  {
    when: (f) => f.moment.streak?.kind === 'lost' && f.style === 'terse',
    reads: 2,
    text: (f) => `We've lost ${f.moment.streak!.games} in a row, and I'm not accepting it.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'lost' && f.style === 'terse',
    reads: 2,
    text: (f) => `That's ${f.moment.streak!.games} straight losses, and it stops now.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'lost' && f.style === 'warm',
    reads: 2,
    text: (f) => `We've lost ${f.moment.streak!.games} straight, and I know the players feel it.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'lost' && f.style === 'warm',
    reads: 2,
    text: (f) => `It's been ${f.moment.streak!.games} losses in a row, and it's wearing on everyone.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'lost' && (f.style ?? 'plain') === 'plain',
    reads: 2,
    text: (f) => `We've lost ${f.moment.streak!.games} in a row, and we have to stop it this week.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'won' && f.style === 'terse',
    reads: 2,
    text: (f) => `We've won ${f.moment.streak!.games} straight, and nobody here is satisfied.`,
  },
  {
    when: (f) => f.moment.streak?.kind === 'won' && f.style === 'warm',
    reads: 2,
    text: (f) => `We've won ${f.moment.streak!.games} straight, and the players are enjoying it.`,
  },
];

// ───────── the others of a room who said the same ─────────

export interface SameFact {
  /** The last names of the men of the room, besides the one quoted. */
  names: string[];
}

const nameList = (names: string[]) =>
  names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** One sentence of the coach's for the men of a room who asked about the losing besides the one quoted. */
export const SAME: readonly Line<SameFact>[] = [
  { when: (f) => f.names.length > 0, reads: 1, text: (f) => `${nameList(f.names)} said the same.` },
  { when: (f) => f.names.length > 0, reads: 1, text: (f) => `${nameList(f.names)} came to me about it too.` },
  {
    when: (f) => f.names.length > 0,
    reads: 1,
    text: (f) => `${nameList(f.names)} ${f.names.length === 1 ? 'feels' : 'feel'} the same way.`,
  },
  {
    when: (f) => f.names.length > 0,
    reads: 1,
    text: (f) => `${nameList(f.names)} ${f.names.length === 1 ? 'has' : 'have'} raised it as well.`,
  },
  { when: (f) => f.names.length > 0, reads: 1, text: (f) => `${nameList(f.names)} told me the same.` },
  { when: (f) => f.names.length > 0, reads: 1, text: (f) => `${nameList(f.names)} asked me the same thing.` },
  { text: () => '' },
];

// ───────── what came before with a man ─────────

export interface BeforeFact {
  man: ManSheet;
  /** What he is asking about now: "about this before" holds only when his last answer was about the same. */
  cause?: TalkCause;
}

/** His last answer was about what he is asking now (or the sheet does not say). */
const sameAsk = (f: BeforeFact) => !f.cause || !f.man.lastAnswer?.cause || f.man.lastAnswer.cause === f.cause;

/** The callback: what you told him last time, whether it held, and that he has been here before. */
export const BEFORE: readonly Line<BeforeFact>[] = [
  {
    when: (f) => f.man.broken,
    reads: 3,
    text: () => `You went back on your word to him once already, and he hasn't forgotten.`,
  },
  {
    when: (f) => f.man.broken,
    reads: 3,
    text: () => `The last promise we made him wasn't kept.`,
  },
  {
    when: (f) => f.man.broken,
    reads: 3,
    text: () => `He has a promise on file that we didn't keep.`,
  },
  {
    when: (f) => f.man.dispute,
    reads: 3,
    text: () => `He's already in a dispute with us, so this isn't a small thing.`,
  },
  {
    when: (f) => f.man.dispute,
    reads: 3,
    text: () => `He's in a dispute with the team right now.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'promise' && !f.man.kept && !f.man.broken,
    reads: 3,
    text: (f) => `${cap(whenOf(f.man.lastAnswer!.when))} you gave him your word, and he's still waiting on it.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'promise' && !f.man.kept && !f.man.broken,
    reads: 3,
    text: (f) =>
      `You told him ${whenOf(f.man.lastAnswer!.when)} you would make it right, and nothing has come of it yet.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'promise' && f.man.kept && !f.man.broken,
    reads: 4,
    text: () => `You have kept your word to him this year.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'reassure',
    reads: 3,
    text: (f) => `You told him to be patient ${whenOf(f.man.lastAnswer!.when)}, and he's back about it.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'reassure',
    reads: 3,
    text: (f) => `${cap(whenOf(f.man.lastAnswer!.when))} you asked him to wait, and he's come back to me.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'firm',
    reads: 3,
    text: (f) => `You told him no ${whenOf(f.man.lastAnswer!.when)}, and he's back anyway.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'firm',
    reads: 3,
    text: (f) => `${cap(whenOf(f.man.lastAnswer!.when))} you turned him down, and that didn't settle it.`,
  },
  {
    when: (f) => talkAnswer(f.man)?.reply === 'ignored',
    reads: 3,
    text: (f) => `He never got an answer ${whenOf(f.man.lastAnswer!.when)}, and he's back.`,
  },
  {
    when: (f) => f.man.kept && !f.man.broken,
    reads: 2,
    text: () => `You kept your word to him before.`,
  },
  {
    when: (f) => f.man.asks === 'again' && sameAsk(f),
    reads: 2,
    text: () => `He's been to me about this more than once now.`,
  },
  {
    when: (f) => f.man.asks === 'second' && sameAsk(f),
    reads: 2,
    text: () => `He's been to me about this before.`,
  },
  {
    when: (f) => f.man.asks === 'second' && sameAsk(f),
    reads: 2,
    text: () => `He's raised it before.`,
  },
  { text: () => `He came to me with it.` },
  { text: () => `This isn't the first I've heard from him.` },
  { text: () => `He's been in my office before.` },
  { text: () => `I know him well enough to take this seriously.` },
];

// ───────── a man's story feeds his room ─────────

export interface LinkFact {
  man: ManSheet;
  share: 'part' | 'most';
  kind: StoryKind;
  /** The room as the coach names it. */
  noun: string;
  word: 'Down' | 'Split';
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

const ABOUT: Partial<Record<StoryKind, string>> = {
  deal: 'his deal',
  snaps: 'his snaps',
  benched: 'the benching',
  losing: 'the losing',
  feud: 'the feud',
  form: 'his form',
};
const aboutOf = (f: LinkFact) => ABOUT[f.kind] ?? 'his grievance';

/** The room's row when a man's story feeds it: who, how much of the room, and what it is about. */
export const LINK: readonly Line<LinkFact>[] = [
  {
    when: (f) => f.share === 'most' && f.man.tier === 'leader',
    reads: 3,
    text: (f) =>
      `${f.man.last} leads ${f.noun}, and ${aboutOf(f)} is most of what is wrong in there. They follow his mood.`,
  },
  {
    when: (f) => f.share === 'most',
    reads: 2,
    text: (f) =>
      `${f.man.last} is most of why ${f.noun} ${isOf(f.noun)} ${lowerWord(f.word)}. It's about ${aboutOf(f)}.`,
  },
  {
    when: (f) => f.share === 'most',
    reads: 2,
    text: (f) => `${cap(aboutOf(f))} is hurting ${f.noun}, and ${f.man.last} carries more of it than anyone.`,
  },
  {
    when: (f) => f.share === 'part' && f.man.tier === 'voice',
    reads: 3,
    text: (f) => `${f.man.last} is a voice in ${f.noun}, and ${aboutOf(f)} is spreading to the others through him.`,
  },
  {
    when: (f) => f.share === 'part' && f.man.sound === 'stirs',
    reads: 3,
    text: (f) => `${f.man.last} stirs ${f.noun} up, and right now that's ${aboutOf(f)}.`,
  },
  {
    when: (f) => f.share === 'part',
    reads: 2,
    text: (f) => `Part of it is ${f.man.last}, and the cause is ${aboutOf(f)}.`,
  },
  {
    when: (f) => f.share === 'part',
    reads: 2,
    text: (f) =>
      `${f.man.last} isn't all of it, but ${aboutOf(f)} is part of why ${f.noun} ${isOf(f.noun)} ${lowerWord(f.word)}.`,
  },
  { text: (f) => `${f.man.last} is part of the trouble in ${f.noun}.` },

  {
    when: (f) => f.share === 'part' && f.style === 'terse',
    reads: 2,
    text: (f) =>
      `${cap(aboutOf(f))} has ${f.man.last} unhappy, and ${f.noun} ${isOf(f.noun)} ${lowerWord(f.word)} partly because of it.`,
  },
  {
    when: (f) => f.share === 'part' && f.style === 'warm',
    reads: 2,
    text: (f) => `${f.man.last} is struggling with ${aboutOf(f)}, and ${f.noun} ${verb(f.noun, 'feels', 'feel')} it.`,
  },
  {
    when: (f) => f.share === 'part' && f.style === 'warm',
    reads: 2,
    text: (f) => `I think ${aboutOf(f)} has ${f.man.last} down, and it's spreading to ${f.noun}.`,
  },
  {
    when: (f) => f.share === 'most' && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.man.last} and ${aboutOf(f)} are most of the trouble in ${f.noun}.`,
  },
  {
    when: (f) => f.share === 'most' && f.style === 'warm',
    reads: 2,
    text: (f) =>
      `${f.man.last} is having a hard time with ${aboutOf(f)}, and most of ${f.noun} ${verb(f.noun, 'feels', 'feel')} it with him.`,
  },
];

// ───────── a clock: halfway and due ─────────

export interface ClockFact {
  kind: StoryKind;
  at: 'half' | 'due';
  man?: ManSheet;
  /** The room, for a promise made to it. */
  noun?: string;
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

const clockOn = (kind: StoryKind, at: ClockFact['at'], text: (f: ClockFact) => string): Line<ClockFact> => ({
  when: (f) => f.kind === kind && f.at === at && (kind === 'room' || !!f.man),
  reads: 2,
  text,
});

export const CLOCK: readonly Line<ClockFact>[] = [
  clockOn('deal', 'half', (f) => `We're halfway through the time we gave on ${poss(f.man!.last)} deal.`),
  clockOn('deal', 'half', (f) => `We're halfway on ${poss(f.man!.last)} deal, and nothing has closed it.`),
  clockOn('deal', 'due', (f) => `${poss(f.man!.last)} deal comes due soon.`),
  clockOn('deal', 'due', (f) => `Time is nearly up on ${poss(f.man!.last)} deal.`),
  clockOn('snaps', 'half', (f) => `We're halfway on ${poss(f.man!.last)} snaps.`),
  clockOn('snaps', 'due', (f) => `${poss(f.man!.last)} snaps come due soon. The depth chart is the answer.`),
  clockOn('room', 'half', (f) => `We're halfway on what we told ${f.noun ?? 'the room'}.`),
  clockOn('room', 'half', (f) => `Half the time we gave ${f.noun ?? 'the room'} is gone.`),
  clockOn('room', 'due', (f) => `Time is nearly up on what we told ${f.noun ?? 'the room'}.`),
  clockOn('room', 'due', (f) => `${cap(f.noun ?? 'the room')} ${isOf(f.noun ?? 'the room')} owed an answer soon.`),
  { when: (f) => f.at === 'half', reads: 1, text: () => `We're halfway on a promise.` },
  { when: (f) => f.at === 'due', reads: 1, text: () => `A promise comes due soon.` },
  { text: () => `Time is running short on a promise.` },

  {
    when: (f) => f.kind === 'deal' && f.at === 'half' && !!f.man && f.style === 'terse',
    reads: 2,
    text: (f) => `Half the time on ${poss(f.man!.last)} deal is gone.`,
  },
  {
    when: (f) => f.kind === 'deal' && f.at === 'half' && !!f.man && f.style === 'warm',
    reads: 2,
    text: (f) => `We're halfway on ${poss(f.man!.last)} deal, and I'd like to give him good news soon.`,
  },
  {
    when: (f) => f.kind === 'deal' && f.at === 'due' && !!f.man && f.style === 'terse',
    reads: 2,
    text: (f) => `${poss(f.man!.last)} deal is due.`,
  },
  {
    when: (f) => f.kind === 'deal' && f.at === 'due' && !!f.man && f.style === 'warm',
    reads: 2,
    text: (f) => `${poss(f.man!.last)} deal comes due soon, and he's counting on us.`,
  },
];

// ───────── a story closing ─────────

export interface ClosingFact {
  kind: StoryKind;
  beat: BeatKind;
  man?: ManSheet;
  mate?: string;
  noun?: string;
  coach?: string;
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

const closes = (kind: StoryKind, beat: BeatKind, text: (f: ClosingFact) => string): Line<ClosingFact> => ({
  // A line about a man names him, and one about a coach names him: no line says "He" for nobody.
  when: (f) => f.kind === kind && f.beat === beat && (kind === 'room' || (kind === 'staff' ? !!f.coach : !!f.man)),
  reads: 2,
  text,
});
const who = (f: ClosingFact) => f.man!.last;
const roomOf = (f: ClosingFact) => f.noun ?? 'the room';

export const CLOSING: readonly Line<ClosingFact>[] = [
  closes('deal', 'kept', (f) => `We kept our word on ${poss(who(f))} deal.`),
  closes('deal', 'broken', (f) => `We missed on ${poss(who(f))} deal.`),
  closes('deal', 'settled', (f) => `${who(f)} is signed, so that one is closed.`),
  closes('deal', 'left', (f) => `${who(f)} has left, so his deal is closed.`),
  closes('snaps', 'kept', (f) => `${who(f)} got the snaps we promised.`),
  closes('snaps', 'broken', (f) => `${who(f)} didn't get the snaps we promised.`),
  closes('snaps', 'left', (f) => `${who(f)} has left, so the question of his snaps is closed.`),
  // A benching closes in its own bank (`BENCH_CLOSE`), which knows both men and how it ended.
  closes('losing', 'lifted', (f) => `${who(f)} is past the losing.`),
  closes('losing', 'left', (f) => `${who(f)} has left, so his complaint about the losing is closed.`),
  closes('feud', 'ended', (f) => `The feud between ${who(f)} and ${f.mate ?? 'his teammate'} is over.`),
  closes('feud', 'left', (f) => `One of ${who(f)} and ${f.mate ?? 'his teammate'} has left, so the feud is over.`),
  closes('room', 'recovered', (f) => `${cap(roomOf(f))} ${isOf(roomOf(f))} out of trouble.`),
  closes('room', 'recovered', (f) => `${cap(roomOf(f))} ${isOf(roomOf(f))} steady again, and that one is closed.`),
  closes('room', 'ended', (f) => `Nothing is left open on ${roomOf(f)}.`),
  closes('room', 'ended', (f) => `I have nothing open with ${roomOf(f)} for now.`),
  closes('room', 'ended', (f) => `There's nothing more to settle with ${roomOf(f)}.`),
  closes('room', 'ended', (f) => `${cap(roomOf(f))} ${isOf(roomOf(f))} quiet, and I mean to keep it that way.`),
  closes('room', 'recovered', (f) => `${cap(roomOf(f))} ${isOf(roomOf(f))} through the worst of it.`),
  closes('staff', 'recovered', (f) => `${f.coach} has his players back.`),
  closes('staff', 'relieved', (f) => `${f.coach} has been relieved, and that one is closed.`),
  closes('staff', 'left', (f) => `${f.coach} has left us.`),
  // A row about a room or a coach has no name over it in the letter, so its sentence names it.
  { when: (f) => f.kind === 'staff' && !!f.coach, reads: 1, text: (f) => `Nothing is left open with ${f.coach}.` },
  { when: (f) => f.kind === 'room', reads: 1, text: (f) => `I have nothing more to report on ${roomOf(f)}.` },
  { text: () => `That one is closed.` },
  { text: () => `That one is behind us.` },
  { text: () => `We can stop worrying about that one.` },
  { text: () => `That's settled for now.` },

  {
    when: (f) => f.kind === 'deal' && f.beat === 'kept' && !!f.man && f.style === 'terse',
    reads: 2,
    text: (f) => `${poss(f.man!.last)} deal is done, as we said it would be.`,
  },
  {
    when: (f) => f.kind === 'deal' && f.beat === 'kept' && !!f.man && f.style === 'warm',
    reads: 2,
    text: (f) => `We kept our word to ${f.man!.last} on his deal, and he knows it.`,
  },
  {
    when: (f) => f.kind === 'snaps' && f.beat === 'kept' && !!f.man && f.style === 'warm',
    reads: 2,
    text: (f) => `${f.man!.last} got the snaps we promised, and he's happy about it.`,
  },
  {
    when: (f) => f.kind === 'snaps' && f.beat === 'kept' && !!f.man && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.man!.last} got his snaps, and that's done.`,
  },
];

// ───────── an ask still open ─────────

export interface StillFact {
  man: ManSheet;
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

export const STILL_WAITING: readonly Line<StillFact>[] = [
  {
    when: (f) => f.man.dispute,
    reads: 3,
    text: (f) => `${f.man.last} is still waiting on you, and he's already in a dispute with us.`,
  },
  {
    when: (f) => f.man.asks !== 'first',
    reads: 2,
    text: (f) => `${f.man.last} has come to me before. Now he's waiting on you again.`,
  },
  {
    when: (f) => f.man.asks !== 'first',
    reads: 2,
    text: (f) => `This isn't the first time for ${f.man.last}, and he still has no answer.`,
  },
  { text: (f) => `${f.man.last} is still waiting on your answer.` },
  { text: (f) => `${f.man.last} asked earlier and has heard nothing from you.` },
  { text: (f) => `${f.man.last} hasn't had an answer from you yet.` },

  { when: (f) => f.style === 'terse', reads: 1, text: (f) => `${f.man.last} still wants an answer from you.` },
  {
    when: (f) => f.style === 'terse',
    reads: 1,
    text: (f) => `${f.man.last} is still waiting, and he needs an answer.`,
  },
  { when: (f) => f.style === 'terse', reads: 1, text: (f) => `${f.man.last} is still waiting to hear from you.` },
  { when: (f) => f.style === 'plain', reads: 1, text: (f) => `${f.man.last} is still waiting on your answer.` },
  { when: (f) => f.style === 'plain', reads: 1, text: (f) => `${f.man.last} hasn't had an answer from you yet.` },
  { when: (f) => f.style === 'plain', reads: 1, text: (f) => `${f.man.last} asked earlier and hasn't heard back.` },
  { when: (f) => f.style === 'warm', reads: 1, text: (f) => `${f.man.last} is still hoping to hear from you.` },
  {
    when: (f) => f.style === 'warm',
    reads: 1,
    text: (f) => `${f.man.last} asked me again whether you'd had a chance to think about it.`,
  },
  {
    when: (f) => f.style === 'warm',
    reads: 1,
    text: (f) => `${f.man.last} is being patient, but he'd like an answer.`,
  },
];

// ───────── after Go ahead ─────────

export interface SetFact {
  timing: Timing;
  scope: MeetingScope;
  noun: string;
  backing: Backing;
}

const TIMING: Record<Timing, string> = {
  afterGame: 'after the game',
  monday: 'Monday in the film room',
  wednesday: 'Wednesday before practice',
};

export const SET_FOR: readonly Line<SetFact>[] = [
  {
    when: (f) => f.timing === 'afterGame',
    reads: 1,
    text: () => `The meeting is set for after the game, and I'll tell you how it went.`,
  },
  {
    when: (f) => f.timing === 'afterGame',
    reads: 1,
    text: (f) => `I'll talk to ${f.noun} after the game. You'll hear how it went.`,
  },
  {
    when: (f) => f.timing === 'monday',
    reads: 1,
    text: () => `The meeting is set for Monday in the film room, and I'll tell you how it went.`,
  },
  {
    when: (f) => f.timing === 'monday',
    reads: 1,
    text: (f) => `I'll meet ${f.noun} on Monday in the film room. You'll hear how it went.`,
  },
  {
    when: (f) => f.timing === 'wednesday',
    reads: 1,
    text: () => `The meeting is set for Wednesday before practice, and I'll tell you how it went.`,
  },
  {
    when: (f) => f.timing === 'wednesday',
    reads: 1,
    text: (f) => `I'll meet ${f.noun} on Wednesday before practice. You'll hear how it went.`,
  },
  { text: (f) => `The meeting is set for ${TIMING[f.timing]}, and I'll tell you how it went.` },
];

// ───────── the result, a week on ─────────

export interface ResultFact {
  man: ManSheet;
  outcome: 'lands' | 'bristles' | 'none';
  /** The commitment named him. */
  named: boolean;
  /** He reads Poor or worse now. */
  nowDown: boolean;
  topic: MeetingTopic;
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

const thing = (f: ResultFact) => {
  const c = causeOf(f.man);
  return c ? THING[c] : null;
};
const hasThing = (f: ResultFact) => f.nowDown && causeOf(f.man) !== null;

/** One man, by where he is now against how he took it then, and why. */
export const RESULT_MAN: readonly Line<ResultFact>[] = [
  {
    when: (f) => f.outcome === 'lands' && f.nowDown && hasThing(f),
    reads: 4,
    text: (f) => `${f.man.last} heard it, but he's down now over ${thing(f)}, which a meeting doesn't change.`,
  },
  {
    when: (f) => f.outcome === 'lands' && f.nowDown && hasThing(f),
    reads: 4,
    text: (f) => `${f.man.last} took it well and he's down now. That's ${thing(f)}, not the meeting.`,
  },
  {
    when: (f) => f.outcome === 'lands' && f.nowDown && hasThing(f) && f.named,
    reads: 5,
    text: (f) => `${f.man.last} knows what we promised. He's down over ${thing(f)} now, and he's waiting on us.`,
  },
  {
    when: (f) => f.outcome === 'lands' && f.nowDown,
    reads: 3,
    text: (f) => `${f.man.last} took it well, but he's down now.`,
  },
  {
    when: (f) => f.outcome === 'lands' && f.named && f.topic === 'deal' && !f.nowDown,
    reads: 4,
    text: (f) => `${f.man.last} heard what we're doing about his deal, and he's happier for it.`,
  },
  {
    when: (f) => f.outcome === 'lands' && f.named && !f.nowDown,
    reads: 3,
    text: (f) => `${f.man.last} heard what we're going to do, and he's happier.`,
  },
  {
    when: (f) => f.outcome === 'lands' && !f.nowDown,
    reads: 2,
    text: (f) => `${f.man.last} heard it, and he's happier now.`,
  },
  {
    when: (f) => f.outcome === 'lands' && !f.nowDown,
    reads: 2,
    text: (f) => `${f.man.last} took it well, and he's fine now.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && f.nowDown && hasThing(f),
    reads: 4,
    text: (f) => `${f.man.last} didn't like it, and he's down now. It's ${thing(f)}, not the room.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && f.nowDown && hasThing(f),
    reads: 4,
    text: (f) => `${f.man.last} bristled, and ${thing(f)} is what is bothering him now.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && f.nowDown,
    reads: 3,
    text: (f) => `${f.man.last} didn't like it, and he's down now.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && !f.nowDown,
    reads: 2,
    text: (f) => `${f.man.last} bristled at the time, but he's come around since.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && !f.nowDown,
    reads: 2,
    text: (f) => `${f.man.last} didn't like it then. He's all right now.`,
  },
  {
    when: (f) => f.outcome === 'none' && f.nowDown && hasThing(f),
    reads: 4,
    text: (f) => `${f.man.last} didn't move either way. He's down over ${thing(f)} now.`,
  },
  {
    when: (f) => f.outcome === 'none' && f.nowDown,
    reads: 3,
    text: (f) => `${f.man.last} sat through it. He's down now.`,
  },
  {
    when: (f) => f.outcome === 'none' && f.named,
    reads: 2,
    text: (f) => `${f.man.last} took it without a word. We still owe him.`,
  },
  {
    when: (f) => f.outcome === 'none' && !f.nowDown,
    reads: 1,
    text: (f) => `${f.man.last} took it without a word. He's all right.`,
  },
  { text: (f) => `There's nothing more to report on ${f.man.last}.` },

  {
    when: (f) => f.outcome === 'lands' && !f.nowDown && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.man.last} got the message, and he's fine now.`,
  },
  {
    when: (f) => f.outcome === 'lands' && !f.nowDown && f.style === 'plain',
    reads: 2,
    text: (f) => `${f.man.last} listened, and he's fine now.`,
  },
  {
    when: (f) => f.outcome === 'lands' && !f.nowDown && f.style === 'warm',
    reads: 2,
    text: (f) => `${f.man.last} was glad we talked, and he's doing fine now.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && !f.nowDown && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.man.last} didn't like hearing it. He's over it now.`,
  },
  {
    when: (f) => f.outcome === 'bristles' && !f.nowDown && f.style === 'warm',
    reads: 2,
    text: (f) => `${f.man.last} didn't like it at first, and we talked it through after.`,
  },
];

export interface ResultRoomFact {
  noun: string;
  /** The room's word when the meeting was held, when it was in trouble. */
  then: 'Split' | 'Down' | null;
  /** Its read now. */
  now: UnitWord | null;
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
}

const bad = (w: UnitWord | 'Split' | 'Down' | null) => w === 'Down' || w === 'Split';

/** "it" for a room named in the singular, "they" for a plural one. */
const they = (noun: string) => (isOf(noun) === 'is' ? 'it' : 'they');

/** The room by its read now against its read then. */
export const RESULT_ROOM: readonly Line<ResultRoomFact>[] = [
  {
    when: (f) => bad(f.then) && f.now === 'Tight',
    reads: 3,
    text: (f) =>
      `${cap(f.noun)} ${isOf(f.noun)} tight now. ${cap(they(f.noun))} ${wasOf(f.noun)} ${lowerWord(f.then!)} when we met.`,
  },
  {
    when: (f) => bad(f.then) && f.now !== null && !bad(f.now),
    reads: 3,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} steadier than ${they(f.noun)} ${wasOf(f.noun)} when we met.`,
  },
  {
    when: (f) => bad(f.then) && f.now !== null && !bad(f.now),
    reads: 3,
    text: (f) =>
      `${cap(f.noun)} ${wasOf(f.noun)} ${lowerWord(f.then!)} when we met, and ${they(f.noun)} ${isOf(f.noun)} not now.`,
  },
  {
    when: (f) => f.then === 'Down' && f.now === 'Split',
    reads: 3,
    text: (f) =>
      `${cap(f.noun)} ${wasOf(f.noun)} down when we met. Now ${they(f.noun)} ${isOf(f.noun)} divided, which is a different problem.`,
  },
  {
    when: (f) => f.then === 'Split' && f.now === 'Down',
    reads: 3,
    text: (f) =>
      `${cap(f.noun)} ${wasOf(f.noun)} divided when we met. Now ${they(f.noun)} ${isOf(f.noun)} down, which is worse.`,
  },
  {
    when: (f) => bad(f.then) && f.now === f.then,
    reads: 3,
    text: (f) => `Nothing has changed, and ${f.noun} ${isOf(f.noun)} still ${lowerWord(f.then!)}.`,
  },
  {
    when: (f) => bad(f.then) && f.now === f.then,
    reads: 3,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} where ${they(f.noun)} started, ${lowerWord(f.then!)}.`,
  },
  {
    when: (f) => !bad(f.then) && bad(f.now),
    reads: 2,
    text: (f) =>
      `${cap(f.noun)} ${isOf(f.noun)} ${lowerWord(f.now as 'Down' | 'Split')} now, and ${they(f.noun)} ${wasOf(f.noun)} not when we met. I'm watching it.`,
  },
  {
    when: (f) => f.now === 'Tight' || f.now === 'Settled',
    reads: 1,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} ${f.now === 'Tight' ? 'tight' : 'settled'} now.`,
  },
  {
    when: (f) => f.now === 'Restless',
    reads: 1,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} restless, which isn't trouble yet.`,
  },
  {
    when: (f) => f.now !== null,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} ${f.now === 'Split' ? 'divided' : f.now!.toLowerCase()} now.`,
  },

  {
    when: (f) => bad(f.then) && f.now !== null && !bad(f.now) && f.style === 'terse',
    reads: 3,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} steadier now.`,
  },
  {
    when: (f) => bad(f.then) && f.now !== null && !bad(f.now) && f.style === 'plain',
    reads: 3,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} doing better than when we met.`,
  },
  {
    when: (f) => bad(f.then) && f.now !== null && !bad(f.now) && f.style === 'warm',
    reads: 3,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} doing better since we talked, and I'm glad to see it.`,
  },
  {
    when: (f) => f.now === 'Settled' || f.now === 'Tight',
    reads: 1,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} getting along well this week.`,
  },
  {
    when: (f) => (f.now === 'Settled' || f.now === 'Tight') && f.style === 'terse',
    reads: 1,
    text: (f) => `No problems in ${f.noun} right now.`,
  },
  {
    when: (f) => (f.now === 'Settled' || f.now === 'Tight') && f.style === 'warm',
    reads: 1,
    text: (f) => `${cap(f.noun)} ${isOf(f.noun)} getting along well, and I'm glad to see it.`,
  },
];

/** What the coverage note reads: the man, the unit SNN wrote about, and how he carries himself (words only). */
export interface CoverageFact {
  last: string;
  noun: string;
  calm: boolean;
  loud: boolean;
  captain: boolean;
}
/**
 * The head coach on a man whose unit SNN has just called a problem: that he has seen it, and how he has taken it, from
 * his character in words. A note with nothing to answer.
 */
export const COVERAGE: Line<CoverageFact>[] = [
  {
    when: (f) => f.captain,
    reads: 2,
    text: (f) =>
      `${f.last} has seen what is being written about the ${f.noun}. He's told the others to ignore it, and they listen to him.`,
  },
  {
    when: (f) => f.calm,
    reads: 1,
    text: (f) => `${f.last} has seen what is being written about the ${f.noun}. It hasn't changed how he works.`,
  },
  {
    when: (f) => f.loud,
    reads: 1,
    text: (f) =>
      `${f.last} has seen what is being written about the ${f.noun}. He hasn't kept quiet about it, and I would rather that than have him say nothing.`,
  },
  {
    text: (f) =>
      `${f.last} has seen what is being written about the ${f.noun}. He hasn't brought it to me, and I haven't raised it.`,
  },
];

// ───────── a teammate everyone likes: inside-the-team news, your team only (0.5.2) ─────────

/** What a teammate note reads: the player, his room by name, and the head coach's style. */
export interface TeammateFact {
  man: ManSheet;
  style: Style;
  /** His position group as the coach names it ("the offensive line"). */
  noun: string;
  rookie: boolean;
  /** Five seasons or more in the league. */
  veteran: boolean;
}

const full = (f: TeammateFact) => `${f.man.first} ${f.man.last}`;
const as = (st: Style) => (f: TeammateFact) => f.style === st;

export const TEAMMATE_NOTE: readonly Line<TeammateFact>[] = [
  {
    when: (f) => f.rookie,
    reads: 2,
    text: (f) =>
      `${full(f)} has been great for ${f.noun}. He's a rookie, and the veterans already like having him around.`,
  },
  {
    when: (f) => f.rookie && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.man.last} is a rookie, and the veterans already trust him.`,
  },
  {
    when: (f) => f.rookie && f.style === 'warm',
    reads: 2,
    text: (f) => `${full(f)} is only a rookie, and he's already one of the most popular players on the team.`,
  },
  {
    when: (f) => f.veteran,
    reads: 2,
    text: (f) => `${full(f)} has been around a long time, and the younger players go to him for advice.`,
  },
  {
    when: (f) => f.veteran && f.style === 'warm',
    reads: 2,
    text: (f) => `The younger players in ${f.noun} go to ${full(f)} for everything, and he always makes time for them.`,
  },
  {
    when: (f) => f.man.captain,
    reads: 2,
    text: (f) => `The players listen to ${full(f)}, and it's easy to see why he's a captain.`,
  },
  {
    when: as('terse'),
    reads: 1,
    text: (f) => `${full(f)} has been good for ${f.noun}. The players like having him around.`,
  },
  { when: as('terse'), reads: 1, text: (f) => `${full(f)} is popular with ${f.noun}, and he's earned it.` },
  {
    when: as('terse'),
    reads: 1,
    text: (f) => `${full(f)} does things the right way, and ${f.noun} ${verb(f.noun, 'notices', 'notice')} it.`,
  },
  {
    when: as('plain'),
    reads: 1,
    text: (f) => `${full(f)} has been great for ${f.noun}. The players like having him around.`,
  },
  { when: as('plain'), reads: 1, text: (f) => `${full(f)} has become one of the most liked players on the team.` },
  { when: as('plain'), reads: 1, text: (f) => `${full(f)} is the kind of teammate the players want next to them.` },
  {
    when: as('warm'),
    reads: 1,
    text: (f) => `${full(f)} has been great for ${f.noun}. Everyone likes having him around.`,
  },
  {
    when: as('warm'),
    reads: 1,
    text: (f) => `${full(f)} looks out for everyone in ${f.noun}, and the players love him for it.`,
  },
  {
    when: as('warm'),
    reads: 1,
    text: (f) => `I want you to know about ${full(f)}. He's the kind of teammate everyone wants.`,
  },
];

// ───────── from practice: the quiet week's notes (0.5.2) ─────────

/** What a practice note reads: the player, his group as the coach names it, the position he is learning, his style. */
export interface PracticeFact {
  style?: Style;
  man?: ManSheet;
  noun?: string;
  /** The position he is learning, in words ("linebacker"), and how far along he is. */
  learning?: { pos: string; ready: boolean };
  /** The last game's opponent, by nickname ("the Steamers"). */
  opp?: string;
}

const pname = (f: PracticeFact) => `${f.man!.first} ${f.man!.last}`;
const st = (s: Style) => (f: PracticeFact) => (f.style ?? 'plain') === s;

/** A young player of ours who has taken a step since a year ago (`growthSince`): `big` a real step, else a little. */
export const ALONG: readonly Line<PracticeFact & { big: boolean }>[] = [
  { when: (f) => f.big, text: (f) => `${pname(f)} has taken a real step this year.` },
  {
    when: (f) => f.big && st('terse')(f),
    text: (f) => `${pname(f)} is a better player than he was a year ago, and it shows in practice.`,
  },
  {
    when: (f) => f.big && st('warm')(f),
    text: (f) => `${pname(f)} has taken a real step this year, and it's been fun to watch.`,
  },
  { when: (f) => f.big && st('plain')(f), text: (f) => `${pname(f)} has made real progress over the past year.` },
  { when: (f) => !f.big, text: (f) => `${pname(f)} has come on a little this year.` },
  { when: (f) => !f.big && st('terse')(f), text: (f) => `${pname(f)} is a little better than he was a year ago.` },
  {
    when: (f) => !f.big && st('warm')(f),
    text: (f) => `${pname(f)} keeps working, and he's a little better than he was a year ago.`,
  },
];

/** A player learning a new position, by how far along he is. */
export const LEARNING: readonly Line<PracticeFact>[] = [
  {
    when: (f) => !!f.learning?.ready,
    reads: 1,
    text: (f) => `${pname(f)} is ready to play ${f.learning!.pos} whenever we need him.`,
  },
  {
    when: (f) => !!f.learning?.ready && st('warm')(f),
    reads: 1,
    text: (f) => `${pname(f)} has really taken to ${f.learning!.pos}, and he's ready when we need him.`,
  },
  {
    when: (f) => !!f.learning && !f.learning.ready,
    text: (f) => `${pname(f)} is getting more comfortable at ${f.learning!.pos} every week.`,
  },
  {
    when: (f) => !!f.learning && !f.learning.ready && st('terse')(f),
    text: (f) => `${pname(f)} is still learning ${f.learning!.pos}, and he's getting there.`,
  },
  {
    when: (f) => !!f.learning && !f.learning.ready && st('warm')(f),
    text: (f) => `${pname(f)} has been patient learning ${f.learning!.pos}, and it's starting to pay off.`,
  },
];

/** The last game's standout of ours, one line, no numbers. */
export const STANDOUT: readonly Line<PracticeFact>[] = [
  { text: (f) => `${pname(f)} was our best player against ${f.opp}.` },
  { when: st('terse'), text: (f) => `${pname(f)} played well against ${f.opp}, and I told him so.` },
  {
    when: st('warm'),
    text: (f) => `${pname(f)} played a great game against ${f.opp}, and the players let him know it.`,
  },
];

/** How the team is using the bye. */
export const BYE: readonly Line<PracticeFact>[] = [
  { when: st('terse'), text: () => `We're using the bye to clean up our mistakes and get healthy.` },
  { when: st('terse'), text: () => `The bye is for fixing what we've gotten wrong so far.` },
  { when: st('plain'), text: () => `We're using the bye to rest the players who need it and work on the basics.` },
  {
    when: st('plain'),
    text: () => `The players get some time off this week, and the coaches are going over the season so far.`,
  },
  { when: st('warm'), text: () => `I gave the players a few days off for the bye, and they've earned them.` },
  {
    when: st('warm'),
    text: () => `The bye came at a good time, and the players are getting some rest with their families.`,
  },
];

/** Rookies of ours who hold a starting job (`holdsJob`), named together: `names` ("Dunn and Thomas"), `many`. */
export const ROOKIE_ROLE: readonly Line<PracticeFact & { names: string; many: boolean }>[] = [
  { when: (f) => !f.many, text: (f) => `${f.names} is starting as a rookie, and the coaches trust him.` },
  {
    when: (f) => !f.many && st('terse')(f),
    text: (f) => `${f.names} is a rookie, and he's earned his spot in the lineup.`,
  },
  {
    when: (f) => !f.many && st('warm')(f),
    text: (f) => `${f.names} is starting as a rookie, and he's handled it well.`,
  },
  { when: (f) => f.many, text: (f) => `${f.names} are starting as rookies, and the coaches trust them.` },
  {
    when: (f) => f.many && st('terse')(f),
    text: (f) => `${f.names} are rookies, and they've earned their spots in the lineup.`,
  },
  {
    when: (f) => f.many && st('warm')(f),
    text: (f) => `${f.names} are starting as rookies, and they've handled it well.`,
  },
];

/** The quiet week's subject for each practice note: a few words. */
export const PRACTICE_HEAD = {
  along: (last: string) => `${last} is coming along`,
  rookie: (who: string) => (who === 'Our rookies' ? 'Our rookies' : `${who} as a rookie`),
  learning: (last: string, pos: string) => `${last} at ${pos}`,
  star: (last: string) => `${last} last week`,
  bye: () => 'The bye week',
};
