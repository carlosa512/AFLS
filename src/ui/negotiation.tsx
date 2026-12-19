/**
 * The negotiation table: the agent's ask on one side, your offer on the other, and a live
 * preview of what the contract does to your cap, year by year, before you send it.
 */
import { useId, useState } from 'react';
import { capSpace } from '../engine/finance/cap';
import { capHit, isExpired, prorationIn, totalGuaranteed } from '../engine/finance/contract';
import { minSalary } from '../engine/finance/market';
import {
  askOffer,
  contractTalkBlocker,
  demand,
  makeOffer,
  negotiationFor,
  offerCharge,
  offerProblem,
  prospectiveContract,
  talksOpen,
  type Offer,
} from '../engine/offseason/negotiation';
import { inRace, letGo, placeUserOffer, pullUserOffer, standingFitProblem } from '../engine/offseason/race';
import { raceView } from '../engine/offseason/raceView';
import { cancelLine } from '../engine/compView';
import { careerOutlook } from '../engine/scouting';
import type { League, Player } from '../engine/types';
import { Dialog, PlayerAvatar } from './components';
import { money } from './format';
import { Ovr } from './scouting';
import { liveLock } from './live';
import { RacePanel } from './race';
import { store } from './store';
import { ThreadDialog } from './thread';

const pct = (x: number) => `${Math.round(x * 100)}%`;

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="field-row">
      <label htmlFor={id}>
        {label} <b className="num">{format(value)}</b>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function NegotiationDialog({
  league,
  player,
  onClose,
}: {
  league: League;
  player: Player;
  onClose: () => void;
}) {
  const teamId = league.userTeamId;
  const d = demand(league, player, teamId);
  // Free agency's race: while other teams are in for him (or your offer stands), an offer stands beside theirs.
  const view = raceView(league, player.id);
  const race = view && (inRace(league, player.id) || view.yours) ? view : null;
  const [offer, setOffer] = useState<Offer>(() => (race?.yours ? { ...race.yours } : askOffer(d)));
  const [result, setResult] = useState<{
    accepted: boolean;
    message: string;
    summary?: string;
    standing?: boolean;
  } | null>(null);
  // Peek without mutating the save: negotiationFor creates state, so read it from a scratch copy.
  const existing = league.negotiations[player.id];
  const patience = existing?.teamId === teamId ? existing.patience : d.patience;
  const broken = existing?.teamId === teamId && existing.status === 'broken' && existing.brokenPhase === league.phase;
  const own = player.teamId === teamId;
  const cancel = cancelLine(league, player, offer.apy);

  const set = (patch: Partial<Offer>) => {
    setOffer(clampOffer({ ...offer, ...patch }));
    setResult(null);
  };
  const preview = prospectiveContract(league, player, teamId, offer);
  // In free agency an extension is held to your standing offers too: they must still fit after it.
  const problem =
    liveLock() ??
    offerProblem(league, player, teamId, offer) ??
    (own && league.phase === 'freeAgency'
      ? standingFitProblem(league, teamId, {
          space: capSpace(league, teamId) - offerCharge(league, player, teamId, offer),
        })
      : null);

  const send = () => {
    // Summarize before signing: afterwards the player's new deal would read as the "prior" one.
    const summary = `${offer.years} yr, ${money(offer.apy * offer.years)} (${money(offer.apy)}/yr), ${money(Math.round(totalGuaranteed(preview)))} guaranteed.`;
    let r: { accepted: boolean; message: string; standing?: boolean } = { accepted: false, message: '' };
    store.mutate((l) => {
      const p = l.players[player.id];
      // In free agency every offer goes through the race: it signs him on the spot only when nobody else is in.
      if (l.phase === 'freeAgency' && p.teamId === null) {
        const reply = placeUserOffer(l, p, offer);
        r =
          reply.status === 'standing'
            ? { accepted: false, standing: true, message: 'Your offer is in.' }
            : { accepted: reply.status === 'signed', message: reply.message };
        return;
      }
      negotiationFor(l, p, teamId);
      r = makeOffer(l, p, teamId, offer);
    });
    setResult({ ...r, summary });
  };
  const pull = () => {
    store.mutate((l) => pullUserOffer(l, player.id));
    setResult(null);
  };
  const letHimGo = () => {
    store.mutate((l) => letGo(l, player.id));
    onClose();
  };
  // Pulling an offer that leads or is second ends talks with him, and the button says so (a touch screen shows no
  // tooltip); his agent's warning open, letting him go is free.
  const pullEnds = race?.place === 1 || race?.place === 2;

  if (result?.accepted) {
    return (
      <Dialog
        key="done"
        title="Deal done"
        onClose={onClose}
        footer={
          <button className="btn btn-primary" onClick={onClose} data-autofocus>
            Done
          </button>
        }
      >
        <p style={{ margin: 0 }}>
          {player.firstName} {player.lastName} signed: {result.summary}
        </p>
      </Dialog>
    );
  }

  return (
    <Dialog
      title={`${own ? (player.contract && !isExpired(player.contract, league.season) ? 'Extend' : 'Re-sign') : 'Sign'} ${player.firstName} ${player.lastName}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={() => set(askOffer(d))}>
            Match his ask
          </button>
          {race?.yours &&
            (race.warned ? (
              <button className="btn" onClick={letHimGo}>
                Let him go
              </button>
            ) : (
              <button className="btn" onClick={pull}>
                {pullEnds ? 'Pull offer and end talks' : 'Pull offer'}
              </button>
            ))}
          <button className="btn btn-primary" disabled={!!problem || broken} onClick={send}>
            {race?.yours ? 'Update offer' : 'Make offer'}
          </button>
        </>
      }
    >
      <div className="nego-head">
        <PlayerAvatar player={player} team={player.teamId !== null ? league.teams[player.teamId] : null} size="tile" />
        <div>
          <b>
            {player.position} · age {player.age} · <Ovr league={league} player={player} />
          </b>
          <div className="muted small">Market value {money(d.market)}/yr</div>
        </div>
        <div
          className="patience"
          aria-label={`Agent patience: ${patience} of ${d.patience}`}
          title="Agent patience. Lowball offers use it up, and an insulting one costs two."
        >
          {Array.from({ length: d.patience }, (_, i) => (
            <i key={i} className={i < patience ? 'on' : ''} />
          ))}
        </div>
      </div>
      {race && <RacePanel league={league} player={player} view={race} />}
      {race?.warned && (
        <p className="callout callout-gold" role="status">
          His agent called. If your offer still trails when the day ends, he can sign with the team ahead.
        </p>
      )}
      {/* Worth knowing before you pick the years: when your scouts expect him to start fading. */}
      <p className="muted small" style={{ margin: 0 }}>
        {careerOutlook(league, teamId, player)}
      </p>
      {cancel && (
        <p className="muted small" style={{ margin: 0 }}>
          {cancel}
        </p>
      )}
      <p className="agent-ask">
        <span className="eyebrow">His ask</span>
        <b className="num">
          {money(d.askApy)}/yr × {d.askYears} yr
        </b>
        <span className="muted small">{pct(d.askGtdPct)} guaranteed</span>
      </p>
      {broken && (
        <p className="callout callout-bad">
          His agent has ended talks for now. They reopen in the next phase of the offseason.
        </p>
      )}
      {result && !result.accepted && (
        <p className={`callout ${result.standing ? 'callout-good' : 'callout-bad'}`}>{result.message}</p>
      )}

      <OfferPanel league={league} player={player} offer={offer} onChange={(o) => set(o)} />
      {problem && <p className="callout callout-bad">{problem}</p>}
    </Dialog>
  );
}

/** An offer's terms bounded to what a contract can be: the bonus inside the guarantees, void years inside five. */
export function clampOffer(o: Offer): Offer {
  const next = { ...o };
  next.bonusPct = Math.min(next.bonusPct, next.gtdPct);
  next.voidYears = Math.min(next.voidYears, Math.max(0, 5 - next.years));
  return next;
}

/**
 * The offer's terms and what they do to your cap: the years, the money, the guarantees, the bonus and void years, the
 * totals and the cap hit by season. Shared by the free-agency table and a contract thread.
 */
export function OfferPanel({
  league,
  player,
  offer,
  onChange,
}: {
  league: League;
  player: Player;
  offer: Offer;
  onChange: (o: Offer) => void;
}) {
  const teamId = league.userTeamId;
  const d = demand(league, player, teamId);
  const own = player.teamId === teamId;
  const min = minSalary(player.experience, league.caps[league.season]);
  const set = (patch: Partial<Offer>) => onChange(clampOffer({ ...offer, ...patch }));
  const preview = prospectiveContract(league, player, teamId, offer);
  const hitNow = capHit(preview, league.season);
  const space = capSpace(league, teamId) + (own && player.contract ? capHit(player.contract, league.season) : 0);
  return (
    <>
      <div className="field-row">
        <span>Years</span>
        <div className="seg" role="group" aria-label="Contract years">
          {[1, 2, 3, 4, 5].map((y) => (
            <button key={y} aria-pressed={offer.years === y} onClick={() => set({ years: y })}>
              {y}
            </button>
          ))}
        </div>
      </div>
      <Slider
        label="Per year"
        value={offer.apy}
        min={min}
        max={Math.max(min * 2, Math.round(d.askApy * 1.4))}
        step={50}
        onChange={(v) => set({ apy: v })}
        format={(v) => money(v)}
      />
      <Slider
        label="Guaranteed"
        value={offer.gtdPct}
        min={0}
        max={1}
        step={0.05}
        onChange={(v) => set({ gtdPct: v })}
        format={pct}
      />
      <Slider
        label="Paid as signing bonus"
        value={offer.bonusPct}
        min={0}
        max={offer.gtdPct}
        step={0.05}
        onChange={(v) => set({ bonusPct: v })}
        format={pct}
      />
      {offer.years < 5 && (
        <div className="field-row">
          <span title="Spreads the bonus over more cap years. Whatever is left comes due as dead money when the deal voids.">
            Void years
          </span>
          <div className="seg" role="group" aria-label="Void years">
            {Array.from({ length: 5 - offer.years + 1 }, (_, v) => (
              <button key={v} aria-pressed={offer.voidYears === v} onClick={() => set({ voidYears: v })}>
                {v}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="facts">
        <span className="fact">
          <span className="eyebrow">Total</span>
          <b className="num">{money(offer.apy * offer.years)}</b>
        </span>
        <span className="fact">
          <span className="eyebrow">Guaranteed</span>
          <b className="num">{money(Math.round(totalGuaranteed(preview)))}</b>
        </span>
        <span className="fact">
          <span className="eyebrow">{league.season} cap hit</span>
          <b className={`num${hitNow > space ? ' tone-bad' : ''}`}>{money(Math.round(hitNow))}</b>
        </span>
        <span className="fact">
          <span className="eyebrow">Your room</span>
          <b className="num">{money(Math.round(space))}</b>
        </span>
      </div>
      <div className="cap-strip" aria-label="Cap hit by season">
        {preview.years.map((y) => (
          <span key={y.season} className={y.void ? 'void' : undefined}>
            <span className="muted small">
              {y.season}
              {y.void ? ' (void)' : ''}
            </span>
            <b className="num">{money(Math.round(capHit(preview, y.season)))}</b>
            {prorationIn(preview, y.season) > 0 && (
              <span className="muted small">bonus {money(Math.round(prorationIn(preview, y.season)))}</span>
            )}
          </span>
        ))}
      </div>
    </>
  );
}

/**
 * Contract talks from wherever you are (the Locker Room, a player's card): the yellow Negotiate button opens the
 * negotiation screen in place. Shown only to an eligible player of yours (`talksOpen`); greyed with the reason while
 * the calendar keeps talks shut.
 */
export function TalkContractButton({ league, player }: { league: League; player: Player }) {
  const [open, setOpen] = useState(false);
  if (!talksOpen(league, player)) return null;
  const shut = contractTalkBlocker(league, player);
  return (
    <>
      <button
        className="btn btn-primary btn-sm"
        disabled={!!shut}
        title={shut ?? `Open contract talks with ${player.lastName}`}
        onClick={() => setOpen(true)}
      >
        Negotiate
      </button>
      {open && <ThreadDialog league={league} playerId={player.id} onClose={() => setOpen(false)} />}
    </>
  );
}
