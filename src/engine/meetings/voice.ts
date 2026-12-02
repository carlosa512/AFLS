import type { Approach, Backing, MeetingTopic, Moment, Timing } from '../types';
import type { Line } from '../voice';
import type { ManFact, Record3, Style, SuggestFact } from './facts';
import type { CredibilityRead } from './credibility';

/** A room's verb: "the receivers are", "the D-line is" (the plural nouns end in s). */
export const verb = (noun: string, one: string, many: string): string => (noun.endsWith('s') ? many : one);

/**
 * The head coach's words about meetings (L2, spec §5; the writing rules are L1's §6.2): a judgment with the fact behind
 * it, the man before the room, count like a coach, no digits, and nothing the engine doesn't do. A meeting buys time;
 * no line says it fixed a contract, a role or a feud. Lines vary by the coach's style: a disciplinarian terse, a
 * players' coach warmer.
 */

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Sanders's", "Hill's". */
const possessive = (name: string) => `${name}'s`;
const both = (a: ManFact, b: ManFact) => `${a.last} and ${b.last}`;
const list = (men: ManFact[]) =>
  men.length === 1
    ? men[0].last
    : `${men
        .slice(0, -1)
        .map((m) => m.last)
        .join(', ')} and ${men.at(-1)!.last}`;

// ───────── his read of a room in trouble, before his plan ─────────

/** Who and what: the opening line of a trouble letter. */
export const READ_LEAD: readonly Line<SuggestFact>[] = [
  // A room turning on whoever runs its side (L4).
  {
    when: (f) => !!f.coord && !!f.driver,
    reads: 3,
    text: (f) =>
      `${f.driver!.first} ${f.driver!.last} has been stirring up ${f.noun} about ${f.coord!.last}'s calls, and ${verb(f.noun, "it's", "they're")} listening.`,
  },
  {
    when: (f) => !!f.coord?.lost,
    reads: 2,
    text: (f) => `${cap(f.noun)} ${verb(f.noun, 'has', 'have')} stopped believing in ${f.coord!.last}.`,
  },
  {
    when: (f) => !!f.coord,
    reads: 2,
    text: (f) => `${cap(f.noun)} ${verb(f.noun, 'has', 'have')} doubts about ${f.coord!.last}'s calls.`,
  },
  {
    when: (f) => !!f.driver && f.topic === 'deal',
    reads: 2,
    text: (f) =>
      `${f.driver!.first} ${f.driver!.last} is unhappy about his deal, and ${f.noun} ${verb(f.noun, 'is', 'are')} hearing about it.`,
  },
  {
    when: (f) => !!f.driver && f.topic === 'snaps',
    reads: 2,
    text: (f) =>
      `${f.driver!.first} ${f.driver!.last} wants more snaps, and he's making sure ${f.noun} ${verb(f.noun, 'knows', 'know')} it.`,
  },
  {
    when: (f) => !!f.feud,
    reads: 2,
    text: (f) =>
      `${f.feud![0].first} ${f.feud![0].last} and ${f.feud![1].first} ${f.feud![1].last} aren't getting on, and ${f.noun} ${verb(f.noun, 'is', 'are')} picking sides.`,
  },
  {
    when: (f) => f.scope === 'team' && f.losingRun,
    reads: 2,
    text: () => `We keep losing, and it's affecting the whole team.`,
  },
  {
    when: (f) => f.topic === 'losing',
    reads: 1,
    text: (f) => `The losing is getting to ${f.noun}.`,
  },
  {
    when: (f) => f.topic === 'deal' && f.dealMen.length >= 2,
    reads: 1,
    text: (f) =>
      `${cap(list(f.dealMen))} want new deals, and ${f.noun} ${verb(f.noun, 'is', 'are')} talking about little else.`,
  },
  {
    when: (f) => f.topic === 'deal' && f.dealMen.length === 1,
    reads: 1,
    text: (f) => `${f.dealMen[0].first} ${f.dealMen[0].last} wants a new deal, and the room knows it.`,
  },
  {
    when: (f) => f.topic === 'snaps' && !!f.snapsMan,
    reads: 1,
    text: (f) => `${f.snapsMan!.first} ${f.snapsMan!.last} wants more snaps, and the room knows it.`,
  },
  {
    when: (f) => f.word === 'Down',
    reads: 1,
    text: (f) => `${cap(f.noun)} ${verb(f.noun, 'is', 'are')} down.`,
  },
  {
    when: (f) => !!f.asked && f.topic === 'none' && !f.word,
    reads: 1,
    text: () => `Nothing in there needs dealing with right now.`,
  },
  // After "You asked about the secondary", the noun again would echo.
  {
    text: (f) => (f.asked ? `Something is bothering them.` : `Something is bothering ${f.noun}.`),
  },
  {
    text: (f) =>
      f.asked ? `I don't like what I'm seeing in there.` : `I don't like what I'm seeing from ${f.noun} lately.`,
  },
  {
    text: (f) => (f.asked ? `There's something in there that needs saying.` : `Something with ${f.noun} needs saying.`),
  },
  {
    text: (f) =>
      f.asked ? `They need to hear from me.` : `${cap(f.noun)} ${verb(f.noun, 'needs', 'need')} to hear from me.`,
  },
];

/** Why the man driving it matters: his years, his job, his deal. */
export const READ_WHY: readonly Line<SuggestFact>[] = [
  {
    when: (f) => !!f.driver?.starting && !!f.driver.rookieDeal && f.topic === 'deal',
    reads: 3,
    text: (f) =>
      `He's ${f.driver!.years} starting for us on a rookie wage, and when he talks the younger players listen.`,
  },
  {
    when: (f) => !!f.driver?.starting,
    reads: 2,
    text: (f) => `He's ${f.driver!.years} and he starts, so when he talks the room listens.`,
  },
  {
    when: (f) => !!f.driver,
    reads: 1,
    text: (f) => `He's ${f.driver!.years}, and the room listens to him.`,
  },
  { text: () => '' },
];

