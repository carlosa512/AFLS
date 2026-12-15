/**
 * The words of a contract thread (spec `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md`, §6):
 * what an agent writes at each turn of a talk, in his own way of doing business, and what the player says himself at
 * the moments that matter to him. Every line is chosen through `say` from facts the league can show (his line this
 * season, the ask, your offer, a date the agent set, a client of his you dealt with), so the same thread always reads
 * the same. An agent never writes a sentence twice in a league year, whichever client it was about: a line already
 * used for one client, with another name in it, counts as said (`shapeOf`), and when his own lines are spent he falls
 * back on the plain ones every agent uses. Mail-side only: nothing here draws, and nothing in the sim reads it. No line
 * names a style, a standing or a score.
 */
import { agentBand, agentStanding, lastMoment } from './agentMemory';
import { askOffer, demand } from './offseason/negotiation';
import { personalityOf, trueCharacter } from './personality';
import type {
  AgentMomentKind,
  AgentStyle,
  DisputeHow,
  ContractThread,
  League,
  Offer,
  OfferReason,
  Phase,
  Player,
  Position,
  StatKey,
  ThreadKind,
  ThreadMove,
} from './types';
import { say, sentencesOf, type Line } from './voice';

export type ThreadVoice = 'proud' | 'loyal' | 'plain';

/** Everything a line may read. */
export interface ThreadFacts {
  first: string;
  last: string;
  pos: Position;
  /** Your team's nickname. */
  team: string;
  week: number;
  phase: Phase;
  kind: ThreadKind;
  style: AgentStyle | 'self';
  voice: ThreadVoice;
  /** His headline number from the season his deal is judged on (`headlineStat`). */
  stat?: { n: number; what: string };
  ask: Offer;
  offer?: Offer;
  reason?: OfferReason;
  /** The week a deadline falls on (1: before the opener). */
  deadlineWeek?: number;
  /** The one dealing with you the agent brings up, with the client it was about. */
  memory?: { kind: AgentMomentKind; other: string };
  /** His own ask went unanswered (the declined line), rather than a no. */
  ignored?: boolean;
  /** A fifth-year option picked up (the option line), rather than declined. */
  exercised?: boolean;
  /** A holdout over his deal: its kind, your answer to it, how it ended. */
  dispute?: { kind: 'holdIn' | 'holdOut'; reply?: 'firm' | 'shop'; how?: DisputeHow };
  /** A rookie's guarantee ask answered: yes or no (unset while it waits; `ignored` when camp ended without one). */
  granted?: boolean;
  /** Turned down, he holds in through camp. */
  held?: boolean;
  /** What sent a pushy agent to the reporters: your insulting offer or his date passing. */
  after?: 'insult' | 'deadline';
  /** Going around his agent: his own number, and the agent's first name. */
  own?: Offer;
  agentFirst?: string;
  /** He let his agent go and speaks for himself now. */
  selfNow?: boolean;
}

/** The agent's banks: the moves every style writes, the counters by why the offer fell short. */
export const COMMON_MOVES = [
  'open',
  'close',
  'apart',
  'short',
  'years',
  'insult',
  'deal',
  'broken',
  'shelved',
  'deadline',
  'deadlinePassed',
  'noAnswer',
  'tag',
  'option',
  'holdout',
  'closing',
  'welcome',
  'guarantee',
] as const;
export type AgentBank = (typeof COMMON_MOVES)[number];

/** The player's own banks. */
export const PLAYER_MOVES = [
  'ask',
  'tense',
  'signed',
  'broken',
  'shelved',
  'declined',
  'rookie',
  'direct',
  'fired',
] as const;
export type PlayerBank = (typeof PLAYER_MOVES)[number];

type L = Line<ThreadFacts>;

// ---- facts in words -------------------------------------------------------------------------------------------------

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const yearsW = (o: Offer) => (o.years === 1 ? 'one year' : `${NUMBER_WORDS[o.years] ?? o.years} years`);
const perYear = (o: Offer) => `$${(o.apy / 1000).toFixed(1)}M a year`;
const pct = (o: Offer) => `${Math.round(o.gtdPct * 100)}%`;
const statW = (f: ThreadFacts) => (f.stat ? `${f.stat.n} ${f.stat.what}` : '');
const inSeason = (f: ThreadFacts) => f.phase === 'regular' || f.phase === 'playoffs' || f.phase === 'complete';
const seasonW = (f: ThreadFacts) => (inSeason(f) ? 'this season' : 'last season');
const spring = (f: ThreadFacts) => f.phase === 'resign';
/** A season still ahead or under way: "after the season" means something. */
const seasonOn = (f: ThreadFacts) => f.phase === 'preseason' || f.phase === 'regular' || f.phase === 'playoffs';
/** The offseason's no answer: the market, not the season's end, is what comes next. */
const offseason = (f: ThreadFacts) => !seasonOn(f);
/** When a deadline falls, after "by" or "before". */
const when = (f: ThreadFacts) => (!f.deadlineWeek || f.deadlineWeek <= 1 ? 'the opener' : `week ${f.deadlineWeek}`);

const any = (text: (f: ThreadFacts) => string): L => ({ text });
const stat = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !!f.stat, reads: 1, text });
const resign = (text: (f: ThreadFacts) => string): L => ({ when: spring, reads: 1, text });
const notResign = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !spring(f), text });
const picked = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !!f.exercised, text });
const passed = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !f.exercised, text });
/** Camp has come in a tag's talks: he plays the year on it. */
const out = (kind: 'holdIn' | 'holdOut') => (f: ThreadFacts) => f.dispute?.kind === kind && !f.dispute.reply;
const holdsOut = (text: (f: ThreadFacts) => string): L => ({ when: out('holdOut'), text });
const holdsIn = (text: (f: ThreadFacts) => string): L => ({ when: out('holdIn'), text });
const heard = (reply: 'firm' | 'shop', text: (f: ThreadFacts) => string): L => ({
  when: (f) => f.dispute?.reply === reply,
  text,
});
const ended = (hows: DisputeHow[], text: (f: ThreadFacts) => string): L => ({
  when: (f) => !!f.dispute?.how && hows.includes(f.dispute.how),
  reads: 1,
  text,
});
/** Going around his agent: his number, the agent he means. */
const ownW = (f: ThreadFacts) => perYear(f.own ?? f.ask);
const agentW = (f: ThreadFacts) => f.agentFirst ?? 'my agent';
const alone = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !!f.selfNow, reads: 1, text });
const newAgent = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !f.selfNow, text });
const onTag = (text: (f: ThreadFacts) => string): L => ({ when: (f) => f.kind === 'tag', reads: 1, text });
/** A rookie's guarantee ask: made (and he holds in while it waits), said yes to, said no to, left unanswered. */
const asks = (text: (f: ThreadFacts) => string): L => ({ when: (f) => f.granted === undefined && !f.ignored, text });
const asksHeld = (text: (f: ThreadFacts) => string): L => ({
  when: (f) => f.granted === undefined && !f.ignored && !!f.held,
  reads: 1,
  text,
});
const granted = (text: (f: ThreadFacts) => string): L => ({ when: (f) => f.granted === true, text });
const refused = (text: (f: ThreadFacts) => string): L => ({ when: (f) => f.granted === false && !f.ignored, text });
const holdsOff = (text: (f: ThreadFacts) => string): L => ({
  when: (f) => f.granted === false && !f.ignored && !!f.held,
  reads: 1,
  text,
});
const unanswered = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !!f.ignored, text });
const satOut = (text: (f: ThreadFacts) => string): L => ({ when: (f) => !!f.ignored && !!f.held, reads: 1, text });

