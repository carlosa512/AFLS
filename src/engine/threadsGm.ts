/**
 * A scripted GM for the contract threads' season test and preview (`threads.season.test.ts`, `scripts/threads.ts`) and
 * the checks that play your club (`scripts/morale.ts`, `scripts/gm-habits-league.ts`): answers every thread waiting on
 * you by one habit. Never called by the game.
 *
 *   fair     his ask less 3%, then his ask (a rookie's guarantee: yes)
 *   lowball  70% of his market, then 85%, then 95% (a rookie's guarantee: no)
 *   stall    "later" (or nothing, where the moment has no later)
 *   ignore   nothing
 *   turns    the four above in turn, by the thread's place in the league's list
 */
import { askOffer, demand } from './offseason/negotiation';
import { sendOffer } from './threads';
import { answerThread, threadAnswers } from './threadAnswers';
import type { ContractThread, League, Offer } from './types';

export type GmHabit = 'fair' | 'lowball' | 'stall' | 'ignore';
const TURNS: GmHabit[] = ['fair', 'lowball', 'stall', 'ignore'];

const FAIR = [0.97, 1];
const LOWBALL = [0.7, 0.85, 0.95];

function offerFor(league: League, t: ContractThread, habit: 'fair' | 'lowball'): Offer {
  const p = league.players[t.playerId];
  const d = demand(league, p, league.userTeamId);
  const ask = askOffer(d);
  const n = t.offers;
  const apy =
    habit === 'fair'
      ? ask.apy * FAIR[Math.min(n, FAIR.length - 1)]
      : d.market * LOWBALL[Math.min(n, LOWBALL.length - 1)];
  return { ...ask, apy: Math.round(apy) };
}

function answer(league: League, t: ContractThread, habit: GmHabit): void {
  const can = threadAnswers(league, t);
  if (can.length === 0 || habit === 'ignore') return;
  if (habit === 'stall') {
    if (can.includes('later')) answerThread(league, t.id, 'later');
    return;
  }
  if (can.includes('guarantee')) {
    answerThread(league, t.id, habit === 'fair' ? 'guarantee' : 'noGuarantee');
    return;
  }
  // An offer the rules refuse posts nothing: put the talk off where the moment allows, else leave it.
  if (can.includes('offer') && sendOffer(league, t.playerId, offerFor(league, t, habit)).ok) return;
  if (!can.includes('offer') && can.includes('reassure')) answerThread(league, t.id, 'reassure');
}

export function scriptedGm(league: League, habit: GmHabit | 'turns'): void {
  const threads = league.threads ?? [];
  threads.forEach((t, i) => {
    if (!t.end) answer(league, t, habit === 'turns' ? TURNS[i % TURNS.length] : habit);
  });
}