/** Where the room stands, and why it won't sort itself out. */
export const READ_ROOM: readonly Line<SuggestFact>[] = [
  {
    when: (f) => f.word === 'Split' && !!f.driver && f.topic === 'deal' && !!f.driver.finalYear,
    reads: 4,
    text: (f) =>
      `Half ${f.noun} ${verb(f.noun, 'is', 'are')} fine. ${f.driver!.last} and the players around him aren't, and with his deal running out it won't settle by itself.`,
  },
  {
    when: (f) => f.word === 'Split' && !!f.driver,
    reads: 3,
    text: (f) =>
      `Half ${f.noun} ${verb(f.noun, 'is', 'are')} fine. ${f.driver!.last} and the players around him aren't.`,
  },
  {
    when: (f) => f.word === 'Split',
    reads: 2,
    text: (f) =>
      `Half ${f.noun} ${verb(f.noun, "is fine and half isn't", "are fine and half aren't")}, and they know it.`,
  },
  {
    when: (f) => f.word === 'Down',
    reads: 2,
    text: () => `Nobody in that room is happy right now.`,
  },
  { text: () => '' },
];

// ───────── his plan: a meeting he holds himself (0.5.2) ─────────

/** What his plan reads: the suggestion's facts and what he chose. */
export type PlanFact = SuggestFact & { approach: Approach; backing: Backing; timing: Timing };

const WHEN: Record<Timing, string> = {
  afterGame: 'right after the game',
  monday: 'on Monday',
  wednesday: 'on Wednesday',
};
const when = (f: PlanFact) => WHEN[f.timing];
const are = (f: PlanFact) => verb(f.noun, 'is', 'are');
const style = (st: Style) => (f: PlanFact) => f.kind !== 'moment' && f.style === st;
const moment = (m: Moment) => (f: PlanFact) => f.kind === 'moment' && f.moment === m;

/** Who and when. A calendar moment says why now; trouble says who. */
export const PLAN_WHO: readonly Line<PlanFact>[] = [
  {
    when: moment('camp'),
    reads: 3,
    text: () => `Camp opens this week, so I'm getting the whole team together to set the tone.`,
  },
  { when: moment('camp'), reads: 3, text: () => `Before camp starts, the whole team is hearing from me.` },
  {
    when: moment('newCoach'),
    reads: 3,
    text: () => `It's my first week with this group, so they'll hear from me before anything else.`,
  },
  { when: moment('newCoach'), reads: 3, text: () => `I'm new here, and the players are hearing from me first thing.` },
  {
    when: moment('deadline'),
    reads: 3,
    text: () => `It's deadline week and we're still in it, so I'm talking to the team before the trade calls start.`,
  },
  {
    when: moment('deadline'),
    reads: 3,
    text: () => `With the deadline here, I'm getting the team together so nobody reads the rumors as the plan.`,
  },
  {
    when: moment('push'),
    reads: 3,
    text: () => `We've got something to play for now, so I'm getting the team together before the last stretch.`,
  },
  {
    when: moment('push'),
    reads: 3,
    text: () => `We're in the race, and I'm talking to the team before the last stretch starts.`,
  },
  {
    when: moment('final'),
    reads: 3,
    text: () => `There's one game left, and I'm talking to the team the night before.`,
  },
  { when: moment('final'), reads: 3, text: () => `The night before the final, the team is hearing from me.` },
  {
    when: moment('end'),
    reads: 3,
    text: () => `The season's over, and I'm getting the team together before they scatter.`,
  },
  { when: moment('end'), reads: 3, text: () => `Before everyone heads home, I'm talking to the team one more time.` },
  { when: style('terse'), reads: 1, text: (f) => `I'm meeting with ${f.noun} ${when(f)}.` },
  { when: style('terse'), reads: 1, text: (f) => `I've called ${f.noun} in ${when(f)}.` },
  { when: style('terse'), reads: 1, text: (f) => `${cap(f.noun)} ${are(f)} in the film room with me ${when(f)}.` },
  { when: style('terse'), reads: 1, text: (f) => `I'm sitting ${f.noun} down ${when(f)}.` },
  { when: style('plain'), reads: 1, text: (f) => `I'm sitting down with ${f.noun} ${when(f)}.` },
  { when: style('plain'), reads: 1, text: (f) => `I'll meet with ${f.noun} ${when(f)} in the film room.` },
  { when: style('plain'), reads: 1, text: (f) => `${cap(f.noun)} ${are(f)} hearing from me ${when(f)}.` },
  { when: style('plain'), reads: 1, text: (f) => `I've set up a meeting with ${f.noun} ${when(f)}.` },
  { when: style('warm'), reads: 1, text: (f) => `I'm getting ${f.noun} together ${when(f)}.` },
  { when: style('warm'), reads: 1, text: (f) => `I want some time with ${f.noun}, so we're meeting ${when(f)}.` },
  { when: style('warm'), reads: 1, text: (f) => `I'm bringing ${f.noun} in to talk ${when(f)}.` },
  {
    when: style('warm'),
    reads: 1,
    text: (f) => `${cap(f.noun)} and I are going to sit down ${when(f)} and talk it through.`,
  },
  { when: (f) => f.kind !== 'moment', reads: 0, text: (f) => `I'm talking to ${f.noun} ${WHEN[f.timing]}.` },
  { when: (f) => f.kind !== 'moment', reads: 0, text: (f) => `${cap(f.noun)} and I have a meeting ${WHEN[f.timing]}.` },
  { when: (f) => f.kind !== 'moment', reads: 0, text: (f) => `I'm getting time with ${f.noun} ${WHEN[f.timing]}.` },
];