// ---- the agents -----------------------------------------------------------------------------------------------------

const PUSHY: Record<AgentBank, L[]> = {
  open: [
    stat(
      (f) =>
        `${f.first} put up ${statW(f)} ${seasonW(f)}. That is a ${perYear(f.ask)} player, and we want ${yearsW(f.ask)}.`,
    ),
    any((f) => `${f.first} is worth ${perYear(f.ask)} over ${yearsW(f.ask)}. Other teams will say so if you will not.`),
    any((f) => `${f.first} wants to stay, and staying has a price. It is ${perYear(f.ask)} for ${yearsW(f.ask)}.`),
    notResign(
      (f) =>
        `We are ready to talk about ${f.first}'s next deal. The number is ${perYear(f.ask)}, and it only goes up from here.`,
    ),
    resign(
      (f) =>
        `${f.first}'s deal is up and the market opens soon. Pay him ${perYear(f.ask)} or watch someone else do it.`,
    ),
  ],
  close: [
    any((f) => `We are close, but close is not a deal. Move up to ${perYear(f.ask)} and ${f.first} signs.`),
    any(() => `You are almost there. Find a little more money or a little more guaranteed, and do it soon.`),
    any((f) => `${f.first} likes where this is going. He does not like it enough yet, so add to it.`),
  ],
  apart: [
    any((f) => `We are still apart. ${f.first} is a ${perYear(f.ask)} player, and this offer is not that.`),
    any(() => `That is not where we need to be. Come back with real money and more of it guaranteed.`),
    any(() => `You are still short, and other teams will not be. Look at the money again.`),
  ],
  short: [
    any((f) => `That is far from ${perYear(f.ask)}, and his price only goes up from here.`),
    any((f) => `We are a long way apart. Other teams will start ${f.first} higher than that.`),
    any((f) => `I am not taking that to ${f.first}. It is well short of his market.`),
  ],
  years: [
    any((f) => `The money works. Make it ${yearsW(f.ask)} and we are done.`),
    any((f) => `You got the money right and the length wrong. ${f.first} wants ${yearsW(f.ask)}.`),
    any((f) => `Fix the length to ${yearsW(f.ask)} and he signs today.`),
  ],
  insult: [
    any((f) => `That offer is an insult to ${f.first}. Do not send another one like it.`),
    any(() => `I am not taking that to my client. Come back with something serious.`),
    any((f) => `If that is what you think ${f.first} is worth, other teams will be glad to hear it.`),
  ],
  deal: [
    any((f) => `We have a deal. ${f.first} signs today.`),
    any(() => `Done. You will not regret paying him.`),
    any(() => `That gets it done. Good business for both of us.`),
  ],
  broken: [
    any((f) => `We are done talking for now. ${f.first} will remember how this went.`),
    any(() => `I am ending talks. You had your chances.`),
    any(() => `That is it for now. When the market opens, other teams will make this easy.`),
  ],
  shelved: [
    any(() => `Fine. We will talk after the season, and his price will be higher.`),
    any(() => `Then we wait. Do not expect this number again.`),
    any(() => `We will pick it up after the season. The market will set the price then.`),
    onTag((f) => `Camp is here, so ${f.first} plays on the tag. We will talk after the season.`),
  ],
  deadline: [
    any(
      (f) =>
        `${f.first} will not negotiate once the games start counting. Get it done before ${when(f)}, or we talk in the spring.`,
    ),
    any((f) => `There is a clock on this. After ${when(f)}, the price goes up and we stop talking until the spring.`),
    any((f) => `You have until ${when(f)}. After that, ${f.first} plays it out.`),
  ],
  deadlinePassed: [
    any(() => `The deadline has passed. We will talk after the season, and it will cost more.`),
    any((f) => `You let the date go by. ${f.first} is playing it out.`),
    any(() => `Time is up. We will see you in the spring.`),
  ],
  noAnswer: [
    {
      when: seasonOn,
      text: () => `I have not heard back, so I will take that as your answer. We will talk after the season.`,
    },
    { when: offseason, text: (f) => `No answer from you, so ${f.first} will see what the market says.` },
    any((f) => `No reply. ${f.first} noticed, and so did I.`),
    any(() => `You had a chance to answer. We will wait for the market now.`),
  ],
  tag: [
    any((f) => `You tagged ${f.first}. He wanted a long deal, and he will remember this.`),
    any((f) => `A tag is one year, and ${f.first} knows it. If you want more than a year, make a real offer.`),
    any((f) => `${f.first} is not happy about the tag. We are still open to a long deal, at our number.`),
  ],
  option: [
    picked(() => `The option was the easy call. Now let's talk about a real extension.`),
    picked((f) => `You picked up the option. ${f.first} is worth more than that number, and we both know it.`),
    picked((f) => `The option buys you a year. It does not buy ${f.first}'s next deal.`),
    passed(
      (f) => `You declined the option. ${f.first} will be on the market after this season, and he will remember it.`,
    ),
    passed(() => `No option. Fine. Other teams will pay what you would not.`),
    passed((f) => `${f.first} heard about the option. He plays this year for his next contract.`),
  ],
  holdout: [
    holdsOut(
      (f) => `${f.first} will not report until he has a new deal. He has earned it, and he knows what he is worth.`,
    ),
    holdsOut((f) => `${f.first} is staying home. When the deal is right, he will be on the field.`),
    holdsOut((f) => `Until there is a new contract, ${f.first} is not coming in. The number has not changed.`),
    holdsIn((f) => `${f.first} will report, but he will not practice until he has a new deal.`),
    holdsIn((f) => `${f.first} is there, but he is not putting on pads without a new contract.`),
    holdsIn(() => `He will be at every meeting. He will not practice until we have a deal.`),
    heard('firm', () => `Then he stays where he is. That is your choice.`),
    heard('firm', () => `Holding firm costs you more than it costs him.`),
    heard('shop', (f) => `If you want to trade him, go ahead. ${f.first} will be happy with a team that pays him.`),
    heard('shop', () => `Shop him, then. Other teams will pay what you will not.`),
  ],
  closing: [
    ended(['signed'], (f) => `${f.first} is ready to go. It took longer than it should have.`),
    ended(['promise'], (f) => `We will take your word for it. ${f.first} is reporting, and we expect that deal.`),
    ended(['gaveIn'], (f) => `${f.first} is coming back without a new deal. This is not over.`),
    ended(['week1'], (f) => `${f.first} will play this season. His price after it will be higher.`),
    any(() => `That ends it for now.`),
  ],
  welcome: [
    any(
      (f) =>
        `${f.first} has signed his rookie deal. The scale set the money this time. His next contract is the one we will talk about.`,
    ),
    any(
      (f) =>
        `The rookie deal is signed, and ${f.first} is ready for camp. I expect we will be talking again in a few years.`,
    ),
    any((f) => `${f.first} is under contract for four years at the scale. Enjoy that price while you have it.`),
  ],
  guarantee: [
    asksHeld(
      (f) =>
        `${f.first} signed at the scale, and we want his second year guaranteed too. He is at camp, but he will not practice until you say yes.`,
    ),
    asksHeld(
      (f) =>
        `One thing on ${f.first}'s rookie deal. Guarantee his second year, and he is on the practice field the same day.`,
    ),
    asksHeld(
      (f) => `Guarantee ${f.first}'s second year as well. Until you do, he will be at camp but he will not practice.`,
    ),
    asks((f) => `${f.first} signed at the scale, and we want his second year guaranteed too.`),
    granted((f) => `Good. ${f.first} will be on the practice field today.`),
    granted((f) => `That is the right call. ${f.first} will not forget it.`),
    holdsOff((f) => `Then ${f.first} will report, but he will not practice until the season starts.`),
    holdsOff(() => `He will be at every meeting in camp. He will not practice until the opener.`),
    refused((f) => `That is your call. ${f.first} will remember it.`),
    satOut((f) => `You never answered on the guarantee, so ${f.first} did not practice in camp. That was your choice.`),
    satOut((f) => `We never heard back about the guarantee, so ${f.first} sat out camp. He will remember it.`),
    unanswered(() => `No answer on the guarantee. That tells us enough.`),
  ],
};

