import { COLLEGE, COLLEGE_WEEKS } from './collegeTuning';
import type { League } from './types';

/**
 * How much of today's spring film the league has on the class: `COLLEGE.film.kickoff` at kickoff, all of it once the
 * title game is revealed (week 20). 1 with no college season (a class made the old way), so nothing changes for it.
 */
export function collegeFilm(league: League): number {
  const c = league.college;
  if (!c) return 1;
  return COLLEGE.film.kickoff + (1 - COLLEGE.film.kickoff) * Math.min(1, c.revealed / COLLEGE_WEEKS.final);
}