const by = (a: Approach, st?: Style) => (f: PlanFact) => f.approach === a && (!st || f.style === st);

/** How he'll put it, in his style. */
export const PLAN_HOW: readonly Line<PlanFact>[] = [
  { when: by('straight', 'terse'), reads: 2, text: () => `I'll tell them where things stand and what I expect.` },
  { when: by('straight', 'terse'), reads: 2, text: () => `They'll get it straight from me.` },
  { when: by('straight', 'terse'), reads: 2, text: () => `I won't soften it for them.` },
  {
    when: by('straight', 'plain'),
    reads: 2,
    text: () => `I'm going to be straight with them about where things stand.`,
  },
  { when: by('straight', 'plain'), reads: 2, text: () => `I'll tell them plainly what I'm seeing.` },
  { when: by('straight', 'plain'), reads: 2, text: () => `They'll hear exactly where things stand.` },
  {
    when: by('straight', 'warm'),
    reads: 2,
    text: () => `I'll be honest with them about where things stand, and I'll listen too.`,
  },
  {
    when: by('straight', 'warm'),
    reads: 2,
    text: () => `I'm going to tell them the truth and give them a chance to answer.`,
  },
  { when: by('straight', 'warm'), reads: 2, text: () => `I'll be straight with them, and I'll hear them out.` },
  {
    when: (f) => f.approach === 'callout' && !!f.driver,
    reads: 3,
    text: (f) => `${f.driver!.last} has been stirring this up, and I'm calling him out in front of them.`,
  },
  {
    when: (f) => f.approach === 'callout' && !!f.driver,
    reads: 3,
    text: (f) => `I'm naming ${f.driver!.last} in front of everyone. He's been part of the problem.`,
  },
  {
    when: (f) => f.approach === 'callout' && !!f.driver,
    reads: 3,
    text: (f) => `${f.driver!.last} is going to hear about it with the others in the room.`,
  },
  {
    when: by('callout'),
    reads: 2,
    text: () => `Whoever has been stirring this up is going to hear it in front of everyone.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style !== 'warm',
    reads: 3,
    text: (f) => `${f.leader!.last} will speak first. They listen to him.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style !== 'warm',
    reads: 3,
    text: (f) => `I'm asking ${f.leader!.last} to say it. They'll take it better from him.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style !== 'warm',
    reads: 3,
    text: (f) => `${f.leader!.last} is going to lead it, and I'll back him up.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style === 'warm',
    reads: 3,
    text: (f) => `I'd rather ${f.leader!.last} lead it. He's the one they listen to.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style === 'warm',
    reads: 3,
    text: (f) => `${f.leader!.last} is going to do most of the talking, and I'll be there with him.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style === 'warm',
    reads: 3,
    text: (f) => `I've asked ${f.leader!.last} to speak for me. It means more coming from him.`,
  },
  { when: by('losing', 'terse'), reads: 2, text: () => `We'll talk about the losing and what has to change.` },
  {
    when: by('losing', 'terse'),
    reads: 2,
    text: () => `I'll tell them nobody gets to blame anyone else for the losing.`,
  },
  { when: by('losing', 'terse'), reads: 2, text: () => `I'll tell them the losing is on all of us, me first.` },
  { when: by('losing', 'plain'), reads: 2, text: () => `I'll talk to them about the losing and what we do about it.` },
  {
    when: by('losing', 'plain'),
    reads: 2,
    text: () => `I'm going to own the losing with them and tell them what changes.`,
  },
  { when: by('losing', 'plain'), reads: 2, text: () => `We're going to talk about the losing directly.` },
  {
    when: by('losing', 'warm'),
    reads: 2,
    text: () => `I'll tell them the losing is on me as much as anyone, and we'll work through it together.`,
  },
  {
    when: by('losing', 'warm'),
    reads: 2,
    text: () => `I want them to know I see how hard they're working, losing or not.`,
  },
  {
    when: by('losing', 'warm'),
    reads: 2,
    text: () => `We'll talk about the losing, and I'll make sure they know it's on all of us.`,
  },
  {
    when: by('standard', 'terse'),
    reads: 2,
    text: () => `I'll remind them what we expect, and that it doesn't change.`,
  },
  { when: by('standard', 'terse'), reads: 2, text: () => `They'll hear the standard again.` },
  { when: by('standard', 'terse'), reads: 2, text: () => `I'm going to remind them how we do things here.` },
  { when: by('standard', 'plain'), reads: 2, text: () => `I'm going to remind them what we expect from them.` },
  { when: by('standard', 'plain'), reads: 2, text: () => `I'll go over what we expect, week in and week out.` },
  { when: by('standard', 'plain'), reads: 2, text: () => `I'll go back over what we expect from them.` },
  {
    when: by('standard', 'warm'),
    reads: 2,
    text: () => `I'll remind them what we expect, and that I believe they can do it.`,
  },
  { when: by('standard', 'warm'), reads: 2, text: () => `I want them to remember what we said we'd be this year.` },
  { when: by('standard', 'warm'), reads: 2, text: () => `I'll remind them who we want to be, and that I'm with them.` },
  {
    when: (f) => f.approach === 'backHim' && !!f.coord,
    reads: 3,
    text: (f) => `I'm going to tell them I'm behind ${f.coord!.last}.`,
  },
  {
    when: (f) => f.approach === 'backHim' && !!f.coord,
    reads: 3,
    text: (f) => `They'll hear from me that ${f.coord!.last} has my full support.`,
  },
  {
    when: (f) => f.approach === 'backHim' && !!f.coord,
    reads: 3,
    text: (f) => `I'll make it clear that ${f.coord!.last} is staying, and that I trust him.`,
  },
  // Any coach, any style: the fallback when his own lines are used up this year.
  { when: by('straight'), reads: 1, text: () => `I'm going to tell them what I'm seeing and what I need from them.` },
  { when: by('straight'), reads: 1, text: () => `I'll be direct with them.` },
  { when: by('straight'), reads: 1, text: () => `I'll tell them where I think we are.` },
  { when: by('losing'), reads: 1, text: () => `We'll talk about the losing and what each of us can do about it.` },
  { when: by('losing'), reads: 1, text: () => `I'll talk to them about the losing and keep it about the next game.` },
  { when: by('standard'), reads: 1, text: () => `I'll go over what we expect from them and why.` },
  { when: by('standard'), reads: 1, text: () => `I'll remind them of the standard we set in camp.` },
];