const STEADY: Record<AgentBank, L[]> = {
  open: [
    any(
      (f) =>
        `I would like to start on ${f.first}'s next contract. We see him at ${perYear(f.ask)} with ${pct(f.ask)} guaranteed.`,
    ),
    stat(
      (f) =>
        `${f.first} has ${statW(f)} ${seasonW(f)}, and his next deal should reflect it. Our number is ${perYear(f.ask)} for ${yearsW(f.ask)}.`,
    ),
    any(
      (f) =>
        `We think the time is right to talk about ${f.first}'s future. He is asking ${perYear(f.ask)} over ${yearsW(f.ask)}.`,
    ),
    any(
      (f) => `${f.first} would like a new deal with the ${f.team}. Our ask is ${perYear(f.ask)} over ${yearsW(f.ask)}.`,
    ),
    resign(
      (f) =>
        `${f.first}'s contract has run out, and he would like to stay with the ${f.team}. We are asking ${perYear(f.ask)} for ${yearsW(f.ask)}.`,
    ),
  ],
  close: [
    any(() => `We are close. A little more money or a little more guaranteed should get this done.`),
    any((f) => `This is near what ${f.first} needs. Move the guarantees up a little and I think we have a deal.`),
    any(() => `We are not far apart now. One more step on the money should do it.`),
  ],
  apart: [
    any((f) => `We are still apart on the money and the guarantees. Our number is ${perYear(f.ask)}.`),
    any((f) => `There is still a gap. ${f.first} needs more guaranteed money to say yes.`),
    any(() => `This moves us forward, but not far enough. The money and the guarantees both need work.`),
  ],
  short: [
    any((f) => `That is well short of what we are looking for. Our ask is still ${perYear(f.ask)}.`),
    any(() => `We are a long way apart. The money needs to move a lot before we can talk.`),
    any((f) => `I cannot take that to ${f.first}. It is too far from his market.`),
  ],
  years: [
    any((f) => `The money works for us. ${f.first} would like ${yearsW(f.ask)}.`),
    any((f) => `We are fine on the money. The length is the issue, and he wants ${yearsW(f.ask)}.`),
    any((f) => `Change it to ${yearsW(f.ask)} and I think we have a deal.`),
  ],
  insult: [
    any((f) => `That offer is well below his market. I cannot take it to ${f.first}.`),
    any(() => `I have to be honest. That number is not a starting point we can work from.`),
    any(() => `We are not going to get anywhere from there. Please look at his market again.`),
  ],
  deal: [
    any(() => `We have a deal. Thank you for working through it with us.`),
    any((f) => `That works. ${f.first} is happy to sign.`),
    any(() => `Agreed. I will send the paperwork over today.`),
  ],
  broken: [
    any(() => `I think we need to stop here for now. We are too far apart to keep going.`),
    any(() => `We are ending talks for now. Nothing personal, but the gap is too wide.`),
    any(() => `Let's step back for a while. We are not getting any closer.`),
  ],
  shelved: [
    any(() => `Understood. We will pick this up after the season.`),
    any(() => `That is fair. Let's talk again when the season is over.`),
    any(() => `We can wait. I will be in touch after the season.`),
    onTag((f) => `Camp is open, so ${f.first} plays this year on the tag. We can talk again after the season.`),
  ],
  deadline: [
    any((f) => `We would like this settled before ${when(f)} so ${f.first} can focus on football.`),
    any((f) => `I would rather not let this run past ${when(f)}.`),
    any((f) => `Let's aim to finish before ${when(f)}.`),
  ],
  deadlinePassed: [
    any(() => `We did not get there in time. We will pick it up after the season.`),
    any(() => `The date has passed, so we will wait until the season is over.`),
    any(() => `We ran out of time. Let's talk again after the season.`),
  ],
  noAnswer: [
    { when: seasonOn, text: () => `I have not heard back, so we will pick this up after the season.` },
    { when: seasonOn, text: () => `It sounds like now is not the time. We can talk after the season.` },
    { when: seasonOn, text: () => `No reply yet, so I will put this aside until the season ends.` },
    { when: offseason, text: () => `I have not heard back, so we will listen to other teams.` },
    { when: offseason, text: () => `It sounds like you have other plans. We will see what is out there.` },
  ],
  tag: [
    any(() => `We saw the tag. We understand the business, and we are still open to a long deal.`),
    any(() => `The tag is your right. If you want to talk about a longer deal, we are ready.`),
    any((f) => `${f.first} will play on the tag if he has to. A long deal is still the better answer for both sides.`),
  ],
  option: [
    picked(() => `Thank you for picking up the option. We are open to an extension whenever you are.`),
    picked(() => `We saw the option. It is a fair step, and we can talk about more when you are ready.`),
    picked((f) => `The option is picked up. ${f.first} is glad to have the extra year.`),
    passed((f) => `We saw that you declined the option. ${f.first} will play out his deal and we will go from there.`),
    passed(() => `The option is declined. We understand, and we are still open to talking.`),
    passed(() => `No option this year. We can still talk before his deal runs out.`),
  ],
  holdout: [
    holdsOut((f) => `${f.first} is not going to report until we have a new deal. We would rather work it out quickly.`),
    holdsOut((f) => `We have told ${f.first} to stay away until the deal is done. It is business, nothing personal.`),
    holdsOut((f) => `${f.first} will not report for now. We are ready to talk whenever you are.`),
    holdsIn((f) => `${f.first} will report, but he will not practice until his deal is sorted out.`),
    holdsIn((f) => `${f.first} is with the team, but he is sitting out practice until we have a new deal.`),
    holdsIn(() => `He will be there every day. He will not practice until we agree on a deal.`),
    heard('firm', () => `Understood. He will stay out until something changes.`),
    heard('firm', () => `We hear you. Our position has not changed either.`),
    heard('shop', () => `If a trade is where this goes, we will work with you on it.`),
    heard('shop', () => `Understood. We will listen if another team calls.`),
  ],
  closing: [
    ended(['signed'], (f) => `${f.first} is back to work. Thank you for getting it done.`),
    ended(['promise'], (f) => `We will hold you to it. ${f.first} is reporting.`),
    ended(['gaveIn'], (f) => `${f.first} has decided to come back without a new deal. We will talk again.`),
    ended(['week1'], (f) => `${f.first} will play this season. We can pick up the deal after it.`),
    any(() => `We can close this for now.`),
  ],
  welcome: [
    any((f) => `${f.first}'s rookie contract is signed. It runs four years at the scale, and all of it is guaranteed.`),
    any((f) => `${f.first} has signed, and he is looking forward to camp. Thank you for making this easy.`),
    any((f) => `The paperwork on ${f.first}'s rookie deal is done. He will be ready when camp opens.`),
  ],
  guarantee: [
    asks((f) => `One request on ${f.first}'s rookie deal. We would like his second-year salary guaranteed as well.`),
    asks((f) => `${f.first} has signed at the scale. We are asking you to guarantee his second year too.`),
    asks(
      (f) => `Before camp gets going, we would like ${f.first}'s second year guaranteed. It would mean a lot to him.`,
    ),
    granted((f) => `Thank you. ${f.first} will be ready when camp opens.`),
    granted((f) => `We appreciate it. That gives ${f.first} some security as he starts.`),
    refused((f) => `Understood. ${f.first} is disappointed, but he will be at camp and ready to work.`),
    refused((f) => `We hoped for a yes. ${f.first} will still be ready for camp.`),
    unanswered(() => `We did not hear back about the guarantee, so we will take that as a no.`),
    unanswered((f) => `Camp came and went without an answer on the guarantee. ${f.first} noticed.`),
  ],
};

