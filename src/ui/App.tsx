import { GmAvatar } from './gm';
import { lineupProblem } from '../engine/benching';
import { employed } from '../engine/employment';
import { interimPending, pendingGmOffers, userExtensionOffer } from '../engine/leadership';
import { openContracts, openOptions } from '../engine/contractMail';
import { pendingWarnings } from '../engine/offseason/race';
import { GeneralManagers } from './screens/GeneralManagers';
import { PublicRoster, SpectatorHome } from './screens/GmEmployment';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { gamesInWeek, playWeek, regularSeasonWeeks, seasonWeeks, userGame } from '../engine/league';
import { waiversPending } from '../engine/personnel/flow';
import {
  advanceOffseason,
  beginOffseason,
  draftComplete,
  draftToEnd,
  FA_DAYS,
  offseasonBlockers,
  offseasonSteps,
} from '../engine/offseason';
import { editionIds, newEdition, unreadCount } from '../engine/inbox';
import { computeRecords } from '../engine/season/standings';
import { isDeadlineDay } from '../engine/trade';
import type { League } from '../engine/types';
import { Dialog, TeamChip } from './components';
import { AUTO_DRAFT } from './screens/Draft';
import { isOffseasonPhase, PHASE_LABELS, resultsSeason, weekLabel } from './format';
import { BoxScore } from './screens/BoxScore';
import { CoachCard } from './screens/Coaches';
import { LockerRoom } from './screens/LockerRoom';
import { MedicCard } from './screens/Medical';
import { ScoutCard } from './screens/Staff';
import { GmCard } from './screens/GeneralManagers';
import { Compare } from './screens/Compare';
import { GameViewer } from './screens/GameViewer';
import { LiveGame } from './screens/LiveGame';
import { live, useLive } from './live';
import { enter, showsTitle } from './entered';
import { inParts, loading, offseasonStepWait, offseasonWait, weeksAhead, weekWait, type LoadingInfo } from './loading';
import { Matchup } from './screens/Matchup';
import { TitleScreen } from './screens/TitleScreen';
import { Home } from './screens/Home';
import { Inbox } from './screens/Inbox';
import { NewGame } from './screens/NewGame';
import { PlayerCard, PublicPlayerCard } from './screens/PlayerCard';
import { Playoffs } from './screens/Playoffs';
import { Finances } from './screens/Finances';
import { FrontOffice } from './screens/FrontOffice';
import { Roster } from './screens/Roster';
import { Schedule } from './screens/Schedule';
import { Standings } from './screens/Standings';
import { Stats } from './screens/Stats';
import { hashToRoute, isHistoryEntry, routeToHash, type HistoryEntry, type Route } from './routes';
import { SCREEN_NAMES } from './screenNames';
import { TabBoundary } from './boundary';
import { MAX_COMPARE, NavContext, type Nav, type StaffKind } from './nav';
import { BackupButton } from './saves';
import { saveFailed, store, useLeague } from './store';
import { VersionTag } from './versionHistory';
import { Icon } from './icons';
import { recordText } from '../engine/words';

export type { Route };

export { useNav, MAX_COMPARE } from './nav';
export type { StaffKind } from './nav';

const TABS: { view: Route['view']; label: string }[] = [
  { view: 'home', label: SCREEN_NAMES.home },
  { view: 'roster', label: SCREEN_NAMES.roster },
  { view: 'cap', label: SCREEN_NAMES.cap },
  { view: 'locker', label: SCREEN_NAMES.locker },
  { view: 'inbox', label: SCREEN_NAMES.inbox },
  { view: 'office', label: SCREEN_NAMES.office },
  { view: 'schedule', label: SCREEN_NAMES.schedule },
  { view: 'standings', label: SCREEN_NAMES.standings },
  { view: 'stats', label: SCREEN_NAMES.stats },
  { view: 'playoffs', label: SCREEN_NAMES.playoffs },
];

/** Work on the league: one job, or a sim that says where it is after each of its parts. */
type Job = (l: League) => void | Iterable<LoadingInfo>;

interface SimAction {
  label: string;
  fn: Job;
  /** The loading screen as it starts. */
  wait: LoadingInfo;
  /** The confirmation dialog. */
  title: string;
  body: string;
  ok: string;
  cancel: string;
  then?: Route;
}

