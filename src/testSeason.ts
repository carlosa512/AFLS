import { playWeek } from './engine/league';
import type { League } from './engine/types';

/**
 * Hands the event loop back once, so a test worker can read the runner's replies. The runner gives a progress call 60 s;
 * a setup (`beforeAll`) that plays a season in one stretch can run past that on a slow CI machine, and the run then
 * fails with every test green (`Timeout calling "onTaskUpdate"`). `vitest.setup.ts` does this between tests; a long
 * setup does it itself, once a week played.
 */
export const tick = () => new Promise<void>((done) => setTimeout(done, 0));

/** `simToEndOfSeason` for a test's setup: the same season, with a `tick` after each week. */
export async function playOutSeason(league: League): Promise<void> {
  while (league.phase !== 'complete') {
    playWeek(league);
    await tick();
  }
}