const FRIENDLY: Record<AgentBank, L[]> = {
  open: [
    any(
      (f) =>
        `${f.first} loves it with the ${f.team}, and so do I. If you want to keep him, we are thinking ${perYear(f.ask)} over ${yearsW(f.ask)}.`,
    ),
    stat(
      (f) =>
        `What a year for ${f.first}, with ${statW(f)} ${seasonW(f)}. We would love to keep him with the ${f.team} at ${perYear(f.ask)}.`,
    ),
    any(
      (f) =>
        `No rush on our side. When you are ready to talk about ${f.first}'s future, we are at ${perYear(f.ask)} over ${yearsW(f.ask)}.`,
    ),
    any(
      (f) =>
        `I think we can make something good happen for ${f.first}. We are hoping for ${perYear(f.ask)} for ${yearsW(f.ask)}.`,
    ),
    resign(
      (f) =>
        `${f.first} wants to be back with the ${f.team} next year. We are hoping for ${perYear(f.ask)}, and I think we can find it together.`,
    ),
  ],
  close: [
    any((f) => `We are so close! A little more and I think ${f.first} signs today.`),
    any((f) => `I can almost sell this to ${f.first}. Help me with a little more guaranteed money.`),
    any(() => `This is a good offer, and we are nearly there. Just a little more.`),
  ],
  apart: [
    any(() => `We are getting there, but we are still apart. Can you take another look at the money?`),
    any((f) => `${f.first} wants to make this work, and so do I. We just need more on the money and the guarantees.`),
    any(() => `I appreciate the offer. We still have a gap to close on the money.`),
  ],
  short: [
    any((f) => `I wish I could say yes, but that is a long way from what ${f.first} needs.`),
    any((f) => `That is well short, I am afraid. Can you get closer to ${perYear(f.ask)}?`),
    any(() => `We are far apart for now. I know we can do better together.`),
  ],
  years: [
    any((f) => `Great news on the money! ${f.first} would just like ${yearsW(f.ask)}.`),
    any((f) => `We love the money. Can we make it ${yearsW(f.ask)}?`),
    any((f) => `The money is right. The length is all that is left, and he hopes for ${yearsW(f.ask)}.`),
  ],
  insult: [
    any((f) => `I have to be honest, that one stung a little. ${f.first} deserves better.`),
    any((f) => `I know you value ${f.first} more than that. Let's try again.`),
    any(() => `That is quite low, and I would rather not show it to him. Can we start over?`),
  ],
  deal: [
    any((f) => `Wonderful, we have a deal! ${f.first} is thrilled.`),
    any(() => `That is a yes from us! Thank you for taking care of him.`),
    any((f) => `We have a deal, and I could not be happier for ${f.first}.`),
  ],
  broken: [
    any(() => `I hate to say it, but we need to stop here for now.`),
    any(() => `I am sorry it did not work out this time. Let's take a break.`),
    any(() => `I really wanted this to happen. We need to step away for now.`),
  ],
  shelved: [
    any(() => `No problem at all. We will talk after the season.`),
    any(() => `Of course. Enjoy the season, and we will catch up after it.`),
    any((f) => `That is fine. ${f.first} is focused on football anyway.`),
    onTag((f) => `${f.first} will play this year on the tag. We still hope for a long deal after the season.`),
  ],
  deadline: [
    any((f) => `It would be great to have this done before ${when(f)}.`),
    any((f) => `${f.first} would love to sign before ${when(f)}, if we can.`),
    any((f) => `No pressure, but ${when(f)} would be a good time to finish.`),
  ],
  deadlinePassed: [
    any(() => `We ran out of time, but no hard feelings. We will talk after the season.`),
    any(() => `The date came and went. We can try again after the season.`),
    any(() => `Too bad we could not finish in time. Let's catch up after the season.`),
  ],
  noAnswer: [
    { when: seasonOn, text: () => `I know you are busy. We can talk after the season.` },
    { when: seasonOn, text: () => `I did not hear back, but no worries. Let's catch up after the season.` },
    { when: seasonOn, text: () => `No reply, so I will check in again after the season.` },
    { when: offseason, text: () => `I know it is a busy time. We will see what other teams think.` },
    { when: offseason, text: () => `I did not hear back, so we will listen to other offers.` },
  ],
  tag: [
    any((f) => `I will be honest, ${f.first} hoped for more than a tag. We would still love to get a long deal done.`),
    any((f) => `The tag stings a little. ${f.first} wants to be here for years, not one.`),
    any(() => `We were hoping for a real deal. If you change your mind, we are here.`),
  ],
  option: [
    picked((f) => `${f.first} was thrilled to hear about the option. Thank you.`),
    picked((f) => `Great news on the option. ${f.first} loves it here.`),
    picked(() => `Thanks for the option. We would love to talk about more down the road.`),
    passed((f) => `I will be honest, the option news was hard for ${f.first}. He still wants to stay.`),
    passed((f) => `We were sorry to see the option declined. ${f.first} will keep working.`),
    passed(() => `The option was declined, but we are still here if you want to talk.`),
  ],
  holdout: [
    holdsOut((f) => `This is hard for ${f.first}. He wants to be there, but he needs a new deal first.`),
    holdsOut((f) => `${f.first} is staying away for now. He hopes we can fix this soon.`),
    holdsOut((f) => `I wish we were not here. ${f.first} will not report until we have a deal.`),
    holdsIn((f) => `${f.first} will be there with his teammates. He just will not practice until we have a deal.`),
    holdsIn(
      (f) => `${f.first} wants to be with the team, so he is reporting. He will sit out practice until this is fixed.`,
    ),
    holdsIn(() => `He is reporting because he cares about the team. He will not practice until we have a new deal.`),
    heard('firm', () => `I am sorry to hear that. He will stay out a while longer.`),
    heard('firm', () => `That is disappointing. We still hope to find a way.`),
    heard('shop', () => `That hurts to hear. If it comes to a trade, we will help.`),
    heard('shop', () => `I understand. We would still rather stay.`),
  ],
  closing: [
    ended(['signed'], (f) => `${f.first} is so happy this is done. Thank you.`),
    ended(['promise'], (f) => `Thank you. ${f.first} trusts you, and he is reporting.`),
    ended(['gaveIn'], (f) => `${f.first} missed his teammates too much. He is coming back.`),
    ended(['week1'], (f) => `${f.first} is going to play. We would still love to talk after the season.`),
    any(() => `I am glad this part is over.`),
  ],
  welcome: [
    any(
      (f) => `Congratulations on the pick. ${f.first} has signed, and he could not be happier to join the ${f.team}.`,
    ),
    any((f) => `${f.first} signed today, and his family is thrilled. Thank you for believing in him.`),
    any((f) => `It was a pleasure to get ${f.first}'s rookie deal done. He is excited to get to work.`),
  ],
  guarantee: [
    asks(
      (f) => `If you can, we would love to see ${f.first}'s second year guaranteed. There is no pressure either way.`,
    ),
    granted((f) => `Thank you so much. ${f.first} is thrilled.`),
    refused((f) => `That is okay. ${f.first} is just happy to be here.`),
    unanswered((f) => `We never heard about the guarantee, and that is fine. ${f.first} is happy to be here.`),
  ],
};