/** What is behind it: only snaps are ever his to promise. Words say nothing here. */
export const PLAN_BEHIND: readonly Line<PlanFact>[] = [
  {
    when: (f) => f.backing === 'snaps' && !!f.snapsMan,
    reads: 2,
    text: (f) => `${f.snapsMan!.last} is getting more snaps, and I'll tell him so.`,
  },
  {
    when: (f) => f.backing === 'snaps' && !!f.snapsMan,
    reads: 2,
    text: (f) => `I'm promising ${f.snapsMan!.last} more snaps, and I'll keep my word.`,
  },
  {
    when: (f) => f.backing === 'snaps' && !!f.snapsMan,
    reads: 2,
    text: (f) => `I'll tell ${f.snapsMan!.last} he's getting more snaps, and I'll make sure he does.`,
  },
  {
    when: (f) => f.backing === 'snaps' && !!f.snapsMan && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.snapsMan!.last} gets more snaps this week, and I'll tell him myself.`,
  },
  {
    when: (f) => f.backing === 'snaps' && !!f.snapsMan && f.style === 'warm',
    reads: 2,
    text: (f) => `I'm giving ${f.snapsMan!.last} more snaps. He's earned a look.`,
  },
];

/** A contract in it: the money is yours, and he says he promised nothing. */
export const PLAN_YOURS: readonly Line<PlanFact>[] = [
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'terse',
    reads: 2,
    text: (f) => `${possessive(f.dealMen[0].last)} contract is your call, so I'm promising him nothing on it.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'terse',
    reads: 2,
    text: (f) => `${f.dealMen[0].last} wants a new deal. That's your call, not mine.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'plain',
    reads: 2,
    text: (f) => `${f.dealMen[0].last} wants a new deal. That's your call, so I won't promise him anything on it.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'plain',
    reads: 2,
    text: (f) => `${possessive(f.dealMen[0].last)} contract is your call, and I'll tell him I can't speak to it.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'warm',
    reads: 2,
    text: (f) =>
      `I know ${f.dealMen[0].last} wants a new deal. That part is your call, and I'll tell him I can't promise it.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'warm',
    reads: 2,
    text: (f) =>
      `${f.dealMen[0].last} is hoping for a new deal. I'll tell him that's your call and not something I can promise.`,
  },
  {
    when: (f) => f.dealMen.length > 1,
    reads: 1,
    text: (f) => `${list(f.dealMen)} want new deals. That's your call, so I won't promise them anything on money.`,
  },
  {
    when: (f) => f.dealMen.length > 1,
    reads: 1,
    text: (f) => `The contracts for ${list(f.dealMen)} are your call, and I'll tell them I can't speak to money.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'terse',
    reads: 2,
    text: (f) => `Money is your call, and I'll tell ${f.dealMen[0].last} that.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'plain',
    reads: 2,
    text: (f) => `I won't make ${f.dealMen[0].last} any promise on his contract. That's your call.`,
  },
  {
    when: (f) => f.dealMen.length === 1 && f.style === 'warm',
    reads: 2,
    text: (f) => `I'll be honest with ${f.dealMen[0].last} that his contract is your call, not mine.`,
  },
];

// ───────── how it went: what he told them, in his own report (0.5.2) ─────────

/** What his report of a meeting reads: the plan's facts (who, the trouble, his approach) and when it was. */
export type ReportFact = PlanFact;

const at = (f: ReportFact) => WHEN[f.timing];
const trouble = (t: MeetingTopic) => (f: ReportFact) => f.kind === 'trouble' && f.topic === t;
const momentOf = (m: Moment) => (f: ReportFact) => f.kind === 'moment' && f.moment === m;

/**
 * What he told them, in plain reported speech tied to the meeting's own trouble: never a stock quote. The most specific
 * line wins: a leader or a player called out, then the trouble (whose contract, whose snaps, the losing, the feud, the
 * coordinator), then the calendar's moment, then his approach.
 */
