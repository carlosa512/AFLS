/**
 * The editor of SNN's college tile (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`, "SNN"): the
 * class's semifinals in the wild card round's edition and its title game in the divisional round's. A tile and never the
 * lead. It tells who won and went on and the prospects who stood out, by their line over `COLLEGE.standout` for their
 * position or an honor held by a man who played: buzz only, so a game with nobody to praise files nothing. Mail-side
 * only: public facts, nothing drawn, nothing in the sim reads it. Its words are `snnCollegeVoice.ts`.
 */
import { COLLEGE_WEEKS } from './college';
import { boardRankAt } from './collegeBoard';
import { honorsOf } from './collegeHonors';
import { COLLEGE } from './collegeTuning';
import type { Candidate } from './snnWeek';
import type { CollegeLine, CollegeRound, CollegeStat, League, Player } from './types';
import { isWatched } from './watch';

/** What a college story reads (`Candidate.college`). Games hold indexes into `ORIGINS`; standouts are player ids. */
export interface CollegeFacts {
  round: 'semi' | 'final';
  games: { winner: number; loser: number; winnerScore: number; loserScore: number }[];
  standouts: number[];
}

/** Most prospects a story names. */
export const MAX_NAMED = 3;
/** Stakes a school with a prospect on the reader's watch list adds (the ranking inside tier 3). */
const WATCH_STAKES = 0.25;

const ROUND_OF_WEEK: Record<number, 'semi' | 'final'> = {
  [COLLEGE_WEEKS.semi]: 'semi',
  [COLLEGE_WEEKS.final]: 'final',
};

/** A line clears the bar for his position when any one stat reaches its minimum. */
export function clearsBar(p: Player, line: CollegeLine | null | undefined): boolean {
  const bar = COLLEGE.standout[p.position];
  if (!line || !bar) return false;
  return (Object.entries(bar) as [CollegeStat, number][]).some(([stat, min]) => (line[stat] ?? 0) >= min);
}

/** The line of his school's game in this round (null when he did not play it or the school was not in it). */
export function lineIn(l: League, playerId: number, week: number, round: CollegeRound): CollegeLine | null {
  const season = l.college;
  const cp = season?.prospects[playerId];
  if (!season || !cp) return null;
  const k = season.schools[cp.school].games.findIndex((g) => g.week === week && g.round === round);
  return k < 0 ? null : (cp.lines[k] ?? null);
}

/** The edition's college candidate for this week: none outside the two rounds, none with nobody to praise. */
export function collegeCandidates(l: League, week: number, have: Set<string>): Candidate[] {
  const round = ROUND_OF_WEEK[week];
  const season = l.college;
  if (!round || !season || season.revealed < week) return [];
  const key = `college:${l.season}:${round}`;
  if (have.has(key)) return [];
  // Each game is stored on both schools: take it from the winner's side.
  const games: CollegeFacts['games'] = [];
  const playing = new Set<number>();
  season.schools.forEach((s, i) => {
    for (const g of s.games) {
      if (g.week !== week || g.round !== round) continue;
      playing.add(i);
      if (g.us > g.them && g.opp >= 0)
        games.push({ winner: s.origin, loser: g.opp, winnerScore: g.us, loserScore: g.them });
    }
  });
  if (!games.length) return [];
  const class_ = l.draftClass.map((id) => l.players[id]).filter((p) => p && season.prospects[p.id]);
  const named = class_
    .filter((p) => playing.has(season.prospects[p.id].school))
    .filter((p) => {
      const line = lineIn(l, p.id, week, round);
      return !!line && (clearsBar(p, line) || honorsOf(season, p.id).length > 0);
    })
    .map((p) => ({ id: p.id, rank: boardRankAt(l, p, week) || 999 }))
    .sort((a, b) => a.rank - b.rank || a.id - b.id)
    .slice(0, MAX_NAMED)
    .map((x) => x.id);
  if (!named.length) return [];
  const watched = class_.some((p) => playing.has(season.prospects[p.id].school) && isWatched(l, p.id));
  return [
    {
      key,
      kind: 'college',
      angle: round,
      tier: 3,
      clubId: -1,
      teams: [],
      stakes: 0.5 + (watched ? WATCH_STAKES : 0),
      college: { round, games: games.sort((a, b) => a.winner - b.winner), standouts: named },
    },
  ];
}
