/**
 * The loading screen over a real wait: a week played, a sim ahead, a step of the offseason, a new career. The work runs
 * on the page itself, so nothing here can move while a week is being played but what the browser moves by itself: the
 * ball turns on a CSS transform. It leaves the moment the work is done, and shows a bar only for a job that hands back
 * between its parts (`mutateInParts` in `store.ts`), because only that one can say how far along it is.
 */
import { useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { gamesInWeek } from '../engine/league';
import { FA_DAYS } from '../engine/offseason';
import type { Game, League } from '../engine/types';
import { badgeOn } from './color';
import { weekLabel } from './format';

export interface LoadingInfo {
  /** The season or the moment, over the title. */
  eyebrow: string;
  title: string;
  line?: string;
  /** How much of it is done, 0 to 1. */
  done?: number;
  /** The team whose colors it wears. */
  colors?: [string, string];
}

type Shown = LoadingInfo & { leaving?: boolean };
let shown: Shown | null = null;
const listeners = new Set<() => void>();
const show = (next: Shown | null) => {
  shown = next;
  for (const l of listeners) l();
};

/** How long it takes to fade once the work is done (`ld-out` in styles.css). */
const LEAVE_MS = 180;

/** Once what is on screen has been drawn. A page in the background draws nothing, so a clock stands in for it there. */
const painted = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve));
    setTimeout(resolve, 100);
  });

/** Turns the page under the screen off, so no tap or key lands on a league halfway through a week. */
function cover(on: boolean) {
  const page = typeof document === 'undefined' ? null : document.getElementById('root');
  if (page) page.inert = on;
}

export const loading = {
  get: () => shown,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Work is running under the screen. */
  busy: () => !!shown && !shown.leaving,

  /**
   * Shows the screen, does the work and takes the screen away, whatever the work did. `work` is one job, or a job in
   * parts that hands back what to show next. One at a time: a second one asked for meanwhile does nothing.
   */
  async run(info: LoadingInfo, work: () => void | Iterable<LoadingInfo>): Promise<void> {
    if (loading.busy()) return;
    const focused = typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null);
    show(info);
    cover(true);
    try {
      await painted();
      const parts = work();
      if (parts)
        for (const next of parts) {
          show(next);
          await painted();
        }
      // The screen it leads to is drawn before this one lifts off it.
      await painted();
    } finally {
      cover(false);
      if (focused?.isConnected) focused.focus({ preventScroll: true });
      const last: Shown = { ...(shown ?? info), leaving: true };
      show(last);
      setTimeout(() => shown === last && show(null), LEAVE_MS);
    }
  },
};

// ───────────── what it says ─────────────

const of = (league: League) => ({ colors: league.teams[league.userTeamId].colors });

/** The week about to be played, or the rest of it when your own game has just ended. */
export function weekWait(league: League, yours?: Game): LoadingInfo {
  const games = gamesInWeek(league).filter((g) => !g.result && g.id !== yours?.id).length;
  const label = weekLabel(league.week);
  const week = league.phase === 'regular' ? label : label === 'Championship' ? 'the title game' : `the ${label} round`;
  const off = league.phase === 'regular' ? league.teams.length - 2 * gamesInWeek(league).length : 0;
  const line = yours
    ? games > 0 && (games === 1 ? '1 other game' : `${games} other games`)
    : [games === 1 ? '1 game' : `${games} games`, off > 0 && `${off} teams off`].filter(Boolean).join(' · ');
  return {
    ...of(league),
    eyebrow: `${league.season} season`,
    title: `${yours ? 'Finishing' : 'Playing'} ${week}`,
    line: line || undefined,
  };
}

/** One step of the offseason, or the end of the draft. */
export function offseasonStepWait(league: League, title: string): LoadingInfo {
  const season = league.phase === 'complete' ? league.season + 1 : league.season;
  return { ...of(league), eyebrow: `${season} offseason`, title };
}

const LAST = { regular: 18, playoffs: 22 };

/** The weeks of a sim ahead that starts now: what to show before each, and once the last is played. */
export function weeksAhead(start: League): (now: League) => LoadingInfo {
  const { week, phase } = start;
  const last = phase === 'playoffs' ? LAST.playoffs : LAST.regular;
  return (now) =>
    now.phase === phase
      ? { ...weekWait(now), done: (now.week - week) / (last - week + 1) }
      : {
          ...of(now),
          eyebrow: `${now.season} season`,
          title: phase === 'playoffs' ? 'Season done' : 'Regular season done',
          done: 1,
        };
}

/** Where an offseason sim is: the steps of the calendar, each free-agency day one of them. */
export function offseasonWait(league: League): LoadingInfo {
  const steps: [string, number] =
    league.phase === 'resign'
      ? ['Re-sign window', 1]
      : league.phase === 'freeAgency'
        ? [`Free agency, day ${league.faDay}`, 1 + league.faDay]
        : league.phase === 'draft'
          ? ['The draft', 2 + FA_DAYS]
          : league.phase === 'preseason'
            ? ['Training camp', 3 + FA_DAYS]
            : league.phase === 'regular'
              ? ['Week 1', 4 + FA_DAYS]
              : ['Opening the offseason', 0];
  return { ...offseasonStepWait(league, steps[0]), done: steps[1] / (4 + FA_DAYS) };
}

/** A sim in parts, saying after each where it is. */
export function* inParts(parts: Iterable<void>, say: () => LoadingInfo): Generator<LoadingInfo, void> {
  for (const _ of parts) yield say();
}

// ───────────── the screen ─────────────

/** The game's football, as on its icon. */
export function Football({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <g transform="rotate(-38 32 32)">
        <ellipse cx="32" cy="32" rx="28" ry="16.5" fill="#b4602f" />
        <path
          d="M14 32h36M23 28v8M29 28v8M35 28v8M41 28v8"
          fill="none"
          stroke="#f4f1ea"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function LoadingScreen({ info }: { info: Shown }) {
  const { bg, ink } = badgeOn(info.colors?.[0] ?? '#151a21');
  return (
    <div
      className={info.leaving ? 'loading-screen ld-leaving' : 'loading-screen'}
      style={{ '--ld-bg': bg, '--ld-ink': ink } as CSSProperties}
      role="status"
    >
      <Football className="ld-ball" />
      <div className="ld-text">
        <span className="ld-eyebrow">{info.eyebrow}</span>
        <strong className="ld-title">{info.title}</strong>
        {info.done !== undefined && (
          <span
            className="ld-bar"
            role="progressbar"
            aria-label={info.title}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(info.done * 100)}
          >
            <i style={{ transform: `scaleX(${Math.min(1, info.done)})` }} />
          </span>
        )}
        {info.line && <span className="ld-line">{info.line}</span>}
      </div>
    </div>
  );
}

/** Drawn once beside the app, on the body, so turning the page off leaves it on. */
export function LoadingHost() {
  const info = useSyncExternalStore(loading.subscribe, loading.get);
  return info && createPortal(<LoadingScreen info={info} />, document.body);
}