export const REPORT: readonly Line<ReportFact>[] = [
  // A leader said it, or a player was called out.
  {
    when: (f) => f.approach === 'leader' && !!f.leader,
    reads: 5,
    text: (f) => `I had ${f.leader!.first} ${f.leader!.last} speak to ${f.noun} ${at(f)}, because they listen to him.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader,
    reads: 5,
    text: (f) => `${f.leader!.first} ${f.leader!.last} spoke to ${f.noun} for me ${at(f)}.`,
  },
  {
    when: (f) => f.approach === 'leader' && !!f.leader && f.style === 'warm',
    reads: 5,
    text: (f) =>
      `I let ${f.leader!.first} ${f.leader!.last} do most of the talking with ${f.noun} ${at(f)}, and I backed him up.`,
  },
  {
    when: (f) => f.approach === 'callout' && !!f.driver,
    reads: 5,
    text: (f) =>
      `I called ${f.driver!.first} ${f.driver!.last} out in front of ${f.noun} ${at(f)} for what he's been stirring up.`,
  },
  {
    when: (f) => f.approach === 'callout' && !!f.driver && f.style === 'terse',
    reads: 5,
    text: (f) => `I named ${f.driver!.first} ${f.driver!.last} in front of ${f.noun} ${at(f)}, and he knew why.`,
  },
  // The trouble itself.
  {
    when: (f) => trouble('deal')(f) && f.dealMen.length === 1,
    reads: 4,
    text: (f) =>
      `I met with ${f.noun} ${at(f)} and told them ${possessive(f.dealMen[0].last)} contract is between him and you, and it stays out of the film room.`,
  },
  {
    when: (f) => trouble('deal')(f) && f.dealMen.length === 1 && f.style === 'warm',
    reads: 4,
    text: (f) =>
      `I sat down with ${f.noun} ${at(f)} and told them I know ${f.dealMen[0].last} wants a new deal, but that's for him and you to settle.`,
  },
  {
    when: (f) => trouble('deal')(f) && f.dealMen.length > 1,
    reads: 4,
    text: (f) =>
      `I met with ${f.noun} ${at(f)} and told them the contracts of ${list(f.dealMen)} are for you to settle, and they stay off the field.`,
  },
  {
    when: (f) => trouble('deal')(f),
    reads: 3,
    text: (f) =>
      `I met with ${f.noun} ${at(f)} and told them contracts are your business, and they stay off the field.`,
  },
  {
    when: (f) => trouble('snaps')(f) && f.backing === 'snaps' && !!f.snapsMan,
    reads: 4,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them ${f.snapsMan!.last} is getting more snaps.`,
  },
  {
    when: (f) => trouble('snaps')(f) && !!f.snapsMan,
    reads: 3,
    text: (f) =>
      `I met with ${f.noun} ${at(f)} and told them ${f.snapsMan!.last} earns his snaps in practice like everyone else.`,
  },
  {
    when: (f) => trouble('snaps')(f),
    reads: 2,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them snaps are earned in practice.`,
  },
  {
    when: (f) => f.topic === 'losing' && f.style === 'warm',
    reads: 3,
    text: (f) =>
      `I sat down with ${f.noun} ${at(f)} and told them I see how hard they're working, and we'll turn it around together.`,
  },
  {
    when: (f) => f.topic === 'losing' && f.style === 'terse',
    reads: 3,
    text: (f) => `I told ${f.noun} ${at(f)} that nobody gets to blame anyone else for the losing.`,
  },
  {
    when: (f) => f.topic === 'losing',
    reads: 3,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them the losing is on all of us, starting with me.`,
  },
  {
    when: (f) => trouble('feud')(f) && !!f.feud,
    reads: 4,
    text: (f) =>
      `I met with ${f.noun} ${at(f)} and told ${both(f.feud![0], f.feud![1])} to settle their problem away from the field.`,
  },
  {
    when: (f) => f.topic === 'coordinator' && !!f.coord,
    reads: 4,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them I'm behind ${f.coord!.last}.`,
  },
  {
    when: (f) => f.topic === 'coordinator' && !!f.coord && f.style === 'warm',
    reads: 4,
    text: (f) =>
      `I talked with ${f.noun} ${at(f)} about their doubts, and I told them ${f.coord!.last} has my full support.`,
  },
  // A calendar moment.
  {
    when: momentOf('camp'),
    reads: 3,
    text: (f) => `I talked to the team ${at(f)} and told them what I expect from this camp.`,
  },
  {
    when: momentOf('newCoach'),
    reads: 3,
    text: (f) => `I talked to the team ${at(f)} and told them how I want things done here.`,
  },
  {
    when: momentOf('deadline'),
    reads: 3,
    text: (f) => `I talked to the team ${at(f)} and told them where we stand before the trade calls start.`,
  },
  {
    when: momentOf('push'),
    reads: 3,
    text: (f) => `I talked to the team ${at(f)} and told them what's at stake down the stretch.`,
  },
  {
    when: momentOf('final'),
    reads: 3,
    text: () => `I talked to the team the night before the final and told them to play the way they have all year.`,
  },
  {
    when: momentOf('end'),
    reads: 3,
    text: (f) => `I talked to the team ${at(f)} about what this season meant and what we need from next year.`,
  },
  // His approach, when nothing above fits.
  {
    when: (f) => f.approach === 'standard',
    reads: 1,
    text: (f) => `I met with ${f.noun} ${at(f)} and reminded them what we expect.`,
  },
  {
    when: (f) => f.style === 'terse',
    reads: 0,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them plainly what I've been seeing.`,
  },
  {
    when: (f) => f.style === 'warm',
    reads: 0,
    text: (f) => `I sat down with ${f.noun} ${at(f)} and asked them what's been bothering them.`,
  },
  { reads: 0, text: (f) => `I met with ${f.noun} ${at(f)} and told them what I've been seeing.` },
  // A room in trouble with no one cause: divided, or down.
  {
    when: (f) => f.word === 'Split' && f.topic === 'none',
    reads: 2,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them to settle their differences inside the room.`,
  },
  {
    when: (f) => f.word === 'Split' && f.topic === 'none' && f.style === 'terse',
    reads: 2,
    text: (f) => `I told ${f.noun} ${at(f)} that I won't have two camps in one room.`,
  },
  {
    when: (f) => f.word === 'Split' && f.topic === 'none' && f.style === 'warm',
    reads: 2,
    text: (f) => `I sat down with ${f.noun} ${at(f)} and asked them to talk out whatever is splitting them.`,
  },
  {
    when: (f) => f.word === 'Down' && f.topic === 'none',
    reads: 2,
    text: (f) => `I met with ${f.noun} ${at(f)} and told them I know they're frustrated, and the work doesn't change.`,
  },
  {
    when: (f) => f.word === 'Down' && f.topic === 'none' && f.style === 'terse',
    reads: 2,
    text: (f) => `I told ${f.noun} ${at(f)} that being frustrated is fine and being careless isn't.`,
  },
  {
    when: (f) => f.word === 'Down' && f.topic === 'none' && f.style === 'warm',
    reads: 2,
    text: (f) => `I sat down with ${f.noun} ${at(f)} and told them I can see they're frustrated and I'm with them.`,
  },
  {
    when: (f) => f.style === 'terse',
    reads: 0,
    text: (f) => `I had ${f.noun} in the film room ${at(f)} and told them what has to get better.`,
  },
  { when: (f) => f.style === 'terse', reads: 0, text: (f) => `I told ${f.noun} ${at(f)} exactly where they stand.` },
  {
    when: (f) => (f.style ?? 'plain') === 'plain',
    reads: 0,
    text: (f) => `I met with ${f.noun} ${at(f)} and went over what I need from them.`,
  },
  {
    when: (f) => (f.style ?? 'plain') === 'plain',
    reads: 0,
    text: (f) => `I talked to ${f.noun} ${at(f)} about where they are and where I want them.`,
  },
  {
    when: (f) => f.style === 'warm',
    reads: 0,
    text: (f) => `I spent time with ${f.noun} ${at(f)} and let them tell me what's on their minds.`,
  },
  {
    when: (f) => f.style === 'warm',
    reads: 0,
    text: (f) => `I talked with ${f.noun} ${at(f)} and made sure they know I'm on their side.`,
  },
];

