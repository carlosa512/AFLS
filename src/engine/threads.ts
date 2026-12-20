/**
 * Contract talks with your own players as email threads (spec
 * `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md`, §3): one record a talk, every message as
 * sent, capped so a thread never runs long. A thread is a layer over today's talks: every offer in it goes through
 * `makeOffer`, so the `Negotiation` record stays the authority on patience and talks broken off, and the two can't
 * disagree. Your team's only; nothing in an AI decision reads a thread.
 */
import { noteAgent } from './agentMemory';
import { fireAgent } from './agents';
import { answerDispute, endDispute, rookieHoldIn } from './disputes';
import { guaranteeYearTwo } from './finance/contract';
import { answerTalk, firmSize } from './playerTalks';
import { Rng } from './rng';
import { beat, openStory } from './stories';
import { addJolt, moraleClock } from './morale';
import {
  askOffer,
  demand,
  makeOffer,
  negotiationFor,
  offerProblem,
  signPlayer,
  talkValue,
} from './offseason/negotiation';
import { agentLine, playerLine, ridesAlong, threadFacts, YOUR_WORDS, yourOfferText } from './threadVoice';
import type {
  ContractThread,
  DisputeHow,
  League,
  Offer,
  OfferReason,
  Player,
  ThreadEnd,
  ThreadEntry,
  ThreadKind,
  TalkReply,
} from './types';

export const THREADS = {
  /** Messages a thread holds at most, yours included. */
  maxEntries: 8,
  /** Your offers in one thread. */
  maxOffers: 3,
  /** Threads an agent started, open at once (yours and the rookie formalities don't count). */
  maxAgentOpen: 3,
  /** League years an ended thread is kept. */
  keepYears: 2,
  /** Steps an agent waits on your answer before he puts the talk aside. */
  unanswered: 3,
} as const;

/** A tag's talks stay open for a long deal until camp's step on the league year's clock; then he plays on the tag. */
export const TAG_TALKS_UNTIL = 7;

/** Under this share of what he'd walk away for, a deal squeezed him; at his ask or over, you paid him. */
const SQUEEZED = 1.03;

/**
 * The thread clock: the morale step's (`moraleAt`), so a message, the ask it answers and your reply after the step all
 * read the same step. `moraleClock` alone reads a week behind the step in season.
 */
export const threadNow = (league: League): number => league.moraleAt ?? moraleClock(league);

export function openThread(league: League, p: Player, kind: ThreadKind, by: ContractThread['by']): ContractThread {
  const threads = (league.threads ??= []);
  const prefix = `ct:${league.season}:${p.id}:`;
  const n = threads.filter((t) => t.id.startsWith(prefix)).length;
  const t: ContractThread = {
    id: `${prefix}${n}`,
    playerId: p.id,
    agentId: p.agentId ?? null,
    kind,
    by,
    opened: threadNow(league),
    offers: 0,
    entries: [],
  };
  threads.push(t);
  storyBeat(league, t, 'started', kind);
  return t;
}

/** A rookie's formality and an option's notice are no part of his deal's story. */
const TOLD_IN_STORY = new Set<ThreadKind>(['extension', 'resign', 'tag', 'holdout', 'direct']);

/**
 * A thread's turn as a beat on his deal's story (`stories.ts`), so the head coach's letter reads it as before: only a
 * story already open (his ask, a dispute) hears it, as a meeting's beat reaches only a room already told
 * (`roomBeat`). Talks alone open none, or every agent's note would be a story the coach tells.
 */
function storyBeat(league: League, t: ContractThread, kind: 'started' | 'settled' | 'ended', how: string): void {
  const on = { kind: 'deal' as const, teamId: league.userTeamId, playerId: t.playerId };
  if (!TOLD_IN_STORY.has(t.kind) || !openStory(league, on)) return;
  beat(league, on, kind, threadNow(league), { how });
}

/** His open thread, if he has one. */
export const threadOf = (league: League, playerId: number): ContractThread | undefined =>
  league.threads?.find((t) => t.playerId === playerId && !t.end);

/**
 * Posts a message. The player's own words stand alone while there is room for the talk to go on (your next offer and
 * the answer) or the thread has ended; otherwise they ride inside his agent's last message. An agent's message on a
 * full thread joins his last one. Your own never goes past the cap.
 */
export function addEntry(league: League, t: ContractThread, e: Omit<ThreadEntry, 'at'>): void {
  const room = THREADS.maxEntries - t.entries.length;
  const last = t.entries.at(-1);
  if (e.from === 'player' && last?.from === 'agent' && (room < 1 || (room < 3 && !t.end))) {
    const p = league.players[t.playerId];
    last.text = ridesAlong(last.text, e.text, { first: p.firstName, style: t.agentId == null ? 'self' : 'pushy' });
    return;
  }
  if (room < 1) {
    if (e.from === 'agent' && last?.from === 'agent') last.text = `${last.text} ${e.text}`;
    return;
  }
  t.entries.push({ ...e, at: threadNow(league) });
}

