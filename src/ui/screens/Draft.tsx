import { useEffect, useState } from 'react';
import {
  clockState,
  markOrder,
  pickMark,
  riskOf,
  staffBoardValue,
  staffGaps,
  verdictRecord,
  type ClockState,
  type Gap,
  type PickMark,
  type Risk,
} from '../../engine/draftGrade';
import { draftForUser, draftNextPick, draftToEnd, draftToUserPick } from '../../engine/offseason';
import { collegeCard } from '../../engine/collegeView';
import { availableProspects, draftOrder, draftYear, reachOrSteal, ROUNDS } from '../../engine/offseason/draft';
import { callAhead, draftDayOffers, shopPick } from '../../engine/trade/draft';
import type { DraftPick, League, PickDeal, Player, Position } from '../../engine/types';
import { POSITIONS } from '../../engine/types';
import {
  Panel,
  Dialog,
  PlayerLink,
  PositionFilter,
  Rating,
  Section,
  SortTh,
  sortRows,
  TeamChip,
  TeamPicker,
  useSort,
} from '../components';
import { combineOpen, inCollegeSeason, Move, weekMove, WatchToggle } from '../college';
import { OfferCard } from '../offers';
import { CardRow, Fact, Facts, OfficeCard, OfficeHero } from '../office';
import { OriginTag, originName } from '../origin';
import {
  combineRows,
  drillVerdict,
  KnowledgeMeter,
  MakeupPills,
  makeupOf,
  Ovr,
  QuirkPills,
  quirksOf,
  ScoutButton,
  viewOf,
} from '../scouting';
import {
  DraftDayPill,
  drawn,
  LineupCard,
  NeedsLine,
  PickRail,
  PickStrip,
  useDraftRoom,
  useNarrow,
  useWide,
  type DraftRoom,
} from '../draftRoom';
import { shownNeeds } from '../../engine/draftNeeds';
import { loading, offseasonStepWait } from '../loading';
import { store } from '../store';
import { Icon } from '../icons';

type BoardSort = 'rank' | 'mine' | 'pos' | 'school' | 'drill' | 'grade' | 'ceiling' | 'gap' | 'known' | 'move';

/** The combine drills the board's drill column can show, with their short headers. */
const BOARD_DRILLS = [
  ['forty', '40', '40-yard dash'],
  ['shuttle', 'Shuttle', '20-yard shuttle'],
  ['cone', '3-cone', '3-cone drill'],
  ['vertical', 'Vertical', 'Vertical jump'],
  ['broad', 'Broad', 'Broad jump'],
  ['bench', 'Bench', 'Bench press'],
] as const;
type BoardDrill = (typeof BOARD_DRILLS)[number][0];

/** The cell's tooltip: this week's move, nothing when there was none. */
const weeklyTip = (n: number | null) => (n ? `${n > 0 ? 'Up' : 'Down'} ${Math.abs(n)} this week` : undefined);

/** Board rows shown at a time: a round's worth, so the board stays a screen or two tall. */
const BOARD_PAGE = 32;
/** Draft history rows shown at a time: a draft's worth of your own picks, so the panel stays short. */
const HISTORY_PAGE = 8;

