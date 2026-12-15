/**
 * Contract threads with the calendar (spec `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md`,
 * §3–4): what an agent starts himself, and threads that age. Runs in the morale step after the talks and disputes,
 * for your team only. Its one draw a player a step is on its own stream (`${seed}:thread:${season}:${clock}:${id}`),
 * and it writes nothing but `League.threads`, so nothing the sim plays from moves.
 */
import { agentLine, playerLine, threadFacts } from './threadVoice';
import { employed } from './employment';
import { capFor } from './finance/cap';
import { isExpired, yearsLeft } from './finance/contract';
import { dealTier, leavingMarket } from './finance/market';
import { moraleLevel, REGULAR, YEAR, type MoraleContext } from './morale';
import { expiringPlayers, resignCall } from './offseason/ai';
import { demand, extensionBlocker, wantsMarket } from './offseason/negotiation';
import { teamPlayers } from './roster';
import { answerTalk } from './playerTalks';
import { apartFromRelationshipCaches } from './relationships';
import { Rng } from './rng';
import { beat } from './stories';
import { apartFromLiveProduction } from './scouting';
import {
  addEntry,
  answerGuarantee,
  askGuarantee,
  closeHoldout,
  DIRECT,
  goDirect,
  passedOver,
  endThread,
  openThread,
  TAG_TALKS_UNTIL,
  threadOf,
  THREADS,
  welcomeRookie,
} from './threads';
import type { AgentStyle, ContractThread, League, Player } from './types';

/** Tests and the AI-only check turn the step off. */
export const THREAD_STEP = { on: true };

/**
 * How likely an agent is to raise an extension himself: once at camp, and each step of the season (a steady agent
 * only from week 4 to week 10; a friendly one waits for you). A player who represents himself raises it when he feels
 * it.
 */
export const RAISE: Record<AgentStyle | 'self', { camp: number; season: number }> = {
  pushy: { camp: 0.6, season: 0.1 },
  steady: { camp: 0, season: 0.12 },
  friendly: { camp: 0, season: 0.03 },
  self: { camp: 0.2, season: 0.05 },
};

/**
 * How likely a Day 2 pick's agent is to ask for his second year guaranteed too, by his way of doing business: about one
 * ask a draft for your team (a friendly agent, or a player with none, takes the scale as it is).
 */
export const ROOKIE_ASK: Partial<Record<AgentStyle, number>> = { pushy: 0.8, steady: 0.5 };

/** A deadline set in season runs this many steps. One set at camp falls on the opener. */
export const DEADLINE = { inSeason: 4 };

/** A self-represented player this impatient sets a deadline too. */
const SELF_DEADLINE = 0.4;

/**
 * His deal's tier on his ask, as the contracts letter reads it (`askTier`), and whether his deal is still undecided in
 * the window (`contractDecision`): read here, since importing the letter's module would close a loop through the
 * offseason calendar back into the morale step.
 */
const tierOf = (league: League, p: Player) =>
  dealTier(demand(league, p, league.userTeamId).askApy / capFor(league, league.season));
function undecided(league: League, p: Player): boolean {
  if (p.contract && !isExpired(p.contract, league.season)) return false;
  const walk = league.teams[league.userTeamId].lettingWalk;
  if (walk?.season === league.season && walk.ids.includes(p.id)) return false;
  if (wantsMarket(league, p)) return false;
  const n = league.negotiations[p.id];
  return !(n?.teamId === league.userTeamId && n.status === 'broken' && n.brokenPhase === league.phase);
}

const seasonOf = (t: ContractThread) => Number(t.id.split(':')[1]);

/** Threads an agent started that are still open (yours and the rookie formalities don't count). */
/** Talks an agent started himself: a rookie's formality and a tag's or an option's answer to your move don't count. */
export const agentOpen = (league: League): number =>
  (league.threads ?? []).filter((t) => !t.end && t.by === 'agent' && !ANSWERS_YOU.has(t.kind)).length;
const ANSWERS_YOU = new Set<ContractThread['kind']>(['rookie', 'tag', 'option']);

const styleOf = (league: League, p: Player): AgentStyle | 'self' =>
  p.agentId == null ? 'self' : (league.agents?.[p.agentId]?.style ?? 'steady');

/** Whether his ask made at `at` already has its thread. */
const askHasThread = (league: League, p: Player, at: number) =>
  (league.threads ?? []).some((t) => t.playerId === p.id && t.by === 'player' && t.opened >= at);

/**
 * Your answer when you last put his talks off ("later" or "not now"), while the season it put them off for is still
 * on: the reply his next deal ask hears without a thread (as a room's losing hears `losingAnswer`).
 */