interface Step {
  label: string;
  run: (l: League) => void;
  /** Where to go once it's done. */
  then?: Route;
  /** What the loading screen says while it runs; none for a step that only takes you to a screen. */
  doing?: string;
}

/** The one obvious next action in the offseason calendar. */
export function offseasonStep(league: League): Step | null {
  switch (league.phase) {
    case 'complete':
      return {
        label: `Begin ${league.season + 1} offseason`,
        run: beginOffseason,
        doing: 'Opening the offseason',
        then: { view: 'office', tab: 'resign' },
      };
    case 'resign':
      if (pendingGmOffers(league))
        return {
          label: userExtensionOffer(league) ? 'Answer the extension offer' : 'Review GM offers',
          run: () => {},
          then: { view: 'office', tab: 'gms' },
        };
      if (employed(league)) {
        // Free agency does not open by accident: the owner's question, every expiring contract and every fifth-year
        // option get an answer first (an option left open would lapse as the window closes).
        // The owner's question is answered on his letter. With the letter deleted, the door does not block: the
        // window closes and he decides himself.
        const interim = interimPending(league);
        const letter = interim ? `interim:${league.season}:${interim.id}` : '';
        if (interim && (league.inbox ?? []).some((m) => m.id === letter && !m.deleted))
          return {
            label: 'Decide on your head coach',
            run: () => {},
            then: { view: 'inbox', messageId: letter },
          };
        const open = openContracts(league).length;
        if (open)
          return {
            label: open === 1 ? 'Decide 1 contract' : `Decide ${open} contracts`,
            run: () => {},
            then: { view: 'office', tab: 'resign' },
          };
        const options = openOptions(league).length;
        if (options)
          return {
            label: options === 1 ? 'Decide 1 fifth-year option' : `Decide ${options} fifth-year options`,
            run: () => {},
            then: { view: 'office', tab: 'resign' },
          };
      }
      return {
        label: 'Open free agency',
        run: (l) => advanceOffseason(l),
        doing: 'Opening free agency',
        then: { view: 'office', tab: 'fa' },
      };
    case 'freeAgency': {
      // The day waits on every agent who called: his letter has the answers (the Free agents tab, if it was deleted).
      const waiting = employed(league) ? pendingWarnings(league) : [];
      if (waiting.length) {
        const w = league.faRace!.warnings.find((x) => x.playerId === waiting[0] && !x.answered)!;
        const letter = `race:${league.season}:${w.playerId}:${w.day}`;
        return {
          label: waiting.length === 1 ? 'Answer 1 agent' : `Answer ${waiting.length} agents`,
          run: () => {},
          then: (league.inbox ?? []).some((m) => m.id === letter && !m.deleted)
            ? { view: 'inbox', messageId: letter }
            : { view: 'office', tab: 'fa' },
        };
      }
      return league.faDay < FA_DAYS
        ? {
            label: `Next free-agency day (${league.faDay}/${FA_DAYS})`,
            run: (l) => advanceOffseason(l),
            doing: `Free agency, day ${league.faDay}`,
          }
        : {
            label: 'Go to the draft',
            run: (l) => advanceOffseason(l),
            doing: `Free agency, day ${league.faDay}`,
            then: { view: 'office', tab: 'draft' },
          };
    }
    case 'draft':
      return draftComplete(league)
        ? {
            label: 'Start training camp',
            run: (l) => advanceOffseason(l),
            doing: 'Opening training camp',
            then: { view: 'cap' },
          }
        : // Picks still to make: take him to the draft room. Auto-drafting is the second button, and it asks first.
          { label: 'Go to the draft', run: () => {}, then: { view: 'office', tab: 'draft' } };
    case 'preseason':
      if (league.personnel?.enabled) {
        if (!league.personnel.clock?.cutdown)
          return {
            label: 'Submit the 53 and open cutdown claims',
            run: (l) => advanceOffseason(l),
            doing: 'Cut-down day',
            then: { view: 'office', tab: 'waivers' },
          };
        // The men in the starting spots hold the jobs when the season starts: your lineup first, with the chart yours.
        if (lineupProblem(league)) return { label: 'Set your lineup', run: () => {}, then: { view: 'roster' } };
        if (waiversPending(league))
          return {
            label: 'Resolve claims and start the season',
            run: (l) => advanceOffseason(l),
            doing: `Starting the ${league.season} season`,
            then: { view: 'home' },
          };
      }
      if (lineupProblem(league)) return { label: 'Set your lineup', run: () => {}, then: { view: 'roster' } };
      return {
        label: `Start the ${league.season} season`,
        run: (l) => advanceOffseason(l),
        doing: `Starting the ${league.season} season`,
        then: { view: 'home' },
      };
    default:
      return null;
  }
}

