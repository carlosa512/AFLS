/**
 * What a message opens with under its text: the cards each kind of mail brings (an opposition report's
 * matchup, a doctor's diagnosis, an award's stat line). Everything is looked up from the league as it is
 * now, from what the message is about (`mailSubject`); rookie checkpoints keep their original table. Screens show
 * the user's view only: our scouts' reads, the doctor's estimate, the public consensus.
 */
import { useState, type ReactNode } from 'react';
import { tagYours } from '../engine/yourMoves';
import { focusMatchups, type MatchupFact } from '../engine/opposition';
import { honorBadges, periodLine, playerHonors, playerOfTheGame } from '../engine/awards';
import {
  asPromoted,
  chairHolder,
  chairOf,
  coachAsk,
  coachAskTo,
  coachBudget,
  coachMarket,
  coachMoveProblem,
  coachName,
  coachPayroll,
  coachResignForecast,
  coachTitle,
  coachValue,
  extendCoach,
  releaseCoach,
  hireCoach,
  isCoachExpiring,
  moveOverspend,
  promoteCoach,
  promotionProblem,
  sameChair,
  teamCoaches,
  visionFit,
} from '../engine/coaching';
import {
  extendMedic,
  releaseMedic,
  isMedicExpiring,
  MEDIC_ROLE_LABEL,
  medicalBudget,
  medicalPayroll,
  medicAsk,
  medicMoveProblem,
  medicName,
  medicResignForecast,
} from '../engine/medical';
import { askOffer, demand, rookieCost, ROSTER_MAX } from '../engine/offseason/negotiation';
import { sendOffer, startTalks } from '../engine/threads';
import { tagBlocker, tagValue } from '../engine/offseason/ai';
import { setLettingWalk } from '../engine/offseason';
import { letGo } from '../engine/offseason/race';
import { raceView } from '../engine/offseason/raceView';
import { TalksDialog } from './thread';
import { RacePanel, RacePlace } from './race';
import { contractDecision, liveCall, signAtAskProblem } from '../engine/contractMail';
import { coachSchemeLabel } from '../engine/schemes';
import {
  extendStaff,
  releaseStaff,
  isExpiring,
  resignForecast,
  ROLE_LABEL,
  staffAsk,
  staffBudget,
  staffMoveProblem,
  staffName,
  staffPayroll,
  type ResignOutlook,
} from '../engine/staff';
import { boardValue, reachOrSteal } from '../engine/offseason/draft';
import { GameStar, KeyStats, LineScore, standouts, Standouts } from './game';
import { LinkedText, linkedSegments, moveIndex, MoveText, nameIndex } from './moves';
import { TalkContractButton } from './negotiation';
import {
  deadlineDayTrades,
  draftClassOf,
  freeAgencyMoves,
  marketRumors,
  marketTrades,
  seasonDeals,
  headCoachChanges,
  mailSubject,
  needsYou,
  briefingCurrent,
  promotionCandidates,
  type HeadCoachChange,
  type MailSubject,
  type Signing,
} from '../engine/inbox';
import { Icon } from './icons';
import {
  activateFromIr,
  activateProblem,
  delegates,
  injuryLabel,
  IR_MIN_WEEKS,
  IR_RETURNS,
  irProblem,
  irReturnsUsed,
  outlookText,
  NEED,
  healthyAt,
  placeOnIr,
  SEVERITY_LABEL,
  sitAfterClear,
  sitProblem,
  sittingAfterClear,
  weeksLeft,
} from '../engine/injuries';
import { lastSeason } from '../engine/finance/contract';
import { activeRoster, playingHurt, slotOf, starters, teamPlayers, chooseCover, isAvailable } from '../engine/roster';
import { capSheet } from '../engine/finance/cap';
import { userGame } from '../engine/league';
import { allSeeds, PLAYOFF_ROUNDS, ROUND_NAMES } from '../engine/season/playoffs';
import { computeRecords, divisionStandings } from '../engine/season/standings';
import {
  bestSeason,
  CAREER_TOTALS,
  careerLine,
  MAIN_STAT,
  seasonsBeforeRecord,
  statLine,
  statWords,
} from '../engine/stats';
import { hallLine } from '../engine/hallMail';
import type {
  AdviceRow,
  GazetteTable,
  Coach,
  DealKind,
  Game,
  InboxMessage,
  League,
  MailSection,
  Medic,
  GeneralManager,
  Player,
  Position,
  RookieReportRow,
  Staff,
  Team,
  TalkReply,
  DisputeChoice,
} from '../engine/types';
import { setTradeStatus, stanceOf, tradeWindow } from '../engine/trade';
import { activeLearning, conversionRead, familiarity, passMove, startMove } from '../engine/training';
import { useNav, type StaffKind } from './App';
import { EditionCards } from './edition';
import {
  Dialog,
  PlayerAvatar,
  PlayerLink,
  TeamChip,
  TeamLink,
  sortRows,
  SortTh,
  useSort,
  MoreLink,
} from './components';
import { staffCall } from '../engine/staffCall';
import { StaffAvatar } from './staffAvatar';
import type { FaceSize } from './portraits/GameFace';
import { band, money, ordinal, recordText, weekLabel } from './format';
import { InjuryTag } from './injuries';
import { ScoutButton, seenOvr } from './scouting';
import { WatchToggle } from './college';
import { honorLine } from './screens/Stats';
import { OfferCard } from './offers';
import { employed } from '../engine/employment';
import { tradeDesk, type DeskDraft } from './tradeDesk';
import { GmAvatar, GmLink, gmYear, ordinalSeason } from './gm';
import {
  familiarityTone,
  learnLine,
  readyText,
  reasonText,
  roleText,
  leftText,
  verdictText,
  verdictTone,
} from './training';
import { store } from './store';
import { decideInterim } from '../engine/leadership';
import { answerBench, benchCard, dismissReminder, putBack, restoreCard } from '../engine/benching';
import { answerRoomTalk, answerTalk } from '../engine/playerTalks';
import { conductOpen, newestLosingLetter } from '../engine/coachWeek';
import { answerConduct } from '../engine/conduct';
import { conductSettled } from '../engine/conductMail';
import { talkCard } from '../engine/talkMail';
import { DisciplineByCoach, MeetingChoices } from './meetings';
import { answerDispute, disputeCard } from '../engine/disputes';
import { setWaiverClaim } from '../engine/personnel/waivers';
import { FuturesCell } from './personnel';
import { wireClaim } from '../engine/waiverMail';
import { movesClosed, reSigns } from './staffCopy';

/** How many rows a list in a card shows before "See all". */
const SHOW = 3;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function MailCards({
  league,
  message,
  onNegotiate,
}: {
  league: League;
  message: InboxMessage;
  /** Open contract talks over the inbox, so the dialog outlives a card that closes once answered. */
  onNegotiate?: (playerId: number) => void;
}) {
  const notes = message.gmNotes?.filter((n) => league.gms[n.gmId]);
  // SNN's weekly edition draws itself (`edition.tsx`): this file only hands it over.
  if (message.edition)
    return (
      <>
        <EditionCards league={league} message={message} />
        {/* A big-day edition carries what is known of the new GMs under its page. */}
        {notes?.map((n) => (
          <Card key={n.gmId}>
            <GmWho league={league} gm={league.gms[n.gmId]} line={n.line} />
          </Card>
        ))}
      </>
    );
  return (
    <>
      {notes?.map((n) => (
        <Card key={n.gmId}>
          <GmWho league={league} gm={league.gms[n.gmId]} line={n.line} />
        </Card>
      ))}
      <KindCards league={league} message={message} onNegotiate={onNegotiate} />
    </>
  );
}

function KindCards({
  league,
  message,
  onNegotiate,
}: {
  league: League;
  message: InboxMessage;
  onNegotiate?: (playerId: number) => void;
}) {
  const s = mailSubject(message);
  switch (s?.kind) {
    case 'news':
      return (
        <>
          {message.leagueReport && <LeagueNewsCards league={league} report={message.leagueReport} />}
          {message.tradeReport && <TradeNewsCards league={league} report={message.tradeReport} />}
        </>
      );
    case 'coachWeek':
      // The sections carry everything: each person's row has his words and his own answers.
      return null;
    case 'matchup':
      return <MatchupCards league={league} s={s} live={briefingCurrent(league, message)} />;
    case 'injury':
      return <InjuryCards league={league} s={s} />;
    case 'award':
      return <AwardCards league={league} s={s} />;
    case 'contract':
      return <ContractCards league={league} s={s} live={needsYou(league, message)} />;
    case 'meeting':
      return s.result || s.captain ? null : (
        <Card title="Your call">
          <MeetingChoices key={`${s.clock}:${s.scope}`} league={league} s={{ clock: s.clock, scope: s.scope! }} />
        </Card>
      );
    case 'talk':
      // A step's group shows each man's answers in his own row (`MailSections`); a letter alone, below his words.
      return s.playerId === undefined ? null : (
        <TalkCards league={league} s={{ clock: s.clock, playerId: s.playerId }} />
      );
    case 'dispute':
      // The start letter carries your answer; the leak and the end are the coach's word alone.
      return s.end || s.leak ? null : <DisputeCards league={league} s={{ since: s.since, playerId: s.playerId }} />;
    case 'retirement':
      return <RetirementCards league={league} s={s} />;
    case 'hallElected': {
      // A member who played for us: his career under his letter, as it read the day he retired.
      const p = s.member === 'player' ? league.players[s.id] : undefined;
      const last = p ? Math.max(...Object.keys(p.statTeams ?? {}).map(Number)) : NaN;
      return p && Number.isFinite(last) ? (
        <RetirementCards league={league} s={{ kind: 'retirement', season: last + 1, playerId: p.id }} />
      ) : null;
    }
    case 'combine':
      return <CombineCards league={league} s={s} />;
    case 'draftDay':
      return <DraftDayCards league={league} s={s} />;
    case 'rookieImpact':
      return message.rookieReport ? <RookieImpactCards league={league} report={message.rookieReport} /> : null;
    case 'draftClass':
      return <DraftClassCards league={league} s={s} />;
    case 'flex':
      return <FlexCards league={league} s={s} />;
    case 'trade':
      return <TradeCards league={league} s={s} />;
    case 'offer': {
      // The offer itself, live: its answers work from the inbox as on the Offers tab.
      const offer = league.market?.offers.find((o) => o.id === s.offerId);
      // A pruned offer still reads: the message stands, the live card is gone.
      return offer ? (
        <OfferCard league={league} offer={offer} compact />
      ) : (
        <Card>
          <span className="muted small">This offer is closed and no longer on file.</span>
        </Card>
      );
    }
    case 'recap':
      return <RecapCards league={league} s={s} />;
    case 'cleared':
      return <ClearedCards league={league} s={s} at={message} />;
    case 'deadline':
      return <DeadlineCards league={league} s={s} live={briefingCurrent(league, message)} />;
    case 'race':
      return <RaceCards league={league} s={s} />;
    case 'faRace':
      // Only an agent's warning asks something, and only while it is open: results and dropped offers are told whole.
      return s.day !== null && needsYou(league, message) ? (
        <FaRaceCards league={league} playerId={s.playerId} onNegotiate={onNegotiate} />
      ) : null;
    case 'owner':
      return <OwnerCards league={league} s={s} />;
    case 'rundown':
      return message.rundown ? <RundownCards league={league} r={message.rundown} /> : null;
    case 'staffDeals':
      return <StaffDealsCards league={league} s={s} live={needsYou(league, message)} />;
    case 'poached':
      return <PoachedCards league={league} s={s} live={needsYou(league, message)} />;
    case 'carousel':
      return <CarouselCards league={league} s={s} />;
    case 'gazette':
      return message.gazette ? <GazetteCards league={league} tables={message.gazette.tables} /> : null;
    case 'advice':
      return message.advice ? <AdviceCards league={league} rows={message.advice.rows} /> : null;
    case 'frontOffice':
      return message.carousel ? <FrontOfficeCards league={league} rows={message.carousel} /> : null;
    case 'faWrap':
      return <FaWrapCards league={league} s={s} />;
    case 'market':
      return <MarketCards league={league} s={s} notes={message.marketNotes} />;
    case 'marketRecap':
      return <MarketRecapCards league={league} s={s} />;
    case 'positionOffer':
      return <PositionOfferCards league={league} s={s} live={needsYou(league, message)} />;
    case 'interim':
      return <InterimCards league={league} s={s} live={needsYou(league, message)} />;
    case 'positionMoved':
      return <PositionMovedCards league={league} s={s} />;
    default:
      return null;
  }
}