/** Players who took it the same way, named together ("Collins and Ruiz took it well."); `many` when more than one. */
export const TOOK: readonly Line<{ style?: Style; names: string; many: boolean; how: 'well' | 'bristled' }>[] = [
  { when: (f) => f.how === 'well', text: (f) => `${f.names} took it well.` },
  { when: (f) => f.how === 'well' && f.style === 'terse', reads: 1, text: (f) => `${f.names} got the message.` },
  {
    when: (f) => f.how === 'well' && f.style === 'warm',
    reads: 1,
    text: (f) => `${f.names} ${f.many ? 'were' : 'was'} glad we talked.`,
  },
  {
    when: (f) => f.how === 'bristled',
    text: (f) => `${f.names} didn't like hearing it, but ${f.many ? "they've" : "he's"} come around.`,
  },
  {
    when: (f) => f.how === 'bristled' && f.style === 'terse',
    reads: 1,
    text: (f) => `${f.names} pushed back at first and ${f.many ? 'have' : 'has'} settled down since.`,
  },
  { when: (f) => f.how === 'well', text: (f) => `${f.names} listened, and ${f.many ? "they're" : "he's"} fine.` },
  { when: (f) => f.how === 'well', text: (f) => `It went over well with ${f.names}.` },
  {
    when: (f) => f.how === 'well' && f.style === 'terse',
    reads: 1,
    text: (f) => `${f.names} heard it and went back to work.`,
  },
  { when: (f) => f.how === 'well' && f.style === 'terse', reads: 1, text: (f) => `No complaints from ${f.names}.` },
  {
    when: (f) => f.how === 'well' && f.style === 'warm',
    reads: 1,
    text: (f) => `${f.names} thanked me for being straight with them.`,
  },
  {
    when: (f) => f.how === 'well' && f.style === 'warm',
    reads: 1,
    text: (f) => `${f.names} came by afterward, and ${f.many ? 'they were' : 'he was'} in a good mood.`,
  },
  {
    when: (f) => f.how === 'bristled',
    text: (f) => `${f.names} pushed back in the room, and ${f.many ? "they're" : "he's"} fine now.`,
  },
  {
    when: (f) => f.how === 'bristled' && f.style === 'warm',
    reads: 1,
    text: (f) => `${f.names} didn't like it at first, so we talked it through after.`,
  },
];

// ───────── the choices: a question each, short answers ─────────

export const QUESTION = {
  approach: 'How should I put it?',
  backing: 'What can I tell them?',
  timing: 'When?',
  gmApproach: 'What do you tell them?',
  gmBacking: "What's behind it?",
};

export function approachLabel(a: Approach, f: Pick<SuggestFact, 'driver' | 'leader'>): string {
  switch (a) {
    case 'leader':
      return f.leader ? `Let ${f.leader.last} say it` : 'Let a leader say it';
    case 'straight':
      return 'Say it straight';
    case 'callout':
      return f.driver ? `Call ${f.driver.last} out` : 'Call him out';
    case 'losing':
      return 'Keep it about the losing';
    case 'standard':
      return 'Talk about who we are';
    case 'ownIt':
      return 'Own it';
    case 'raiseBar':
      return 'Raise the bar';
    case 'freshStart':
      return 'A fresh start';
    case 'backHim':
      return 'Stand behind him';
  }
}

export function backingLabel(b: Backing, f: Pick<SuggestFact, 'dealMen' | 'snapsMan' | 'feud' | 'kind'>): string {
  switch (b) {
    case 'talks':
      // Named: in a room's meeting, "his agent" left the room asking whose.
      return f.dealMen.length === 1
        ? `We're talking to ${possessive(f.dealMen[0].last)} agent`
        : f.dealMen.length === 2
          ? `We're talking to ${possessive(f.dealMen[0].last)} and ${possessive(f.dealMen[1].last)} agents`
          : "We're talking to their agents";
    case 'snaps':
      return f.snapsMan ? `${f.snapsMan.last} will get his snaps` : "He'll get his snaps";
    case 'feud':
      return f.feud ? `One of ${both(f.feud[0], f.feud[1])} goes` : 'One of them goes';
    case 'move':
      return "We're making a move";
    case 'jobs':
      return "No one's job is safe";
    case 'notice':
      return "He's on notice";
    case 'words':
      return f.kind === 'gm' ? 'Words only' : 'Nothing, just words';
  }
}

