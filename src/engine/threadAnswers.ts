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
import { addEntry, endThread, settleAsk, THREADS, threadNow } from './threads';
import type { ContractThread, League, ThreadMove } from './types';
import { tagYours } from './yourMoves';

export type ThreadAnswer = 'offer' | 'later' | 'notNow' | 'promise' | 'reassure' | 'firm' | 'tag' | 'letWalk';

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
  const out: ThreadAnswer[] = [];
  const n = league.negotiations[p.id];
  const broken = n?.teamId === user && n.status === 'broken' && n.brokenPhase === league.phase;
  if (t.offers < THREADS.maxOffers && !broken) out.push('offer');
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

/** Your answer: false, with nothing changed, when it isn't one the moment offers. */
export function answerThread(league: League, threadId: string, a: Exclude<ThreadAnswer, 'offer'>): boolean {
  const t = league.threads?.find((x) => x.id === threadId);
  if (!t || !threadAnswers(league, t).includes(a)) return false;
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
  }
}