/** A player with no agent writes every message himself. */
const SELF: Record<AgentBank, L[]> = {
  open: [
    any((f) => `I want to talk about my next contract. I am asking ${perYear(f.ask)} over ${yearsW(f.ask)}.`),
    stat((f) => `I have ${statW(f)} ${seasonW(f)}. I think that earns ${perYear(f.ask)} over ${yearsW(f.ask)}.`),
    any((f) => `There is no agent, so it is just you and me. I want ${perYear(f.ask)} with ${pct(f.ask)} guaranteed.`),
    any((f) => `I would like to stay with the ${f.team}. My number is ${perYear(f.ask)} for ${yearsW(f.ask)}.`),
    resign(
      (f) =>
        `My deal is up, and I would rather stay than go. Pay me ${perYear(f.ask)} over ${yearsW(f.ask)} and I sign.`,
    ),
  ],
  close: [
    any(() => `That is close. Add a little more guaranteed and I sign.`),
    any(() => `We are nearly there. Give me a bit more and it is done.`),
    any(() => `I like where this is going. Just a little more.`),
  ],
  apart: [
    any(() => `We are still apart. I need more money and more of it guaranteed.`),
    any(() => `Not there yet. Look at the guarantees again.`),
    any(() => `I want to make this work, but that is still short.`),
  ],
  short: [
    any(() => `That is well short of what I am worth.`),
    any((f) => `That is a long way from ${perYear(f.ask)}.`),
    any(() => `I cannot sign for that. We are too far apart.`),
  ],
  years: [
    any((f) => `The money works. I want ${yearsW(f.ask)}.`),
    any((f) => `Make it ${yearsW(f.ask)} and I sign.`),
    any(() => `I am good on the money. The years are what I need changed.`),
  ],
  insult: [
    any(() => `That offer is an insult. I expected better.`),
    any(() => `Do not send me that again.`),
    any(() => `I know what I am worth, and that is not it.`),
  ],
  deal: [
    any(() => `Deal. Send it over and I sign.`),
    any(() => `That works for me. Let's do it.`),
    any(() => `Done. I am glad we did this between us.`),
  ],
  broken: [
    any(() => `I am done talking for now.`),
    any(() => `We are too far apart. I am stepping away.`),
    any(() => `This is not working. Let's stop here.`),
  ],
  shelved: [
    any(() => `Fine. We talk after the season.`),
    any(() => `I can wait. My price will not go down.`),
    any(() => `After the season, then.`),
    onTag(() => `I will play this year on the tag. We can talk after the season.`),
  ],
  deadline: [
    any((f) => `I want this done before ${when(f)}. After that I play the year out.`),
    any((f) => `My deadline is ${when(f)}.`),
    any((f) => `If we do not have a deal by ${when(f)}, we talk after the season.`),
  ],
  deadlinePassed: [
    any(() => `The deadline passed. We talk after the season.`),
    any(() => `Time is up. I am playing this year out.`),
    any(() => `No deal by the date, so we wait.`),
  ],
  noAnswer: [
    { when: seasonOn, text: () => `You never answered. We talk after the season.` },
    { when: offseason, text: () => `You never answered. I will see what is out there.` },
    any(() => `I am still waiting on an answer, so we will leave it for now.`),
    any(() => `No reply. I will play it out.`),
  ],
  tag: [
    any(() => `The tag hurt. I thought I had earned more than one year.`),
    any(() => `I will play on the tag. I still want a long deal here.`),
    any(() => `One year is not what I asked for. I am still open to talking if you are.`),
  ],
  option: [
    picked(() => `Thanks for picking up the option. I want to be here longer than that.`),
    picked(() => `I saw the option. I am glad, and I am ready to talk about more.`),
    picked(() => `The option is fine. A long deal would be better.`),
    passed(() => `I saw you declined the option. I will play this year for my next deal.`),
    passed(() => `No option. I understand, but I will remember it.`),
    passed(() => `You declined the option. I will show you that was a mistake.`),
  ],
  holdout: [
    holdsOut(() => `I am not reporting until I have a new deal. I have earned it.`),
    holdsOut(() => `I am staying home until the contract is right.`),
    holdsOut(() => `I will be back when we have a deal. Not before.`),
    holdsIn(() => `I will report, but I am not practicing until I have a new deal.`),
    holdsIn(() => `I will be at every meeting. I will not practice without a new contract.`),
    holdsIn(() => `I am showing up. I will not practice until my deal is done.`),
    heard('firm', () => `Then I stay out. That is on you.`),
    heard('firm', () => `I heard you. I am not changing my mind either.`),
    heard('shop', () => `Trade me if you want. I will play for a team that pays me.`),
    heard('shop', () => `Go ahead and shop me. I know what I am worth.`),
  ],
  closing: [
    ended(['signed'], () => `Good. I am ready to play.`),
    ended(['promise'], () => `I am taking your word. I am reporting.`),
    ended(['gaveIn'], () => `I am coming back without a deal. I have not forgotten.`),
    ended(['week1'], () => `I will play this year. We talk after it.`),
    any(() => `That is it for now.`),
  ],
  welcome: [
    any(() => `I signed my rookie contract today. Thank you for picking me.`),
    any(() => `My contract is signed. I am ready for camp.`),
    any(() => `I am under contract and ready to work. Thank you for the chance.`),
  ],
  guarantee: [
    asks(() => `I signed at the scale. I would like my second year guaranteed too.`),
    granted(() => `Thank you. I will be ready for camp.`),
    refused(() => `Okay. I will be at camp anyway.`),
    unanswered(() => `I never heard back about my second year. I will take that as a no.`),
  ],
};

