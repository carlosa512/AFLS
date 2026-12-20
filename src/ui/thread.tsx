/**
 * A contract talk as an email thread (spec `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md`,
 * §7): who he is and who speaks for him, every message oldest first, and the answers that fit the moment under it.
 * Making an offer opens the offer panel under the chain; the agent answers the moment you send it.
 */
import { useState } from 'react';
import { agentName } from '../engine/agents';
import { capHit, yearsLeft } from '../engine/finance/contract';
import { REGULAR, YEAR } from '../engine/morale';
import { askOffer, demand, offerProblem, talksOpen, type Offer } from '../engine/offseason/negotiation';
import { answerThread, threadAnswers, type ThreadAnswer } from '../engine/threadAnswers';
import { directProblem, sendOffer, startTalks, threadOf } from '../engine/threads';
import type { ContractThread, League, Player, ThreadEntry } from '../engine/types';
import { Dialog, PlayerLink } from './components';
import { money, weekLabel } from './format';
import { liveLock } from './live';
import { NegotiationDialog, OfferPanel } from './negotiation';
import { store } from './store';

const ANSWER_LABEL: Record<ThreadAnswer, string> = {
  offer: 'Make an offer',
  later: 'Let’s talk after the season',
  notNow: 'We’re not extending now',
  promise: 'We’ll take care of you',
  reassure: 'You’re important to us',
  firm: 'Not right now',
  tag: 'Tag',
  letWalk: 'Let walk',
  shop: 'Shop him',
  guarantee: 'Guarantee year two',
  noGuarantee: 'Keep the scale deal',
  takeHis: 'Take his number',
  stayAgent: 'Stay with his agent',
};
/** A holdout's answers keep the words its letter used. */
const HOLDOUT_LABEL: Partial<Record<ThreadAnswer, string>> = { promise: 'Promise a deal', firm: 'Hold firm' };

/** When a message was sent, on the calendar's words. */
function whenLabel(at: number): string {
  const step = at % YEAR;
  if (step === 0) return 'Re-sign window';
  if (step <= 5) return 'Free agency';
  if (step === 6) return 'Draft';
  if (step === 7) return 'Camp';
  return weekLabel(Math.max(1, step - REGULAR));
}

/** An offer in one line: "4 years · $29.0M a year · 55% guaranteed". */
export const offerLine = (o: Offer) =>
  `${o.years} year${o.years === 1 ? '' : 's'} · ${money(o.apy)} a year · ${Math.round(o.gtdPct * 100)}% guaranteed`;

/** The thread to show: his open one, else the last one this league year. */
function shownThread(league: League, playerId: number, threadId?: string): ContractThread | undefined {
  if (threadId) return league.threads?.find((t) => t.id === threadId);
  return (
    threadOf(league, playerId) ??
    [...(league.threads ?? [])]
      .reverse()
      .find((t) => t.playerId === playerId && t.id.startsWith(`ct:${league.season}:`))
  );
}

function Entry({ league, p, t, e }: { league: League; p: Player; t: ContractThread; e: ThreadEntry }) {
  const agent = t.agentId == null ? undefined : league.agents?.[t.agentId];
  const sender =
    e.from === 'you' ? (
      <b>You</b>
    ) : e.from === 'agent' && agent ? (
      <b>{agentName(agent)}</b>
    ) : (
      <PlayerLink league={league} player={p} bold />
    );
  return (
    <div className={`thread-entry thread-${e.from}`}>
      <div className="muted small">
        {sender} · {whenLabel(e.at)}
      </div>
      {e.from === 'you' && e.offer ? <p>Offer: {offerLine(e.offer)}</p> : <p>{e.text}</p>}
    </div>
  );
}

export function ThreadView({ league, playerId, threadId }: { league: League; playerId: number; threadId?: string }) {
  const p = league.players[playerId];
  const user = league.userTeamId;
  const [offer, setOffer] = useState<Offer | null>(null);
  const [note, setNote] = useState<string | null>(null);
  if (!p) return null;
  const t = shownThread(league, playerId, threadId);
  const answers: ThreadAnswer[] = t
    ? threadAnswers(league, t)
    : p.teamId === user && talksOpen(league, p)
      ? ['offer']
      : [];
  const agentId = t ? t.agentId : (p.agentId ?? null);
  const agent = agentId == null ? undefined : league.agents?.[agentId];
  const c = p.contract;
  const left = c ? yearsLeft(c, league.season) : 0;
  const problem = offer ? (liveLock() ?? offerProblem(league, p, user, offer)) : null;

  const send = () => {
    if (!offer) return;
    let r = { ok: false, message: '' };
    store.mutate((l) => {
      startTalks(l, playerId);
      r = sendOffer(l, playerId, offer);
    });
    setNote(r.ok ? null : r.message);
    if (r.ok) setOffer(null);
  };
  const answer = (a: ThreadAnswer) => {
    if (a === 'offer') {
      setOffer(offer ? null : askOffer(demand(league, p, user)));
      return;
    }
    if (!t) return;
    store.mutate((l) => void answerThread(l, t.id, a));
    setOffer(null);
  };

  return (
    <div className="thread">
      <div className="thread-head">
        <PlayerLink league={league} player={p} pos bold />
        <div className="muted small">
          {agent ? `Agent: ${agentName(agent)}` : 'Represents himself'}
          {c && left > 0 && (
            <>
              {' · '}
              {left} year{left === 1 ? '' : 's'} left · {money(Math.round(capHit(c, league.season)))} this year
            </>
          )}
        </div>
      </div>
      {t?.entries.map((e, i) => (
        <Entry key={i} league={league} p={p} t={t} e={e} />
      ))}
      {answers.length > 0 && (
        <div className="thread-answers">
          {answers.map((a) => (
            <button
              key={a}
              className={`btn btn-sm${a === 'offer' ? ' btn-primary' : ''}`}
              aria-pressed={a === 'offer' ? !!offer : undefined}
              disabled={a === 'takeHis' && !!t && !!directProblem(league, t)}
              title={(a === 'takeHis' && t && directProblem(league, t)) || undefined}
              onClick={() => answer(a)}
            >
              {(t?.kind === 'holdout' && HOLDOUT_LABEL[a]) || ANSWER_LABEL[a]}
            </button>
          ))}
        </div>
      )}
      {note && <p className="callout callout-bad">{note}</p>}
      {offer && (
        <div className="thread-offer">
          <OfferPanel league={league} player={p} offer={offer} onChange={setOffer} />
          {problem && <p className="callout callout-bad">{problem}</p>}
          <button className="btn btn-primary" disabled={!!problem} title={problem ?? undefined} onClick={send}>
            Send offer
          </button>
        </div>
      )}
    </div>
  );
}

export function ThreadDialog({ league, playerId, onClose }: { league: League; playerId: number; onClose: () => void }) {
  const p = league.players[playerId];
  return (
    <Dialog
      title={`Contract talks: ${p.position} ${p.firstName} ${p.lastName}`}
      onClose={onClose}
      footer={
        <button className="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <ThreadView league={league} playerId={playerId} />
    </Dialog>
  );
}

/** Talks with a player: your own in his thread, anyone else at the free-agency table. */
export function TalksDialog({ league, player, onClose }: { league: League; player: Player; onClose: () => void }) {
  return player.teamId === league.userTeamId ? (
    <ThreadDialog league={league} playerId={player.id} onClose={onClose} />
  ) : (
    <NegotiationDialog league={league} player={player} onClose={onClose} />
  );
}
