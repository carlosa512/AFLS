/**
 * The GM's own watch list (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`, "The watch list"):
 * prospects of this year's class and pros on other teams. It belongs to the user's GM, so it outlives a job change.
 * Prospects clear when the draft ends; pros roll over. Alerts read public facts only. Nothing here draws.
 */
import { employed } from './employment';
import { boardRankNow } from './collegeBoard';
import { disputeView } from './disputes';
import { adviceNeeds } from './directorAdvice';
import { fillsNeed, fitsScheme, ourProjectedPicks } from './draftRead';
import { isExpired } from './finance/contract';
import { freeAgents } from './offseason/negotiation';
import { inCollege } from './roster';
import type { League, Player, WatchEntry } from './types';

/** The director's starting list: how many in each range (spec: about 3 near our first pick, 3 day two, 4 day three). */
const SEED = { total: 10, first: 3, dayTwo: 3, dayThree: 4, window: 8, dayThreeFrom: 101 } as const;

const onYourTeam = (league: League, p: Player) => employed(league) && p.teamId === league.userTeamId;

/** The list as it reads now: nobody on your team, retired or gone. */
export function watchList(league: League): WatchEntry[] {
  return (league.watch ?? []).filter((e) => {
    const p = league.players[e.playerId];
    return !!p && !p.retired && !onYourTeam(league, p);
  });
}

export const isWatched = (league: League, playerId: number): boolean =>
  watchList(league).some((e) => e.playerId === playerId);

/** Whether a toggle could add him: not someone on your own team, not a retired player. Screens offer none where it would be refused. */
export function canWatch(league: League, p: Player): boolean {
  return !p.retired && !onYourTeam(league, p);
}

/** Add or remove one player; true when he is on the list afterwards. Never adds someone on your own team. */
export function toggleWatch(league: League, playerId: number): boolean {
  const list = (league.watch ??= []);
  const at = list.findIndex((e) => e.playerId === playerId);
  if (at >= 0) {
    list.splice(at, 1);
    return false;
  }
  const p = league.players[playerId];
  if (!p || p.retired || onYourTeam(league, p)) return false;
  list.push({ playerId, added: { season: league.season, week: league.week }, by: 'you' });
  return true;
}

/**
 * The director's starting ten at kickoff: 3 near our first projected pick (consensus rank within 8 of its spot), 3 for
 * our round 2 and 3 picks, 4 day-three players (rank 101 on) who fill a need or fit what we run. A range with no pick
 * of ours is skipped, and with several picks in a range each gets its turn. Bigger names first. Returns the new ids.
 */
export function seedWatch(league: League): number[] {
  if (!league.college) return [];
  const picks = ourProjectedPicks(league);
  const ranked = league.draftClass
    .map((id) => league.players[id])
    .filter((p): p is Player => !!p && !p.retired)
    .map((p) => ({ p, rank: boardRankNow(league, p) }))
    .filter((x) => x.rank > 0)
    .sort((a, b) => a.rank - b.rank || a.p.id - b.p.id);
  const taken = new Set((league.watch ?? []).map((e) => e.playerId));
  const added: number[] = [];
  const take = (p: Player) => {
    taken.add(p.id);
    added.push(p.id);
    (league.watch ??= []).push({ playerId: p.id, added: { season: league.season, week: league.week }, by: 'director' });
  };
  /** Round-robin across a range's picks: each takes the biggest name near its spot not yet taken. */
  const fill = (spots: number[], count: number) => {
    let left = count;
    let stuck = 0;
    for (let i = 0; spots.length && left > 0 && stuck < spots.length; i = (i + 1) % spots.length) {
      const near = ranked.find(
        (x) => !taken.has(x.p.id) && Math.abs(x.rank - spots[i]) <= SEED.window && added.length < SEED.total,
      );
      if (!near) stuck++;
      else {
        stuck = 0;
        take(near.p);
        left--;
      }
    }
  };
  fill(
    picks.filter((k) => k.round === 1).map((k) => k.overall),
    SEED.first,
  );
  fill(
    picks.filter((k) => k.round === 2 || k.round === 3).map((k) => k.overall),
    SEED.dayTwo,
  );
  if (picks.some((k) => k.round >= 4)) {
    let left: number = SEED.dayThree;
    const needs = adviceNeeds(league);
    for (const x of ranked) {
      if (left === 0 || added.length >= SEED.total) break;
      if (x.rank < SEED.dayThreeFrom || taken.has(x.p.id)) continue;
      if (fillsNeed(league, x.p, needs) || fitsScheme(league, x.p)) {
        take(x.p);
        left--;
      }
    }
  }
  return added;
}

/** The draft is over: every member of the class leaves the list (drafted or not), pros stay. */
export function clearWatchedProspects(league: League): void {
  if (!league.watch) return;
  const klass = new Set(league.draftClass);
  league.watch = league.watch.filter((e) => !klass.has(e.playerId));
}

export type WatchAlertKind = 'released' | 'shopped' | 'expiring' | 'freeAgent';
export interface WatchAlert {
  playerId: number;
  kind: WatchAlertKind;
  key: string;
}

/**
 * Watched pros who are available now, from public facts only: a release or waiver this season since he went on the list, a rumor or a public trade request, a deal ending with no new one in the re-sign
 * window, and the free-agent pool once free agency is open. Each has a key so it is told once.
 */
export function watchAlerts(league: League): WatchAlert[] {
  const out: WatchAlert[] = [];
  const pool = league.phase === 'freeAgency' ? new Set(freeAgents(league).map((p) => p.id)) : null;
  for (const e of watchList(league)) {
    const p = league.players[e.playerId];
    if (inCollege(league, p)) continue;
    const base = `watch:${league.season}:${p.id}`;
    const gone = p.teamId === null || !!p.waiver;
    // The release is told once, keyed by its own stamp: an AI team's cut in week w is read after the week turns, so
    // any release or waiver this season since he went on the list counts, while he is still unattached.
    const cuts = gone
      ? league.transactions.filter(
          (t) =>
            t.playerId === p.id &&
            (t.kind === 'release' || t.kind === 'waiver') &&
            t.season === league.season &&
            (e.added.season < league.season || t.week >= e.added.week),
        )
      : [];
    const cut = cuts.at(-1);
    if (cut)
      out.push({
        playerId: p.id,
        kind: 'released',
        key: `${base}:released:${cut.phase}:${cut.week}:${cut.day ?? 0}:${cuts.length}`,
      });
    if (
      p.teamId !== null &&
      ((league.market?.rumors ?? []).some(
        (r) => r.playerId === p.id && r.season === league.season && (r.kind === 'shopping' || r.kind === 'wantsOut'),
      ) ||
        disputeView(league, p)?.kind === 'trade')
    )
      out.push({ playerId: p.id, kind: 'shopped', key: `${base}:shopped` });
    if (league.phase === 'resign' && p.teamId !== null && p.contract && isExpired(p.contract, league.season))
      out.push({ playerId: p.id, kind: 'expiring', key: `${base}:expiring` });
    if (pool?.has(p.id)) out.push({ playerId: p.id, kind: 'freeAgent', key: `${base}:freeAgent` });
  }
  return out;
}