/** What any agent says when his own lines are spent: plain, and still his client's case. */
const PLAIN_AGENT: Record<AgentBank, L[]> = {
  open: [
    any(
      (f) =>
        `We would like to talk about a new contract for ${f.first}. The ask is ${perYear(f.ask)} over ${yearsW(f.ask)}.`,
    ),
    any((f) => `I am writing about ${f.first}'s contract. He is looking for ${perYear(f.ask)}.`),
  ],
  close: [any(() => `We are close to a deal.`), any(() => `A little more should get this done.`)],
  apart: [any(() => `We are still apart.`), any(() => `The offer needs more work.`)],
  short: [any(() => `That offer is well short.`), any(() => `We are far apart on that one.`)],
  years: [any((f) => `He wants ${yearsW(f.ask)}.`), any(() => `The length is the problem.`)],
  insult: [any(() => `That offer is too low to take to him.`), any(() => `We cannot work from that number.`)],
  deal: [any(() => `We have a deal.`), any(() => `He will sign.`)],
  broken: [any(() => `We are ending talks for now.`), any(() => `Talks are off for now.`)],
  shelved: [any(() => `We will talk after the season.`), any(() => `This can wait for now.`)],
  deadline: [any((f) => `We need an answer before ${when(f)}.`), any((f) => `Please answer before ${when(f)}.`)],
  deadlinePassed: [any(() => `The date has passed.`), any(() => `We will wait until after the season.`)],
  noAnswer: [any(() => `We did not hear back.`), any(() => `We will leave it for now.`)],
  tag: [any(() => `We saw the tag.`), any(() => `We are still open to a long deal.`)],
  option: [
    picked(() => `Thank you for the option.`),
    passed(() => `We saw the option was declined.`),
    any(() => `We will go from there.`),
  ],
  holdout: [
    holdsOut(() => `He will not report until he has a new deal.`),
    holdsIn(() => `He will report, but he will not practice until he has a new deal.`),
    heard('firm', () => `Understood.`),
    heard('shop', () => `We will see who calls.`),
  ],
  closing: [any(() => `That ends it for now.`)],
  welcome: [any((f) => `${f.first} has signed his rookie contract.`), any(() => `The rookie deal is signed.`)],
  guarantee: [
    asks(() => `We would like his second year guaranteed as well.`),
    asksHeld(() => `He will not practice until his second year is guaranteed.`),
    granted(() => `Thank you for the guarantee.`),
    holdsOff(() => `He will not practice until the season starts.`),
    refused(() => `Understood.`),
    unanswered(() => `We will take the silence as a no.`),
    satOut(() => `He sat out camp, and we will take the silence as a no.`),
  ],
};

const PLAIN_SELF: Record<AgentBank, L[]> = {
  open: [
    any((f) => `I want a new contract. I am asking ${perYear(f.ask)}.`),
    any(() => `Let's talk about my contract.`),
  ],
  close: [any(() => `We are close.`), any(() => `A little more gets it done.`)],
  apart: [any(() => `We are still apart.`), any(() => `That needs more work.`)],
  short: [any(() => `That is too short.`), any(() => `We are far apart.`)],
  years: [any((f) => `I want ${yearsW(f.ask)}.`), any(() => `The length is wrong.`)],
  insult: [any(() => `That is too low.`), any(() => `I cannot work from that.`)],
  deal: [any(() => `I will sign.`), any(() => `We have a deal.`)],
  broken: [any(() => `I am stepping away.`), any(() => `Talks are off.`)],
  shelved: [any(() => `It can wait.`), any(() => `Later, then.`)],
  deadline: [any((f) => `Answer me before ${when(f)}.`), any((f) => `I need this by ${when(f)}.`)],
  deadlinePassed: [any(() => `The date passed.`), any(() => `We wait now.`)],
  noAnswer: [any(() => `I did not hear back.`), any(() => `We leave it for now.`)],
  tag: [any(() => `I saw the tag.`), any(() => `I still want a long deal.`)],
  option: [
    picked(() => `Thanks for the option.`),
    passed(() => `I saw the option news.`),
    any(() => `We go from there.`),
  ],
  holdout: [
    holdsOut(() => `I will not report without a new deal.`),
    holdsIn(() => `I will report, but I will not practice without a new deal.`),
    heard('firm', () => `Fine.`),
    heard('shop', () => `Go ahead.`),
  ],
  closing: [any(() => `That is it for now.`)],
  welcome: [any(() => `I have signed my rookie contract.`), any(() => `My deal is signed.`)],
  guarantee: [
    asks(() => `I would like my second year guaranteed.`),
    asksHeld(() => `I will not practice until my second year is guaranteed.`),
    granted(() => `Thanks for the guarantee.`),
    holdsOff(() => `I will not practice until the season starts.`),
    refused(() => `Understood.`),
    unanswered(() => `I will take the silence as a no.`),
    satOut(() => `I sat out camp, and I will take the silence as a no.`),
  ],
};

/** A pushy agent telling you he has gone public (the only style that does), and the plain words when his are spent. */
const LEAK: L[] = [
  {
    when: (f) => f.after === 'insult',
    reads: 1,
    text: (f) => `People are going to hear what you offered ${f.first}. I made sure they heard it from me.`,
  },
  {
    when: (f) => f.after === 'insult',
    reads: 1,
    text: (f) =>
      `I told a few reporters what you put on the table for ${f.first}. They found it as hard to believe as I did.`,
  },
  {
    when: (f) => f.after === 'deadline',
    reads: 1,
    text: () => `Your date came and went, so I told the reporters where things stand. Expect to read about it.`,
  },
  {
    when: (f) => f.after === 'deadline',
    reads: 1,
    text: (f) => `The deadline passed, and people were asking about ${f.first}. I told them the truth.`,
  },
  any((f) => `You should know that I have spoken to reporters about ${f.first}'s contract.`),
];
const PLAIN_LEAK: L[] = [any(() => `I have spoken to reporters about his contract.`)];

const AGENT_BANKS: Record<AgentStyle | 'self', Record<AgentBank, L[]>> = {
  pushy: PUSHY,
  steady: STEADY,
  friendly: FRIENDLY,
  self: SELF,
};

/** The one dealing with you an agent brings up at an open, about the client it concerned. */
const MEMORY: Record<AgentMomentKind, (other: string) => string> = {
  paidUp: (o) => `You treated ${o} well on his last deal, and I remember that.`,
  fair: (o) => `The deal we did for ${o} was fair to both sides.`,
  promiseKept: (o) => `You kept your word to ${o}, and that counts with me.`,
  squeezed: (o) => `You got ${o} for less than he was worth, and I have not forgotten it.`,
  lowball: (o) => `I remember the first offer you sent for ${o}.`,
  brokeOff: (o) => `Talks for ${o} broke down with you, and I remember how.`,
  tagged: (o) => `You put the tag on ${o} instead of paying him.`,
  cutSoon: (o) => `You cut ${o} not long after he signed with you.`,
  tradedSoon: (o) => `You traded ${o} not long after he signed with you.`,
  promiseBroken: (o) => `You promised ${o} a new deal and never gave him one.`,
  wentAround: (o) => `The last time we did business, ${o} went around me to get it done.`,
};

// ---- the players ----------------------------------------------------------------------------------------------------

const PROUD: Record<PlayerBank, L[]> = {
  ask: [
    any(() => `I have earned a new deal, and I think you know it. Let's not make this a long conversation.`),
    stat((f) => `I have ${statW(f)} ${seasonW(f)}, and I want a deal that pays for it.`),
    any(() => `I am not asking for a favor. I am asking for what the market already says.`),
    any((f) => `I want to be paid like what I am to the ${f.team}. Let's talk.`),
  ],
  tense: [
    any(() => `I saw the offer. I expected more from you.`),
    any(() => `That number told me what you think of me.`),
    any(() => `I read it twice to make sure it was real.`),
  ],
  signed: [
    any(() => `Good. Now let's go win something.`),
    any(() => `About time. I am ready to go to work.`),
    any(() => `Done. Now I can focus on football.`),
  ],
  broken: [
    any(() => `I guess I know what I am worth to you now.`),
    any(() => `Fine. Someone else will pay me.`),
    any(() => `I am done talking for now.`),
  ],
  shelved: [
    any(() => `So we wait. My price will not go down while we do.`),
    any(() => `Fine, after the season. I will make it expensive.`),
    any(() => `I can wait. I hope you are ready to pay when we talk again.`),
  ],
  declined: [
    { when: (f) => !!f.ignored, text: () => `I asked, and nobody answered. I will remember that.` },
    { when: (f) => !!f.ignored, text: () => `I guess my question was not important to you.` },
    { when: (f) => !!f.ignored, text: () => `No answer is an answer.` },
    { when: (f) => !f.ignored, text: () => `I heard you. I will play this year out and see what the market says.` },
    { when: (f) => !f.ignored, text: () => `Fine. Next spring I get to choose too.` },
    { when: (f) => !f.ignored, text: () => `Then I will let my play do the talking.` },
  ],
  rookie: [
    any(() => `I know what I can do, and I am going to show it. See you at camp.`),
    any(() => `Thank you for the pick. You will not regret it.`),
    any(() => `I came here to start, not to wait. I am ready.`),
  ],
  direct: [
    any((f) => `Forget what ${agentW(f)} sent back. Give me ${ownW(f)} and I sign today.`),
    any((f) => `I am going around ${agentW(f)} on this. ${ownW(f)} over ${yearsW(f.own ?? f.ask)} gets it done.`),
    any((f) => `This is between you and me now. Pay me ${ownW(f)} and the deal is done.`),
  ],
  fired: [
    alone(() => `I am done with agents. From now on I speak for myself.`),
    newAgent(() => `I have a new agent now. This one will listen to me.`),
    any((f) => `I let ${agentW(f)} go. I should have done it sooner.`),
  ],
};