export const TIMING_LABEL: Record<Timing, string> = {
  afterGame: 'After the game',
  monday: 'Monday, in film',
  wednesday: "Before Wednesday's practice",
};

// ───────── the result: what I told them, how it went, where that leaves us ─────────

export interface NextFact {
  /** The head coach's style (0.5.2); absent reads as plain. */
  style?: Style;
  backing: Backing;
  noun: string;
  named: ManFact[];
  /** Words for the window: "four weeks", "the deadline". */
  window: string;
}

/** Where that leaves us: the commitment and its window, or what a speech can't do. Never a fix. */
export const NEXT: readonly Line<NextFact>[] = [
  {
    when: (f) => f.backing === 'talks' && f.named.length === 1,
    reads: 2,
    text: (f) =>
      `It buys us a few weeks, not more. ${cap(f.noun)} ${verb(f.noun, 'expects', 'expect')} us to open talks with ${f.named[0].last}'s agent ${f.window}. If we don't, he'll take it worse than if I'd said nothing.`,
  },
  {
    when: (f) => f.backing === 'talks',
    reads: 1,
    text: (f) =>
      `It buys us a few weeks, not more. ${cap(f.noun)} ${verb(f.noun, 'expects', 'expect')} talks with ${list(f.named)}'s agents ${f.window}. If they don't happen, it'll go worse than if I'd said nothing.`,
  },
  {
    when: (f) => f.backing === 'snaps' && f.named.length === 1,
    reads: 2,
    text: (f) =>
      `${f.named[0].last} expects more snaps ${f.window}. That's on the depth chart now, and the room will be watching.`,
  },
  {
    when: (f) => f.backing === 'feud' && f.named.length === 2,
    reads: 2,
    text: (f) =>
      `They expect one of ${both(f.named[0], f.named[1])} to be gone ${f.window}. If they're both still here, the room will notice.`,
  },
  {
    when: (f) => f.backing === 'move',
    reads: 1,
    text: (f) => `They expect a starter brought in before ${f.window}. If nobody comes, they'll remember what I said.`,
  },
  {
    when: (f) => f.backing === 'jobs',
    reads: 1,
    text: (f) => `They expect the depth chart to move ${f.window}. If it doesn't, they won't believe the next one.`,
  },
];

// ───────── the staff notes: a commitment coming due, his word ─────────

export interface DueFact {
  backing: Exclude<Backing, 'words'>;
  noun: string;
  named: ManFact[];
  /** When it comes due, as words: "next week", "in two weeks", or "soon" away from the season's weeks. */
  when: string;
  /** You made it, in your own address to the club: the head coach says "you told", not "I told". */
  you?: boolean;
}

/** Who made the promise, as the head coach says it. */
const told = (f: DueFact) => (f.you ? 'you told' : 'I told');
const What = (f: DueFact) => `What ${told(f)} ${f.noun}`;

/** A commitment still open, one or two steps before it is judged (`coachWeek.ts`): nothing has kept it yet. */
export const DUE: readonly Line<DueFact>[] = [
  {
    when: (f) => f.backing === 'talks' && f.named.length === 1,
    reads: 2,
    text: (f) =>
      `${What(f)} comes due ${f.when}. It was talks with ${f.named[0].last}'s agent, and nothing has opened yet.`,
  },
  {
    when: (f) => f.backing === 'talks',
    reads: 1,
    text: (f) =>
      `${What(f)} comes due ${f.when}. It was talks with ${list(f.named)}'s agents, and nothing has opened yet.`,
  },
  {
    when: (f) => f.backing === 'snaps' && f.named.length === 1,
    reads: 2,
    text: (f) => `${What(f)} comes due ${f.when}. It was ${f.named[0].last}'s snaps, and he's still not getting them.`,
  },
  {
    when: (f) => f.backing === 'feud' && f.named.length === 2,
    reads: 2,
    text: (f) =>
      `${What(f)} comes due ${f.when}. It was one of ${both(f.named[0], f.named[1])} going, and they're both still here.`,
  },
  {
    when: (f) => f.backing === 'move',
    reads: 1,
    text: (f) => `The deadline's close, and ${told(f)} them we'd bring someone in.`,
  },
  {
    when: (f) => f.backing === 'jobs',
    reads: 1,
    text: (f) =>
      `${cap(told(f))} them nobody's job was safe. The depth chart hasn't moved, and it comes due ${f.when}.`,
  },
  { text: (f) => `${What(f)} comes due ${f.when}.` },
];

export interface CandidFact {
  read: CredibilityRead;
  /** His word got better since he last said. */
  better: boolean;
}

