/**
 * Your answers in a contract thread other than an offer (spec
 * `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md`, §3 "Your answers"): the ones that fit the
 * moment, and what each does. Each goes through the rule it already has (a talk's answer through `answerTalk`, a tag
 * through `tagYours`, letting him walk through the re-sign gate), so the thread only tells it. Kept apart from
 * `threads.ts`, which the morale step reads, because these reach into the offseason calendar.
 */
import { setLettingWalk } from './offseason';
import { expiringPlayers, tagBlocker } from './offseason/ai';
import { answerTalk, canPromise, firmJolt } from './playerTalks';
import { playerLine, threadFacts, YOUR_WORDS, agentLine } from './threadVoice';
import {
  addEntry,
  answerGuarantee,
  closeHoldout,
  endThread,
  passedOver,
  settleAsk,
  takeHisNumber,
  THREADS,
  threadNow,
} from './threads';
import { answerDispute, disputeCard } from './disputes';
import { setTradeStatus } from './trade/offers';
import type { ContractThread, League, ThreadMove } from './types';
import { tagYours } from './yourMoves';

export type ThreadAnswer =
  | 'offer'
  | 'later'
  | 'notNow'
  | 'promise'
  | 'reassure'
  | 'firm'
  | 'tag'
  | 'letWalk'
  | 'shop'
  | 'guarantee'
  | 'noGuarantee'
  | 'takeHis'
  | 'stayAgent';

/** His holdout over a deal, while it is still yours to answer. */
const holdoutOf = (league: League, t: ContractThread) => {
  const d = league.players[t.playerId]?.morale?.dispute;
  return t.kind === 'holdout' && d && d.kind !== 'trade' && d.club === league.userTeamId ? d : undefined;
};

/** Whether the thread waits on you: open, and its last message isn't yours (a thread you started waits from the start). */
export function yourTurn(t: ContractThread): boolean {
  if (t.end) return false;
  const last = t.entries.at(-1);
  return last ? last.from !== 'you' : t.by === 'you';
}

/** The answers that fit the moment, in the order the thread shows them. */
export function threadAnswers(league: League, t: ContractThread): ThreadAnswer[] {
  const p = league.players[t.playerId];
  const user = league.userTeamId;
  if (!p || p.retired || p.teamId !== user || !yourTurn(t)) return [];
  // Your word and his reply must both fit (`THREADS.maxEntries`): a full thread waits for his agent to put it aside.
  if (THREADS.maxEntries - t.entries.length < 2) return [];
  // A rookie's guarantee ask: yes or no, nothing else.
  if (t.kind === 'rookie') return ['guarantee', 'noGuarantee'];
  // He wrote you himself: his number (disabled while the rules refuse it), or his agent.
  if (t.kind === 'direct') return ['takeHis', 'stayAgent'];
  const out: ThreadAnswer[] = [];
  const n = league.negotiations[p.id];
  const broken = n?.teamId === user && n.status === 'broken' && n.brokenPhase === league.phase;
  if (t.offers < THREADS.maxOffers && !broken) out.push('offer');
  // A holdout: talks (an offer), or the dispute's own answers, once. Talks stay open after you've answered.
  if (t.kind === 'holdout') {
    const d = holdoutOf(league, t);
    if (!d) return [];
    if (d.answered) return out;
    const card = disputeCard(league, { since: d.since, playerId: p.id });
    if (card.promise && card.trust) out.push('promise');
    out.push('firm', 'shop');
    return out;
  }
  if (league.phase === 'preseason' || league.phase === 'regular') out.push('later', 'notNow');
  const ask = p.morale?.talk?.ask;
  if (t.by === 'player' && ask?.cause === 'deal') {
    if (canPromise(ask.cause)) out.push('promise');
    out.push('reassure', 'firm');
  }
  if (league.phase === 'resign' && expiringPlayers(league, user).some((x) => x.id === p.id)) {
    if (tagBlocker(league, p) === null) out.push('tag');
    out.push('letWalk');
  }
  return out;
}