function primaryActionLabel(league: League): string {
  const step = offseasonStep(league);
  if (step) return step.label;
  if (live.inProgress()) return 'Resume live game';
  if (!employed(league)) return `Simulate ${weekLabel(league.week)}`;
  const label = weekLabel(league.week);
  if (league.phase === 'playoffs') return `Play ${label}`;
  // Playing on ends deadline day: say so, it's the last chance to trade until the new league year.
  if (isDeadlineDay(league)) return `Play ${label} (closes the trade deadline)`;
  return userGame(league) ? `Play ${label}` : `Play ${label} (bye)`;
}

function currentDepth(): number {
  return isHistoryEntry(history.state) ? history.state.depth : 0;
}

function writeHistory(entry: HistoryEntry, replace: boolean) {
  try {
    if (replace) history.replaceState(entry, '', routeToHash(entry.route));
    else history.pushState(entry, '', routeToHash(entry.route));
  } catch {
    // Some sandboxed hosts block history changes; the screen still changes, only Back and refresh don't follow.
  }
}

/** The screen to open on load: the history entry being restored, else the address bar, else Home. */
function initialRoute(): Route {
  const entry = isHistoryEntry(history.state) ? history.state : null;
  const route = entry?.route ?? hashToRoute(location.hash) ?? { view: 'home' };
  writeHistory({ route, depth: entry?.depth ?? 0 }, true);
  return route;
}