function putOff(league: League, p: Player): 'reassure' | 'firm' | undefined {
  if (league.phase !== 'preseason' && league.phase !== 'regular' && league.phase !== 'playoffs') return undefined;
  const year = `ct:${league.season}:`;
  const last = (league.threads ?? []).filter((t) => t.playerId === p.id && t.end && t.id.startsWith(year)).at(-1);
  const yours = last?.entries.filter((e) => e.from === 'you').at(-1)?.move;
  return yours === 'later' ? 'reassure' : yours === 'notNow' ? 'firm' : undefined;
}

const talkedThisYear = (league: League, p: Player) =>
  (league.threads ?? []).some((t) => t.playerId === p.id && t.id.startsWith(`ct:${league.season}:`));

/** His agent opens the talk: the ask, and a deadline when he is the kind who sets one. */
function agentOpens(league: League, p: Player, kind: ContractThread['kind'], clock: number): ContractThread {
  const t = openThread(league, p, kind, 'agent');
  const style = styleOf(league, p);
  const sets = style === 'pushy' || (style === 'self' && p.personality.patience < SELF_DEADLINE);
  if (sets && kind === 'extension')
    t.deadline = league.phase === 'preseason' ? league.season * YEAR + REGULAR + 1 : clock + DEADLINE.inSeason;
  const facts = threadFacts(league, t, {
    deadlineWeek: t.deadline === undefined ? undefined : t.deadline - league.season * YEAR - REGULAR,
  });
  let text = agentLine(league, t, 'open', facts);
  if (t.deadline !== undefined) text = `${text} ${agentLine(league, t, 'deadline', facts)}`;
  addEntry(league, t, { from: 'agent', move: 'open', offer: facts.ask, text });
  return t;
}

/** Whether his agent may raise an extension now: a key or role player in the last year of his deal, or a rookie after three seasons, whom the staff would keep. */
function extendable(league: League, p: Player): boolean {
  const c = p.contract;
  if (!c || p.retired || p.squad || p.waiver) return false;
  if (extensionBlocker(league, p) !== null) return false;
  const last = yearsLeft(c, league.season) <= 1;
  const rookie = c.kind === 'rookie' && p.experience >= 3;
  if (!last && !rookie) return false;
  if (c.kind === 'tag') return false;
  if (tierOf(league, p) === 'depth') return false;
  return resignCall(league, league.userTeamId, p).call !== 'walk';
}

/**
 * Whether he would write you himself now: loyal, Okay or better, his agent pushy or greedy, and his talks with that
 * agent stuck since the last step (a second offer short and the talk still open, or broken off).
 */
function goesDirect(league: League, p: Player, clock: number): boolean {
  if (p.agentId == null || p.personality.loyalty < DIRECT.loyalty) return false;
  if (moraleLevel(league, p, clock) <= -1) return false;
  if (styleOf(league, p) !== 'pushy' && p.personality.greed < DIRECT.greed) return false;
  const year = `ct:${league.season}:${p.id}:`;
  const mine = (league.threads ?? []).filter((t) => t.id.startsWith(year));
  if (mine.some((t) => t.kind === 'direct')) return false;
  return mine.some((t) => {
    if ((t.kind !== 'extension' && t.kind !== 'resign') || t.agentId !== p.agentId) return false;
    const last = t.entries.filter((e) => e.from === 'you' && e.move === 'offer').at(-1);
    if (!last || last.at < clock - 1) return false;
    return t.end ? t.end.how === 'broken' : t.offers >= 2;
  });
}

export function threadStep(league: League, ctx: MoraleContext, clock: number, week: number, newYear: boolean): void {
  if (!THREAD_STEP.on) return;
  // The step reads pay (`demand`, `resignCall`) inside the morale step: it must leave no trace in the caches the AI's
  // reads keep (the market, rapport and contract leans, the season's production table), or it moves what every AI club
  // decides later. Each is set aside for the step and put back as it was.
  leavingMarket(league, () =>
    apartFromRelationshipCaches(league, () =>
      apartFromLiveProduction(league, () => step(league, ctx, clock, week, newYear)),
    ),
  );
}

/**
 * When his agent told the holdout in this thread: a thread taken over for a holdout keeps the day it opened, so the
 * dispute is read against his holdout line.
 */
const toldAt = (t: ContractThread): number => t.entries.find((e) => e.move === 'holdout')?.at ?? t.opened;