/**
 * Whether the thread asks something of you now: your turn with answers to give, except a tag's talks (nothing is owed)
 * and a holdout you've already answered (talks stay open, but the dispute has its answer).
 */
export function owesYou(league: League, t: ContractThread): boolean {
  if (t.kind === 'tag' || !yourTurn(t)) return false;
  if (t.kind === 'holdout') return !holdoutOf(league, t)?.answered && threadAnswers(league, t).length > 0;
  return threadAnswers(league, t).length > 0;
}

/** A holdout's answers go through the dispute's own rule (`answerDispute`), told in the thread. */
function answerHoldout(league: League, t: ContractThread, a: 'promise' | 'firm' | 'shop'): boolean {
  const d = holdoutOf(league, t)!;
  const kind = d.kind as 'holdIn' | 'holdOut';
  if (!answerDispute(league, t.playerId, a)) return false;
  const words = a === 'promise' ? YOUR_WORDS.holdoutPromise : a === 'firm' ? YOUR_WORDS.holdoutFirm : YOUR_WORDS.shop;
  addEntry(league, t, { from: 'you', move: a === 'shop' ? 'firm' : a, text: words });
  if (a === 'promise') {
    closeHoldout(league, t, 'promise');
    return true;
  }
  if (a === 'shop') setTradeStatus(league, t.playerId, 'listed');
  const facts = threadFacts(league, t, { dispute: { kind, reply: a } });
  addEntry(league, t, { from: 'agent', move: 'holdout', text: agentLine(league, t, 'holdout', facts) });
  return true;
}

/** Your answer: false, with nothing changed, when it isn't one the moment offers. */
export function answerThread(league: League, threadId: string, a: Exclude<ThreadAnswer, 'offer'>): boolean {
  const t = league.threads?.find((x) => x.id === threadId);
  if (!t || !threadAnswers(league, t).includes(a)) return false;
  if (t.kind === 'holdout')
    return a === 'promise' || a === 'firm' || a === 'shop' ? answerHoldout(league, t, a) : false;
  if (t.kind === 'direct') {
    if (a === 'takeHis') return takeHisNumber(league, t);
    passedOver(league, t, true);
    return true;
  }
  const p = league.players[t.playerId];
  const self = t.agentId == null;
  addEntry(league, t, { from: 'you', move: a as ThreadMove, text: YOUR_WORDS[a] });
  const facts = threadFacts(league, t);
  const say = (move: ThreadMove) => {
    if (!self) addEntry(league, t, { from: 'player', move, text: playerLine(league, t, move, facts) });
  };
  switch (a) {
    case 'later':
      settleAsk(league, t, 'reassure');
      addEntry(league, t, { from: 'agent', move: 'shelved', text: agentLine(league, t, 'shelved', facts) });
      endThread(league, t, 'shelved');
      say('shelved');
      return true;
    case 'notNow':
      // His own ask hears a firm no through the talk (its jolt included); an agent's is a firm no to the man.
      if (!settleAsk(league, t, 'firm')) firmJolt(league, p, threadNow(league));
      endThread(league, t, 'declined');
      say('declined');
      return true;
    case 'promise':
    case 'reassure':
    case 'firm':
      if (!answerTalk(league, p.id, a)) return false;
      endThread(league, t, a === 'firm' ? 'declined' : 'closed');
      // A self-represented player still answers his own ask: it was his letter.
      addEntry(league, t, {
        from: 'player',
        move: a === 'firm' ? 'declined' : 'shelved',
        text: playerLine(league, t, a === 'firm' ? 'declined' : 'shelved', facts),
      });
      return true;
    case 'tag':
      // The thread goes on as the tag's: his agent reacts, and a long deal can still be talked about until camp.
      tagYours(league, p);
      return true;
    case 'letWalk':
      setLettingWalk(league, p.id, true);
      endThread(league, t, 'declined');
      return true;
    case 'guarantee':
    case 'noGuarantee':
      answerGuarantee(league, t, a === 'guarantee');
      return true;
    case 'shop':
    case 'takeHis':
    case 'stayAgent':
      return false;
  }
}