function TradeNewsCards({ league, report }: { league: League; report: NonNullable<InboxMessage['tradeReport']> }) {
  const index = nameIndex(league);
  return (
    <>
      {report.exchanges.length > 0 && (
        <Card title={report.period ? `The deal · ${report.period}` : 'The deal'}>
          <div className="table-scroll">
            <table className="mail-table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Receives</th>
                </tr>
              </thead>
              <tbody>
                {report.exchanges.map((r) => (
                  <tr key={r.teamId} className={r.teamId === league.userTeamId ? 'is-user' : undefined}>
                    <td>
                      <TeamLink team={league.teams[r.teamId]} />
                    </td>
                    <td>
                      <LinkedText league={league} text={r.receives} index={index} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {report.rumors.length > 0 && (
        <Card title={report.exchanges.length ? 'Other names being discussed' : 'Names being discussed'}>
          {report.rumors.map((r) => (
            <p key={r.playerId} className="small">
              {league.players[r.playerId] ? (
                <PlayerLink league={league} player={league.players[r.playerId]} pos={false} />
              ) : (
                r.name
              )}{' '}
              ({r.position}) · <TeamLink team={league.teams[r.clubId]} /> ·{' '}
              <LinkedText league={league} text={r.status} index={index} />
            </p>
          ))}
        </Card>
      )}
    </>
  );
}

/**
 * The trade table a pick opens on, or null once the player has moved on from where the director found him: a buy
 * asks their club for him, a sale offers him to the club that asked (else a buyer).
 */
export function adviceDraft(league: League, row: AdviceRow): DeskDraft | null {
  const p = league.players[row.playerId];
  if (!p || p.retired || row.kind === 'sign' || row.kind === 'asked' || p.teamId !== row.teamId || tradeWindow(league))
    return null;
  const none = { players: [], picks: [] };
  if (row.kind === 'buy') return { partnerId: row.teamId!, mine: none, theirs: { players: [p.id], picks: [] } };
  if (row.partnerId === undefined) return null;
  return { partnerId: row.partnerId, mine: { players: [p.id], picks: [] }, theirs: none };
}

const gazetteValue = (t: GazetteTable, v: number) =>
  t.unit === 'epa' || t.unit === 'perDropback'
    ? `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`
    : `${Math.round(v * 100)}%`;

/**
 * The Gazette's tables as a paper's stats page: a bar a row, drawn from zero (a number below zero runs left of the
 * line), a tick at the league's average, our row marked; a gap where the middle of the league is left out.
 */
function GazetteCards({ league, tables }: { league: League; tables: GazetteTable[] }) {
  // Our row stands out only while we run a club (between jobs, none is ours).
  const mine = employed(league);
  return (
    <div className="gazette">
      {tables.map((t) => {
        const values = [...t.rows.map((r) => r.value), ...(t.avg === undefined ? [] : [t.avg])];
        const lo = Math.min(0, ...values);
        const hi = Math.max(0, ...values);
        const at = (v: number) => (hi === lo ? 0 : ((v - lo) / (hi - lo)) * 100);
        const zero = at(0);
        return (
          <section className="gazette-table" key={t.title}>
            <h4>{t.title}</h4>
            <ol className="gazette-rows">
              {t.rows.map((r, i) => {
                const p = r.playerId === undefined ? undefined : league.players[r.playerId];
                const gap = i > 0 && r.rank > t.rows[i - 1].rank + 1;
                const end = at(r.value);
                const good = t.lowerBetter ? r.value <= (t.avg ?? r.value) : r.value >= (t.avg ?? r.value);
                return (
                  <li
                    key={`${r.teamId}:${r.playerId ?? ''}`}
                    className={
                      [mine && r.teamId === league.userTeamId ? 'is-user' : '', gap ? 'is-gap' : '']
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                  >
                    <span className="gazette-rank">{r.rank}</span>
                    <span className="gazette-who">
                      {p ? <PlayerLink league={league} player={p} pos={false} /> : t.players ? r.name : null}
                      {t.players ? (
                        <span className="small muted">
                          {' '}
                          <TeamLink team={league.teams[r.teamId]} />
                        </span>
                      ) : (
                        <TeamLink team={league.teams[r.teamId]} />
                      )}
                    </span>
                    <span className="gazette-track" aria-hidden="true">
                      <span
                        className={`gazette-bar${t.avg === undefined ? '' : good ? ' is-good' : ' is-bad'}`}
                        style={{ left: `${Math.min(zero, end)}%`, width: `${Math.max(1, Math.abs(end - zero))}%` }}
                      />
                      {t.avg !== undefined && <span className="gazette-avg" style={{ left: `${at(t.avg)}%` }} />}
                    </span>
                    <span className="gazette-value">{gazetteValue(t, r.value)}</span>
                  </li>
                );
              })}
            </ol>
            {t.avg !== undefined && (
              <p className="gazette-key small muted">
                <span className="gazette-avg is-key" /> Average {gazetteValue(t, t.avg)}
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}

const ADVICE_TITLES: Record<AdviceRow['kind'], string> = {
  buy: 'Trade for',
  sell: 'Trade away',
  sign: 'Sign',
  asked: 'Asked about us',
  draft: 'Draft',
};

/**
 * The director's picks, a short list a kind: who (his face, his team), the ballpark as a pill, the button that starts
 * the move, and his one sentence beneath. No table: nothing scrolls sideways on a phone.
 */
function AdviceCards({ league, rows }: { league: League; rows: AdviceRow[] }) {
  const nav = useNav();
  const kinds = (['buy', 'sell', 'sign', 'asked', 'draft'] as const).filter((k) => rows.some((r) => r.kind === k));
  return (
    <>
      {kinds.map((kind) => (
        <section key={kind} className="report-block">
          <h4 className="report-title">{kind === 'draft' ? `${league.season} draft` : ADVICE_TITLES[kind]}</h4>
          <ul className="report-rows">
            {rows
              .filter((r) => r.kind === kind)
              .map((r, i, list) => {
                const p = league.players[r.playerId];
                const draft = adviceDraft(league, r);
                const free = (r.kind === 'sign' || r.kind === 'asked') && p && p.teamId === null && !p.retired;
                // A draft option opens its pick's group: "No. 12 · Round 1".
                const opens = r.pick && r.pick.overall !== list[i - 1]?.pick?.overall;
                return (
                  <li key={r.playerId} className="report-row">
                    {opens && (
                      <p className="report-pick">
                        No. {r.pick!.overall} <span className="muted">· Round {r.pick!.round}</span>
                      </p>
                    )}
                    <div className="report-head">
                      <span className="report-who">
                        {p && <Face league={league} player={p} />}
                        <span>
                          {p ? <PlayerLink league={league} player={p} pos /> : `${r.position} ${r.name}`}
                          <span className="small muted" style={{ display: 'block' }}>
                            {r.kind === 'draft' ? (
                              'Draft prospect'
                            ) : r.teamId === null ? (
                              'Free agent'
                            ) : (
                              <TeamLink team={league.teams[r.teamId]} />
                            )}
                          </span>
                        </span>
                      </span>
                      <span className="report-side">
                        <span className="tag-pill">{r.price}</span>
                        {draft && (
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              tradeDesk.put(draft);
                              nav.go({ view: 'office', tab: 'trades', sub: 'table' });
                            }}
                          >
                            Open talks
                          </button>
                        )}
                        {free && <MoreLink to={{ view: 'office', tab: 'fa', pos: r.position }}>Free agency</MoreLink>}
                      </span>
                    </div>
                    <p className="report-note">{r.why}</p>
                  </li>
                );
              })}
          </ul>
          {kind === 'draft' && (
            <div className="row" style={{ marginTop: 8 }}>
              <MoreLink to={{ view: 'office', tab: 'draft' }}>Draft board</MoreLink>
            </div>
          )}
        </section>
      ))}
    </>
  );
}

const FRONT_OFFICE_GROUPS: [NonNullable<InboxMessage['carousel']>[number]['group'], string][] = [
  ['out', 'Out'],
  ['hired', 'Hired'],
  ['extended', 'Extended'],
  ['hotSeat', 'Hot seat'],
  ['coaches', 'Interim head coaches'],
];

/** SNN's offseason digest: who left, who came in, who signed on and who starts the year under pressure. */
function FrontOfficeCards({ league, rows }: { league: League; rows: NonNullable<InboxMessage['carousel']> }) {
  return (
    <Card title="Around the league">
      <div className="table-scroll">
        <table className="mail-table">
          {FRONT_OFFICE_GROUPS.filter(([g]) => rows.some((r) => r.group === g)).map(([g, label]) => (
            <tbody key={g}>
              <tr>
                <th colSpan={3}>{label}</th>
              </tr>
              {rows
                .filter((r) => r.group === g)
                .map((r, i) => {
                  const gm = r.gmId === undefined ? undefined : league.gms[r.gmId];
                  return (
                    <tr key={i} className={r.teamId === league.userTeamId ? 'is-user' : undefined}>
                      <td>
                        <TeamLink team={league.teams[r.teamId]} />
                      </td>
                      <td>{gm ? <GmLink league={league} gm={gm} /> : r.name}</td>
                      <td className="muted">{r.line}</td>
                    </tr>
                  );
                })}
            </tbody>
          ))}
        </table>
      </div>
    </Card>
  );
}

/** The standings and statistical evidence as they were when the headline was filed. */
function LeagueNewsCards({ league, report }: { league: League; report: NonNullable<InboxMessage['leagueReport']> }) {
  const view = report.table ?? 'division';
  if (view === 'division')
    return (
      <Card title={`${report.division} · standings at the time`}>
        <div className="table-scroll">
          <table className="mail-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>W–L–T</th>
                <th>Back</th>
                <th>Streak</th>
              </tr>
            </thead>
            <tbody>
              {report.standings.map((r, i) => (
                <tr key={r.teamId} className={r.teamId === league.userTeamId ? 'is-user' : undefined}>
                  <td>
                    <span className="small muted">{i + 1}. </span>
                    <TeamLink team={league.teams[r.teamId]} />
                  </td>
                  <td className="num">
                    {r.w}–{r.l}
                    {r.t ? `–${r.t}` : ''}
                  </td>
                  <td>{i === 0 ? '—' : r.gap === 0 ? 'Level' : r.gap}</td>
                  <td>{r.streak || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ margin: '8px 0 0' }}>
          Back = games behind.
        </p>
      </Card>
    );
  const compare = view === 'yearOverYear';
  return (
    <Card
      title={
        <>
          <TeamLink team={league.teams[report.teamId]} /> · {compare ? 'year over year' : 'this season'}
        </>
      }
    >
      <div className="table-scroll">
        <table className="mail-table">
          <thead>
            <tr>
              <th>Team stat</th>
              <th>{report.season}</th>
              {compare && <th>{report.season - 1}</th>}
            </tr>
          </thead>
          <tbody>
            {report.stats.map((r) => (
              <tr key={r.label}>
                <td>{capital(r.label)}</td>
                <td className="num">
                  {r.current}
                  <span className="small muted" style={{ display: 'block' }}>
                    {r.currentRank && `${r.currentRank} in league`}
                  </span>
                </td>
                {compare && (
                  <td className="num">
                    {r.previous}
                    <span className="small muted" style={{ display: 'block' }}>
                      {r.previousRank && `${r.previousRank} in league`}
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** A retained checkpoint, not a live query of today's draft class. */
function RookieImpactCards({ league, report }: { league: League; report: NonNullable<InboxMessage['rookieReport']> }) {
  type Key = 'pick' | 'player' | 'snaps';
  const [sort, onSort] = useSort<Key>({ key: 'pick', desc: false });
  const index = nameIndex(league);
  const rows = sortRows(report.rows, sort, (r: RookieReportRow, key) =>
    key === 'player' ? r.name : key === 'pick' ? r.pick : (r.snaps ?? -1),
  );
  return (
    <Card title={`Draft class · through ${report.games} games`}>
      <div className="table-scroll" tabIndex={0} aria-label="Rookie class contributions">
        <table className="mail-table rookie-report">
          <thead>
            <tr>
              <SortTh label="Pick" k="pick" sort={sort} onSort={onSort} desc={false} />
              <SortTh label="Player" k="player" sort={sort} onSort={onSort} desc={false} />
              <SortTh
                label={<span title="Scrimmage snaps — downs played">Snaps</span>}
                k="snaps"
                sort={sort}
                onSort={onSort}
              />
              <th>Production &amp; context</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.playerId}>
                <td className="num">
                  R{r.round}
                  <span className="muted small" style={{ display: 'block' }}>
                    No. {r.pick}
                  </span>
                </td>
                <td>
                  {league.players[r.playerId] ? (
                    <PlayerLink league={league} player={league.players[r.playerId]} pos={false} />
                  ) : (
                    r.name
                  )}
                  <span className="muted small" style={{ display: 'block' }}>
                    {r.position}
                  </span>
                </td>
                <td className="num">{r.snaps === null ? '—' : r.snaps.toLocaleString('en-US')}</td>
                <td>
                  <b>{r.production}</b>
                  <span className="muted small" style={{ display: 'block', marginTop: 4 }}>
                    <LinkedText league={league} text={r.context} index={index} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** A player's letter (G3): your three answers while it's open, what you said and his reply once it's answered. */
function TalkCards({
  league,
  s,
  room,
  older,
  to,
}: {
  league: League;
  s: { clock: number; playerId: number };
  /** An older letter's losing row: it says what was said, and the newest letter holds the buttons. */
  older?: boolean;
  /** The row speaks for a room's losing: the answer goes to every man of it with an open ask. */
  room?: 'team';
  /** In a letter: the man the answer is to. His answers sit on one line under his paragraph, not in a boxed card. */
  to?: string;
}) {
  const card = talkCard(league, s);
  const Card = to === undefined ? BoxCard : StripCard;
  const answer = (reply: TalkReply, lead = false) =>
    store.mutate((l) =>
      room && (reply === 'reassure' || reply === 'firm')
        ? answerRoomTalk(l, room, reply, lead)
        : answerTalk(l, s.playerId, reply, lead),
    );
  if (card.state === 'closed')
    return (
      <Card>
        <span className="muted small">This talk is closed.</span>
      </Card>
    );
  if (card.state === 'answered')
    return (
      <Card>
        <p style={{ margin: 0 }}>{card.said}</p>
        <p className="muted" style={{ margin: 0 }}>
          “{card.line}”
        </p>
      </Card>
    );
  if (older)
    return (
      <Card>
        <span className="muted small">The losing is answered in my latest letter.</span>
      </Card>
    );
  return (
    <Card title={to === undefined ? 'Your answer' : `Your answer to ${to}`}>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {card.canPromise && (
          <button className="btn btn-sm" onClick={() => answer('promise')}>
            {card.cause === 'deal' ? 'Promise a new deal' : 'Promise more snaps'}
          </button>
        )}
        {card.cause === 'losing' ? (
          // The losing has its own three answers: what you are actually telling him.
          <>
            <button className="btn btn-sm" onClick={() => answer('reassure')}>
              We'll turn this around
            </button>
            <button className="btn btn-sm" onClick={() => answer('reassure', true)}>
              I need you to lead the room
            </button>
            <button className="btn btn-sm" onClick={() => answer('firm')}>
              That's on the coach and you
            </button>
          </>
        ) : card.cause === 'form' ? (
          // Where he stands in a slump: back him, or tell him to play his way out. Not answering says nothing.
          <>
            <button className="btn btn-sm" onClick={() => answer('reassure')}>
              {league.players[s.playerId]?.position === 'QB' ? "He's my quarterback" : "He's my starter"}
            </button>
            <button className="btn btn-sm" onClick={() => answer('firm')}>
              Play your way out of it
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-sm" onClick={() => answer('reassure')}>
              Reassure him
            </button>
            <button className="btn btn-sm" onClick={() => answer('firm')}>
              Be firm
            </button>
          </>
        )}
        {/* About money: talk contract right here, when his deal is open to it. Opening talks isn't an answer. */}
        {card.cause === 'deal' && league.players[s.playerId] && (
          <TalkContractButton league={league} player={league.players[s.playerId]} />
        )}
      </div>
    </Card>
  );
}

/**
 * A man's job question (the benching chain): his answers while it is open (four for the man who sat, three for the man who
 * started in his place), what you told him once you have, and how it ended once it is over. Read off the question as it
 * stands, so an older row stays answerable while nobody has spoken.
 */
function BenchCards({ league, s }: { league: League; s: { playerId: number; clock: number } }) {
  const card = benchCard(league, s);
  if (card.state === 'closed')
    return (
      <Card>
        <span className="muted small">{card.line ?? 'This question is closed.'}</span>
      </Card>
    );
  if (card.state === 'answered')
    return (
      <Card>
        <p style={{ margin: 0 }}>{card.said}</p>
        {card.line && (
          <p className="muted" style={{ margin: 0 }}>
            “{card.line}”
          </p>
        )}
        {card.stands && (
          <p className="muted small" style={{ margin: 0 }}>
            {card.stands}
          </p>
        )}
      </Card>
    );
  return (
    <Card title="Your answer">
      {card.stands && (
        <p className="muted small" style={{ margin: '0 0 6px' }}>
          {card.stands}
        </p>
      )}
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {card.options!.map((o) => (
          <button
            key={o.value}
            className="btn btn-sm"
            onClick={() => store.mutate((l) => answerBench(l, s.playerId, o.value))}
          >
            {o.label}
          </button>
        ))}
      </div>
    </Card>
  );
}

/** The reminder for a starter cleared and not in his spot: put him back, or leave it as it is. */
function RestoreCards({ league, playerId }: { league: League; playerId: number }) {
  const card = restoreCard(league, playerId);
  if (card.state === 'closed')
    return (
      <Card>
        <span className="muted small">{card.line ?? 'This one is settled.'}</span>
      </Card>
    );
  return (
    <Card title="Your call">
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-sm" onClick={() => store.mutate((l) => putBack(l, playerId))}>
          Put him back
        </button>
        <button className="btn btn-sm" onClick={() => store.mutate((l) => dismissReminder(l, playerId))}>
          Leave it
        </button>
      </div>
    </Card>
  );
}

/** Trouble on the team: Fine him, Sit him a game or Let it go while it waits on you, how it was settled after. */
function ConductChoices({ league, s }: { league: League; s: { playerId: number; clock: number } }) {
  if (!conductOpen(league, s))
    return (
      <Card>
        <span className="muted small">{conductSettled(league, s.playerId, s.clock)}</span>
      </Card>
    );
  const answer = (a: 'fine' | 'sat' | 'letGo') => store.mutate((l) => answerConduct(l, s.playerId, a));
  return (
    <Card title="Your call">
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button
          className="btn btn-sm"
          title="A fine stings a little and may keep him in line."
          onClick={() => answer('fine')}
        >
          Fine him
        </button>
        <button
          className="btn btn-sm"
          title="He misses the next game. It stings more and keeps him in line best."
          onClick={() => answer('sat')}
        >
          Sit him a game
        </button>
        <button
          className="btn btn-sm"
          title="No penalty. He may read it as nothing happening."
          onClick={() => answer('letGo')}
        >
          Let it go
        </button>
      </div>
      <DisciplineByCoach league={league} />
    </Card>
  );
}

/**
 * A dispute letter's button: your answer, and shopping him puts him on your block as the trade screen's Shop him does
 * (here, not in `answerDispute`: the disputes module loads before the trade market).
 */
export function answerDisputeLetter(league: League, playerId: number, choice: DisputeChoice): void {
  if (answerDispute(league, playerId, choice) && choice === 'shop') setTradeStatus(league, playerId, 'listed');
}

/** A hold-in or holdout's letter (G4): your four answers while it's open, what you said once you've answered. */
/** A dispute letter's buttons, in words (a promise's own label below). */
const DISPUTE_BUTTON: Record<Exclude<DisputeChoice, 'promise'>, string> = {
  negotiate: 'Negotiate',
  firm: 'Hold firm',
  shop: 'Shop him',
  refuse: 'Refuse',
};
const PROMISE_LABEL = { deal: 'Promise a deal', snaps: 'Promise him snaps' } as const;
const PROMISE_TITLE = {
  deal: 'A new deal by week 1 (two weeks on in season)',
  snaps: 'The snaps he wants, over his next four games',
} as const;

function DisputeCards({ league, s }: { league: League; s: { since: number; playerId: number } }) {
  const card = disputeCard(league, s);
  const p = league.players[s.playerId];
  const answer = (choice: DisputeChoice) => store.mutate((l) => answerDisputeLetter(l, s.playerId, choice));
  if (card.state === 'closed')
    return (
      <Card>
        <span className="muted small">This is no longer yours to answer.</span>
      </Card>
    );
  if (card.state === 'answered')
    return (
      <Card>
        <p style={{ margin: 0 }}>{card.said}</p>
        {card.lost && (
          <p className="muted" style={{ margin: 0 }}>
            {card.lost}
          </p>
        )}
        {/* You chose to talk: his contract talks open from here, when his deal is open to them. */}
        {card.choice === 'negotiate' && p && (
          <div className="row" style={{ gap: 8, marginTop: 6 }}>
            <TalkContractButton league={league} player={p} />
          </div>
        )}
      </Card>
    );
  return (
    <Card title="Your answer">
      {card.lost && (
        <p className="muted small" style={{ marginTop: 0 }}>
          {card.lost}
        </p>
      )}
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {card.choices?.map((c) =>
          c === 'promise' ? (
            <button
              key={c}
              className="btn btn-sm"
              disabled={!card.trust}
              title={card.trust ? PROMISE_TITLE[card.promise ?? 'deal'] : undefined}
              onClick={() => answer(c)}
            >
              {card.trust ? PROMISE_LABEL[card.promise ?? 'deal'] : 'He won’t take your word'}
            </button>
          ) : (
            <button key={c} className="btn btn-sm" onClick={() => answer(c)}>
              {DISPUTE_BUTTON[c]}
            </button>
          ),
        )}
      </div>
    </Card>
  );
}

/** A promised deal's row (the promises reminder): the same Negotiate button as everywhere else. */
function NegotiateButton({
  league,
  playerId,
}: {
  league: League;
  playerId: number;
  onNegotiate?: (playerId: number) => void;
}) {
  const p = league.players[playerId];
  if (!p || p.teamId !== league.userTeamId) return null;
  return (
    <div className="row" style={{ gap: 8 }}>
      <TalkContractButton league={league} player={p} />
    </div>
  );
}

/** A letter's answer line: a label and its buttons side by side, marked off from the prose (`TalkCards` with `to`). */
function StripCard({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className="letter-answer">
      {title && <b>{title}</b>}
      {children}
    </div>
  );
}

function Card({ title, children, className = '' }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`mail-card ${className}`}>
      {title && <h4>{title}</h4>}
      {children}
    </div>
  );
}

const BoxCard = Card;

/** A player's name and picture, opening his card. */
function Who({ league, p, sub, side }: { league: League; p: Player; sub?: ReactNode; side?: ReactNode }) {
  return (
    <div className="mail-who">
      <PlayerAvatar player={p} team={p.teamId !== null ? league.teams[p.teamId] : null} size="tile" />
      <span style={{ minWidth: 0 }}>
        <PlayerLink league={league} player={p} className="mail-who-name" />
        {sub && (
          <span className="muted small" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {side && <span className="mail-who-side">{side}</span>}
    </div>
  );
}

/** A GM's name and picture, opening his card, with what the league knows of him under it. */
function GmWho({ league, gm, sub, line }: { league: League; gm: GeneralManager; sub?: ReactNode; line?: string }) {
  const year = gmYear(league, gm);
  const club = gm.teamId === null ? null : league.teams[gm.teamId];
  const where = club ? `GM, ${club.city} · ${year === null ? 'first' : ordinalSeason(year)} season` : 'GM';
  return (
    <div className="mail-who">
      <GmAvatar league={league} gm={gm} size="tile" />
      <span style={{ minWidth: 0 }}>
        <GmLink league={league} gm={gm} />
        <span className="muted small" style={{ display: 'block' }}>
          {sub ?? where}
        </span>
        {line && <span style={{ display: 'block' }}>{line}</span>}
      </span>
    </div>
  );
}

/** Players as links, comma-separated: "QB Kyle James, WR Tom Hughes" (`short` or `surname` as PlayerLink). */
function PlayerList({
  league,
  players,
  pos = true,
  short,
  surname,
}: {
  league: League;
  players: Player[];
  pos?: boolean;
  short?: boolean;
  surname?: boolean;
}) {
  return (
    <>
      {players.map((p, i) => (
        <span key={p.id}>
          {i > 0 && ', '}
          <PlayerLink league={league} player={p} pos={pos} short={short} surname={surname} />
        </span>
      ))}
    </>
  );
}

/** A stat line ("397 yds · 6 TD · 0 INT") as tiles: the number big, what it counts underneath. */
function StatTiles({ line }: { line: string }) {
  const parts = line.split(' · ').filter(Boolean);
  if (!parts.length) return null;
  return (
    <div className="mail-tiles">
      {parts.map((part) => {
        const [value, ...label] = part.split(' ');
        return (
          <span className="mail-tile" key={part}>
            <b>{value}</b>
            <span className="eyebrow">{label.join(' ')}</span>
          </span>
        );
      })}
    </div>
  );
}

/** The user's game a message is about, if the league still keeps it (box scores go after two seasons). */
function gameOf(league: League, season: number, week: number, teamId = league.userTeamId): Game | undefined {
  return league.games.find(
    (g) => g.season === season && g.week === week && (g.homeId === teamId || g.awayId === teamId),
  );
}

/** From `teamId`'s side: "W 20–10", and who it was against. */
function resultFor(league: League, g: Game, teamId: number) {
  const home = g.homeId === teamId;
  const us = home ? g.result!.homeScore : g.result!.awayScore;
  const them = home ? g.result!.awayScore : g.result!.homeScore;
  return {
    res: us > them ? 'W' : us < them ? 'L' : 'T',
    score: `${us}–${them}`,
    opp: league.teams[home ? g.awayId : g.homeId],
    home,
  };
}

function ResultLine({ league, g }: { league: League; g: Game }) {
  const nav = useNav();
  const r = resultFor(league, g, league.userTeamId);
  return (
    <div className="mail-result">
      <span className="eyebrow">Result</span>
      <span className={`mail-res res-${r.res}`}>{r.res}</span>
      <span className="num">{r.score}</span>
      <span className="muted small">
        {r.home ? 'vs' : 'at'} <TeamLink team={r.opp} />
      </span>
      <MoreLink onClick={() => nav.openGame(g.id)}>Box score</MoreLink>
    </div>
  );
}

// ───────── matchups ─────────

function MatchupCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'matchup' }>;
  live: boolean;
}) {
  const game = gameOf(league, s.season, s.week);
  if (!game) return null;
  // Once it's played, the report keeps its result: the scouting it carried is out of date by then.
  if (game.result) return <ResultLine league={league} g={game} />;
  const user = league.userTeamId;
  const opp = league.teams[game.homeId === user ? game.awayId : game.homeId];
  return (
    <>
      {game.playoffRound && <PlayoffPath league={league} game={game} />}
      <OpponentCard league={league} opp={opp} game={game} />
      {live && <MatchupsCard league={league} opp={opp} />}
      <WatchCard league={league} opp={opp} season={s.season} />
      <TheirInjuries league={league} opp={opp} />
    </>
  );
}

/** The league office moved a game: the other team in it, as in its opposition report. */
function FlexCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'flex' }> }) {
  const g = league.games.find((x) => x.id === s.gameId);
  if (!g) return null;
  const opp = league.teams[g.homeId === league.userTeamId ? g.awayId : g.homeId];
  return <OpponentCard league={league} opp={opp} game={g} />;
}

function OpponentCard({ league, opp, game }: { league: League; opp: Team; game: Game }) {
  const rec = computeRecords(league, game.season).get(opp.id);
  const seed = game.playoffRound ? seedOf(league, game.season, opp.id) : 0;
  // Their last five before this one, newest first.
  const last = league.games
    .filter(
      (g) => g.season === game.season && g.result && g.week < game.week && (g.homeId === opp.id || g.awayId === opp.id),
    )
    .sort((a, b) => b.week - a.week)
    .slice(0, 5);
  return (
    <Card>
      <div className="mail-who">
        <TeamChip team={opp} large />
        <span>
          <TeamLink team={opp} full className="mail-who-name" />
          <span className="muted small" style={{ display: 'block' }}>
            {rec ? recordText(rec) : ''}
            {seed ? ` · ${ordinal(seed)} seed` : ''}
          </span>
        </span>
      </div>
      {last.length > 0 && (
        <>
          <div className="eyebrow" style={{ margin: '10px 0 4px' }}>
            Last {last.length}
          </div>
          <div className="mail-form">
            {last.map((g) => {
              const r = resultFor(league, g, opp.id);
              return (
                <span key={g.id} className={`mail-form-game res-${r.res}`}>
                  <b>{r.res}</b>
                  <span className="num">{r.score}</span>
                  <span className="num">
                    {r.home ? '' : '@'}
                    {r.opp.abbrev}
                  </span>
                </span>
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}

function seedOf(league: League, season: number, teamId: number): number {
  const seeds = allSeeds(league, season)[league.teams[teamId].conference];
  return seeds.indexOf(teamId) + 1;
}

/** The playoff road so far: each round played, the one coming up, and what's next. */
function PlayoffPath({ league, game }: { league: League; game: Game }) {
  const user = league.userTeamId;
  const played = league.games
    .filter(
      (g) =>
        g.season === game.season &&
        g.playoffRound &&
        g.result &&
        g.week < game.week &&
        (g.homeId === user || g.awayId === user),
    )
    .sort((a, b) => a.week - b.week);
  const opp = game.homeId === user ? game.awayId : game.homeId;
  const next = PLAYOFF_ROUNDS[PLAYOFF_ROUNDS.indexOf(game.playoffRound!) + 1];
  return (
    <Card title="The road from here">
      <div className="mail-bracket">
        {played.map((g) => {
          const r = resultFor(league, g, user);
          return (
            <span className="mail-step" key={g.id}>
              <span className="eyebrow">{ROUND_NAMES[g.playoffRound!]}</span>
              <span>
                <b>
                  {r.res} {r.score}
                </b>{' '}
                {r.home ? 'vs' : 'at'} {r.opp.abbrev}
              </span>
            </span>
          );
        })}
        <span className="mail-step is-now">
          <span className="eyebrow">{ROUND_NAMES[game.playoffRound!]} · now</span>
          <span>
            <b>({seedOf(league, game.season, user)})</b> {league.teams[user].abbrev} vs{' '}
            <b>({seedOf(league, game.season, opp)})</b> {league.teams[opp].abbrev}
          </span>
          <span className="muted small">
            {game.neutral ? 'Neutral site' : game.homeId === user ? 'At home' : 'On the road'}
          </span>
        </span>
        {next && (
          <span className="mail-step">
            <span className="eyebrow">{ROUND_NAMES[next]}</span>
            <span className="muted">The winner moves on</span>
          </span>
        )}
      </div>
    </Card>
  );
}

/** One or two useful contests: who has the edge, the coach's sentence on it, and each side's number with its league rank. */
export function MatchupsCard({ league, opp }: { league: League; opp: Team }) {
  const focuses = focusMatchups(league, opp.id);
  const tone = { us: ' tag-good', them: ' tag-bad', split: ' tag-split', even: '' } as const;
  return (
    <Card title="Key matchups">
      {focuses.map((f) => (
        <section className="mail-focus" key={`${f.side}:${f.matchup.title}`}>
          <div className="mail-matchup-head">
            <b>{f.heading}</b>
            <span className={`tag-pill${tone[f.tag]}`}>{f.label}</span>
          </div>
          <p className="mail-focus-why">{f.why}</p>
          {f.ours && f.theirs && (
            <DuelBar
              ours={f.ours}
              theirs={f.theirs}
              lean={f.lean}
              names={f.heading.replace(/^Our /, '').split(' vs their ')}
              clubs={league.teams.length}
            />
          )}
        </section>
      ))}
    </Card>
  );
}

/**
 * One matchup's two numbers on one bar: our unit grows left from the middle, theirs grows right, and the longer side has
 * had the better season (a bar's length is its league rank). Green when the stats this season favour us, red when they
 * favour them, grey when they are within four places.
 */
function DuelBar({
  ours,
  theirs,
  lean,
  names,
  clubs,
}: {
  ours: MatchupFact;
  theirs: MatchupFact;
  lean: 'us' | 'them' | 'close' | null;
  names: string[];
  clubs: number;
}) {
  const side = (fact: MatchupFact, mine: boolean) => {
    const share = fact.rank ? (clubs + 1 - fact.rank) / clubs : 0;
    const tone = mine ? (lean === 'us' ? ' is-good' : '') : lean === 'them' ? ' is-bad' : '';
    return (
      <div className={`duel-side ${mine ? 'is-ours' : 'is-theirs'}`}>
        <div className="duel-cap">
          <b>
            {mine ? 'Our' : 'Their'} {names[mine ? 0 : 1]}
          </b>
        </div>
        {fact.rank && (
          <div className="duel-row">
            <span className="duel-rank num">{ordinal(fact.rank)}</span>
            <span className="duel-track" aria-hidden="true">
              <span className={`duel-fill${tone}`} style={{ width: `${Math.round(share * 100)}%` }} />
            </span>
          </div>
        )}
        <div className="duel-stat muted">{fact.label}</div>
      </div>
    );
  };
  return (
    <div className="duel">
      {side(ours, true)}
      <span className="duel-mid" aria-hidden="true" />
      {side(theirs, false)}
    </div>
  );
}

const FIELD_POSITIONS: Position[] = ['QB', 'RB', 'WR', 'TE', 'OL', 'DT', 'EDGE', 'LB', 'CB', 'S'];
/** How many of their men the report puts a face to. */
const WATCH = 4;

/**
 * Their men to know going in: whoever leads the units in the contests above, then their best starters as our scouts
 * see them, each with his face (his number on it) and this season's line.
 */
function WatchCard({ league, opp, season }: { league: League; opp: Team; season: number }) {
  const leads = focusMatchups(league, opp.id)
    .map((f) => (f.side === 'attack' ? f.matchup.defense.lead : f.matchup.offense.lead))
    .flatMap((id) => (id !== undefined && league.players[id]?.teamId === opp.id ? [league.players[id]] : []));
  const best = FIELD_POSITIONS.flatMap((pos) => starters(league, opp, pos))
    .map((p) => ({ p, ovr: seenOvr(league, p) }))
    .sort((a, b) => b.ovr - a.ovr)
    .map(({ p }) => p);
  const men = [...new Set([...leads, ...best])].slice(0, WATCH);
  if (!men.length) return null;
  return (
    <Card title="Players to watch">
      <div className="watch-grid">
        {men.map((p) => (
          <div className="watch-man" key={p.id}>
            <PlayerAvatar player={p} team={opp} size="tile" />
            <span className="watch-man-who">
              <span>
                <span className="pos">{p.position}</span> <PlayerLink league={league} player={p} />
              </span>
              <span className="muted small">{honorLine(p, statLine(p, season)) || 'No stats yet this season'}</span>
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Their injury report (public, like the NFL's): the longest layoffs first, a line a man. */
function TheirInjuries({ league, opp }: { league: League; opp: Team }) {
  const nav = useNav();
  const hurt = teamPlayers(league, opp.id)
    .filter((p) => p.injury || p.ir)
    .sort((a, b) => (b.injury?.estimate[1] ?? 99) - (a.injury?.estimate[1] ?? 99));
  return (
    <Card title="Who they're missing">
      {hurt.length === 0 && (
        <p className="muted small" style={{ margin: 0 }}>
          Nobody on their report.
        </p>
      )}
      <ul className="missing-list">
        {hurt.slice(0, SHOW).map((p) => (
          <li key={p.id}>
            <span className="pos">{p.position}</span>
            <PlayerLink league={league} player={p} short />
            {p.injury && <span className="muted small">{injuryLabel(p.injury.type)}</span>}
            <span className="missing-tag">
              <InjuryTag league={league} p={p} />
            </span>
          </li>
        ))}
      </ul>
      {hurt.length > SHOW && (
        <div className="mail-more">
          <span className="muted">+{hurt.length - SHOW} more</span>
          <MoreLink onClick={() => nav.openTeam(opp.id)}>See all {hurt.length}</MoreLink>
        </div>
      )}
    </Card>
  );
}

// ───────── medical ─────────

function InjuryCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'injury' }> }) {
  const p = league.players[s.playerId];
  if (!p) return null;
  const now = p.injury?.season === s.season && p.injury.week === s.week && p.injury.type === s.type ? p.injury : null;
  const record = p.injuries?.find((r) => r.season === s.season && r.week === s.week && r.type === s.type);
  const count = (p.injuries ?? []).filter((r) => r.season === s.season).length;
  const ours = p.teamId === league.userTeamId;
  const team = p.teamId !== null ? league.teams[p.teamId] : null;
  // Who starts where he lines up (his own position, unless you put him somewhere else).
  const at = slotOf(league, p);
  const instead =
    now && ours && team ? activeRoster(league, team.id).filter((x) => isAvailable(x) && slotOf(league, x) === at) : [];
  const cover =
    now && ours && team && healthyAt(league, team, at) < NEED[at] ? chooseCover(league, team, at, NEED) : null;
  // Reserve is for a long layoff: it keeps him off the 53 for at least four weeks.
  const ir = now && ours && now.estimate[0] >= IR_MIN_WEEKS && !irProblem(league, p);
  return (
    <>
      <Card>
        <Who
          league={league}
          p={p}
          sub={
            <>
              {p.position} · age {p.age}
              {!ours &&
                (team ? (
                  <>
                    {' '}
                    · now with <TeamLink team={team} />
                  </>
                ) : (
                  ' · no longer on a roster'
                ))}
            </>
          }
          side={now ? <InjuryTag league={league} p={p} /> : <span className="tag-pill">Past report</span>}
        />
        {!now && (
          <p className="small muted">
            {p.injury
              ? `He is now being treated for ${injuryLabel(p.injury.type).replace(/^[A-Z][a-z]/, (s) => s[0].toLowerCase() + s[1])}.`
              : 'He has since recovered from this injury.'}{' '}
            The estimate below is from the original report.
          </p>
        )}
        <div className="mail-kv">
          <span>
            <span className="eyebrow">Severity</span>
            <b>{SEVERITY_LABEL[(now ?? record)?.severity ?? 'minor']}</b>
          </span>
          <span>
            <span className="eyebrow">Doctor's estimate</span>
            <b>
              {now ? capital(outlookText(now, weeksLeft(league))) : record ? `${record.weeks} wk at the time` : '–'}
            </b>
          </span>
          <span>
            <span className="eyebrow">This season</span>
            <b>{count ? `${ordinal(count)} injury` : '–'}</b>
          </span>
        </div>
      </Card>
      {(instead.length > 0 || cover) && (
        <Card title={`Available at ${at}`}>
          <p className="small" style={{ margin: 0 }}>
            {instead.map((x, i) => (
              <span key={x.id}>
                {i > 0 ? ' · ' : ''}
                <PlayerLink league={league} player={x} pos={false} />
                {x.position !== at && <span className="muted"> ({x.position}, out of position)</span>}
              </span>
            ))}
          </p>
          {cover && (
            <p className="small" style={{ margin: '6px 0 0' }}>
              Cover option: <PlayerLink league={league} player={cover} pos={false} />{' '}
              <span className="muted">({cover.position}, out of position)</span>
            </p>
          )}
        </Card>
      )}
      {ir && (
        <div className="row">
          <button className="btn btn-sm" onClick={() => store.mutate((l) => placeOnIr(l, l.players[p.id]))}>
            Place on IR
          </button>
          <span className="muted small">
            He is off the 53 for at least four weeks, and his spot is free for a replacement.
          </span>
        </div>
      )}
    </>
  );
}

// ───────── awards ─────────

function AwardCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'award' }> }) {
  const nav = useNav();
  const p = league.players[s.playerId];
  if (!p) return null;
  const line = s.period === 'year' ? statLine(p, s.season) : periodLine(league, s.season, s.weeks, p.id);
  // The week's game, from his team's side at the time.
  const game =
    s.period === 'week'
      ? league.games.find((g) => g.season === s.season && g.week === s.weeks[0] && g.result?.playerStats[p.id])
      : undefined;
  const r = game ? resultFor(league, game, game.result!.playerTeams[p.id]) : null;
  const when =
    s.period === 'week'
      ? weekLabel(s.weeks[0])
      : s.period === 'month'
        ? `Weeks ${s.weeks[0]}–${s.weeks[1]} · ${line?.gp ?? 0} games`
        : `${s.season} season · ${line?.gp ?? 0} games`;
  return (
    <Card>
      <Who
        league={league}
        p={p}
        sub={`${p.position} · ${when}`}
        side={
          r && (
            <button className="linklike small" onClick={() => nav.openGame(game!.id)}>
              {r.res} {r.score} {r.home ? 'vs' : 'at'} {r.opp.abbrev}
            </button>
          )
        }
      />
      <StatTiles line={honorLine(p, line)} />
    </Card>
  );
}

// ───────── contracts and retirement ─────────

function ContractCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'contract' }>;
  live: boolean;
}) {
  const p = league.players[s.playerId];
  if (!p) return null;
  const last = statLine(p, s.season - 1);
  const ask = live ? demand(league, p, league.userTeamId) : null;
  // After the window: where he ended up.
  const now = p.retired ? (
    'Retired'
  ) : p.teamId === league.userTeamId && p.contract ? (
    `Re-signed through ${lastSeason(p.contract)}`
  ) : p.teamId !== null ? (
    <>
      Signed with the <TeamLink team={league.teams[p.teamId]} />
    </>
  ) : (
    'Still a free agent'
  );
  return (
    <Card>
      <Who
        league={league}
        p={p}
        sub={`${p.position} · age ${p.age} · ${p.experience} season${p.experience === 1 ? '' : 's'}`}
      />
      <div className="mail-split" style={{ marginTop: 10 }}>
        <span>
          <span className="eyebrow">{s.season - 1} season</span>
          <span style={{ display: 'block', fontSize: 'var(--step-0)' }}>
            {last
              ? `${last.gp ?? 0} games${honorLine(p, last) ? ` · ${honorLine(p, last)}` : ''}`
              : 'No stats on record'}
          </span>
        </span>
        <span>
          <span className="eyebrow">{ask ? 'Opening ask' : 'Now'}</span>
          <span style={{ display: 'block', fontSize: 'var(--step-0)' }}>
            {ask ? (
              <>
                <b>{money(ask.askApy)} a year</b> for {ask.askYears} year{ask.askYears === 1 ? '' : 's'},{' '}
                {Math.round(ask.askGtdPct * 100)}% guaranteed
              </>
            ) : (
              now
            )}
          </span>
        </span>
      </div>
    </Card>
  );
}

const ROUND_WORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];

/**
 * His career under his retirement letter: the numbers he never says himself. His years with the team he wrote to and
 * how he came, his games and totals ("Since 2026" when his career began before the league's record), his best season
 * and his season honors.
 */
function RetirementCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'retirement' }> }) {
  const p = league.players[s.playerId];
  if (!p) return null;
  const teamId = p.statTeams?.[s.season - 1]?.at(-1) ?? league.userTeamId;
  const team = league.teams[teamId];
  const all = Object.keys(p.statTeams ?? {})
    .map(Number)
    .sort((a, b) => a - b);
  const ours = all.filter((x) => p.statTeams![x].includes(teamId));
  const years = ours.length ? (ours.length > 1 ? `${ours[0]}–${ours.at(-1)}` : `${ours[0]}`) : '';
  const came =
    p.draft?.teamId === teamId
      ? `${ROUND_WORD[p.draft.round] ?? `round ${p.draft.round}`} round, ${p.draft.season}`
      : '';
  const line = careerLine(p);
  const totals = [
    `${line.gp ?? 0} games`,
    ...CAREER_TOTALS[p.position].filter((k) => (line[k] ?? 0) > 0).map((k) => statWords(k, line[k]!)),
  ].join(' · ');
  const main = MAIN_STAT[p.position];
  const best = main ? bestSeason(p, main) : null;
  const honors = honorBadges(playerHonors(league, p.id))
    .filter((h) => h.label !== 'Player of the Week' && h.label !== 'Player of the Month')
    .map((h) => `${h.label} ${h.seasons.join(', ')}`)
    .join(' · ');
  const before = all.length > 0 && seasonsBeforeRecord(league, p) > 0;
  const hall = hallLine(league, p);
  return (
    <Card title={`His career · ${p.position} · No. ${p.jersey}`}>
      <Who
        league={league}
        p={p}
        sub={[`${team.city} ${years}`.trim(), came].filter(Boolean).join(' · ')}
        side={<span className="tag-pill">Retired</span>}
      />
      <div className="mail-kv">
        <span>
          <span className="eyebrow">{before ? `Since ${all[0]}` : 'Career'}</span>
          <b>{totals}</b>
        </span>
        {best && (
          <span>
            <span className="eyebrow">Best season</span>
            <b>
              {statWords(main!, best.value)} ({best.season})
            </b>
          </span>
        )}
        {honors && (
          <span>
            <span className="eyebrow">Honors</span>
            <b>{honors}</b>
          </span>
        )}
        {hall && (
          <span>
            <span className="eyebrow">Hall of Fame</span>
            <b>{hall.replace(/^Hall of Fame, /, '')}</b>
          </span>
        )}
      </div>
    </Card>
  );
}

// ───────── scouting and the draft ─────────

function firstPick(league: League, season: number) {
  return league.draftPicks
    .filter((d) => d.season === season && d.ownerId === league.userTeamId && d.playerId === undefined)
    .sort((a, b) => a.round - b.round || (a.overall ?? 999) - (b.overall ?? 999))[0];
}

function CombineCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'combine' }> }) {
  if (s.season !== league.season || !league.draftClass.length) return null;
  // The consensus board, top first (the same order the draft room's Consensus column ranks).
  const board = league.draftClass
    .map((id) => league.players[id])
    .filter((p): p is Player => !!p?.scouting)
    .sort((a, b) => boardValue(b) - boardValue(a))
    .slice(0, 5);
  const pick = firstPick(league, s.season);
  return (
    <>
      <Card title="Top of the consensus board">
        {board.map((p, i) => (
          <div className="mail-row mail-row-rank" key={p.id}>
            <span className="num muted">{i + 1}</span>
            <span className="pos">{p.position}</span>
            <span>
              <PlayerLink league={league} player={p} /> <span className="muted small">· {p.age}</span>
            </span>
            <span className="num small">{p.combine?.forty ? `40 yd ${p.combine.forty.toFixed(2)}` : ''}</span>
          </div>
        ))}
        {pick && (
          <div className="mail-more">
            <span className="muted">
              Our first pick: round {pick.round}
              {pick.overall ? `, No. ${pick.overall}` : ''}
            </span>
          </div>
        )}
      </Card>
      <Card className="mail-fact-card">
        <span>
          <span className="eyebrow">Scouting visits</span>
          <b className="mail-big">{league.scoutPoints} left</b>
        </span>
        <span className="muted small">A visit narrows a prospect's range on your board.</span>
      </Card>
    </>
  );
}

function DraftDayCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'draftDay' }> }) {
  const picks = league.draftPicks
    .filter((d) => d.season === s.season && d.ownerId === league.userTeamId)
    .sort((a, b) => (a.overall ?? 999) - (b.overall ?? 999));
  if (!picks.length) return null;
  return (
    <Card title="Our picks">
      <div className="mail-picks">
        {picks.map((d) => {
          const p = d.playerId !== undefined ? league.players[d.playerId] : undefined;
          return (
            <span className={`mail-pick${p ? ' is-made' : ''}`} key={d.id}>
              <b>R{d.round}</b> {d.overall ? `No. ${d.overall}` : ''}
              {p && (
                <span className="muted">
                  {' '}
                  · <PlayerList league={league} players={[p]} surname />
                </span>
              )}
            </span>
          );
        })}
      </div>
    </Card>
  );
}

function DraftClassCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'draftClass' }> }) {
  const ours = draftClassOf(league, s.season);
  const moves = moveIndex(league);
  // Trades made during the draft (ours first), else the top of the draft.
  const trades = league.transactions
    .filter((t) => t.kind === 'trade' && t.season === s.season && t.phase === 'draft')
    .sort((a, b) => Number(b.teamIds.includes(league.userTeamId)) - Number(a.teamIds.includes(league.userTeamId)));
  const top = Object.values(league.players)
    .filter((p) => p.scouting && p.draft?.season === s.season)
    .sort((a, b) => a.draft!.pick - b.draft!.pick)
    .slice(0, 10);
  return (
    <>
      <Card>
        <div className="table-scroll">
          <table className="mail-table">
            <thead>
              <tr>
                <th>Pick</th>
                <th>Player</th>
                <th className="num">Age</th>
                <th className="num" title="Where the league consensus ranked him in his class when he was taken">
                  Consensus
                </th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {ours.map((p) => {
                const d = p.draft!;
                const value = reachOrSteal(d);
                return (
                  <tr key={p.id}>
                    <td className="muted small">
                      R{d.round} · {d.pick}
                    </td>
                    <td>
                      <span className="pos">{p.position}</span> <PlayerLink league={league} player={p} />
                    </td>
                    <td className="num">{p.age}</td>
                    <td className="num">{d.rank !== undefined ? ordinal(d.rank) : '–'}</td>
                    <td>
                      <span
                        className={`tag-pill ${value === 'steal' ? 'tag-good' : value === 'reach' ? 'tag-warn' : ''}`}
                        style={{ marginLeft: 0 }}
                      >
                        {value ?? 'fair'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          Value compares your pick with his consensus rank.
        </p>
      </Card>
      {trades.length > 0 ? (
        <Card title="Trades during the draft">
          {trades.map((t, i) => (
            <p
              key={i}
              className={`small${t.teamIds.includes(league.userTeamId) ? ' is-user-text' : ''}`}
              style={{ margin: '4px 0' }}
            >
              <MoveText move={t} index={moves} />
            </p>
          ))}
        </Card>
      ) : (
        top.length > 0 && (
          <Card title="No trades this draft, so here are the top 10 picks">
            <table className="mail-table mail-top">
              <tbody>
                {top.map((p) => (
                  <tr key={p.id} className={p.draft!.teamId === league.userTeamId ? 'is-user' : undefined}>
                    <td className="num muted">{p.draft!.pick}</td>
                    <td>
                      <TeamChip team={league.teams[p.draft!.teamId]} />
                    </td>
                    <td className="pos">{p.position}</td>
                    <td>
                      <PlayerLink league={league} player={p} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      )}
    </>
  );
}

// ───────── trades ─────────

/** "BUF traded OL Grant Mack to CAR for 2028 R4" (the transaction log's words, `executeTrade`), split by side. */
function TradeCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'trade' }> }) {
  const m = /^(\w+) traded (.+) to (\w+) for (.+)$/.exec(s.text);
  if (!m) return null;
  const mine = m[1] === league.teams[league.userTeamId].abbrev;
  const words = (x: string) => x.replace(/(\d{4}) R(\d)/g, '$1 round $2 pick');
  const [sent, got] = (mine ? [m[2], m[4]] : [m[4], m[2]]).map(words);
  return (
    <div className="mail-split">
      <Card>
        <span className="eyebrow">You sent</span>
        <Faces league={league} text={sent} />
        <p style={{ margin: '6px 0 0' }}>
          <LinkedText league={league} text={sent} />
        </p>
      </Card>
      <Card>
        <span className="eyebrow">You got</span>
        <Faces league={league} text={got} />
        <p style={{ margin: '6px 0 0' }}>
          <LinkedText league={league} text={got} />
        </p>
      </Card>
    </div>
  );
}

// ───────── game week ─────────

function RecapCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'recap' }> }) {
  const nav = useNav();
  const g = league.games.find((x) => x.id === s.gameId && x.season === s.season);
  if (!g?.result) return null;
  const r = g.result;
  const user = league.userTeamId;
  const star = playerOfTheGame(league, g);
  // Our next best two, on the same scale as the player of the game.
  const stood = standouts(league, g, user, 2);
  const hurt = (r.injuries ?? []).filter((i) => i.teamId === user && league.players[i.playerId]);
  const rec = computeRecords(league, g.season).get(user);
  const next = g.season === league.season ? userGame(league) : undefined;
  const nextOpp = next && !next.result ? league.teams[next.homeId === user ? next.awayId : next.homeId] : null;
  return (
    <>
      <div className="mail-split">
        <Card>
          <LineScore league={league} game={g} teamId={user} />
        </Card>
        <Card>
          <KeyStats league={league} game={g} teamId={user} />
        </Card>
      </div>
      <div className="mail-split">
        <GameStar league={league} game={g} />
        {stood.length > 0 && (
          <Card title={star !== null && r.playerTeams[star] === user ? 'Also stood out' : 'Our best'}>
            <Standouts league={league} rows={stood} />
          </Card>
        )}
      </div>
      <Card className="mail-fact-card">
        <span className="small">
          {rec && <b>{recordText(rec)}</b>} on the season ·{' '}
          {hurt.length
            ? hurt.map((i, n) => (
                <span key={i.playerId}>
                  {n > 0 && ', '}
                  <PlayerList league={league} players={[league.players[i.playerId]]} pos={false} short /> hurt (
                  {injuryLabel(i.type).toLowerCase()})
                </span>
              ))
            : 'nobody hurt'}
        </span>
        {nextOpp && next && (
          <span className="small">
            Next:{' '}
            <b>
              <TeamLink team={nextOpp} />
            </b>
            , {next.neutral ? 'neutral site' : next.homeId === user ? 'at home' : 'on the road'}
          </span>
        )}
      </Card>
      {r.plays && r.plays.length > 0 && (
        <div className="row">
          <button className="btn btn-sm btn-primary" onClick={() => nav.watchGame(g.id)}>
            <Icon name="play" /> Watch replay
          </button>
        </div>
      )}
    </>
  );
}

/**
 * Weeks a player sat out: hurt in week N's game he first misses N + 1, and the doctor clears him for the game of
 * the week the letter comes in, so it's the weeks strictly between. Null across an offseason, where weeks don't count.
 */
export function weeksMissed(
  hurt: { season: number; week: number },
  back: { season: number; week: number },
): number | null {
  if (hurt.week === 0 || hurt.season !== back.season) return null;
  return Math.max(0, back.week - hurt.week - 1);
}

/**
 * The week he was back: the first game after he was hurt that he dressed for (a box score lists everyone dressed),
 * else the week the letter came. A sim of several weeks files the letter at its end, so its week alone runs long.
 */
export function weekBack(
  games: Game[],
  playerId: number,
  hurt: { season: number; week: number },
  by: { season: number; week: number },
): number {
  let back = by.week;
  for (const g of games)
    if (
      g.season === by.season &&
      g.week > hurt.week &&
      g.week < back &&
      g.result?.playerTeams?.[playerId] !== undefined
    )
      back = g.week;
  return back;
}

function ClearedCards({
  league,
  s,
  at,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'cleared' }>;
  at: { season: number; week: number };
}) {
  const p = league.players[s.playerId];
  const record = p?.injuries?.find((r) => r.season === s.season && r.week === s.week && r.type === s.type);
  if (!p || !record) return null;
  const team = p.teamId !== null ? league.teams[p.teamId] : null;
  const ours = p.teamId === league.userTeamId;
  const canActivate = ours && p.ir && team && !delegates(league, team) && !activateProblem(league, p);
  const missed = weeksMissed(s, { season: at.season, week: weekBack(league.games, p.id, s, at) });
  // A concussion his first test cleared, this letter's: sit him this week, or play him after all, until it's played.
  const canSit = ours && record === p.injuries?.at(-1) && !sitProblem(league, p);
  const sitting = canSit && sittingAfterClear(league, p);
  return (
    <>
      <Card>
        <Who
          league={league}
          p={p}
          sub={`${p.position} · age ${p.age}`}
          side={
            p.injury ? (
              <InjuryTag league={league} p={p} />
            ) : p.ir ? (
              <span className="tag-pill tag-warn">On IR</span>
            ) : (
              <span className="tag-pill tag-good">Cleared</span>
            )
          }
        />
        <div className="mail-kv">
          <span>
            <span className="eyebrow">Coming back from</span>
            <b>{injuryLabel(record.type)}</b>
            <span className="muted small">{SEVERITY_LABEL[record.severity]}</span>
          </span>
          <span>
            <span className="eyebrow">Hurt</span>
            <b>{s.week ? weekLabel(s.week) : 'The offseason'}</b>
          </span>
          <span>
            <span className="eyebrow">Time out</span>
            <b>
              {missed === null ? (s.week ? '–' : 'Over the offseason') : missed ? `${missed} wk` : "Didn't miss a game"}
            </b>
            {/* A concussion's file holds the games he missed: the protocol never names a timeline to compare with. */}
            {record.type !== 'concussion' && (
              <span className="muted small">Expected {record.weeks} wk at the time</span>
            )}
          </span>
        </div>
      </Card>
      {ours && p.ir && team && (
        <Card className="mail-fact-card">
          <span className="small">
            On injured reserve for {p.ir.weeks} wk · {irReturnsUsed(league, team.id)} of {IR_RETURNS} returns used this
            season
          </span>
          {canActivate && (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => store.mutate((l) => activateFromIr(l, l.players[p.id]))}
            >
              Activate from IR
            </button>
          )}
        </Card>
      )}
      {canSit && (
        <Card className="mail-fact-card">
          {sitting && <span className="small">He sits this week’s game and is back the week after.</span>}
          <button
            className="btn btn-sm"
            onClick={() => store.mutate((l) => sitAfterClear(l, l.players[p.id], !sitting))}
          >
            {sitting ? 'Play him after all' : 'Sit him this week'}
          </button>
        </Card>
      )}
    </>
  );
}

/** Where we stand as the deadline nears: the numbers a buyer or a seller looks at first. */
function DeadlineCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'deadline' }>;
  live: boolean;
}) {
  const nav = useNav();
  const day = s.weeksLeft === 'day' && <DeadlineDayTrades league={league} season={s.season} />;
  if (!live) {
    return (
      <>
        <p className="muted small" style={{ margin: 0 }}>
          Trade deadline has passed.
        </p>
        {day}
      </>
    );
  }
  const user = league.userTeamId;
  const team = league.teams[user];
  const records = computeRecords(league);
  const rec = records.get(user)!;
  const div = divisionStandings(league, records).find((d) => d.index === team.division)!;
  const place = div.teams.findIndex((r) => r.teamId === user) + 1;
  const players = teamPlayers(league, user);
  const hurt = players.filter((p) => p.injury && !playingHurt(p.injury));
  const expiring = players
    .filter((p) => p.contract && lastSeason(p.contract) === league.season)
    .sort((a, b) => seenOvr(league, b) - seenOvr(league, a));
  return (
    <>
      <Card title="Where you stand">
        <div className="mail-tiles">
          <span className="mail-tile">
            <b>{recordText(rec)}</b>
            <span className="eyebrow">
              {ordinal(place)} in the {div.division.name}
            </span>
          </span>
          <span className="mail-tile">
            <b>{money(Math.round(capSheet(league, user).space))}</b>
            <span className="eyebrow">Cap space</span>
          </span>
          <span className="mail-tile">
            <b>{activeRoster(league, user).length}</b>
            <span className="eyebrow">of {ROSTER_MAX} on the roster</span>
          </span>
          <span className="mail-tile">
            <b>{hurt.length}</b>
            <span className="eyebrow">Out hurt</span>
          </span>
        </div>
      </Card>
      {expiring.length > 0 && (
        <Card title="Deals that run out after this season">
          <p className="small" style={{ margin: 0 }}>
            {expiring.length} player{expiring.length === 1 ? '' : 's'}, including{' '}
            <PlayerList league={league} players={expiring.slice(0, SHOW)} />. Re-sign them in the spring, or move one
            now while he still has trade value.
          </p>
          <div className="mail-more">
            <span />
            <button className="linklike" onClick={() => nav.go({ view: 'cap', teamId: user })}>
              Cap and contracts
            </button>
          </div>
        </Card>
      )}
      {day}
    </>
  );
}

// ───────── the trade market ─────────

/** Who's buying and who's selling right now, from each front office's stance (`trade/plans.ts`): words, never numbers. */
function BuyersSellers({ league }: { league: League }) {
  const others = league.teams.filter((t) => t.id !== league.userTeamId);
  const rows: [string, Team[]][] = [
    ['Buying', others.filter((t) => stanceOf(t) === 'contend')],
    ['Selling', others.filter((t) => stanceOf(t) === 'rebuild')],
  ];
  if (rows.every(([, teams]) => !teams.length)) return null;
  return (
    <Card title="Who's buying, who's selling">
      {rows.map(
        ([label, teams]) =>
          teams.length > 0 && (
            <div className="market-side" key={label}>
              <span className="eyebrow">{label}</span>
              <span className="market-teams">
                {teams.map((t) => (
                  <TeamLink key={t.id} team={t} chip />
                ))}
              </span>
            </div>
          ),
      )}
    </Card>
  );
}

/** The director's digest: the moment's trades with their reasons, what his people are hearing, who's buying and selling. */
function MarketCards({
  league,
  s,
  notes,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'market' }>;
  notes?: InboxMessage['marketNotes'];
}) {
  const trades = marketTrades(league, s.season, s.phase, s.week);
  const rumors = marketRumors(league, s.season, s.phase, s.week);
  const moves = moveIndex(league);
  // Stances move every market moment: only the latest digest can say who's buying now.
  const now =
    s.season === league.season && s.phase === league.phase && (s.phase !== 'regular' || s.week === league.week);
  return (
    <>
      {trades.length > 0 && (
        <Card title={s.phase === 'resign' ? 'Trades as the league year opened' : 'Trades this week'}>
          {trades.map((t, i) => (
            // What it meant for us when the report was filed, and whether SNN had already told the story.
            <p key={i} className="small" style={{ margin: '4px 0' }}>
              <MoveText move={t} index={moves} />
              {notes?.[i]?.note && <span className="muted"> {notes[i].note}</span>}
              {notes?.[i]?.snn && <span className="muted"> (SNN ran the story)</span>}
            </p>
          ))}
        </Card>
      )}
      {rumors.length > 0 && (
        <Card title="What we're hearing">
          {rumors.map((r) => (
            <p key={r.id} className="small" style={{ margin: '4px 0' }}>
              <LinkedText league={league} text={r.text} about={[{ kind: 'player', id: r.playerId }]} />
            </p>
          ))}
        </Card>
      )}
      {now && <BuyersSellers league={league} />}
    </>
  );
}

const DEAL_WORDS: [DealKind, string][] = [
  ['rental', 'Rentals'],
  ['buy', 'Contender adds'],
  ['sale', 'Sell-offs'],
  ['star', 'Star trades'],
  ['swap', 'Swaps'],
  ['dump', 'Cap dumps'],
];

/** The trade season in numbers, the busiest teams, our division's moves and deadline day's deals. */
function MarketRecapCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'marketRecap' }> }) {
  const all = league.transactions.filter((t) => t.kind === 'trade' && t.season === s.season && t.phase === 'regular');
  const deals = seasonDeals(league, s.season);
  const day = deadlineDayTrades(league, s.season);
  const division = league.teams[league.userTeamId].division;
  const rivals = all.filter((t) =>
    t.teamIds.some((id) => id !== league.userTeamId && league.teams[id].division === division),
  );
  const busiest = league.teams
    .map((t) => ({ t, n: all.filter((x) => x.teamIds.includes(t.id)).length }))
    .filter((x) => x.n > 1)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  const moves = moveIndex(league);
  return (
    <>
      <Card title={`${s.season} trade season`}>
        <div className="mail-tiles">
          <span className="mail-tile">
            <b>{all.length}</b>
            <span className="eyebrow">Trades</span>
          </span>
          <span className="mail-tile">
            <b>{day.length}</b>
            <span className="eyebrow">On deadline day</span>
          </span>
          {DEAL_WORDS.map(([kind, label]) => {
            const n = deals.filter((d) => d.kind === kind).length;
            return (
              n > 0 && (
                <span className="mail-tile" key={kind}>
                  <b>{n}</b>
                  <span className="eyebrow">{label}</span>
                </span>
              )
            );
          })}
        </div>
        {busiest.length > 0 && (
          <p className="small" style={{ margin: '10px 0 0' }}>
            Busiest:{' '}
            {busiest.map(({ t, n }, i) => (
              <span key={t.id}>
                {i > 0 && ', '}
                <TeamLink team={t} /> ({n})
              </span>
            ))}
          </p>
        )}
      </Card>
      {rivals.length > 0 && (
        <Card title="In our division">
          {rivals.map((t, i) => (
            <p key={i} className="small" style={{ margin: '4px 0' }}>
              <MoveText move={t} index={moves} />
            </p>
          ))}
        </Card>
      )}
      <DeadlineDayTrades league={league} season={s.season} />
    </>
  );
}