const LOYAL: Record<PlayerBank, L[]> = {
  ask: [
    any((f) => `I want to be with the ${f.team} for a long time. Can we talk about a new deal?`),
    any(() => `This is home for me. I would love to get a new deal done so I never have to think about leaving.`),
    any(() => `I am not going anywhere if I can help it. Let's work out a new contract.`),
  ],
  tense: [
    any(() => `I want to stay, but that offer hurt.`),
    any(() => `I thought we were closer than that.`),
    any(() => `I have given this team everything, and that offer did not feel like it.`),
  ],
  signed: [
    any((f) => `Thank you for believing in me. I am proud to stay with the ${f.team}.`),
    any(() => `This means a lot to me and my family. I will not let you down.`),
    any(() => `I am home for good. Thank you.`),
  ],
  broken: [
    any(() => `I hoped this would end differently. I still wish it had.`),
    any(() => `I wanted to stay. I am sorry it came to this.`),
    any(() => `That one hurts. I really thought we would get there.`),
  ],
  shelved: [
    any(() => `I understand. I will keep playing, and we can talk after the season.`),
    any(() => `That is fine with me. I am not going anywhere.`),
    any(() => `We will get there. I trust that.`),
  ],
  declined: [
    { when: (f) => !!f.ignored, text: () => `I never heard back. I hope that does not mean what I think.` },
    { when: (f) => !!f.ignored, text: () => `I will keep playing hard, even without an answer.` },
    { when: (f) => !!f.ignored, text: () => `I was hoping for a reply. Maybe another time.` },
    { when: (f) => !f.ignored, text: () => `I understand. I still want to be here.` },
    { when: (f) => !f.ignored, text: () => `I will keep working. Maybe next year.` },
    { when: (f) => !f.ignored, text: () => `Okay. I hope the answer changes.` },
  ],
  rookie: [
    any((f) => `Thank you for believing in me. I am proud to join the ${f.team}.`),
    any(() => `My family and I are so grateful. I will give this team everything.`),
    any(() => `This is a dream for me. I will work every day to earn it.`),
  ],
  direct: [
    any((f) => `I do not want this to drag on. I want to stay, and ${ownW(f)} is enough for me.`),
    any((f) => `${agentW(f)} is only doing the job, but I want to be here. Give me ${ownW(f)} and I will sign.`),
    any((f) => `I am tired of waiting. I want to stay with the ${f.team}, and ${ownW(f)} gets it done.`),
  ],
  fired: [
    alone(() => `I will handle my own contracts from now on.`),
    newAgent(() => `I am glad this is done. I have made a change with my agent.`),
    any((f) => `I let ${agentW(f)} go. I want people around me who want what I want.`),
  ],
};

const PLAIN: Record<PlayerBank, L[]> = {
  ask: [
    any(() => `I would like to talk about a new contract when you have time.`),
    any(() => `I want to know where I stand. Can we talk about an extension?`),
    any(() => `I think it is time we talked about my next contract.`),
  ],
  tense: [
    any(() => `That offer was not what I hoped for.`),
    any(() => `I was surprised by the number, to be honest.`),
    any(() => `I hope the next one is closer.`),
  ],
  signed: [
    any(() => `Glad we got it done. Thank you.`),
    any(() => `Happy to have this settled. Back to work.`),
    any(() => `Thanks for getting this done. I am ready for what comes next.`),
  ],
  broken: [
    any(() => `I am disappointed we could not get it done.`),
    any(() => `It is a shame, but it is business.`),
    any(() => `Maybe we can try again later.`),
  ],
  shelved: [
    any(() => `Okay. We can pick it up after the season.`),
    any(() => `Understood. I will focus on playing.`),
    any(() => `That works for me for now.`),
  ],
  declined: [
    { when: (f) => !!f.ignored, text: () => `I never heard back about my contract.` },
    { when: (f) => !!f.ignored, text: () => `I will take the silence as a no for now.` },
    { when: (f) => !!f.ignored, text: () => `I guess it was not the right time.` },
    { when: (f) => !f.ignored, text: () => `Okay. I will keep my head down and play.` },
    { when: (f) => !f.ignored, text: () => `Understood. We can come back to it later.` },
    { when: (f) => !f.ignored, text: () => `Fair enough. I will focus on the season.` },
  ],
  rookie: [
    any(() => `Thank you for the chance. I will be ready for camp.`),
    any(() => `I am excited to get to work. See you soon.`),
    any(() => `Thanks for picking me. I cannot wait to get started.`),
  ],
  direct: [
    any((f) => `I am writing to you myself. ${ownW(f)} over ${yearsW(f.own ?? f.ask)} and I sign.`),
    any((f) => `Let's get this done without the agents. I will sign for ${ownW(f)}.`),
    any((f) => `This is my own number, not ${agentW(f)}'s. ${ownW(f)} and we have a deal.`),
  ],
  fired: [
    alone(() => `I will represent myself from now on.`),
    newAgent(() => `I have made a change with my agent.`),
    any((f) => `${agentW(f)} and I have parted ways. Thank you for getting this done.`),
  ],
};

const PLAYER_BANKS: Record<ThreadVoice, Record<PlayerBank, L[]>> = { proud: PROUD, loyal: LOYAL, plain: PLAIN };

/** A bank's lines, for the tests' count. */
export function linesFor(who: AgentStyle | 'self' | ThreadVoice, move: AgentBank | PlayerBank): readonly L[] {
  if (who in AGENT_BANKS) return AGENT_BANKS[who as AgentStyle | 'self'][move as AgentBank] ?? [];
  return PLAYER_BANKS[who as ThreadVoice][move as PlayerBank] ?? [];
}

// ---- facts ----------------------------------------------------------------------------------------------------------

/** The personality's voice in a talk about money: proud, loyal, or neither. */
export function voiceOf(p: Player): ThreadVoice {
  const name = personalityOf(trueCharacter(p));
  if (name === 'Diva' || name === 'Mercenary' || name === 'Volatile') return 'proud';
  if (name === 'Company Man' || name === 'Consummate Pro' || name === 'Born Leader' || name === 'Ring Chaser')
    return 'loyal';
  return 'plain';
}

