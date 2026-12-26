/**
 * What a screen may show of a prospect's college season (Task 11 renders it): his school's year, his line, honors and
 * where the consensus has him, through the weeks revealed so far and nothing past them. Public facts only: no film
 * ratings, no hype, no strength. Once the draft is over the same card reads the record he kept (`Player.college`).
 */
import { lineThrough } from './college';
import { boardRankAt, boardRankNow, finishThrough } from './collegeBoard';
import { honorsOf } from './collegeHonors';
import { ORIGINS } from './data/origins';
import type { CollegeFinish, CollegeHonor, CollegeLine, League, Player } from './types';
import { recordText } from './words';

export interface CollegeCardView {
  school: string;
  /** "9-3". */
  record: string;
  finish: CollegeFinish;
  line: CollegeLine;
  honors: CollegeHonor[];
  /** The consensus rank (1 = best). */
  rank: number;
  /** Places gained since kickoff: positive is up the board. */
  moveSinceKickoff: number;
}

export function collegeCard(league: League, p: Player): CollegeCardView | null {
  const season = league.college;
  const cp = season?.prospects[p.id];
  if (season && cp) {
    const week = season.revealed;
    const school = season.schools[cp.school];
    const played = school.games.filter((g) => g.week <= week);
    const w = played.filter((g) => g.us > g.them).length;
    // Past the title game the consensus settles (new league year, draft day): rank from what it holds now.
    const rank = week >= 20 ? boardRankNow(league, p) : boardRankAt(league, p, week);
    return {
      school: ORIGINS[school.origin].name,
      record: recordText({ w, l: played.length - w }),
      finish: finishThrough(school, week),
      line: lineThrough(season, p.id, week),
      // The honors are told at week 15.
      honors: week >= 15 ? honorsOf(season, p.id) : [],
      rank,
      moveSinceKickoff: (cp.kickoffRank ?? rank) - rank,
    };
  }
  const c = p.college;
  if (!c) return null;
  return {
    school: ORIGINS[c.school].name,
    record: recordText(c),
    finish: c.finish,
    line: c.line,
    honors: c.honors,
    rank: c.rankDraft,
    moveSinceKickoff: c.rankKickoff - c.rankDraft,
  };
}

/** A prospect, or a rookie drafted this league year before his first kickoff, shows his college card. */
export function showsCollege(league: League, p: Player): boolean {
  if (league.college?.prospects[p.id]) return true;
  return !!p.college && p.draft?.season === league.season && (league.phase === 'draft' || league.phase === 'preseason');
}