export function App() {
  const league = useLeague();
  useLive();
  // The title screen, or choosing a team for a new career from it, in front of the game (read before Home's address is
  // written into the address bar).
  const [door, setDoor] = useState<'title' | 'new' | null>(() => (showsTitle(location.hash) ? 'title' : null));
  const [route, setRoute] = useState<Route>(initialRoute);
  const [playerId, setPlayerId] = useState<number | null>(null);
  const [staffCard, setStaffCard] = useState<{ kind: StaffKind; id: number } | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [confirmSim, setConfirmSim] = useState(false);
  /** Your game about to start: the matchup is on screen. */
  const [matchup, setMatchup] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    // Phones show only some tabs; bring the current one into view (e.g. after "All standings" on Home).
    document.querySelector('.tab[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [route]);

  // Browser Back/Forward restore the screen that history entry was showing (and close the player card over it).
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      setPlayerId(null);
      setStaffCard(null);
      setRoute(isHistoryEntry(e.state) ? e.state.route : (hashToRoute(location.hash) ?? { view: 'home' }));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /** Show a screen and record it in browser history (replace: swap the current entry instead of adding one). */
  const navigate = (next: Route, replace = false) => {
    const depth = currentDepth();
    writeHistory({ route: next, depth: replace ? depth : depth + 1 }, replace);
    setRoute(next);
  };
  // Leaving a game: step back through history when we came here in-app, so Back doesn't bounce into the game again.
  const leaveGame = (back: Route) => (currentDepth() > 0 ? history.back() : navigate(back, true));

  const open = () => {
    enter();
    setDoor(null);
  };
  if (door === 'title')
    return (
      <>
        <h1 className="visually-hidden">AFLS</h1>
        <TitleScreen
          league={league}
          onContinue={open}
          onNew={() =>
            // Drawing the teams to choose from takes a second or two.
            void loading.run({ eyebrow: 'New career', title: 'Lining up the teams' }, () =>
              flushSync(() => setDoor('new')),
            )
          }
        />
      </>
    );
  if (!league || door === 'new') return <NewGame onBack={() => setDoor('title')} onStarted={open} />;

  const inGame = route.view === 'game' || route.view === 'watch';
  const nav: Nav = {
    route,
    go: (r) => navigate(r),
    // Switching between a game's viewer and box score replaces the entry, so Back returns to where the game was opened.
    openGame: (gameId) =>
      inGame
        ? navigate({ view: 'game', gameId, back: route.back }, true)
        : navigate({ view: 'game', gameId, back: route }),
    watchGame: (gameId) =>
      inGame
        ? navigate({ view: 'watch', gameId, back: route.back }, true)
        : navigate({ view: 'watch', gameId, back: route }),
    openPlayer: setPlayerId,
    openStaff: (kind, id) => {
      setPlayerId(null);
      setStaffCard({ kind, id });
    },
    openTeam: (teamId) => {
      setStaffCard(null);
      setPlayerId(null);
      navigate({ view: 'roster', teamId });
    },
    compareIds,
    toggleCompare: (id) =>
      setCompareIds((ids) =>
        ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= MAX_COMPARE ? ids : [...ids, id],
      ),
    clearCompare: () => setCompareIds([]),
  };

  const hasJob = employed(league);
  const userTeam = league.teams[league.userTeamId];
  // A team id typed into the address bar may not exist.
  const teamOr = (teamId: number | undefined) =>
    teamId !== undefined && league.teams[teamId] ? teamId : league.userTeamId;
  const record = computeRecords(league, resultsSeason(league)).get(userTeam.id)!;
  const blockers = offseasonBlockers(league);
  const step = offseasonStep(league);
  const unread = unreadCount(league);

  // Does the work, under the loading screen when it takes a while. A step that filed an SNN edition (a week played, one
  // of the offseason's big days) opens the inbox on it, so it is read before anything else; else `then`, if any.
  const run = (job: Job, then?: Route, wait?: LoadingInfo) => {
    const before = editionIds(store.get() ?? league);
    const arrive = () => {
      const now = store.get();
      const edition = now && newEdition(now, before);
      if (edition) navigate({ view: 'inbox', messageId: edition });
      else if (then) navigate(then);
    };
    if (!wait) {
      store.mutate((l) => void job(l));
      return arrive();
    }
    void loading.run(wait, function* () {
      yield* store.mutateInParts((l) => job(l) ?? []);
      arrive();
    });
  };

  const primary = () => {
    if (step) {
      run(step.run, step.then, step.doing ? offseasonStepWait(league, step.doing) : undefined);
      return;
    }
    // Your game plays out live; the rest of the week is simulated when it ends.
    if (live.inProgress()) return navigate({ view: 'live' });
    const game = hasJob ? userGame(league) : undefined;
    if (game && !game.result) {
      // The matchup comes in first and the game is drawn under it: drawing the stadium would hold up its entrance.
      live.start(league, game);
      setMatchup(game.id);
      setTimeout(() => navigate({ view: 'live' }), 60);
      return;
    }
    run((l) => void playWeek(l), undefined, weekWait(league));
  };

  // Every multi-week sim asks first: on phones it sits under the thumb, and it can't be undone.
  const secondary: SimAction | null =
    league.phase === 'regular'
      ? {
          label: 'Sim to playoffs',
          fn: (l) => {
            const say = weeksAhead(l);
            return inParts(regularSeasonWeeks(l, true), () => say(l));
          },
          wait: weeksAhead(league)(league),
          title: 'Sim the rest of the regular season?',
          body: "Every remaining regular-season game is simulated, yours included, and you won't watch them. This can't be undone.",
          ok: 'Sim to playoffs',
          cancel: 'Keep playing',
        }
      : league.phase === 'playoffs'
        ? {
            label: 'Sim to the title',
            fn: (l) => {
              const say = weeksAhead(l);
              return inParts(seasonWeeks(l), () => say(l));
            },
            wait: weeksAhead(league)(league),
            title: 'Sim the rest of the playoffs?',
            body: "Every remaining playoff game is simulated, yours included, and you won't watch them. This can't be undone.",
            ok: 'Sim to the title',
            cancel: 'Keep playing',
          }
        : league.phase === 'draft' && !draftComplete(league)
          ? {
              label: 'Auto-draft…',
              fn: (l) => void draftToEnd(l),
              wait: offseasonStepWait(league, 'Finishing the draft'),
              title: AUTO_DRAFT.title,
              body: AUTO_DRAFT.body,
              ok: 'Auto-draft',
              cancel: "I'll pick",
              then: { view: 'office', tab: 'draft' },
            }
          : step
            ? {
                label: 'Sim offseason…',
                fn: (l) => inParts(offseasonSteps(l, true), () => offseasonWait(l)),
                wait: offseasonWait(league),
                title: 'Let the AI run your offseason?',
                body: 'Your front office is handling the offseason.',
                ok: 'Sim to week 1',
                cancel: "I'll do it myself",
                then: { view: 'home' },
              }
            : null;

  const pendingGames = gamesInWeek(league).filter((g) => !g.result).length;
  const tabOf = (r: Route): Route['view'] =>
    r.view === 'game' || r.view === 'watch' ? tabOf(r.back) : r.view === 'live' ? 'home' : r.view;
  const activeTab = tabOf(route);

  return (
    <NavContext.Provider value={nav}>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <div className="brand">
            <>
              {hasJob ? (
                <TeamChip team={userTeam} large />
              ) : (
                <GmAvatar league={league} gm={league.gms[league.userGmId]} />
              )}
            </>
            <div className="brand-text">
              <strong>{hasJob ? `${userTeam.city} ${userTeam.name}` : 'Between GM jobs'}</strong>
              <span>
                <i className="brand-year">{league.season} · </i>
                <i>
                  {league.phase === 'regular' || league.phase === 'playoffs'
                    ? weekLabel(league.week)
                    : PHASE_LABELS[league.phase]}
                  {league.phase === 'freeAgency' ? ` (day ${league.faDay})` : ''} ·
                </i>{' '}
                <i>
                  {isOffseasonPhase(league) ? `${resultsSeason(league)}: ` : ''}
                  {hasJob ? recordText(record) : 'League spectator'}
                </i>
              </span>
            </div>
            <VersionTag />
          </div>
          {/* The live game has its own controls; Resume and a season sim would only be stray taps there. */}
          {route.view !== 'live' && (
            <div className="actions">
              {secondary && (
                <button
                  className="btn"
                  disabled={!step && blockers.length > 0}
                  title={!step ? blockers[0] : undefined}
                  onClick={() => setConfirmSim(true)}
                >
                  {secondary.label}
                </button>
              )}
              <button
                className="btn btn-primary"
                disabled={(!step && pendingGames === 0) || blockers.length > 0}
                title={blockers[0]}
                onClick={primary}
              >
                {primaryActionLabel(league)}
              </button>
            </div>
          )}
        </div>
        <nav className="wrap tabs" aria-label="Sections">
          {TABS.filter((t) => hasJob || (t.view !== 'cap' && t.view !== 'locker')).map((t) => (
            <button
              key={t.view}
              className="tab"
              aria-current={activeTab === t.view ? 'page' : undefined}
              onClick={() =>
                navigate(
                  t.view === 'roster' || t.view === 'cap'
                    ? { view: t.view, teamId: league.userTeamId }
                    : ({ view: t.view } as Route),
                )
              }
            >
              {!hasJob && t.view === 'office' ? 'GM careers' : !hasJob && t.view === 'roster' ? 'Teams' : t.label}
              {t.view === 'inbox' && unread > 0 && <span className="tab-badge"> ({unread})</span>}
            </button>
          ))}
        </nav>
        {saveFailed() && (
          <div className="wrap blockers" role="alert">
            <b>This career isn't being saved on this device.</b> Download a backup to keep it.{' '}
            <BackupButton league={league} />
          </div>
        )}
        {blockers.length > 0 && (
          <div className="wrap blockers" role="status">
            <b>Before you continue:</b> {blockers.join(' ')}
          </div>
        )}
      </header>
      {confirmSim && secondary && (
        <Dialog
          title={secondary.title}
          onClose={() => setConfirmSim(false)}
          footer={
            <>
              <button className="btn" onClick={() => setConfirmSim(false)} data-autofocus>
                {secondary.cancel}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setConfirmSim(false);
                  // Finish a game in progress first; the sim then plays everything else.
                  live.finish(false);
                  run(secondary.fn, secondary.then, secondary.wait);
                }}
              >
                {secondary.ok}
              </button>
            </>
          }
        >
          <p style={{ margin: 0 }}>{secondary.body}</p>
        </Dialog>
      )}

      <main className="wrap">
        {/* A screen that breaks while drawing says so and leaves the bar above it working: uncaught, one bad row
            blanks the whole app. Keyed by the screen, so moving to another starts clean. */}
        <h1 className="visually-hidden">{SCREEN_NAMES[route.view]}</h1>
        <TabBoundary key={route.view} name={SCREEN_NAMES[route.view]}>
          {route.view === 'home' && (hasJob ? <Home league={league} /> : <SpectatorHome league={league} />)}
          {route.view === 'roster' &&
            (hasJob ? (
              <Roster league={league} teamId={teamOr(route.teamId)} />
            ) : (
              <PublicRoster league={league} teamId={teamOr(route.teamId)} />
            ))}
          {route.view === 'cap' &&
            (hasJob ? <Finances league={league} teamId={teamOr(route.teamId)} /> : <GeneralManagers league={league} />)}
          {route.view === 'locker' && hasJob && <LockerRoom league={league} />}
          {route.view === 'inbox' && (
            <Inbox key={`${route.messageId ?? ''}:${route.focus ?? ''}`} league={league} messageId={route.messageId} />
          )}
          {route.view === 'office' &&
            (hasJob ? (
              <FrontOffice league={league} tab={route.tab} pos={route.pos} sub={route.sub} />
            ) : (
              <GeneralManagers league={league} />
            ))}
          {route.view === 'schedule' && <Schedule league={league} />}
          {route.view === 'standings' && <Standings league={league} />}
          {route.view === 'stats' && <Stats league={league} tab={route.tab} />}
          {route.view === 'playoffs' && <Playoffs league={league} />}
          {route.view === 'compare' && <Compare league={league} />}
          {route.view === 'game' && (
            <BoxScore league={league} gameId={route.gameId} onBack={() => leaveGame(route.back)} />
          )}
          {route.view === 'live' && <LiveGame league={league} />}
          {route.view === 'watch' && (
            <GameViewer
              league={league}
              gameId={route.gameId}
              onBack={() => leaveGame(route.back)}
              onBoxScore={() => nav.openGame(route.gameId)}
            />
          )}
        </TabBoundary>
      </main>

      {compareIds.length > 0 && route.view !== 'compare' && (
        <div className="compare-tray" role="region" aria-label="Comparison">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => {
              setPlayerId(null);
              navigate({ view: 'compare' });
            }}
          >
            Compare {compareIds.length} player{compareIds.length > 1 ? 's' : ''}
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => setCompareIds([])} aria-label="Clear the comparison">
            <Icon name="close" />
          </button>
        </div>
      )}

      {playerId !== null &&
        league.players[playerId] &&
        (hasJob ? (
          <PlayerCard league={league} player={league.players[playerId]} onClose={() => setPlayerId(null)} />
        ) : (
          <PublicPlayerCard league={league} player={league.players[playerId]} onClose={() => setPlayerId(null)} />
        ))}
      {staffCard?.kind === 'coach' && (league.coaches[staffCard.id] ?? league.retiredCoaches[staffCard.id]) && (
        <CoachCard
          key={staffCard.id}
          league={league}
          coach={league.coaches[staffCard.id] ?? league.retiredCoaches[staffCard.id]}
          onClose={() => setStaffCard(null)}
        />
      )}
      {staffCard?.kind === 'scout' && league.staff[staffCard.id] && (
        <ScoutCard
          key={staffCard.id}
          league={league}
          scout={league.staff[staffCard.id]}
          onClose={() => setStaffCard(null)}
        />
      )}
      {staffCard?.kind === 'medic' && league.medics[staffCard.id] && (
        <MedicCard
          key={staffCard.id}
          league={league}
          medic={league.medics[staffCard.id]}
          onClose={() => setStaffCard(null)}
        />
      )}
      {staffCard?.kind === 'gm' && league.gms[staffCard.id] && (
        <GmCard key={staffCard.id} league={league} gm={league.gms[staffCard.id]} onClose={() => setStaffCard(null)} />
      )}
      {matchup !== null && league.games.some((g) => g.id === matchup) && (
        <Matchup league={league} game={league.games.find((g) => g.id === matchup)!} onDone={() => setMatchup(null)} />
      )}
    </NavContext.Provider>
  );
}