export const CANDID: readonly Line<CandidFact>[] = [
  {
    when: (f) => f.read === 'believes',
    reads: 1,
    text: () =>
      `The players believe what I tell them right now, so a team meeting from me will land. That's worth spending carefully.`,
  },
  {
    when: (f) => f.read === 'steady' && f.better,
    reads: 2,
    text: () =>
      `The players are taking me at my word again, so a team meeting from me should land. Keep the promises we make them and it stays that way.`,
  },
  {
    when: (f) => f.read === 'heardBefore',
    reads: 1,
    text: () =>
      `The players have heard enough speeches from me. A team meeting with nothing behind it won't land now. The next one needs a promise we keep.`,
  },
  {
    when: (f) => f.read === 'wornThin',
    reads: 1,
    text: () =>
      `My word has worn thin with the players. Another team meeting won't fix it, and something has to change.`,
  },
  {
    when: (f) => f.read === 'believes',
    reads: 1,
    text: () => `The players are listening to me right now. I'd rather not waste that on a meeting we don't need.`,
  },
  {
    when: (f) => f.read === 'steady' && f.better,
    reads: 2,
    text: () => `The players have started to take my word again. Another promise kept and it holds.`,
  },
  {
    when: (f) => f.read === 'heardBefore',
    reads: 1,
    text: () =>
      `The players have sat through enough talks from me. If I call another, it needs something real behind it.`,
  },
  {
    when: (f) => f.read === 'wornThin',
    reads: 1,
    text: () =>
      `My word has worn thin with the players. Another team meeting won't bring it back, but something we do will.`,
  },
];

// ───────── the season's end: a paragraph on the year's meetings ─────────

export interface YearFact {
  held: number;
  /** `you`: the promise was yours, from your address to the team, not the coach's. */
  kept?: { noun: string; month: string; promise: string; named?: string; you?: boolean };
  broken?: { when: string; promise: string; you?: boolean };
}

const COUNT = [
  'no',
  'once',
  'twice',
  'three times',
  'four times',
  'five times',
  'six times',
  'seven times',
  'eight times',
];

export function yearParagraph(f: YearFact): string {
  if (!f.held) return '';
  const times = f.held < COUNT.length ? COUNT[f.held] : 'more times than I can count';
  const out = [`We held a team meeting ${times} this year.`];
  if (f.kept)
    out.push(
      f.kept.you
        ? `When you talked to the team in ${f.kept.month}, you told them ${f.kept.promise}, and we did, which the players noticed.`
        : `Talking to ${f.kept.noun} in ${f.kept.month} worked. I told them ${f.kept.promise}, we did, and ${f.kept.named ? `${f.kept.named} still listens to me for it` : 'they still listen to me for it'}.`,
    );
  const first = out.join(' ');
  if (!f.broken) return first;
  const said = f.broken.you ? 'You told them' : 'I said';
  return `${first}\n\n${cap(f.broken.when)} was another story. ${said} ${f.broken.promise}, it didn't happen, and a couple of the veterans haven't let it go.`;
}

/** A kept or broken commitment as the coach tells it: "we'd open Mitchell's talks". */
export function promisePhrase(backing: Exclude<Backing, 'words'>, named: ManFact[]): string {
  switch (backing) {
    case 'talks':
      return named.length === 1
        ? `we'd open ${named[0].last}'s talks`
        : named.length === 2
          ? `we'd open talks with ${both(named[0], named[1])}'s agents`
          : 'we would open talks with their agents';
    case 'snaps':
      return named.length === 1 ? `${named[0].last} would get his snaps` : 'the snaps would come';
    case 'feud':
      return named.length === 2 ? `one of ${both(named[0], named[1])} would go` : 'one of them would go';
    case 'move':
      return 'we were buying';
    case 'jobs':
      return "nobody's job was safe";
    case 'notice':
      return 'things would change';
  }
}

// ───────── after your address: a captain, for the room ─────────

export interface CaptainFact {
  approach: Approach;
  backing: Backing;
  /** How it went with the room. */
  went: 'landed' | 'mixed' | 'flopped';
  record: Record3;
}

export const CAPTAIN_OPEN: readonly Line<CaptainFact>[] = [
  {
    when: (f) => f.went === 'landed' && f.approach === 'ownIt',
    reads: 2,
    text: () =>
      `The players took what you said seriously. Owning it went over well with the veterans, because nobody in the front office had done that before.`,
  },
  {
    when: (f) => f.went === 'landed' && f.approach === 'raiseBar',
    reads: 2,
    text: () => `The players heard you. The ones who want it took it as a challenge, and that's most of this room.`,
  },
  { when: (f) => f.went === 'landed', reads: 1, text: () => `The players took what you said seriously.` },
  {
    when: (f) => f.went === 'mixed' && f.approach === 'raiseBar',
    reads: 2,
    text: () => `Some of the players took it as a challenge. A few took it personally.`,
  },
  {
    when: (f) => f.went === 'mixed',
    reads: 1,
    text: () => `Some of the players believed it. A few think it should have come from the coach.`,
  },
  {
    when: (f) => f.went === 'flopped',
    reads: 1,
    text: () => `It didn't work. The players have heard promises before.`,
  },
];

export const CAPTAIN_CLOSE: Record<Backing, string> = {
  jobs: "They'll come around if the depth chart moves like you said it would.",
  move: "If a starter comes in before the deadline, they'll believe the next one.",
  words: '',
  talks: '',
  snaps: '',
  feud: '',
  notice: '',
};

// ───────── SNN: a rumor, now and then ─────────

export interface RumorFact {
  city: string;
  nickname: string;
  coach: string;
  winless: boolean;
  /** Losses in a row, in words. */
  run: string;
}

export const SNN_RUMOR: readonly Line<RumorFact>[] = [
  {
    when: (f) => f.winless,
    reads: 2,
    text: (f) =>
      `Word out of ${f.city} is that ${f.coach}'s message isn't landing any more. The ${f.nickname} are winless and have lost ${f.run} straight, and people close to the team say the players have heard it all before.`,
  },
  {
    text: (f) =>
      `Word out of ${f.city} is that ${f.coach}'s message isn't landing any more. The ${f.nickname} have lost ${f.run} straight, and people close to the team say the players have heard it all before.`,
  },
];