export function Draft({ league, phone: asPhone }: { league: League; phone?: boolean }) {
  // Upright on a phone a prospect is two lines and only what you compare him by: the pinned name and buttons left no
  // room between them for a column.
  const narrow = useNarrow();
  const phone = asPhone ?? narrow;
  const [pos, setPos] = useState<Position | 'ALL'>('ALL');
  const [sort, onSort, setSort] = useSort<BoardSort>({ key: 'rank', desc: false });
  const [drill, setDrill] = useState<BoardDrill>('forty');
  const [shown, setShown] = useState(BOARD_PAGE);
  const [needsOnly, setNeedsOnly] = useState(false);
  // A new filter or ranking starts back at the top of the board.
  useEffect(() => setShown(BOARD_PAGE), [pos, sort, needsOnly]);
  const room = useDraftRoom(league, clockState(league).kind !== 'none');
  const show = drawn(useWide());
  // The positions your board tags as needs: the ones your needs line shows that you haven't drafted for yet.
  const needAt = new Map(
    (room ? shownNeeds(room.mine) : []).filter((n) => !n.filled && n.tier !== 'minor').map((n) => [n.position, n.tier]),
  );
  const all = availableProspects(league);
  // The class is still in its college season: its weekly moves show, and the drills wait for the combine.
  const moves = !!league.college;
  const weekly = inCollegeSeason(league);
  const drills = combineOpen(league);
  // Both boards across the whole class: the consensus rank is roughly where the league will take him.
  const gaps = staffGaps(league, all);
  // Sort the whole class before paging it, so "fastest" or "best ceiling" reaches past the first page.
  const prospects = sortRows(
    all.filter((p) => (pos === 'ALL' || p.position === pos) && (!needsOnly || needAt.has(p.position))),
    sort,
    (p, key) => {
      const v = viewOf(league, p);
      switch (key) {
        case 'mine':
          return staffBoardValue(league, p);
        case 'pos':
          return POSITIONS.indexOf(p.position);
        case 'school':
          return originName(p);
        case 'move':
          return collegeCard(league, p)?.moveSinceKickoff ?? 0;
        case 'drill':
          return p.combine?.[drill] ?? (sort.desc ? -Infinity : Infinity);
        case 'grade':
          return v.ovr;
        case 'ceiling':
          return v.potMid;
        case 'gap':
          return gaps.get(p.id)!.diff;
        case 'known':
          return v.knowledge;
        default:
          return gaps.get(p.id)!.consensus;
      }
    },
  );
  const clock = clockState(league);
  const userUp = clock.kind === 'live' && clock.userUp;
  const offers = draftDayOffers(league);
  const hasHistory = Object.values(league.players).some((p) => p.draft && p.scouting);
  // On a phone the grade comes first after the name, so the drill waits its turn behind it.
  const drillHead = drills && (
    <SortTh
      label={BOARD_DRILLS.find(([k]) => k === drill)![1]}
      k="drill"
      sort={sort}
      onSort={onSort}
      desc={!isTimed(drill)}
      className="num"
    />
  );

  const grid = (
    <div className="home-grid">
      {clock.kind !== 'none' && (
        <div className="home-cell span-12 draft-clock-cell">
          <DraftClock league={league} clock={clock} room={room} strip={show.narrow} />
        </div>
      )}

      {clock.kind !== 'none' && room && show.narrow && (
        <div className="home-cell span-12 draft-lineup-narrow">
          <LineupCard league={league} room={room} id="draft-lineup-narrow" defaultOpen={!onPhone()} />
        </div>
      )}

      {offers.length > 0 && (
        <div className="home-cell span-12 draft-offers-cell">
          <CardRow label="Draft-day offers" className="draft-offers">
            {offers.map((o) => (
              <OfferCard key={o.id} league={league} offer={o} />
            ))}
          </CardRow>
        </div>
      )}

      {(clock.kind === 'live' || clock.kind === 'preview') && all.length > 0 && (
        <div className="home-cell span-12">
          <StaffTop5 league={league} pool={all} gaps={gaps} userUp={userUp} />
        </div>
      )}

      {prospects.length > 0 && (
        <div className="home-cell span-12 draft-board-cell">
          <Panel
            title="Big board"
            action={
              <span className="board-sort">
                <div className="seg seg-sm" role="group" aria-label="Rank prospects by">
                  <button aria-pressed={sort.key === 'rank'} onClick={() => setSort({ key: 'rank', desc: false })}>
                    Consensus
                  </button>
                  <button aria-pressed={sort.key === 'mine'} onClick={() => setSort({ key: 'mine', desc: true })}>
                    Your board
                  </button>
                </div>
                {drills && (
                  <select
                    aria-label="Combine drill to show"
                    value={drill}
                    onChange={(e) => {
                      const next = e.target.value as BoardDrill;
                      setDrill(next);
                      // Sorted by the drill: keep sorting by it, best first (times low, reps and jumps high).
                      if (sort.key === 'drill') setSort({ key: 'drill', desc: !isTimed(next) });
                    }}
                  >
                    {BOARD_DRILLS.map(([k, , label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                )}
                {room && (
                  <div className="seg seg-sm" role="group" aria-label="Show">
                    <button
                      aria-pressed={needsOnly}
                      onClick={() => {
                        setNeedsOnly(!needsOnly);
                        setPos('ALL');
                      }}
                    >
                      Needs only
                    </button>
                  </div>
                )}
                <PositionFilter
                  value={pos}
                  onChange={(p) => {
                    setPos(p);
                    setNeedsOnly(false);
                  }}
                />
              </span>
            }
          >
            <p className="muted small" style={{ marginTop: 0 }}>
              <b>
                {league.scoutPoints} scouting visit{league.scoutPoints === 1 ? '' : 's'} left.
              </b>
            </p>
            <details className="more">
              <summary>How to read the board</summary>
              <p className="muted small">
                <b>Your grade</b> is your scouts' estimate, and a dashed grade is a guess. <b>Risk</b> runs from that
                grade to his ceiling. The solid part is where your scouts think he lands and the faded part is the best
                case. <b>Safe</b> and <b>Boom-or-bust</b> mark the two ends. The number before his name is his{' '}
                <b>consensus</b> rank, roughly where the league will take him. The pill shows how far your staff's board
                is from it (<Icon name="caret-up" label="up" /> when your staff likes him more). A dozen spots or more
                makes him a <b>Sleeper</b> or a <b>Fade</b>. <b>Notes</b> are his makeup and his habits on film once
                your scouts know him. "?" means not yet, and dashed tags are early word.
              </p>
            </details>
            <div className={phone ? 'table-scroll board-phone' : 'table-scroll'}>
              <table>
                <thead>
                  <tr>
                    <SortTh label="Player" k="rank" sort={sort} onSort={onSort} desc={false} className="sticky-col" />
                    {!phone && <SortTh label="Pos" k="pos" sort={sort} onSort={onSort} desc={false} />}
                    {!phone && <SortTh label="School" k="school" sort={sort} onSort={onSort} desc={false} />}
                    {!phone && drillHead}
                    <SortTh label="Your grade" k="grade" sort={sort} onSort={onSort} className="num" />
                    <SortTh label="Risk" k="ceiling" sort={sort} onSort={onSort} />
                    {phone && drillHead}
                    <SortTh label="Consensus" k="gap" sort={sort} onSort={onSort} />
                    {moves && <SortTh label="Move" k="move" sort={sort} onSort={onSort} />}
                    <SortTh label="Known" k="known" sort={sort} onSort={onSort} />
                    <th>Notes</th>
                    <th className="sticky-end" />
                  </tr>
                </thead>
                <tbody>
                  {prospects.slice(0, shown).map((p) => {
                    const v = viewOf(league, p);
                    const position = (
                      <>
                        {p.position}
                        {needAt.has(p.position) && <span className={`need-tag ${needAt.get(p.position)}`}>Need</span>}
                      </>
                    );
                    const drillCell = drills && <BoardDrillCell player={p} drill={drill} />;
                    return (
                      <tr key={p.id}>
                        <td className="sticky-col">
                          {/* The rank rides in the sticky cell: as a column of its own, the name would slide over it. */}
                          <span className="board-man">
                            <span className="board-rank muted small">{gaps.get(p.id)!.consensus}</span>
                            {phone ? (
                              <PlayerLink
                                league={league}
                                player={p}
                                sub={
                                  <>
                                    {position} · <OriginTag player={p} />
                                  </>
                                }
                              />
                            ) : (
                              <PlayerLink league={league} player={p} avatar />
                            )}
                          </span>
                        </td>
                        {!phone && <td>{position}</td>}
                        {!phone && (
                          <td>
                            <OriginTag player={p} />
                          </td>
                        )}
                        {!phone && drillCell}
                        <td className="num">
                          <Ovr league={league} player={p} />
                        </td>
                        <td>
                          <RiskBar risk={riskOf(v)} />
                        </td>
                        {phone && drillCell}
                        <td>
                          <GapPill gap={gaps.get(p.id)!} />
                        </td>
                        {moves && (
                          <td>
                            <Move
                              places={collegeCard(league, p)?.moveSinceKickoff ?? 0}
                              title={weeklyTip(weekly ? weekMove(league, p) : null)}
                            />
                          </td>
                        )}
                        <td>
                          <KnowledgeMeter value={v.knowledge} />
                        </td>
                        <td>
                          <BoardNotes league={league} player={p} />
                        </td>
                        {/* Pinned right, so Scout and Draft stay in reach on a phone without scrolling the table. */}
                        <td className="sticky-end">
                          <WatchToggle league={league} player={p} short={phone} />{' '}
                          {/* On the clock on a phone, Draft takes Scout's place: his card has it. */}
                          {!(phone && userUp) && <ScoutButton league={league} player={p} />}{' '}
                          {userUp && (
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => store.mutate((l) => draftForUser(l, p.id))}
                            >
                              Draft
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {prospects.length > shown && (
              <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
                <button className="btn btn-sm" onClick={() => setShown((n) => n + BOARD_PAGE)}>
                  Show {Math.min(BOARD_PAGE, prospects.length - shown)} more
                </button>
                <span className="muted small">
                  {shown} of {prospects.length}
                </span>
              </div>
            )}
          </Panel>
        </div>
      )}

      <div className={`home-cell ${hasHistory ? 'span-4' : 'span-12'}`}>
        <YourPicks league={league} />
      </div>
      {hasHistory && (
        <div className="home-cell span-8">
          <DraftHistory league={league} live={clock.kind === 'live' ? clock.pick.round : undefined} />
        </div>
      )}
    </div>
  );
  if (clock.kind === 'none' || !show.rail)
    return clock.kind === 'none' ? grid : <div className="draft-room">{grid}</div>;
  // The rail sticks just under the app's top bar, whose height depends on the screen: measure it.
  const underBar = (el: HTMLDivElement | null) => {
    const bar = el && document.querySelector<HTMLElement>('.topbar');
    if (el && bar) el.style.setProperty('--topbar-h', `${bar.offsetHeight}px`);
  };
  // While the draft is on, the rail runs beside the page from 1,290 pixels wide (below it, the strip and the lineup
  // panel under the clock take its place).
  return (
    <div className="draft-room" ref={underBar}>
      {grid}
      <aside className="draft-rail">
        {room && <LineupCard league={league} room={room} id="draft-lineup" />}
        <PickRail league={league} room={room} />
      </aside>
    </div>
  );
}

/** A phone, either way up: the lineup under the clock starts folded there (a fold you choose is remembered after that). */
const onPhone = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(max-width: 640px), (orientation: landscape) and (max-height: 560px) and (pointer: coarse)').matches;

/**
 * Your picks in the next draft (or the one under way), with the later years folded away. Picks you
 * traded off stay listed, so a missing round reads as "traded to", not as a gap.
 */
function YourPicks({ league }: { league: League }) {
  const teamId = league.userTeamId;
  const next =
    league.phase === 'resign' || league.phase === 'freeAgency' || league.phase === 'draft'
      ? league.season
      : league.season + 1;
  const picks = league.draftPicks
    .filter((pk) => pk.season >= next && (pk.ownerId === teamId || pk.originalTeamId === teamId))
    .sort((a, b) => a.season - b.season || (a.overall ?? a.round * 32) - (b.overall ?? b.round * 32));
  const now = picks.filter((pk) => pk.season === next);
  const later = picks.filter((pk) => pk.season > next);
  const gained = later.filter((pk) => pk.originalTeamId !== teamId).length;
  const lost = later.filter((pk) => pk.ownerId !== teamId).length;
  const table = (rows: typeof picks) => (
    <div className="table-scroll">
      <table>
        <tbody>
          {rows.map((pk) => {
            const used = pk.playerId !== undefined ? league.players[pk.playerId] : null;
            const gone = pk.ownerId !== teamId;
            return (
              <tr key={pk.id} className={gone ? 'muted' : undefined}>
                <td className="num">{pk.season}</td>
                <td>Round {pk.round}</td>
                <td className="num">{pk.overall ? `No. ${pk.overall}` : '–'}</td>
                <td>
                  {gone ? (
                    <span className="tag-pill tag-warn">traded to {league.teams[pk.ownerId].abbrev}</span>
                  ) : pk.originalTeamId !== teamId ? (
                    <span className="tag-pill tag-good">from {league.teams[pk.originalTeamId].abbrev}</span>
                  ) : null}
                  {pk.comp && <span className="tag-pill">Comp</span>}
                </td>
                <td>{used && !gone && <PlayerLink league={league} player={used} pos />}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  const record = verdictRecord(league, teamId);
  return (
    <Panel title="Your picks">
      {record.length > 0 && (
        <ul className="verdict-record">
          {record.map((y) => (
            <li key={y.season}>
              <b>{y.season}</b>{' '}
              {(
                [
                  [y.steal, 'steal', 'steals'],
                  [y.hit, 'hit', 'hits'],
                  [y.miss, 'miss', 'misses'],
                ] as const
              )
                .filter(([n]) => n)
                .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`)
                .join(', ')}
            </li>
          ))}
        </ul>
      )}
      {now.length ? (
        table(now)
      ) : (
        <p className="muted" style={{ margin: 0 }}>
          No picks in the {next} draft.
        </p>
      )}
      {later.length > 0 && (
        <details className="more">
          <summary>
            Future picks ({later[0].season}–{later.at(-1)!.season}): {later.length - lost} yours
            {gained > 0 && `, ${gained} acquired`}
            {lost > 0 && `, ${lost} traded away`}
          </summary>
          {table(later)}
        </details>
      )}
    </Panel>
  );
}

/**
 * Every draft this league has held, a year and a round at a time: who went where, and where the
 * consensus had him then. Built from the players (their `draft` stays; old picks are pruned).
 * `live` is the round on the clock, which the league-wide table follows (newest pick first) until you choose a
 * round. It opens on your own team: every year and round of your drafting at a glance.
 */
function DraftHistory({ league, live }: { league: League; live?: number }) {
  // Drafts this league held: those players keep the consensus read. A new league's veterans come with made-up draft lines.
  const drafted = Object.values(league.players).filter((p) => p.draft && p.scouting);
  const years = [...new Set(drafted.map((p) => p.draft!.season))].sort((a, b) => b - a);
  // A team's last two drafts are its own: the two newest years it drafted in, not the league's.
  const teamYears = (team: number | 'all') =>
    team === 'all'
      ? years
      : years.filter((y) => drafted.some((p) => p.draft!.season === y && p.draft!.teamId === team));
  const [team, setTeam] = useState<number | 'all'>(league.userTeamId);
  const [pickedYear, setYear] = useState<number | 'all' | 'recent' | null>(null);
  const [shown, setShown] = useState(HISTORY_PAGE);
  const [pickedRound, setRound] = useState<number | 'all' | null>(null);
  const [sort, onSort] = useSort<'pick' | 'verdict'>({ key: 'pick', desc: false });
  // A new filter starts back at the top.
  useEffect(() => setShown(HISTORY_PAGE), [team, pickedYear, pickedRound]);
  if (!years.length) return null;
  // One team's history opens on its last two drafts; the league's goes a year and a round at a time.
  const year = pickedYear ?? (team === 'all' ? years[0] : 'recent');
  const following = live !== undefined && year === league.season;
  const round = pickedRound ?? (team !== 'all' ? 'all' : following ? live : 1);
  const filtered = drafted
    .filter(
      (p) =>
        (team === 'all' || p.draft!.teamId === team) &&
        (year === 'all' ||
          (year === 'recent' ? teamYears(team).slice(0, 2).includes(p.draft!.season) : p.draft!.season === year)) &&
        (round === 'all' || p.draft!.round === round),
    )
    .sort(
      (a, b) =>
        b.draft!.season - a.draft!.season ||
        (following ? b.draft!.pick - a.draft!.pick : a.draft!.pick - b.draft!.pick),
    );
  const marks = new Map(filtered.map((p) => [p.id, pickMark(league, p)]));
  // Pick order is the draft's own (newest first while following the clock); a second click turns it around.
  const rows =
    sort.key === 'verdict'
      ? sortRows(filtered, sort, (p) => markOrder(marks.get(p.id)!))
      : sort.desc
        ? [...filtered].reverse()
        : filtered;
  return (
    <Panel className="draft-history">
      <Section id="draft-history" title="Draft history">
        <span className="row" style={{ gap: 8 }}>
          <TeamPicker league={league} value={team} onChange={setTeam} label="Team" allowLeague />
          <select
            aria-label="Draft year"
            value={year}
            onChange={(e) =>
              setYear(e.target.value === 'all' || e.target.value === 'recent' ? e.target.value : Number(e.target.value))
            }
          >
            <option value="recent">Last two drafts</option>
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y} draft
              </option>
            ))}
          </select>
          <select
            aria-label="Round"
            value={round}
            onChange={(e) => setRound(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          >
            <option value="all">All rounds</option>
            {Array.from({ length: ROUNDS }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Round {i + 1}
              </option>
            ))}
          </select>
        </span>
        {rows.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            {team === league.userTeamId ? 'You have no picks here yet.' : 'No picks here yet.'}
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {(year === 'all' || year === 'recent') && <th className="num">Year</th>}
                  <SortTh label="Pick" k="pick" sort={sort} onSort={onSort} desc={false} className="num" />
                  <th className="sticky-col">Player</th>
                  <SortTh label="Verdict" k="verdict" sort={sort} onSort={onSort} desc={false} />
                  <th>Pos</th>
                  <th>Team</th>
                  <th className="num" title="Where the league consensus ranked him in his class when he was taken">
                    Consensus
                  </th>
                  <th className="num" title="The consensus grade and ceiling when he was taken">
                    Grade
                  </th>
                  <th className="num">Ceiling</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, shown).map((p) => {
                  const d = p.draft!;
                  const value = reachOrSteal(d);
                  return (
                    <tr key={p.id} className={d.teamId === league.userTeamId && team === 'all' ? 'is-user' : undefined}>
                      {(year === 'all' || year === 'recent') && <td className="num">{d.season}</td>}
                      <td className="num muted">
                        {d.round}.{d.slot ?? d.pick - (d.round - 1) * 32} <span className="small">(No. {d.pick})</span>
                      </td>
                      <td className="sticky-col">
                        <PlayerLink league={league} player={p} />
                        <DraftDayPill value={value} />
                      </td>
                      <td>
                        <VerdictPill mark={marks.get(p.id)!} />
                      </td>
                      <td>{p.position}</td>
                      <td>
                        <TeamChip team={league.teams[d.teamId]} />
                        {d.via !== undefined && <span className="muted small"> via {league.teams[d.via].abbrev}</span>}
                        {d.deal && <DealPill league={league} pick={d.pick} deal={d.deal} />}
                      </td>
                      <td className="num">{d.rank !== undefined ? `#${d.rank}` : '–'}</td>
                      <td className="num">{p.scouting ? <Rating value={p.scouting.grade} decimals={1} /> : '–'}</td>
                      <td className="num muted">{p.scouting?.ceiling.toFixed(1) ?? '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > shown && (
          <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
            <button className="btn btn-sm" onClick={() => setShown((n) => n + HISTORY_PAGE)}>
              Show {Math.min(HISTORY_PAGE, rows.length - shown)} more
            </button>
            <span className="muted small">
              {shown} of {rows.length}
            </span>
          </div>
        )}
      </Section>
    </Panel>
  );
}

/** A pick traded on draft day: a pill that opens the deal in one line (a tap on a phone, where nothing hovers). */
function DealPill({ league, pick, deal }: { league: League; pick: number; deal: PickDeal }) {
  return (
    <details className="deal-pill">
      <summary className="tag-pill">Draft-day trade</summary>
      <span className="muted small">
        {league.teams[deal.from].abbrev} sent No. {pick} for {deal.got.join(' and ')}.
      </span>
    </details>
  );
}

/** "Round 2, No. 41" for a pick on the order. */
const pickName = (pk: DraftPick) => `Round ${pk.round}, No. ${pk.overall}`;

/**
 * The draft room's hero: the class ahead before the draft, the pick on the clock during it (your own in gold), the
 * last few picks as a ticker, and where your next pick stands.
 */
function DraftClock({
  league,
  clock,
  room,
  strip,
}: {
  league: League;
  clock: Exclude<ClockState, { kind: 'none' }>;
  room: DraftRoom | null;
  /** The pick strip, on a narrow screen. */
  strip: boolean;
}) {
  // What the league said when you shopped your pick or called the teams ahead, until the pick on the clock moves.
  const [heard, setHeard] = useState<{ at: number; text: string } | null>(null);
  const visits = <Fact label="Scouting visits left">{league.scoutPoints}</Fact>;
  if (clock.kind === 'preview')
    return (
      <OfficeHero headline={`${draftYear(league)} draft class`}>
        {strip && <PickStrip league={league} room={room} />}
        {room && <NeedsLine room={room} />}
        <Facts>
          <Fact label="Prospects">{clock.prospects}</Fact>
          <Fact label="Your first pick">{clock.firstPick ? pickName(clock.firstPick) : 'None'}</Fact>
          {visits}
        </Facts>
      </OfficeHero>
    );
  const order = draftOrder(league);
  const mine = order.filter((pk) => pk.ownerId === league.userTeamId);
  if (clock.kind === 'done')
    return (
      <OfficeHero headline="The draft is complete">
        <Facts>
          <Fact label="Your picks made">{mine.filter((pk) => pk.playerId !== undefined).length}</Fact>
        </Facts>
      </OfficeHero>
    );
  const { pick, userUp, myNext } = clock;
  const team = league.teams[pick.ownerId];
  const market = league.market;
  const onYours = userUp ? draftDayOffers(league).filter((o) => o.sides[1].picks.includes(pick.id)) : [];
  const ask = (call: typeof shopPick) => {
    let text = '';
    store.mutate((l) => {
      text = call(l).message;
    });
    setHeard({ at: pick.id, text });
  };
  return (
    <OfficeHero
      urgent={userUp}
      team={team}
      eyebrow={
        <>
          Round {pick.round} · Pick {pick.overall}
        </>
      }
      headline={userUp ? "You're on the clock" : `${team.name} on the clock`}
      action={
        <span className="row" style={{ gap: 8 }}>
          {userUp ? (
            <>
              <button className="btn" onClick={() => store.mutate((l) => draftForUser(l))}>
                Auto-pick for me
              </button>
              <button className="btn" disabled={market?.shoppedPick === pick.id} onClick={() => ask(shopPick)}>
                Shop this pick
              </button>
            </>
          ) : (
            <>
              <button className="btn" onClick={() => store.mutate(draftNextPick)}>
                Next pick
              </button>
              {myNext && (
                <button className="btn" disabled={market?.calledAhead === pick.overall} onClick={() => ask(callAhead)}>
                  Call teams ahead
                </button>
              )}
              {myNext && (
                <button className="btn btn-primary" onClick={() => store.mutate(draftToUserPick)}>
                  Sim to my pick
                </button>
              )}
            </>
          )}
          <SimTheRest />
        </span>
      }
    >
      {onYours.length > 0 && (
        <p className="callout callout-gold" role="status">
          {onYours.length > 1 ? `${onYours.length} teams want` : '1 team wants'} No. {pick.overall} · gone when you pick
        </p>
      )}
      {heard?.at === pick.id && (
        <p className="muted small" role="status">
          {heard.text}
        </p>
      )}
      {strip && <PickStrip league={league} room={room} />}
      {room && <NeedsLine room={room} />}
      <Facts>
        <Fact label="Your next pick">
          {myNext ? (
            <>
              No. {myNext.overall}
              {!userUp && <span className="muted small"> ({myNext.overall! - pick.overall!} away)</span>}
            </>
          ) : (
            'None left'
          )}
        </Fact>
        <Fact label="Your picks left">{mine.filter((pk) => pk.playerId === undefined).length}</Fact>
        {visits}
      </Facts>
    </OfficeHero>
  );
}

/** The five best prospects still on your staff's board, as cards: the first place to look when you're up. */
function StaffTop5({
  league,
  pool,
  gaps,
  userUp,
}: {
  league: League;
  pool: Player[];
  gaps: Map<number, Gap>;
  userUp: boolean;
}) {
  const top = [...pool].sort((a, b) => gaps.get(a.id)!.ours - gaps.get(b.id)!.ours).slice(0, 5);
  return (
    <Panel title="Your staff's top 5">
      <CardRow label="Your staff's top 5">
        {top.map((p) => (
          <OfficeCard key={p.id}>
            <PlayerLink league={league} player={p} avatar />
            <span className="muted small">
              {p.position} · <OriginTag player={p} />
            </span>
            <span className="prospect-grade">
              <span className="eyebrow">Your grade</span> <Ovr league={league} player={p} />
            </span>
            <RiskBar risk={riskOf(viewOf(league, p))} />
            <span>
              <GapPill gap={gaps.get(p.id)!} />
            </span>
            {userUp && (
              <button className="btn btn-sm btn-primary" onClick={() => store.mutate((l) => draftForUser(l, p.id))}>
                Draft
              </button>
            )}
          </OfficeCard>
        ))}
      </CardRow>
    </Panel>
  );
}

const RISK_WORDS = { safe: 'Safe', 'boom-or-bust': 'Boom-or-bust' } as const;
/** Where a rating sits on the 1–20 track, as a percentage. */
const onTrack = (x: number) => `${((Math.min(20, Math.max(1, x)) - 1) / 19) * 100}%`;
const between = (a: number, b: number) => ({ left: onTrack(a), width: `calc(${onTrack(b)} - ${onTrack(a)})` });

/**
 * A prospect's floor-to-ceiling read: solid from his grade now to the ceiling's best guess, faded on to the top of
 * the range. Short and solid is a ready player; long and fading is a project. A word only at the ends.
 */
function RiskBar({ risk }: { risk: Risk }) {
  const label = `Now about ${Math.round(risk.lo)}, likely ${Math.round(risk.mid)}, could reach ${Math.round(risk.hi)}`;
  return (
    <span className="risk" title={label}>
      <span className="risk-track" role="img" aria-label={label}>
        <span className="risk-solid" style={between(risk.lo, risk.mid)} />
        <span className="risk-fade" style={between(risk.mid, risk.hi)} />
      </span>
      {risk.word && <span className={`risk-word risk-${risk.word}`}>{RISK_WORDS[risk.word]}</span>}
    </span>
  );
}

/** Where your staff's board parts from the league's: always a pill, coloured past a round's worth of spots. */
function GapPill({ gap }: { gap: Gap }) {
  const n = Math.abs(gap.diff);
  const arrow =
    gap.diff === 0 ? (
      '='
    ) : (
      <>
        <Icon name={gap.diff > 0 ? 'caret-up' : 'caret-down'} label={gap.diff > 0 ? 'up' : 'down'} />
        {n}
      </>
    );
  return (
    <span
      className={`tag-pill gap-pill${gap.tag === 'sleeper' ? ' tag-good' : gap.tag === 'fade' ? ' tag-warn' : ''}`}
      title={`Your staff: #${gap.ours}. League consensus: #${gap.consensus}.`}
    >
      {gap.tag === 'sleeper' ? <>Sleeper {arrow}</> : gap.tag === 'fade' ? <>Fade {arrow}</> : arrow}
    </span>
  );
}

const VERDICT_TEXT = { steal: 'Steal', hit: 'Hit', miss: 'Miss' } as const;
const VERDICT_TONE = { steal: ' tag-good', hit: '', miss: ' tag-bad' } as const;

/**
 * How a pick turned out in your scouts' eyes: solid once locked after his third season, dashed while it's an early
 * read, grey before his rookie season is in.
 */
function VerdictPill({ mark }: { mark: PickMark | null }) {
  if (!mark) return null;
  if (!mark.verdict)
    return (
      <span className="tag-pill tag-inactive verdict-pill" title="His rookie season isn't in yet">
        Too early
      </span>
    );
  return (
    <span
      className={`tag-pill verdict-pill${VERDICT_TONE[mark.verdict]}${mark.locked ? '' : ' tag-early verdict-early'}`}
      title={mark.locked ? 'Judged after his third season' : 'Early read: locks after his third season'}
    >
      {VERDICT_TEXT[mark.verdict]}
    </span>
  );
}

/** Makeup then habits in one cell: a single "?" while your scouts know neither. */
function BoardNotes({ league, player }: { league: League; player: Player }) {
  if (!makeupOf(league, player).known && !quirksOf(league, player).known)
    return (
      <span className="muted" title="Not known yet: a scouting visit or two">
        ?<span className="visually-hidden">Not known yet</span>
      </span>
    );
  return (
    <span className="board-notes">
      <BoardMakeup league={league} player={player} />
      <BoardHabits league={league} player={player} />
    </span>
  );
}

const isTimed = (d: BoardDrill) => d === 'forty' || d === 'shuttle' || d === 'cone';

/** A drill result on the board, coloured against a typical starter at his position (a 4.6 is slow for a corner, fast for a guard). */
function BoardDrillCell({ player: p, drill }: { player: Player; drill: BoardDrill }) {
  const v = p.combine?.[drill];
  const d = combineRows(p).find((r) => r.key === drill)!;
  if (v === undefined) return <td className="num muted">–</td>;
  const verdict = drillVerdict(d, v);
  return (
    <td
      className={`num ${verdict ? `tone-${verdict}` : 'muted'}`}
      title={d.typical !== undefined ? `Typical ${p.position}: ${d.fmt(d.typical)}` : undefined}
    >
      {d.fmt(v)}
    </td>
  );
}

/** A prospect's makeup in a board cell: "?" until your scouts know him, a dash when nothing stands out. */
function BoardMakeup({ league, player }: { league: League; player: Player }) {
  const m = makeupOf(league, player);
  if (!m.known)
    return (
      <span className="muted" title="Not known yet: a scouting visit or two">
        ?<span className="visually-hidden">Makeup unknown</span>
      </span>
    );
  if (!m.notes.length)
    return (
      <span className="muted" title="Nothing stands out">
        –<span className="visually-hidden">Nothing stands out</span>
      </span>
    );
  return <MakeupPills notes={m.notes} hedged={m.hedged} limit={1} oneLine />;
}

/** A prospect's habits on film in a board cell: "?" until your scouts have seen enough, a dash when none show. */
function BoardHabits({ league, player }: { league: League; player: Player }) {
  const h = quirksOf(league, player);
  if (!h.known)
    return (
      <span className="muted" title="Not seen enough of him yet">
        ?<span className="visually-hidden">Habits unknown</span>
      </span>
    );
  if (!h.notes.length)
    return (
      <span className="muted" title="None on film">
        –<span className="visually-hidden">None on film</span>
      </span>
    );
  return <QuirkPills notes={h.notes} limit={1} oneLine />;
}

/** What auto-drafting does, said once for the top bar's Auto-draft… and the draft room's Sim the rest. */
export const AUTO_DRAFT = {
  title: 'Let the AI make the rest of the picks?',
  body: "The AI makes every remaining pick, yours included. This can't be undone.",
};

/** The draft room's Sim the rest: it asks first, since it makes your picks too. */
export function SimTheRest({ confirming = false }: { confirming?: boolean }) {
  const [asking, setAsking] = useState(confirming);
  return (
    <>
      <button className="btn btn-ghost" onClick={() => setAsking(true)}>
        Sim the rest (AI picks for you)
      </button>
      {asking && (
        <Dialog
          title={AUTO_DRAFT.title}
          onClose={() => setAsking(false)}
          footer={
            <>
              <button className="btn" onClick={() => setAsking(false)} data-autofocus>
                I&apos;ll pick
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setAsking(false);
                  const league = store.get();
                  if (league)
                    void loading.run(offseasonStepWait(league, 'Finishing the draft'), () => store.mutate(draftToEnd));
                }}
              >
                Auto-draft
              </button>
            </>
          }
        >
          <p style={{ margin: 0 }}>{AUTO_DRAFT.body}</p>
        </Dialog>
      )}
    </>
  );
}