export function endThread(league: League, t: ContractThread, how: ThreadEnd): void {
  if (t.end) return;
  t.end = { how, at: threadNow(league) };
  // Signed: his other talks have nothing left to settle (a direct email taken after would sign him twice).
  if (how === 'signed')
    for (const o of league.threads ?? []) if (o.playerId === t.playerId && !o.end) endThread(league, o, 'closed');
  if (how === 'signed') storyBeat(league, t, 'settled', how);
  else if (how === 'shelved' || how === 'broken') storyBeat(league, t, 'ended', how);
}

/** Your talks with him: his open thread, or a new one you start (a re-signing in the window, else an extension). */
export function startTalks(league: League, playerId: number): ContractThread {
  const open = threadOf(league, playerId);
  if (open) return open;
  return openThread(league, league.players[playerId], league.phase === 'resign' ? 'resign' : 'extension', 'you');
}

/**
 * His own deal ask, answered by your first word in his thread: he heard back, so the talk clock (`waitFor`) doesn't
 * count him ignored while you talk. Whether you took it up or put it off decides the reply. Whether it answered.
 */
export function settleAsk(league: League, t: ContractThread, reply: TalkReply): boolean {
  const p = league.players[t.playerId];
  if (t.by !== 'player' || p?.morale?.talk?.ask?.cause !== 'deal') return false;
  return answerTalk(league, p.id, reply);
}

/**
 * You tagged him: his agent reacts in his thread (the open one, now about the tag, or a new one), and talks for a long
 * deal stay open until camp (`TAG_TALKS_UNTIL`, `threadStep.ts`). Your team's players only.
 */
export function noteTag(league: League, p: Player): void {
  if (p.teamId !== league.userTeamId) return;
  const open = threadOf(league, p.id);
  const t = open ?? openThread(league, p, 'tag', 'agent');
  t.kind = 'tag';
  delete t.deadline;
  addEntry(league, t, { from: 'agent', move: 'tag', text: agentLine(league, t, 'tag', threadFacts(league, t)) });
}

/** Your call on his fifth-year option, told by his agent in a thread of its own that needs nothing from you. */
export function noteOption(league: League, p: Player, exercised: boolean): void {
  if (p.teamId !== league.userTeamId) return;
  const t = openThread(league, p, 'option', 'agent');
  const text = agentLine(league, t, 'option', threadFacts(league, t, { exercised }));
  addEntry(league, t, { from: 'agent', move: 'option', text });
  endThread(league, t, 'closed');
}

/** A first-round pick's thread: his agent sends the signed scale deal, and the rookie adds a note. Nothing is asked. */
export function welcomeRookie(league: League, p: Player): void {
  const t = openThread(league, p, 'rookie', 'agent');
  const f = threadFacts(league, t);
  addEntry(league, t, { from: 'agent', move: 'welcome', text: agentLine(league, t, 'welcome', f) });
  if (t.agentId != null)
    addEntry(league, t, { from: 'player', move: 'rookie', text: playerLine(league, t, 'rookie', f) });
  endThread(league, t, 'closed');
}

const pushyOn = (league: League, t: ContractThread) =>
  t.agentId != null && league.agents?.[t.agentId]?.style === 'pushy';

/** The hold-in his guarantee ask started, open or ended. */
function heldIn(p: Player, t: ContractThread): boolean {
  const m = p.morale;
  if (m?.dispute) return m.dispute.kind === 'holdIn' && m.dispute.cause === 'deal' && m.dispute.since >= t.opened;
  return m?.disputeEnd?.kind === 'holdIn' && m.disputeEnd.since >= t.opened;
}

/**
 * A Day 2 pick's agent asks for his second year guaranteed too (`ROOKIE_ASK`, `threadStep.ts`), to be answered in camp.
 * A pushy agent's client reports and won't practice while it waits (`rookieHoldIn`): a yes ends it, a no or no answer
 * keeps him out through camp.
 */
export function askGuarantee(league: League, p: Player): ContractThread {
  const t = openThread(league, p, 'rookie', 'agent');
  if (pushyOn(league, t) && league.phase === 'preseason') rookieHoldIn(league, p, threadNow(league));
  const f = threadFacts(league, t, { held: heldIn(p, t) });
  addEntry(league, t, { from: 'agent', move: 'guarantee', text: agentLine(league, t, 'guarantee', f) });
  return t;
}