/** Deadline day's trades around the league, the newest first: the market's busiest round, with everyone in them a link. */
function DeadlineDayTrades({ league, season }: { league: League; season: number }) {
  const trades = deadlineDayTrades(league, season).reverse();
  const moves = moveIndex(league);
  return (
    <Card title="Deadline day trades">
      {trades.length === 0 ? (
        <p className="muted small" style={{ margin: 0 }}>
          No trades yet.
        </p>
      ) : (
        trades.map((t, i) => (
          <p
            key={i}
            className={`small${t.teamIds.includes(league.userTeamId) ? ' is-user-text' : ''}`}
            style={{ margin: '4px 0' }}
          >
            <MoveText move={t} index={moves} />
          </p>
        ))
      )}
    </Card>
  );
}

function RaceCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'race' }> }) {
  const user = league.userTeamId;
  const team = league.teams[user];
  const records = computeRecords(league, s.season);
  const div = divisionStandings(league, records).find((d) => d.index === team.division)!;
  const lead = div.teams[0];
  const left = league.games
    .filter((g) => g.season === s.season && !g.playoffRound && !g.result && (g.homeId === user || g.awayId === user))
    .sort((a, b) => a.week - b.week);
  return (
    <>
      <Card title={div.division.name}>
        <table className="mail-table">
          <thead>
            <tr>
              <th>Team</th>
              <th className="num">W-L</th>
              <th className="num">Back</th>
            </tr>
          </thead>
          <tbody>
            {div.teams.map((r) => {
              const back = (lead.w - r.w + (r.l - lead.l)) / 2;
              return (
                <tr key={r.teamId} className={r.teamId === user ? 'is-user' : undefined}>
                  <td>
                    <TeamLink team={league.teams[r.teamId]} chip />
                  </td>
                  <td className="num">{recordText(r)}</td>
                  <td className="num">{back > 0 ? back : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Card title="Still to play">
        <p className="small" style={{ margin: 0 }}>
          {left.length
            ? left
                .map(
                  (g) =>
                    `${weekLabel(g.week)} ${g.homeId === user ? 'vs' : 'at'} ${league.teams[g.homeId === user ? g.awayId : g.homeId].abbrev}`,
                )
                .join(' · ')
            : 'The regular season is over.'}
        </p>
      </Card>
      {s.level === 'out' && (
        <div className="row">
          <MoreLink to={{ view: 'office', tab: 'draft' }}>Draft order</MoreLink>
          <MoreLink to={{ view: 'cap', teamId: user }}>Contracts for next year</MoreLink>
        </div>
      )}
    </>
  );
}

// ───────── the front office ─────────

/** A budget as a tile: what the owner gives, and how much of it is spoken for. */
function BudgetTile({ label, budget, used, note }: { label: string; budget: number; used?: number; note?: string }) {
  return (
    <span className="mail-tile">
      <b>{money(budget)}</b>
      <span className="eyebrow">{label}</span>
      <span className="muted small">{note ?? `${money(used ?? 0)} committed`}</span>
    </span>
  );
}

/** The year's budgets, as they stand now. The letter itself says how far past them the owner will go. */
/** The head coach's rundown: the players each side runs through, and the young ones with room to grow, as filed. */
function RundownCards({ league, r }: { league: League; r: NonNullable<InboxMessage['rundown']> }) {
  const team = league.teams[league.userTeamId];
  const list = (ids: number[]) =>
    ids
      .filter((id) => league.players[id])
      .map((id) => {
        const p = league.players[id];
        return (
          <p key={id} className="small" style={{ margin: '6px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlayerAvatar player={p} team={team} /> <PlayerLink league={league} player={p} pos={false} />{' '}
            <span className="muted">
              {p.position} · {p.age}
            </span>
          </p>
        );
      });
  return (
    <>
      <div className="mail-tiles">
        <Card title={`Offense · ${ordinal(r.offenseRank)}`}>{list(r.offense)}</Card>
        <Card title={`Defense · ${ordinal(r.defenseRank)}`}>{list(r.defense)}</Card>
      </div>
      {r.prospects.length > 0 && <Card title="Prospects to watch">{list(r.prospects)}</Card>}
    </>
  );
}

function OwnerCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'owner' }> }) {
  if (s.season !== league.season) return null;
  const user = league.userTeamId;
  return (
    <Card title={`${s.season} budgets`}>
      <div className="mail-tiles">
        <BudgetTile label="Coaching" budget={coachBudget(league, user)} used={coachPayroll(league, user)} />
        <BudgetTile label="Scouting staff" budget={staffBudget(league, user)} used={staffPayroll(league, user)} />
        <BudgetTile label="Medical staff" budget={medicalBudget(league, user)} used={medicalPayroll(league, user)} />
        <BudgetTile
          label="Salary cap"
          budget={league.caps[s.season]}
          note={`${money(Math.round(capSheet(league, user).space))} space`}
        />
      </div>
    </Card>
  );
}

const OUTLOOK: Record<ResignOutlook, { label: string; tone: string; tip: string }> = {
  stays: {
    label: 'Re-signs',
    tone: 'tag-good',
    tip: reSigns(null, 'them'),
  },
  budget: {
    label: 'Leaves: budget',
    tone: 'tag-warn',
    tip: 'Leaves when free agency opens: the budget can’t cover the ask.',
  },
  chair: {
    label: 'Leaves: chair taken',
    tone: 'tag-warn',
    tip: 'Leaves when free agency opens: someone else now holds the chair.',
  },
};

interface PersonRow {
  key: string;
  kind: StaffKind;
  id: number;
  /** The record itself, for the picture. */
  person: Coach | Staff | Medic;
  name: string;
  title: string;
  age: number;
  ratings: [string, number][];
  /** This year's pay, then what he asks for two more. */
  salary: number;
  ask: number;
  outlook?: ResignOutlook;
  /** After the window: where he went. */
  outcome?: string;
  extend?: { problem: string | null; go: () => void };
  /** The front office's one-line call on him (`staffCall`), while his deal is up. */
  call?: string;
  /** Let him go; `confirm` asks first (the head coach); `problem` is why he can't be, as his screen says. */
  letGo?: { go: () => void; confirm?: string; problem?: string | null };
}

/** One of our people: who he is, his public ratings, the money, and what happens to him. */
export function Person({ row, confirming = false }: { row: PersonRow; confirming?: boolean }) {
  const nav = useNav();
  const [asking, setAsking] = useState(confirming);
  const o = row.outlook && OUTLOOK[row.outlook];
  return (
    <div className="mail-person mail-person-line">
      <span className="staff-who">
        <StaffAvatar person={row.person} />
        <span style={{ minWidth: 0 }}>
          <button className="linklike" style={{ fontWeight: 700 }} onClick={() => nav.openStaff(row.kind, row.id)}>
            {row.name}
          </button>
          <span className="muted small" style={{ display: 'block' }}>
            {row.title} · age {row.age}
          </span>
          {row.call && (
            <span className="small" style={{ display: 'block' }}>
              {row.call}
            </span>
          )}
        </span>
      </span>
      <span className="small mail-ratings">
        {row.ratings.map(([label, v]) => (
          <span key={label}>
            {label} <b className={`num ${band(v)}`}>{v}</b>
          </span>
        ))}
      </span>
      <span className="small mail-money">
        <b className="num">{money(row.ask)}</b>/yr
        <span className="muted" style={{ display: 'block' }}>
          now {money(row.salary)}
        </span>
      </span>
      <span className="mail-person-act">
        {o ? (
          <span className={`tag-pill ${o.tone}`} title={o.tip}>
            {o.label}
          </span>
        ) : (
          row.outcome && <span className="tag-pill">{row.outcome}</span>
        )}
        {row.extend && (
          <button
            className="btn btn-sm"
            disabled={!!row.extend.problem}
            title={row.extend.problem ?? undefined}
            onClick={row.extend.go}
          >
            Extend 2 yr
          </button>
        )}
        {row.letGo && (
          <button
            className="btn btn-sm"
            disabled={!!row.letGo.problem}
            title={row.letGo.problem ?? undefined}
            onClick={() => (row.letGo!.confirm ? setAsking(true) : row.letGo!.go())}
          >
            Let go
          </button>
        )}
      </span>
      {asking && row.letGo?.confirm && (
        <Dialog
          title={`Let ${row.name} go?`}
          onClose={() => setAsking(false)}
          footer={
            <>
              <button className="btn" onClick={() => setAsking(false)} data-autofocus>
                Keep him
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setAsking(false);
                  row.letGo!.go();
                }}
              >
                Let him go
              </button>
            </>
          }
        >
          <p style={{ margin: 0 }}>{row.letGo.confirm}</p>
        </Dialog>
      )}
    </div>
  );
}

/** Where a staff member stands once his deal is no longer up: kept, gone to another team, or gone. */
function outcomeOf(
  league: League,
  who: { teamId: number | null; contract: { through: number } | null } | undefined,
  season: number,
): string {
  if (!who) return 'Retired';
  if (who.teamId === league.userTeamId && who.contract && who.contract.through >= season)
    return `Signed thru ${who.contract.through}`;
  return who.teamId !== null ? `Joined ${league.teams[who.teamId].abbrev}` : 'Left';
}

const COACH_OVER = 'Goes past your coaching budget: ask the owner on the Coaches screen.';

/** Every expiring deal on our staffs, by department, each with his ask and what happens to him if you do nothing. */
function StaffDealsCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'staffDeals' }>;
  live: boolean;
}) {
  const nav = useNav();
  const user = league.userTeamId;
  const now = s.season === league.season;
  const coachOutlook = coachResignForecast(league, user);
  const staffOutlook = resignForecast(league, user);
  const medicOutlook = medicResignForecast(league, user);
  const rows: PersonRow[] = s.people.flatMap((r): PersonRow[] => {
    if (r.kind === 'coach') {
      const c = league.coaches[r.id] ?? league.retiredCoaches[r.id];
      if (!c) return [];
      const up = now && live && c.teamId === user && isCoachExpiring(league, c);
      const problem = up
        ? (coachMoveProblem(league, user, c, 'extend', 2, false) ??
          (moveOverspend(league, user, c, 2, 'extend') > 0 ? COACH_OVER : null))
        : null;
      return [
        {
          key: `c${c.id}`,
          kind: 'coach',
          id: c.id,
          person: c,
          name: coachName(c),
          title: coachTitle(c),
          age: c.age,
          ratings: [
            ['Youth', c.youth],
            ['Vets', c.veterans],
          ],
          salary: c.contract?.salary ?? 0,
          ask: coachAskTo(league, c, 2, league.userTeamId),
          outlook: up ? coachOutlook.get(c.id) : undefined,
          outcome: up ? undefined : outcomeOf(league, league.coaches[c.id], s.season),
          extend: up ? { problem, go: () => store.mutate((l) => extendCoach(l, l.userTeamId, c.id, 2)) } : undefined,
          call: up
            ? staffCall(
                league,
                { kind: 'coach', id: c.id },
                { ask: coachAskTo(league, c, 2, league.userTeamId), overBudget: !!problem },
              )
            : undefined,
          letGo: up
            ? {
                go: () => store.mutate((l) => releaseCoach(l, l.userTeamId, c.id)),
                problem: coachMoveProblem(league, user, c, 'release'),
                confirm:
                  c.role === 'headCoach'
                    ? "You'll need a new head coach before camp, and his staff may follow him out."
                    : undefined,
              }
            : undefined,
        },
      ];
    }
    if (r.kind === 'scout') {
      const x = league.staff[r.id];
      if (!x) return [];
      const up = now && live && x.teamId === user && isExpiring(league, x);
      return [
        {
          key: `s${x.id}`,
          kind: 'scout',
          id: x.id,
          person: x,
          name: staffName(x),
          title: ROLE_LABEL[x.role],
          age: x.age,
          ratings: [
            ['Eval', x.evaluation],
            ['Proj', x.projection],
          ],
          salary: x.contract?.salary ?? 0,
          ask: staffAsk(league, x, 2),
          outlook: up ? staffOutlook.get(x.id) : undefined,
          outcome: up ? undefined : outcomeOf(league, x, s.season),
          extend: up
            ? {
                problem: staffMoveProblem(league, user, x, 'extend', 2),
                go: () => store.mutate((l) => extendStaff(l, l.userTeamId, x.id, 2)),
              }
            : undefined,
          call: up
            ? staffCall(
                league,
                { kind: 'scout', id: x.id },
                { ask: staffAsk(league, x, 2), overBudget: !!staffMoveProblem(league, user, x, 'extend', 2) },
              )
            : undefined,
          letGo: up
            ? {
                go: () => store.mutate((l) => releaseStaff(l, l.userTeamId, x.id)),
                problem: staffMoveProblem(league, user, x, 'release'),
              }
            : undefined,
        },
      ];
    }
    const m = league.medics[r.id];
    if (!m) return [];
    const up = now && live && m.teamId === user && isMedicExpiring(league, m);
    return [
      {
        key: `m${m.id}`,
        kind: 'medic',
        id: m.id,
        person: m,
        name: medicName(m),
        title: MEDIC_ROLE_LABEL[m.role],
        age: m.age,
        ratings: [
          ['Physio', m.physio],
          ['Science', m.science],
        ],
        salary: m.contract?.salary ?? 0,
        ask: medicAsk(league, m, 2),
        outlook: up ? medicOutlook.get(m.id) : undefined,
        outcome: up ? undefined : outcomeOf(league, m, s.season),
        extend: up
          ? {
              problem: medicMoveProblem(league, user, m, 'extend', 2),
              go: () => store.mutate((l) => extendMedic(l, l.userTeamId, m.id, 2)),
            }
          : undefined,
        call: up
          ? staffCall(
              league,
              { kind: 'medic', id: m.id },
              { ask: medicAsk(league, m, 2), overBudget: !!medicMoveProblem(league, user, m, 'extend', 2) },
            )
          : undefined,
        letGo: up
          ? {
              go: () => store.mutate((l) => releaseMedic(l, l.userTeamId, m.id)),
              problem: medicMoveProblem(league, user, m, 'release'),
            }
          : undefined,
      },
    ];
  });
  const groups: [StaffKind, string, 'coaches' | 'staff' | 'medical', string][] = [
    ['coach', 'Coaches', 'coaches', 'Coaches'],
    ['scout', 'Scouts', 'staff', 'Scouting staff'],
    ['medic', 'Medical staff', 'medical', 'Medical'],
  ];
  return (
    <>
      {groups.map(([kind, title, tab, link]) => {
        const mine = rows.filter((r) => r.kind === kind);
        if (!mine.length) return null;
        return (
          <Card key={kind} title={title}>
            {mine.map((r) => (
              <Person key={r.key} row={r} />
            ))}
            <div className="mail-more">
              <span className="muted">{live ? 'Asks are for 2 years.' : 'The re-sign window has closed.'}</span>
              <button className="linklike" onClick={() => nav.go({ view: 'office', tab })}>
                {link}
              </button>
            </div>
          </Card>
        );
      })}
    </>
  );
}

