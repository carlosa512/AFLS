import type { Foul, GameResult, Player, Position } from '../types';
import { roughness } from './lineup';
import { temperamentOf, TRAIT_MEAN } from '../traits';

/**
 * A player is thrown out only for the NFL's reasons (spec `docs/superpowers/specs/2026-11-23-discipline-design.md`): a
 * fight after the whistle, a second unsportsmanlike conduct foul in one game (automatic, no dice) and, very rarely, a
 * flagrant hit. Every draw is on the game's own `:eject` stream, so with `on` false every other roll is unchanged.
 *
 * Fights start where the NFL's do (spec `docs/superpowers/specs/2026-11-28-who-fights-design.md`): off the foul the
 * engine already calls after a sack (`fight`: the rusher against the blocker charged with it), and off a late hit on a
 * catch or a run (`lateHit`: the tackler against the receiver, or the carrier or a blocker; `carrier` the share of run
 * fights that are with the carrier). A late hit is about eight times as common as the sack's foul, so its odds sit
 * near an eighth of `fight`'s. `lean` keeps a position from starting more than its NFL share (linebackers make most
 * tackles, yet start few fights). `fightBack` is the odds the other man swings back; a quarterback never fights.
 * `flagrant` is the odds an accepted personal foul is judged flagrant. Starting odds from `docs/research/discipline.md`;
 * the discipline check tunes them.
 */
/**
 * The league's dangerous fouls, the spec's three: the review counts them in a pattern (`reviewWeek`) and a flagrant one
 * can put a man out. One list for both.
 */
export const DANGEROUS_FOULS: readonly Foul[] = ['roughingPasser', 'unnecessaryRoughness', 'faceMask'];

export const EJECT: {
  on: boolean;
  fight: number;
  fightBack: number;
  lateHit: { catch: number; run: number };
  carrier: number;
  lean: Partial<Record<Position, number>>;
  flagrant: Partial<Record<Foul, number>>;
} = {
  on: true,
  fight: 0.0375,
  fightBack: 0.45,
  lateHit: { catch: 0.035, run: 0.00625 },
  carrier: 0.35,
  lean: { LB: 0.2 },
  // Face mask took horse collar's place in the list. Horse collar was called 0.0005 a tackled play and judged flagrant
  // 0.013 of the time (6.5e-6 a play); face mask is called 0.0029 (`FACE_MASK` in gameSim.ts), so 0.0022 keeps the
  // expected flagrant ejections a season where they were (0.0029 x 0.0022 = 6.4e-6).
  flagrant: { roughingPasser: 0.017, unnecessaryRoughness: 0.017, faceMask: 0.0022 },
};

/** One man thrown out, as a game's result keeps him. */
export type Ejection = NonNullable<GameResult['ejections']>[number];

/** How much more or less likely a man at his position is to start a fight than the trigger's odds say. */
export const fightLean = (p: Player): number => EJECT.lean[p.position] ?? 1;

/**
 * Whether this ejection is the man who started a fight. A game played before fights were paired names no other man:
 * its fight reads as started by its man, alone.
 */
export function startedFight(e: Pick<Ejection, 'why' | 'started' | 'with'>): boolean {
  return e.why === 'fight' && (e.started === true || e.with === undefined);
}

/** A short temper starts it and keeps it going: about ±3 across the league's range. */
export const hotHead = (p: Player) => Math.exp(-0.28 * (temperamentOf(p) - TRAIT_MEAN));

/** A dirty player's hit is the one the league calls flagrant (the same lean as the late hit itself). */
export const flagrantLean = (p: Player) => Math.exp(-0.06 * (roughness(p) - 11));