/** A refused guarantee's dip in his mood. */
const REFUSED = -0.5;

/**
 * The guarantee ask answered (your words are already on the thread) or, `ignored`, left until camp was over. Yes: his
 * second year's base is guaranteed, and a hold-in over it ends. No: a small dip in his mood, and a hold-in stays through
 * camp.
 */
export function answerGuarantee(league: League, t: ContractThread, yes: boolean, ignored = false): void {
  const p = league.players[t.playerId];
  const clock = threadNow(league);
  const d = p.morale?.dispute;
  const holding = !!d && heldIn(p, t);
  if (yes && p.contract) guaranteeYearTwo(p.contract);
  if (yes && holding) endDispute(league, p, 'signed', clock);
  if (!yes) addJolt(p, 'refused', REFUSED, clock);
  if (!yes && holding) d!.answered = { choice: 'firm', at: clock };
  const f = threadFacts(league, t, { granted: yes, held: !yes && heldIn(p, t), ignored });
  addEntry(league, t, { from: 'agent', move: 'guarantee', text: agentLine(league, t, 'guarantee', f) });
  endThread(league, t, yes ? 'signed' : 'declined');
}

/**
 * The player going around his agent (spec §5): a loyal player in a good mood whose talks stuck (two offers short, or
 * broken off) while his agent is pushy or greedy writes you himself, at most once a league year for your team (about
 * one every two seasons for a GM who bargains hard), on `${seed}:direct:${season}:${clock}`.
 */
export const DIRECT = { chance: 0.5, loyalty: 0.5, greed: 0.6 };

/** Taking his number: how likely he is to let his agent go after (a pushy one more), on `${seed}:fire:${id}:${season}`. */
export const FIRE = { pushy: 0.7, other: 0.35 };

/** His own number: the least he'd take with no greed in it, at his ask's years and guarantees. */
export function ownNumber(league: League, p: Player): Offer {
  const user = league.userTeamId;
  const plain = demand(league, { ...p, personality: { ...p.personality, greed: 0 } }, user);
  return { ...askOffer(demand(league, p, user)), apy: Math.round(plain.walkAway) };
}

/** He writes you himself, in a thread of his own (his agent's still on it); `threadStep.ts` decides when. */
export function goDirect(league: League, p: Player): ContractThread {
  const t = openThread(league, p, 'direct', 'player');
  const own = ownNumber(league, p);
  const agent = t.agentId == null ? undefined : league.agents?.[t.agentId];
  const f = threadFacts(league, t, { own, agentFirst: agent?.firstName });
  addEntry(league, t, { from: 'player', move: 'direct', offer: own, text: playerLine(league, t, 'direct', f) });
  league.directSeason = league.season;
  return t;
}

/** Why his number can't be signed now (the cap, the roster, the window), or null. */
export function directProblem(league: League, t: ContractThread): string | null {
  const p = league.players[t.playerId];
  const own = t.entries[0]?.offer;
  return p && own ? offerProblem(league, p, league.userTeamId, own) : 'Nothing to sign.';
}

/**
 * Taking his number: he signs at once (not one of your offers, and his patience doesn't come into it), his agent
 * remembers being gone around, and he may let the agent go. Whether it was done.
 */
export function takeHisNumber(league: League, t: ContractThread): boolean {
  const p = league.players[t.playerId];
  const own = t.entries[0]?.offer;
  if (!p || !own || directProblem(league, t)) return false;
  addEntry(league, t, { from: 'you', move: 'takeHis', text: YOUR_WORDS.takeHis });
  const agent = t.agentId == null ? undefined : league.agents?.[t.agentId];
  noteAgent(league, p, 'wentAround');
  signPlayer(league, p, league.userTeamId, own);
  for (const x of league.threads ?? []) if (x !== t && x.playerId === p.id) endThread(league, x, 'closed');
  endThread(league, t, 'signed');
  const rng = new Rng(`${league.seed}:fire:${p.id}:${league.season}`);
  const fired = rng.chance(agent?.style === 'pushy' ? FIRE.pushy : FIRE.other);
  if (fired) fireAgent(league, p, rng);
  const f = threadFacts(league, t, { agentFirst: agent?.firstName, selfNow: p.agentId === null });
  const move = fired ? 'fired' : 'signed';
  addEntry(league, t, { from: 'player', move, text: playerLine(league, t, move, f) });
  return true;
}

/** You went with his agent, or never answered him: he takes it like a firm answer, and the talks stay his agent's. */
export function passedOver(league: League, t: ContractThread, answered: boolean): void {
  const p = league.players[t.playerId];
  if (answered) addEntry(league, t, { from: 'you', move: 'stayAgent', text: YOUR_WORDS.stayAgent });
  addJolt(p, 'passedOver', -Math.max(0.5, firmSize(p)), threadNow(league));
  endThread(league, t, 'closed');
}