/** "Fits" / "Fair fit" / "Not a fit": how a coordinator matches what our head coach wants. */
function FitPill({ fit }: { fit: number | null }) {
  if (fit === null) return null;
  return fit >= 0.7 ? (
    <span className="tag-pill tag-good">Fits</span>
  ) : fit <= 0.35 ? (
    <span className="tag-pill tag-warn">Not a fit</span>
  ) : (
    <span className="tag-pill">Fair fit</span>
  );
}

/** A coach we could put in the open chair: the man as he'd be in it, his ratings, scheme and fit, the ask and the button. */
function Option({
  league,
  c,
  as,
  action,
  problem,
  go,
}: {
  league: League;
  c: Coach;
  as: Coach;
  action: string;
  problem: string | null;
  go: () => void;
}) {
  const nav = useNav();
  const hc = chairHolder(teamCoaches(league, league.userTeamId), { role: 'headCoach' });
  const scheme = coachSchemeLabel(as);
  return (
    <div className="mail-person">
      <span className="staff-who">
        <StaffAvatar person={c} />
        <span style={{ minWidth: 0 }}>
          <button className="linklike" style={{ fontWeight: 700 }} onClick={() => nav.openStaff('coach', c.id)}>
            {coachName(c)}
          </button>
          <span className="muted small" style={{ display: 'block' }}>
            {c.teamId === league.userTeamId ? `Our ${coachTitle(c).toLowerCase()}` : (c.lastJob ?? 'On the market')} ·
            age {c.age}
          </span>
        </span>
      </span>
      <span className="small mail-ratings">
        <span>
          Youth <b className={`num ${band(c.youth)}`}>{c.youth}</b>
        </span>
        <span>
          Vets <b className={`num ${band(c.veterans)}`}>{c.veterans}</b>
        </span>
      </span>
      <span className="small mail-money">
        <b className="num">{money(coachAsk(league, as, 2))}</b>/yr
        <span className="muted" style={{ display: 'block' }}>
          2 years
        </span>
      </span>
      <span className="mail-person-act">
        {scheme && <span className="tag-pill scheme-pill">{scheme}</span>}
        <FitPill fit={visionFit(league, hc, as)} />
        <button className="btn btn-sm" disabled={!!problem} title={problem ?? undefined} onClick={go}>
          {action}
        </button>
      </span>
    </div>
  );
}