/** The one number a position's case is made on, and the floor under which nobody would bring it up. */
const HEADLINE: Partial<Record<Position, { key: StatKey; floor: number; what: string }>> = {
  QB: { key: 'passTd', floor: 10, what: 'touchdown passes' },
  RB: { key: 'rushYds', floor: 500, what: 'rushing yards' },
  WR: { key: 'recYds', floor: 500, what: 'receiving yards' },
  TE: { key: 'recYds', floor: 500, what: 'receiving yards' },
  EDGE: { key: 'sacks', floor: 5, what: 'sacks' },
  DT: { key: 'sacks', floor: 5, what: 'sacks' },
  LB: { key: 'tackles', floor: 60, what: 'tackles' },
  CB: { key: 'defInt', floor: 3, what: 'interceptions' },
  S: { key: 'defInt', floor: 3, what: 'interceptions' },
};

/** This season's line in season, last season's otherwise: his case, when it is worth making. */
export function headlineStat(league: League, p: Player): { n: number; what: string } | undefined {
  const h = HEADLINE[p.position];
  if (!h) return undefined;
  const live = league.phase === 'regular' || league.phase === 'playoffs' || league.phase === 'complete';
  const n = p.stats[live ? league.season : league.season - 1]?.[h.key] ?? 0;
  if (n < h.floor) return undefined;
  return { n: Number.isInteger(n) ? n : Math.round(n * 10) / 10, what: h.what };
}

export function threadFacts(league: League, t: ContractThread, extra: Partial<ThreadFacts> = {}): ThreadFacts {
  const p = league.players[t.playerId];
  const agent = t.agentId == null ? undefined : league.agents?.[t.agentId];
  let memory: ThreadFacts['memory'];
  if (agent?.withYou?.length) {
    const band = agentBand(agentStanding(league, agent));
    const m =
      band === 'warm'
        ? lastMoment(league, agent, true)
        : band === 'cool' || band === 'sour'
          ? lastMoment(league, agent, false)
          : undefined;
    const q = m && league.players[m.playerId];
    if (m && q) memory = { kind: m.kind, other: `${q.firstName} ${q.lastName}` };
  }
  return {
    first: p.firstName,
    last: p.lastName,
    pos: p.position,
    team: league.teams[league.userTeamId].name,
    week: league.week,
    phase: league.phase,
    kind: t.kind,
    style: agent?.style ?? 'self',
    voice: voiceOf(p),
    stat: headlineStat(league, p),
    ask: askOffer(demand(league, p, league.userTeamId)),
    memory,
    ...extra,
  };
}

// ---- choosing -------------------------------------------------------------------------------------------------------

/** A sentence's shape: its words with names, money and counts taken out, so a line used for one client is used. */
const shapeOf = (s: string) =>
  s
    .replace(/\$[\d.]+M/g, '#')
    .replace(/\d+%?/g, '#')
    .replace(/\b(one|two|three|four|five|six|seven)\b/g, '#')
    .replace(/\b[A-Z][a-z'’]+\b/g, 'X');

/** Every sentence one writer has sent this league year, as shapes: an agent across his clients, a player across his talks. */
function saidShapes(league: League, t: ContractThread, writer: 'agent' | 'player'): Set<string> {
  const out = new Set<string>();
  const year = `ct:${league.season}:`;
  for (const th of league.threads ?? []) {
    if (!th.id.startsWith(year)) continue;
    const mine = writer === 'player' || t.agentId == null ? th.playerId === t.playerId : th.agentId === t.agentId;
    if (!mine) continue;
    for (const e of th.entries)
      if (e.from !== 'you' && (writer === 'player' || e.from === 'agent'))
        for (const s of sentencesOf(e.text)) out.add(shapeOf(s));
  }
  return out;
}

const pickFrom = (bank: L[], plain: L[], f: ThreadFacts, key: string, said: Set<string>): string =>
  say([...bank.map((l) => ({ ...l, reads: 10 + (l.reads ?? 0) })), ...plain], f, {
    key,
    slot: 'thread',
    skip: (text) => sentencesOf(text).some((s) => said.has(shapeOf(s))),
  });

const bankFor = (move: ThreadMove, f: ThreadFacts): AgentBank | undefined => {
  if (move === 'counter') {
    const r = f.reason;
    return r === 'close' || r === 'apart' || r === 'short' || r === 'years' ? r : 'apart';
  }
  if (move === 'closed') return 'closing';
  return (COMMON_MOVES as readonly string[]).includes(move) ? (move as AgentBank) : undefined;
};

/** The agent's words at this turn, or the player's own when he represents himself. */
export function agentLine(league: League, t: ContractThread, move: ThreadMove, f: ThreadFacts): string {
  if (move === 'leak')
    return pickFrom(LEAK, PLAIN_LEAK, f, `${t.id}:${t.entries.length}:leak`, saidShapes(league, t, 'agent'));
  const bank = bankFor(move, f);
  if (!bank) return '';
  const said = saidShapes(league, t, 'agent');
  const self = f.style === 'self';
  const key = `${t.id}:${t.entries.length}:${move}`;
  const text = pickFrom(AGENT_BANKS[f.style][bank], (self ? PLAIN_SELF : PLAIN_AGENT)[bank], f, key, said);
  if (bank === 'open' && f.memory && !self) {
    const recall = MEMORY[f.memory.kind](f.memory.other);
    if (!said.has(shapeOf(recall))) return `${recall} ${text}`;
  }
  return text;
}

/** The player's own words at a moment that matters to him. */
export function playerLine(league: League, t: ContractThread, move: ThreadMove, f: ThreadFacts): string {
  const bank = (PLAYER_MOVES as readonly string[]).includes(move) ? (move as PlayerBank) : undefined;
  if (!bank) return '';
  const said = saidShapes(league, t, 'player');
  const plain = f.voice === 'plain' ? [] : PLAIN[bank];
  return pickFrom(PLAYER_BANKS[f.voice][bank], plain, f, `${t.id}:${t.entries.length}:${move}:p`, said);
}

/** The player's words inside his agent's message, when the thread has no room for one of his own. */
export function ridesAlong(agentText: string, playerText: string, f: Pick<ThreadFacts, 'first' | 'style'>): string {
  if (f.style === 'self') return `${agentText} ${playerText}`;
  return `${agentText} ${f.first} asked me to pass this on. “${playerText}”`;
}

/** Your own message with an offer: the terms, plainly. */
export function yourOfferText(o: Offer): string {
  const bonus = o.bonusPct > 0 ? ` A signing bonus is part of it.` : '';
  return `We can offer ${perYear(o)} over ${yearsW(o)}, with ${pct(o)} guaranteed.${bonus}`;
}

/** Your own message for each answer that isn't an offer: plain, and the same every time. */
export const YOUR_WORDS = {
  later: `Let's talk after the season. We want to get through the year first.`,
  notNow: `We are not going to extend the deal right now.`,
  promise: `We will take care of you on a new deal. You have my word on that.`,
  reassure: `You are important to us, and we will get to your contract.`,
  firm: `We are not ready to talk about a new deal yet.`,
  tag: `We are placing the franchise tag on him.`,
  letWalk: `We are going to let him go to the market.`,
  shop: `We are going to listen to offers for him.`,
  holdoutFirm: `We are not going to give a new deal to a player who is not here.`,
  holdoutPromise: `Come back, and we will get a new deal done. You have my word.`,
  guarantee: `We will guarantee his second year too.`,
  noGuarantee: `We are keeping his rookie deal as it is.`,
  takeHis: `You have a deal at your number. We will send the contract today.`,
  stayAgent: `We would rather finish this with your agent.`,
} as const;