/** His agent closes a holdout's thread: how it ended, in his words. */
export function closeHoldout(league: League, t: ContractThread, how: DisputeHow): void {
  const p = league.players[t.playerId];
  const kind = p?.morale?.disputeEnd?.kind;
  const facts = threadFacts(league, t, { dispute: { kind: kind === 'holdIn' ? 'holdIn' : 'holdOut', how } });
  addEntry(league, t, { from: 'agent', move: 'closed', text: agentLine(league, t, 'closed', facts) });
  endThread(league, t, how === 'signed' ? 'signed' : 'closed');
}

export interface SendResult {
  ok: boolean;
  reason: OfferReason;
  message: string;
}

const refused = (message: string, reason: OfferReason = 'problem'): SendResult => ({ ok: false, reason, message });

/**
 * Your offer in his thread: refused with nothing posted when the talk has ended, he isn't yours, the rules say no or
 * three offers are in; otherwise your message, `makeOffer`, and the answer at once. A third offer that falls short
 * with patience left ends the talk: put aside outside the re-sign window, broken off inside it (there is no later step
 * to talk in).
 */
export function sendOffer(league: League, playerId: number, offer: Offer): SendResult {
  const t = threadOf(league, playerId);
  const p = league.players[playerId];
  const user = league.userTeamId;
  if (!t || !p) return refused('These talks have ended.');
  if (p.teamId !== user || p.retired) return refused('He is no longer on your team.');
  if (t.offers >= THREADS.maxOffers) return refused('You have made your three offers.');
  const problem = offerProblem(league, p, user, offer);
  if (problem) return refused(problem);
  const n = negotiationFor(league, p, user);
  if (n.status === 'broken') return refused(n.message ?? 'His agent has ended talks for now.', 'brokenAlready');

  const d = demand(league, p, user);
  const value = talkValue(league, p, offer, d);
  const askValue = talkValue(league, p, askOffer(d), d);
  const insultedBefore = t.entries.some((e) => e.move === 'insult');
  const r = makeOffer(league, p, user, offer);
  if (r.reason === 'market' || r.reason === 'problem' || r.reason === 'brokenAlready')
    return refused(r.message, r.reason);

  // An offer in a holdout's thread is the dispute's "negotiate" answer.
  if (t.kind === 'holdout' && p.morale?.dispute && !p.morale.dispute.answered) answerDispute(league, p.id, 'negotiate');
  addEntry(league, t, { from: 'you', move: 'offer', offer, text: yourOfferText(offer) });
  t.offers++;
  settleAsk(league, t, 'reassure');
  const facts = threadFacts(league, t, { offer, reason: r.reason });
  const self = t.agentId == null;
  const agent = (move: ThreadEntry['move']) => {
    const text = agentLine(league, t, move, facts);
    addEntry(league, t, { from: 'agent', move, text });
    return text;
  };
  const player = (move: ThreadEntry['move']) => {
    if (!self) addEntry(league, t, { from: 'player', move, text: playerLine(league, t, move, facts) });
  };

  if (r.reason === 'signed') {
    const text = agent('deal');
    endThread(league, t, 'signed');
    player('signed');
    noteAgent(league, p, value >= askValue ? 'paidUp' : value < d.walkAway * SQUEEZED ? 'squeezed' : 'fair');
    return { ok: true, reason: 'signed', message: text };
  }
  if (r.reason === 'insult' && !insultedBefore) noteAgent(league, p, 'lowball');
  if (r.reason === 'broken') {
    const text = agent('broken');
    endThread(league, t, 'broken');
    player('broken');
    noteAgent(league, p, 'brokeOff');
    return { ok: true, reason: 'broken', message: text };
  }
  if (t.offers >= THREADS.maxOffers) {
    // The third offer short: put aside outside the window, broken off inside it.
    if (league.phase === 'resign') {
      n.status = 'broken';
      n.brokenPhase = league.phase;
      n.message = 'His agent has ended talks for now.';
      const text = agent('broken');
      endThread(league, t, 'broken');
      player('broken');
      noteAgent(league, p, 'brokeOff');
      return { ok: true, reason: 'broken', message: text };
    }
    const text = agent('shelved');
    endThread(league, t, 'shelved');
    player('shelved');
    return { ok: true, reason: r.reason, message: text };
  }
  const text = agent(r.reason === 'insult' ? 'insult' : 'counter');
  if (r.reason === 'insult') player('tense');
  return { ok: true, reason: r.reason, message: text };
}