/**
 * Whether the message's card holds its own primary answer (an agent's open warning: Improve your offer), so the
 * letter's own links under it are all secondary and the letter keeps one yellow button.
 */
export function cardLeads(league: League, message: InboxMessage): boolean {
  const s = mailSubject(message);
  return s?.kind === 'faRace' && s.day !== null && needsYou(league, message) && raceView(league, s.playerId) !== null;
}

/** His agent's warning: the player, his race as he sees it, and your two answers. */
function FaRaceCards({
  league,
  playerId,
  onNegotiate,
}: {
  league: League;
  playerId: number;
  onNegotiate?: (playerId: number) => void;
}) {
  const [talking, setTalking] = useState(false);
  const p = league.players[playerId];
  const view = p && raceView(league, playerId);
  if (!view) return null;
  return (
    <Card>
      <Who league={league} p={p} sub={`${p.position} · age ${p.age}`} side={<RacePlace view={view} />} />
      <RacePanel league={league} player={p} view={view} />
      <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          className="btn btn-sm btn-primary"
          onClick={() => (onNegotiate ? onNegotiate(playerId) : setTalking(true))}
        >
          Improve your offer
        </button>
        <button className="btn btn-sm" onClick={() => store.mutate((l) => letGo(l, playerId))}>
          Let him go
        </button>
      </div>
      {talking && <TalksDialog league={league} player={p} onClose={() => setTalking(false)} />}
    </Card>
  );
}