function step(league: League, _ctx: MoraleContext, clock: number, week: number, newYear: boolean): void {
  const user = league.userTeamId;
  // 1. The new league year: every talk still open ends, and old ones go.
  if (newYear && league.threads) {
    for (const t of league.threads) endThread(league, t, 'closed');
    league.threads = league.threads.filter((t) => seasonOf(t) > league.season - THREADS.keepYears);
  }
  const working = employed(league);
  for (const t of league.threads ?? []) {
    if (t.end) continue;
    const p = league.players[t.playerId];
    // 2. He isn't yours any more, or you aren't here: the talk ends with nothing more said.
    if (!working || !p || p.retired || p.teamId !== user) {
      endThread(league, t, 'closed');
      continue;
    }
    // A holdout's thread runs on the dispute's clock: open while it lasts, closed by his agent as it ends.
    if (t.kind === 'holdout') {
      const d = p.morale?.dispute;
      if (!d || d.kind === 'trade' || d.since > toldAt(t)) {
        const e = p.morale?.disputeEnd;
        if (e && e.since <= toldAt(t) && e.kind !== 'trade') closeHoldout(league, t, e.how);
        else endThread(league, t, 'closed');
      }
      continue;
    }
    // 3. A deadline reached.
    if (t.deadline !== undefined && clock >= t.deadline) {
      addEntry(league, t, {
        from: 'agent',
        move: 'deadlinePassed',
        text: agentLine(league, t, 'deadlinePassed', threadFacts(league, t)),
      });
      endThread(league, t, 'shelved');
      continue;
    }
    // 4. Left unanswered. He wrote you himself and heard nothing back: as good as staying with his agent.
    if (t.kind === 'direct') {
      if (clock - t.opened >= THREADS.unanswered) passedOver(league, t, false);
      continue;
    }
    // His own ask runs on the talk clock (`waitFor`): ignored there, he says so and it closes. Answered some other
    // way (a meeting, a dispute), it closes with nothing said, since nothing waits on you.
    if (t.by === 'player' && !t.entries.some((e) => e.from === 'you')) {
      const talk = p.morale?.talk;
      if (talk?.ask?.cause !== 'deal') {
        if (talk?.answered?.reply === 'ignored' && talk.answered.at >= t.opened) {
          const f = threadFacts(league, t, { ignored: true });
          addEntry(league, t, { from: 'player', move: 'declined', text: playerLine(league, t, 'declined', f) });
        }
        endThread(league, t, 'closed');
      }
      continue;
    }
    // A rookie's guarantee ask still unanswered when camp is over counts as a no.
    if (t.kind === 'rookie') {
      if (clock - league.season * YEAR >= REGULAR) answerGuarantee(league, t, false, true);
      continue;
    }
    // A tag's talks: open for a long deal until camp, then he plays the year on the tag.
    if (t.kind === 'tag') {
      if (clock - league.season * YEAR >= TAG_TALKS_UNTIL) {
        addEntry(league, t, {
          from: 'agent',
          move: 'shelved',
          text: agentLine(league, t, 'shelved', threadFacts(league, t)),
        });
        endThread(league, t, 'shelved');
      }
      continue;
    }
    const last = t.entries.at(-1);
    if (last && last.from !== 'you' && clock - last.at >= THREADS.unanswered) {
      addEntry(league, t, {
        from: 'agent',
        move: 'noAnswer',
        text: agentLine(league, t, 'noAnswer', threadFacts(league, t)),
      });
      endThread(league, t, 'shelved');
    }
  }
  if (!working) return;
  const yours = teamPlayers(league, user);

  // A player goes around his agent: at most one a league year, one draw a step for the first whose talks just stuck.
  if (league.directSeason !== league.season) {
    const p = yours.filter((x) => goesDirect(league, x, clock)).sort((a, b) => a.id - b.id)[0];
    if (p && new Rng(`${league.seed}:direct:${league.season}:${clock}`).chance(DIRECT.chance)) goDirect(league, p);
  }

  // A pushy agent goes public, once a thread: after your insulting offer, or his date passing, since the last step. It
  // is your team's news (his deal's story, public), which SNN's edition can print.
  for (const t of league.threads ?? []) {
    if (!t.id.startsWith(`ct:${league.season}:`) || t.agentId == null) continue;
    if (league.agents?.[t.agentId]?.style !== 'pushy' || t.entries.some((e) => e.move === 'leak')) continue;
    const p = league.players[t.playerId];
    if (!p || p.retired || p.teamId !== user) continue;
    const why = t.entries
      .filter((e) => e.from === 'agent' && (e.move === 'insult' || e.move === 'deadlinePassed') && e.at >= clock - 1)
      .at(-1);
    if (!why) continue;
    const facts = threadFacts(league, t, { after: why.move === 'insult' ? 'insult' : 'deadline' });
    addEntry(league, t, { from: 'agent', move: 'leak', text: agentLine(league, t, 'leak', facts) });
    beat(league, { kind: 'deal', teamId: user, playerId: p.id }, 'leaked', clock, { how: 'agent', pub: true });
  }

  // A holdout over his deal: his agent tells it in his thread (the open one, now about the holdout, or a new one).
  for (const p of yours) {
    const d = p.morale?.dispute;
    if (!d || d.kind === 'trade' || d.club !== user) continue;
    // Told already: in a holdout thread, or in the rookie thread whose guarantee ask started it.
    const told = (league.threads ?? []).some(
      (t) =>
        t.playerId === p.id &&
        (t.kind === 'holdout' ? toldAt(t) >= d.since : t.kind === 'rookie' && t.opened === d.since),
    );
    if (told) continue;
    // The open thread carries it while it has room for his line, your answer and his reply; else a new one does.
    const open = threadOf(league, p.id);
    if (open && THREADS.maxEntries - open.entries.length < 3) endThread(league, open, 'closed');
    const t = (open && !open.end ? open : undefined) ?? openThread(league, p, 'holdout', 'agent');
    t.kind = 'holdout';
    delete t.deadline;
    const facts = threadFacts(league, t, { dispute: { kind: d.kind } });
    addEntry(league, t, { from: 'agent', move: 'holdout', text: agentLine(league, t, 'holdout', facts) });
  }

  // Camp opens on the draft just made: your first-rounders' signed deals, and a Day 2 pick's agent may ask for more.
  if (league.phase === 'preseason') {
    for (const p of [...yours].sort((a, b) => a.id - b.id)) {
      const d = p.draft;
      if (!d || d.season !== league.season || d.teamId !== user || p.contract?.kind !== 'rookie') continue;
      if ((league.threads ?? []).some((t) => t.playerId === p.id && t.kind === 'rookie')) continue;
      if (d.round === 1) {
        welcomeRookie(league, p);
        continue;
      }
      const rate = d.round <= 3 && p.agentId != null ? (ROOKIE_ASK[styleOf(league, p) as AgentStyle] ?? 0) : 0;
      if (rate > 0 && new Rng(`${league.seed}:thread:${league.season}:${clock}:${p.id}`).chance(rate))
        askGuarantee(league, p);
    }
  }

  // 5. His own deal ask opens his thread, in his words: once an ask (it may still stand a step after its talk ended).
  for (const p of yours) {
    const ask = p.morale?.talk?.ask;
    if (ask?.cause !== 'deal' || threadOf(league, p.id) || askHasThread(league, p, ask.at)) continue;
    // You put his talks off this season: he hears the same answer again, and no new thread starts.
    const off = putOff(league, p);
    if (off) {
      answerTalk(league, p.id, off);
      continue;
    }
    const t = openThread(league, p, 'extension', 'player');
    addEntry(league, t, { from: 'player', move: 'ask', text: playerLine(league, t, 'ask', threadFacts(league, t)) });
  }

  // 6. Camp and the season: an agent raises an extension himself.
  if (league.phase === 'preseason' || league.phase === 'regular') {
    const camp = league.phase === 'preseason';
    const steadyWeeks = week >= 4 && week <= 10;
    for (const p of [...yours].sort((a, b) => a.id - b.id)) {
      if (agentOpen(league) >= THREADS.maxAgentOpen) break;
      if (threadOf(league, p.id) || talkedThisYear(league, p) || !extendable(league, p)) continue;
      const style = styleOf(league, p);
      const rate = camp ? RAISE[style].camp : style === 'steady' && !steadyWeeks ? 0 : RAISE[style].season;
      if (rate <= 0) continue;
      if (!new Rng(`${league.seed}:thread:${league.season}:${clock}:${p.id}`).chance(rate)) continue;
      agentOpens(league, p, 'extension', clock);
    }
  }

  // 7. The re-sign window: the agents of your key players whose deals ended write first, best market first.
  if (league.phase === 'resign') {
    const writing = expiringPlayers(league, user)
      .filter(
        (p) =>
          styleOf(league, p) !== 'friendly' &&
          !threadOf(league, p.id) &&
          !talkedThisYear(league, p) &&
          undecided(league, p) &&
          tierOf(league, p) === 'key' &&
          resignCall(league, user, p).call !== 'walk',
      )
      .map((p) => ({ p, market: demand(league, p, user).market }))
      .sort((a, b) => b.market - a.market || a.p.id - b.p.id);
    for (const { p } of writing) {
      if (agentOpen(league) >= THREADS.maxAgentOpen) break;
      agentOpens(league, p, 'resign', clock);
    }
  }
}