/**
 * The owner's question about your interim head coach: his two answers while it waits, then how it ended, read from
 * the league as it is (he holds the job, or he does not).
 */
function InterimCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'interim' }>;
  live: boolean;
}) {
  const nav = useNav();
  const c = league.coaches[s.coachId];
  if (!c) return null;
  const ours = c.teamId === league.userTeamId && c.role === 'headCoach' && !c.interim;
  const who = (
    <span className="staff-who">
      <StaffAvatar person={c} />
      <span style={{ minWidth: 0 }}>
        <button className="linklike" style={{ fontWeight: 700 }} onClick={() => nav.openStaff('coach', c.id)}>
          {coachName(c)}
        </button>
        <span className="muted small" style={{ display: 'block' }}>
          {live ? 'Interim head coach' : ours ? 'Head coach' : 'Was interim head coach'} · age {c.age}
        </span>
      </span>
    </span>
  );
  if (!live)
    return (
      <Card>
        <div className="mail-person">
          {who}
          <span className={`tag-pill ${ours ? 'tag-good' : ''}`}>{ours ? 'He has the job' : 'Appointment ended'}</span>
        </div>
      </Card>
    );
  return (
    <Card>
      <div className="mail-person">{who}</div>
      <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-sm btn-primary" onClick={() => store.mutate((l) => decideInterim(l, true))}>
          Give him the job
        </button>
        <button className="btn btn-sm" onClick={() => store.mutate((l) => decideInterim(l, false))}>
          End his appointment
        </button>
      </div>
    </Card>
  );
}

function PoachedCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'poached' }>;
  live: boolean;
}) {
  const nav = useNav();
  const user = league.userTeamId;
  const title = coachTitle(s.chair).toLowerCase();
  if (!live) {
    const holder = s.season === league.season ? chairHolder(teamCoaches(league, user), s.chair) : null;
    return (
      <p className="muted small" style={{ margin: 0 }}>
        {holder ? (
          <>
            Filled:{' '}
            <button className="linklike" onClick={() => nav.openStaff('coach', holder.id)}>
              {coachName(holder)}
            </button>{' '}
            is our {title} now.
          </>
        ) : (
          movesClosed('Coaching')
        )}
      </p>
    );
  }
  const inside = promotionCandidates(league, s.chair);
  // The best the budget covers first; past it, the owner has his say on the Coaches screen.
  const market = coachMarket(league)
    .filter((c) => sameChair(chairOf(c), s.chair))
    .map((c) => ({ c, over: moveOverspend(league, user, c, 2, 'hire') > 0 }))
    .sort((a, b) => Number(a.over) - Number(b.over) || coachValue(b.c) - coachValue(a.c));
  return (
    <>
      {inside.length > 0 && (
        <Card title="Promote from within">
          {inside.map((c) => {
            const problem =
              promotionProblem(league, user, c, 2, false) ??
              (moveOverspend(league, user, c, 2, 'promote') > 0 ? COACH_OVER : null);
            return (
              <Option
                key={c.id}
                league={league}
                c={c}
                as={asPromoted(league, c, s.chair)}
                action="Promote"
                problem={problem}
                go={() => store.mutate((l) => promoteCoach(l, l.userTeamId, c.id, 2))}
              />
            );
          })}
        </Card>
      )}
      {market.length > 0 && (
        <Card title={`On the market: ${title}s`}>
          {market.slice(0, SHOW).map(({ c, over }) => (
            <Option
              key={c.id}
              league={league}
              c={c}
              as={c}
              action="Hire"
              problem={coachMoveProblem(league, user, c, 'hire', 2, false) ?? (over ? COACH_OVER : null)}
              go={() => store.mutate((l) => hireCoach(l, l.userTeamId, c.id, 2))}
            />
          ))}
          <div className="mail-more">
            <span className="muted">The best your budget covers come first.</span>
            <MoreLink to={{ view: 'office', tab: 'coaches' }}>See all {market.length} on the Coaches screen</MoreLink>
          </div>
        </Card>
      )}
    </>
  );
}

/** Every new head coach: where he was last season, and the man he replaced with that team's record. */
function CarouselCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'carousel' }> }) {
  const nav = useNav();
  const [all, setAll] = useState(false);
  const changes = headCoachChanges(league, s.season);
  if (!changes.length) return null;
  const division = league.teams[league.userTeamId].division;
  const shown = all ? changes : changes.slice(0, 5);
  const from = (x: HeadCoachChange) => {
    if (!x.from) {
      // Never on a staff at a season's end: a former player's first job, a market man's last one, or someone new.
      const played = x.coach.playerId !== undefined ? league.players[x.coach.playerId] : undefined;
      return played ? `Former ${played.position}, first coaching job` : (x.coach.lastJob ?? 'New to the league');
    }
    const away = x.from.season < s.season - 1 ? ` in ${x.from.season}` : '';
    if (x.from.teamId === x.teamId && !away) return `Promoted from ${x.from.title.toLowerCase()}`;
    return `${x.from.title}, ${league.teams[x.from.teamId].abbrev}${away}${x.from.record ? ` (${recordText(x.from.record)})` : ''}`;
  };
  return (
    <Card>
      <div className="table-scroll">
        <table className="mail-table">
          <thead>
            <tr>
              <th>Team</th>
              <th>New head coach</th>
              <th>Out</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((x) => (
              <tr key={x.teamId} className={x.teamId === league.userTeamId ? 'is-user' : undefined}>
                <td>
                  <TeamLink team={league.teams[x.teamId]} chip />
                  {league.teams[x.teamId].division === division && x.teamId !== league.userTeamId && (
                    <span className="muted small" style={{ display: 'block' }}>
                      Your division
                    </span>
                  )}
                </td>
                <td>
                  <span className="staff-who">
                    <StaffAvatar person={x.coach} />
                    <span style={{ minWidth: 0 }}>
                      <button className="linklike" onClick={() => nav.openStaff('coach', x.coach.id)}>
                        {coachName(x.coach)}
                      </button>
                      <span className="muted small" style={{ display: 'block' }}>
                        {from(x)}
                      </span>
                    </span>
                  </span>
                </td>
                <td>
                  {x.replaced ? (
                    <span className="staff-who">
                      <StaffAvatar person={x.replaced} />
                      <span style={{ minWidth: 0 }}>
                        <button className="linklike" onClick={() => nav.openStaff('coach', x.replaced!.id)}>
                          {coachName(x.replaced)}
                        </button>
                        {x.record && (
                          <span className="muted small" style={{ display: 'block' }}>
                            {recordText(x.record)}
                          </span>
                        )}
                      </span>
                    </span>
                  ) : (
                    <span className="muted">–</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {changes.length > 5 && (
        <div className="mail-more">
          <span className="muted">{changes.length} new head coaches</span>
          <button className="linklike" onClick={() => setAll(!all)}>
            {all ? 'Show fewer' : `See all ${changes.length}`}
          </button>
        </div>
      )}
    </Card>
  );
}

const dealText = (d: Signing) => `${d.years} yr, ${money(d.total)}`;

/** A list that shows a few rows, with the rest a click away. */
function Expandable<T>({
  items,
  limit,
  render,
  label,
}: {
  items: T[];
  limit: number;
  render: (x: T) => ReactNode;
  label: string;
}) {
  const [all, setAll] = useState(false);
  return (
    <>
      {(all ? items : items.slice(0, limit)).map(render)}
      {items.length > limit && (
        <div className="mail-more">
          <span className="muted">
            {items.length} {label}
          </span>
          <button className="linklike" onClick={() => setAll(!all)}>
            {all ? 'Show fewer' : `See all ${items.length}`}
          </button>
        </div>
      )}
    </>
  );
}

/** Free agency in short: who came, who left and for how much, the league's biggest deals, and the cap the draft fits in. */
function FaWrapCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'faWrap' }> }) {
  const fa = freeAgencyMoves(league, s.season);
  const user = league.userTeamId;
  const name = (p: Player) => (
    <span>
      <span className="pos">{p.position}</span> <PlayerLink league={league} player={p} />
    </span>
  );
  const space = Math.round(capSheet(league, user).space);
  const rookies = s.season === league.season ? Math.round(rookieCost(league, user)) : 0;
  return (
    <>
      <div className="mail-split">
        <Card title="Signed">
          {fa.signed.length ? (
            <Expandable
              items={fa.signed}
              limit={5}
              label="signings"
              render={(d) => (
                <div className="mail-deal" key={d.player.id}>
                  {name(d.player)}
                  <span className="num small">{dealText(d)}</span>
                </div>
              )}
            />
          ) : (
            <p className="muted small" style={{ margin: 0 }}>
              No free-agent signings.
            </p>
          )}
          {fa.resigned > 0 && (
            <p className="muted small" style={{ margin: '8px 0 0' }}>
              Plus {fa.resigned} of our own re-signed before free agency opened.
            </p>
          )}
        </Card>
        <Card title="Walked">
          {fa.walked.length || fa.unsigned.length ? (
            <>
              <Expandable
                items={fa.walked}
                limit={5}
                label="signed elsewhere"
                render={(d) => (
                  <div className="mail-deal" key={d.player.id}>
                    {name(d.player)}
                    <span className="small">
                      <TeamChip team={league.teams[d.teamId]} /> <span className="num">{dealText(d)}</span>
                    </span>
                  </div>
                )}
              />
              {fa.unsigned.length > 0 && (
                <p className="muted small" style={{ margin: '8px 0 0' }}>
                  Still unsigned: <PlayerList league={league} players={fa.unsigned.slice(0, 5)} />
                  {fa.unsigned.length > 5 ? ` and ${fa.unsigned.length - 5} more` : ''}.
                </p>
              )}
            </>
          ) : (
            <p className="muted small" style={{ margin: 0 }}>
              Nobody left.
            </p>
          )}
        </Card>
      </div>
      {fa.biggest.length > 0 && (
        <Card title="Biggest deals in the league">
          {fa.biggest.map((d) => (
            <div className="mail-deal" key={d.player.id}>
              <span className="team-inline">
                <TeamChip team={league.teams[d.teamId]} /> {name(d.player)}
              </span>
              <span className="num small">{dealText(d)}</span>
            </div>
          ))}
        </Card>
      )}
      {s.season === league.season && (
        <Card title="The cap">
          <div className="mail-tiles">
            <span className="mail-tile">
              <b>{money(space)}</b>
              <span className="eyebrow">Cap space</span>
            </span>
            {rookies > 0 && (
              <>
                <span className="mail-tile">
                  <b>{money(rookies)}</b>
                  <span className="eyebrow">Rookies, about</span>
                </span>
                <span className="mail-tile">
                  <b className={space - rookies < 0 ? 'tone-bad' : undefined}>{money(space - rookies)}</b>
                  <span className="eyebrow">After rookies</span>
                </span>
              </>
            )}
          </div>
        </Card>
      )}
    </>
  );
}

// ───────── position moves ─────────

/**
 * The coaches' suggestion: the case for the move in words, and, while it still asks, Start or Not now. Once
 * answered it says what came of it: a plan under way, turned down, or camp over.
 */
function PositionOfferCards({
  league,
  s,
  live,
}: {
  league: League;
  s: Extract<MailSubject, { kind: 'positionOffer' }>;
  live: boolean;
}) {
  const p = league.players[s.playerId];
  if (!p || p.teamId !== league.userTeamId) return null;
  const learning = activeLearning(p);
  if (!live) {
    const passed = league.teams[league.userTeamId].training?.passed?.[p.id] === s.season;
    const f = learning ? familiarity(p) : null;
    const now = p.moves?.some((m) => m.season >= s.season && m.to === s.to)
      ? `Moved to ${s.to}`
      : learning?.to === s.to
        ? learnLine(p.position, s.to, f)
        : passed
          ? 'You turned it down'
          : 'Not started';
    return (
      <Card>
        <Who
          league={league}
          p={p}
          sub={`${p.position} · age ${p.age}`}
          side={<span className={`tag-pill ${learning?.to === s.to ? familiarityTone(f) : ''}`}>{now}</span>}
        />
      </Card>
    );
  }
  const read = conversionRead(league, p, s.to);
  const reason = reasonText(read);
  return (
    <Card>
      <Who
        league={league}
        p={p}
        sub={`${p.position} → ${s.to} · age ${p.age}`}
        side={<span className={`tag-pill ${verdictTone(read.verdict)}`}>{verdictText(read.verdict)}</span>}
      />
      <div className="mail-split" style={{ marginTop: 10 }}>
        <span>
          <span className="eyebrow">Why</span>
          <span style={{ display: 'block', fontSize: 'var(--step-0)' }}>
            {reason || 'No reason the coaches act on'}
          </span>
        </span>
        <span>
          <span className="eyebrow">At {s.to}</span>
          <span style={{ display: 'block', fontSize: 'var(--step-0)' }}>
            {roleText(read)} · {readyText(read.camps, league.phase)}
          </span>
          <span className="muted small" style={{ display: 'block' }}>
            {leftText(read.left, p.position)}
          </span>
        </span>
      </div>
      <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          className="btn btn-sm btn-primary"
          disabled={!!read.problem}
          title={read.problem ?? undefined}
          onClick={() => store.mutate((l) => startMove(l, p.id, s.to, read.reason ?? undefined))}
        >
          Start teaching him {s.to}
        </button>
        <button className="btn btn-sm" onClick={() => store.mutate((l) => passMove(l, p.id))}>
          Not now
        </button>
      </div>
    </Card>
  );
}

/** A finished move: where he plays now and where he stands on that depth chart. */
function PositionMovedCards({ league, s }: { league: League; s: Extract<MailSubject, { kind: 'positionMoved' }> }) {
  const p = league.players[s.playerId];
  const move = p?.moves?.find((m) => m.season === s.season);
  if (!p || !move) return null;
  const spot = p.teamId === null ? -1 : league.teams[p.teamId].depthChart[move.to].indexOf(p.id);
  return (
    <Card>
      <Who
        league={league}
        p={p}
        sub={`${move.from} → ${move.to} · age ${p.age}`}
        side={
          <span className="tag-pill">
            {p.position !== move.to
              ? `Now ${p.position}`
              : spot >= 0
                ? `${ordinal(spot + 1)} on the ${move.to} chart`
                : move.to}
          </span>
        }
      />
    </Card>
  );
}

/**
 * A letter's tables, as filed (the locker room report, the waiver letter, the staff's notes, position changes): one
 * card per section, its line above, a row per player with his name linked and the writer's note beneath. Columns sort.
 */
export function MailSections({
  league,
  sections,
  onNegotiate,
  letterId,
  signed,
}: {
  league: League;
  sections: MailSection[];
  /** The letter these tables belong to: only the newest letter's losing row has buttons. */
  letterId?: string;
  /** Open contract talks with a player (the contracts letter's Negotiate). */
  onNegotiate?: (playerId: number) => void;
  /** Who signs a letter written as one (the head coach's first name). */
  signed?: string;
}) {
  // Once a letter: only the newest letter's losing row has buttons.
  const older = letterId !== undefined && newestLosingLetter(league) !== letterId;
  return (
    <>
      {sections.map((sec, i) => (
        <SectionCard key={i} league={league} section={sec} onNegotiate={onNegotiate} older={older} />
      ))}
      {signed && sections.some((sec) => sec.layout === 'letter') && <p className="coach-letter-sign">{signed}</p>}
    </>
  );
}

function SectionCard({
  league,
  section,
  onNegotiate,
  older,
}: {
  league: League;
  section: MailSection;
  onNegotiate?: (playerId: number) => void;
  older?: boolean;
}) {
  const [sort, onSort] = useSort<string>({ key: 'none', desc: false });
  if (section.layout === 'people')
    return <PeopleSection league={league} section={section} onNegotiate={onNegotiate} older={older} />;
  if (section.layout === 'letter')
    return <LetterSection league={league} section={section} onNegotiate={onNegotiate} older={older} />;
  if (section.layout === 'report') return <ReportSection league={league} section={section} />;
  const cols = section.columns ?? [];
  const rows =
    sort.key === 'none'
      ? section.rows
      : sortRows(section.rows, sort, (r, k) => {
          const cell = r.cells[Number(k)] ?? '';
          const n = Number(cell.replace(/[^0-9.-]/g, ''));
          return cell !== '' && /^[\d$.,\s%-]+[MK]?$/.test(cell) && Number.isFinite(n) ? n : cell;
        });
  // Rows the writer annotates (a note, a claim) read as a list: the facts on one line, his words in full beneath.
  if (section.rows.some((r) => r.note || r.claim || r.futures))
    return (
      <Card title={section.title}>
        {section.lead && <p className="inbox-body">{section.lead}</p>}
        {/* Said once for the letter, not under every row: the buttons show it too. */}
        {section.rows.some((r) => r.claim && noRoomFor(league, r.claim.entryId)) && (
          <p className="small muted" style={{ margin: '0 0 6px' }}>
            {NO_ROOM}
          </p>
        )}
        <ul className="mail-rows">
          {section.rows.map((r, j) => {
            const p = r.playerId === undefined ? undefined : league.players[r.playerId];
            const facts = r.cells
              // A squad row's cells are all facts; elsewhere the last cell is the row's side label.
              .slice(1, r.futures ? undefined : -1)
              // Numbers carry their column's name ("Our read 9"); an age or a deal reads on its own, as do words.
              .map((c, k) =>
                cols[k + 1] && /^[\d$]/.test(c) && cols[k + 1] !== 'Age' && cols[k + 1] !== 'Deal'
                  ? `${cols[k + 1]} ${c}`
                  : c,
              )
              .join(' · ');
            return (
              <li key={j} className="mail-row">
                <div className="mail-row-head">
                  {p && <Face league={league} player={p} />}
                  <span>
                    {p ? <PlayerLink league={league} player={p} pos /> : r.cells[0]}
                    {facts && <span className="small muted"> {facts}</span>}
                  </span>
                </div>
                <div className="mail-row-side">
                  {r.contract ? (
                    <CallPill league={league} playerId={r.contract.playerId} filed={r.cells.at(-1)!} />
                  ) : (
                    r.cells.length > 1 && !r.futures && <span className="small">{r.cells.at(-1)}</span>
                  )}
                  {r.claim && <ClaimButton league={league} entryId={r.claim.entryId} />}
                  {r.futures && league.players[r.futures.playerId] && (
                    <FuturesCell league={league} player={league.players[r.futures.playerId]} />
                  )}
                </div>
                {r.note && <p className="mail-row-note">{r.note}</p>}
                {r.talk && (
                  <TalkCards league={league} s={r.talk} room={r.talkRoom?.unit} older={!!r.talkRoom && older} />
                )}
                {r.negotiate && onNegotiate && (
                  <NegotiateButton league={league} playerId={r.negotiate.playerId} onNegotiate={onNegotiate} />
                )}
                {r.contract && (
                  <ContractControls
                    league={league}
                    playerId={r.contract.playerId}
                    call={liveCall(league, r.contract.playerId, r.cells.at(-1)!)}
                    onNegotiate={onNegotiate}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    );
  return (
    <Card title={section.title}>
      {section.lead && <p className="inbox-body">{section.lead}</p>}
      <div className="table-scroll">
        <table className="mail-table">
          {cols.length > 0 && (
            <thead>
              <tr>
                {cols.map((c, k) =>
                  cols.length > 1 ? (
                    <SortTh key={k} label={c} k={String(k)} sort={sort} onSort={onSort} desc={false} />
                  ) : (
                    <th key={k}>{c}</th>
                  ),
                )}
                {section.rows.some((r) => r.claim) && <th aria-label="Claim" />}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((r, j) => {
              const p = r.playerId === undefined ? undefined : league.players[r.playerId];
              return (
                <tr key={j}>
                  {r.cells.map((c, k) => (
                    <td key={k}>
                      {k === 0 && p ? (
                        <span className="mail-face-cell">
                          <Face league={league} player={p} />
                          <PlayerLink league={league} player={p} pos />
                        </span>
                      ) : (
                        <Moved text={c} />
                      )}
                      {k === r.cells.length - 1 && r.note && <div className="small muted">{r.note}</div>}
                    </td>
                  ))}
                  {r.claim && (
                    <td>
                      <ClaimButton league={league} entryId={r.claim.entryId} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** A player's face, wherever a letter's row or line is about one player: a row's size, a tile in the faces strip. */
function Face({ league, player, size = 'row' }: { league: League; player: Player; size?: FaceSize }) {
  return (
    <span className="mail-face">
      <PlayerAvatar player={player} team={player.teamId !== null ? league.teams[player.teamId] : null} size={size} />
    </span>
  );
}

/** The players a line of a letter names, as faces: a trade's two sides read at a glance. */
function Faces({ league, text }: { league: League; text: string }) {
  const ids = [
    ...new Set(
      linkedSegments(league, text).flatMap((seg) =>
        typeof seg !== 'string' && seg.who.kind === 'player' && league.players[seg.who.id] ? [seg.who.id] : [],
      ),
    ),
  ];
  if (!ids.length) return null;
  return (
    <div className="mail-faces">
      {ids.map((id) => (
        <Face key={id} league={league} player={league.players[id]} size="tile" />
      ))}
    </div>
  );
}

/** A cell that carries a change ("12 ▲1", "9 ▼2"): the number, then the change in its colour. */
function Moved({ text }: { text: string }) {
  const m = /^(.*?)\s*([▲▼])(\d+)$/.exec(text);
  if (!m) return <>{text}</>;
  const up = m[2] === '▲';
  return (
    <>
      {m[1]}{' '}
      <span className={`small ${up ? 'tone-good' : 'tone-bad'}`}>
        <span aria-hidden="true">{m[2]}</span>
        {m[3]}
        <span className="visually-hidden">{up ? ' up' : ' down'} this season</span>
      </span>
    </>
  );
}

/**
 * The head coach's weekly letter: a row a person. His face and name on one line with muted facts, what the coach
 * remembers of him (muted), his words, then the row's own control: his answers, the request's choices or Negotiate.
 */
function PeopleSection({
  league,
  section,
  onNegotiate,
  older,
}: {
  league: League;
  section: MailSection;
  onNegotiate?: (playerId: number) => void;
  older?: boolean;
}) {
  return (
    <Card title={section.title}>
      {section.lead && <p className="inbox-body">{section.lead}</p>}
      <ul className="mail-rows">
        {section.rows.map((r, j) => {
          const p = r.playerId === undefined ? undefined : league.players[r.playerId];
          const coach = r.coachId === undefined ? undefined : league.coaches[r.coachId];
          // A room's row is the room, then his coach: "D-line" and "Dan Reed, defensive line coach".
          const byCoach = !!coach && r.cells.length > 1;
          const name = byCoach ? r.cells[1] : r.cells[0];
          const facts = (byCoach ? r.cells.slice(0, 1) : r.cells.slice(1)).filter(Boolean);
          return (
            <li key={j} className="coach-person">
              <div className="coach-person-head">
                {(p || coach) && (
                  <span className="coach-person-face">
                    {p ? (
                      <PlayerAvatar player={p} team={p.teamId !== null ? league.teams[p.teamId] : null} />
                    ) : (
                      <StaffAvatar person={coach!} />
                    )}
                  </span>
                )}
                <span className="coach-person-name">
                  {p ? <PlayerLink league={league} player={p} pos /> : <strong>{name}</strong>}
                  {facts.length > 0 && <span className="small muted"> {facts.join(' · ')}</span>}
                </span>
              </div>
              {r.before && <p className="coach-person-before">{r.before}</p>}
              {r.note && <p className="coach-person-note">{r.note}</p>}
              {r.talk && <TalkCards league={league} s={r.talk} room={r.talkRoom?.unit} older={!!r.talkRoom && older} />}
              {r.bench && <BenchCards league={league} s={r.bench} />}
              {r.restore && <RestoreCards league={league} playerId={r.restore.playerId} />}
              {r.meeting && (
                <MeetingChoices key={`${r.meeting.clock}:${r.meeting.scope}`} league={league} s={r.meeting} />
              )}
              {r.negotiate && onNegotiate && (
                <NegotiateButton league={league} playerId={r.negotiate.playerId} onNegotiate={onNegotiate} />
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * The head coach's weekly letter as a letter: each matter a paragraph that opens on the person (his face, his name),
 * in the coach's words and then his own, with his answers on one line under it. A matter with no one person (a
 * meeting's result, the lineup, a room) is a paragraph alone, and its sentence names what it is about: nothing is
 * labelled ("How it went", "This week"), since a row's kind is for the editor, not the reader. Players
 * still waiting on an answer are a short list under one sentence. No boxes: what needs you is marked by its answer line.
 */
/** A block's heading as the head coach would say it: the report is his read of his own team, not a form. */
const REPORT_TITLE: Record<string, string> = {
  'The room': 'How I read the rooms',
  Morale: 'The players',
  'Grew up': 'Who grew up',
  Friction: 'Who is not getting along',
  'Getting along': 'Who is getting along',
};

/** A read in the locker room report, as a pill: trouble reads as trouble at a glance. */
const REPORT_TONE: Record<string, string> = {
  Abysmal: 'tag-bad',
  'Very poor': 'tag-bad',
  Poor: 'tag-warn',
  Divided: 'tag-warn',
  Doubts: 'tag-warn',
  'Lost them': 'tag-bad',
  'Out of sync': 'tag-warn',
  'Promise broken': 'tag-bad',
  Good: 'tag-good',
  'Very good': 'tag-good',
  Superb: 'tag-good',
  Clicking: 'tag-good',
  'Believe in him': 'tag-good',
  'Promise kept': 'tag-good',
};

/**
 * A block of the locker room report: a short list with no table. A row is a room and its read, one player with his
 * face, or several players in one sentence with each name a link. The read sits on the right as a pill.
 */
function ReportSection({ league, section }: { league: League; section: MailSection }) {
  // The players' block names its players first: the line about the rest follows them.
  const after = section.title === 'Morale';
  const nav = useNav();
  return (
    <section className="report-block">
      <h4 className="report-title">{REPORT_TITLE[section.title] ?? section.title}</h4>
      {section.lead && !after && <p className="report-note">{section.lead}</p>}
      <ul className="report-rows">
        {section.rows.map((r, j) => {
          const p = r.playerId === undefined ? undefined : league.players[r.playerId];
          // A coach row (the director's letter on former people) may name one who has since retired.
          const coach =
            r.coachId === undefined ? undefined : (league.coaches[r.coachId] ?? league.retiredCoaches?.[r.coachId]);
          const group = !p && !!r.cast?.length;
          const side = r.cells.length > 1 ? r.cells.at(-1)! : '';
          const facts = r.cells.slice(1, -1).join(' · ');
          const about = (r.cast ?? []).map((id) => ({ kind: 'player' as const, id }));
          const pill = side && <span className={`tag-pill ${REPORT_TONE[side] ?? ''}`}>{side}</span>;
          // The director's draft letter and the pro alert: a Scout button and a Watch toggle on the player's row.
          const scout = r.scout ? league.players[r.scout.playerId] : undefined;
          const watch = r.watch ? league.players[r.watch.playerId] : undefined;
          return (
            <li key={j} className="report-row">
              {group ? (
                <div className="report-head report-group">
                  <p className="report-note">
                    <LinkedText league={league} text={r.note ?? ''} about={about} />
                  </p>
                  {pill}
                </div>
              ) : (
                <>
                  <div className="report-head">
                    <span className="report-who">
                      {p && <Face league={league} player={p} />}
                      {!p && coach && (
                        <span className="mail-face">
                          <StaffAvatar person={coach} />
                        </span>
                      )}
                      <span>
                        {p ? (
                          <PlayerLink league={league} player={p} pos />
                        ) : coach ? (
                          <button className="linklike" onClick={() => nav.openStaff('coach', coach.id)}>
                            {coachName(coach)}
                          </button>
                        ) : (
                          <strong>{r.cells[0]}</strong>
                        )}
                        {facts && <span className="small muted"> {facts}</span>}
                      </span>
                    </span>
                    {pill}
                  </div>
                  {r.note && <p className="report-note">{r.note}</p>}
                  {(scout || watch) && (
                    <div className="report-buttons">
                      {scout && <ScoutButton league={league} player={scout} />}
                      {watch && <WatchToggle league={league} player={watch} />}
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {section.lead && after && <p className="report-note report-after">{section.lead}</p>}
    </section>
  );
}

function LetterSection({
  league,
  section,
  onNegotiate,
  older,
}: {
  league: League;
  section: MailSection;
  onNegotiate?: (playerId: number) => void;
  older?: boolean;
}) {
  return (
    <section className="coach-letter">
      <h4 className="visually-hidden">{section.title}</h4>
      {section.lead && <p className="coach-letter-p">{section.lead}</p>}
      {section.rows.map((r, j) => {
        const p = r.playerId === undefined ? undefined : league.players[r.playerId];
        const coach = r.coachId === undefined ? undefined : league.coaches[r.coachId];
        const byCoach = !!coach && r.cells.length > 1;
        const name = byCoach ? r.cells[1] : r.cells[0];
        const face = (p || coach) && (
          <span className="coach-letter-face">
            {p ? (
              <PlayerAvatar player={p} team={p.teamId !== null ? league.teams[p.teamId] : null} />
            ) : (
              <StaffAvatar person={coach!} />
            )}
          </span>
        );
        const who = p ? <PlayerLink league={league} player={p} pos /> : <strong>{name}</strong>;
        const controls = (
          <>
            {r.talk && (
              <TalkCards
                league={league}
                s={r.talk}
                room={r.talkRoom?.unit}
                older={!!r.talkRoom && older}
                to={p?.lastName ?? name}
              />
            )}
            {r.bench && <BenchCards league={league} s={r.bench} />}
            {r.restore && <RestoreCards league={league} playerId={r.restore.playerId} />}
            {r.conduct && <ConductChoices league={league} s={r.conduct} />}
            {r.meeting && (
              <MeetingChoices key={`${r.meeting.clock}:${r.meeting.scope}`} league={league} s={r.meeting} />
            )}
            {r.negotiate && onNegotiate && (
              <NegotiateButton league={league} playerId={r.negotiate.playerId} onNegotiate={onNegotiate} />
            )}
          </>
        );
        // A man still waiting: who he is and his answers, on one line.
        if (r.compact)
          return (
            <div key={j} className="coach-letter-wait">
              {face}
              <span className="coach-letter-who">{who}</span>
              {controls}
            </div>
          );
        return (
          <div key={j} className="coach-letter-item">
            {(p || coach) && (
              <p className="coach-letter-p">
                {face}
                {who}
                {r.lead && <> {r.lead}</>}
              </p>
            )}
            {r.before && <p className="coach-letter-p coach-letter-before">{r.before}</p>}
            {r.note && <p className="coach-letter-p">{r.note}</p>}
            {controls}
          </div>
        );
      })}
    </section>
  );
}

const NO_ROOM = 'Our roster is full. Make room on the Waiver wire screen to claim.';

/** A claim on this wire entry is held up only by a full roster. */
function noRoomFor(league: League, entryId: number): boolean {
  if (!league.personnel?.waivers?.pending.some((e) => e.id === entryId)) return false;
  const { problem, claimed } = wireClaim(league, entryId);
  return !claimed && !!problem && /roster move/.test(problem);
}

/**
 * A wire row's claim, put in from the letter: the waiver screen's claim. When it can't go in the button reads off and
 * says why on hover or on a tap (a disabled button would swallow the tap).
 */
function ClaimButton({ league, entryId }: { league: League; entryId: number }) {
  const [why, setWhy] = useState(false);
  const pending = league.personnel?.waivers?.pending.some((e) => e.id === entryId);
  if (!pending) return <span className="muted small">Settled</span>;
  const { claim, problem, claimed } = wireClaim(league, entryId);
  if (claimed) return <span className="muted small">Claimed</span>;
  const reason = problem && /roster move/.test(problem) ? NO_ROOM : problem;
  if (reason)
    return (
      <span className="claim-off">
        <button
          className="btn btn-sm is-off"
          aria-disabled="true"
          aria-expanded={why}
          title={reason}
          onClick={() => setWhy((w) => !w)}
        >
          {reason === NO_ROOM ? 'No room' : 'Claim'}
        </button>
        {why && (
          <span className="claim-why small" role="status">
            {reason}
          </span>
        )}
      </span>
    );
  return (
    <button className="btn btn-sm btn-primary" onClick={() => store.mutate((l) => setWaiverClaim(l, claim))}>
      Claim
    </button>
  );
}

/**
 * A contracts-letter row's buttons, read from the league as it is: while the re-sign window is open and he has no
 * decision, sign at his ask, tag, let him walk or negotiate (the same calls the Re-sign screen makes); otherwise what
 * happened to him.
 */
/** The staff's call on a contracts-letter row, as a pill: as it stands now (a spent tag turns Tag into Keep). */
const CALL_TONE: Record<string, string> = { Keep: 'tag-good', Tag: 'tag-warn', 'Let walk': '' };
function CallPill({ league, playerId, filed }: { league: League; playerId: number; filed: string }) {
  const call = liveCall(league, playerId, filed);
  return <span className={`tag-pill ${CALL_TONE[call] ?? ''}`}>{call}</span>;
}

function ContractControls({
  league,
  playerId,
  call,
  onNegotiate,
}: {
  league: League;
  playerId: number;
  /** The staff's call as filed (Keep, Tag, Let walk): its button leads. */
  call: string;
  onNegotiate?: (playerId: number) => void;
}) {
  const p = league.players[playerId];
  if (!p) return null;
  const user = league.userTeamId;
  const decided = contractDecision(league, playerId);
  if (decided === 'signed' && p.contract)
    return <p className="mail-row-note small">Re-signed thru {lastSeason(p.contract)}</p>;
  if (decided === 'tagged') return <p className="mail-row-note small">Tagged for {league.season}</p>;
  if (decided === 'broken') return <p className="mail-row-note small">Talks broken off</p>;
  if (decided === 'testing') return <p className="mail-row-note small">Wants to see the market first</p>;
  if (league.phase !== 'resign') {
    if (p.teamId !== null && p.teamId !== user)
      return (
        <p className="mail-row-note small">
          Signed with the <TeamLink team={league.teams[p.teamId]} />
        </p>
      );
    return <p className="mail-row-note small">{p.retired ? 'Retired' : 'Walked in free agency'}</p>;
  }
  if (decided === 'walking')
    return (
      <div className="mail-row-actions">
        <span className="muted small">Letting him walk</span>
        <button className="btn btn-sm" onClick={() => store.mutate((l) => setLettingWalk(l, playerId, false))}>
          Keep talking
        </button>
      </div>
    );
  const ask = askOffer(demand(league, p, user));
  const signProblem = signAtAskProblem(league, p);
  const tagProblem = tagBlocker(league, p);
  return (
    <div className="mail-row-actions">
      <button
        className={`btn btn-sm${call === 'Keep' ? ' btn-primary' : ''}`}
        disabled={!!signProblem}
        title={signProblem ?? undefined}
        onClick={() =>
          store.mutate((l) => {
            // Signed at his ask, in his thread: the agent's yes and the player's word are filed with it.
            startTalks(l, playerId);
            sendOffer(l, playerId, ask);
          })
        }
      >
        Sign at ask
      </button>
      <button
        className={`btn btn-sm${call === 'Tag' ? ' btn-primary' : ''}`}
        disabled={!!tagProblem}
        title={tagProblem ?? 'One-year deal, fully guaranteed'}
        onClick={() => store.mutate((l) => tagYours(l, l.players[playerId]))}
      >
        Tag {money(tagValue(league, p))}
      </button>
      <button
        className={`btn btn-sm${call === 'Let walk' ? ' btn-primary' : ''}`}
        onClick={() => store.mutate((l) => setLettingWalk(l, playerId, true))}
      >
        Let walk
      </button>
      {onNegotiate && (
        <button className="btn btn-sm" onClick={() => onNegotiate(playerId)}>
          Negotiate
        </button>
      )}
      {signProblem && <span className="muted small">{signProblem}</span>}
    </div>
  );
}
