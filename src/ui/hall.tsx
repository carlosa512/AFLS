import { hallMember } from '../engine/hall';
import type { Coach, League } from '../engine/types';

/**
 * A coach's place in the Hall: as a coach, or as the player he was (a player elected never goes on the coaches' ballot,
 * so one man has one class and one mark).
 */
export function coachHall(league: League, c: Coach) {
  return (
    hallMember(league, 'coach', c.id) ?? (c.playerId !== undefined ? hallMember(league, 'player', c.playerId) : null)
  );
}

/** The small gold tag after a Hall of Famer's name in a list; a screen reader hears "Hall of Fame". */
export function HallMark({ classOf }: { classOf: number }) {
  return (
    <span className="tag-pill hall" title={`Hall of Fame, Class of ${classOf}`}>
      <span aria-hidden="true">HOF</span>
      <span className="visually-hidden">Hall of Fame</span>
    </span>
  );
}

/** The gold pill that opens a member's honors row on his card. */
export function HallPill({ classOf, firstBallot }: { classOf: number; firstBallot?: boolean }) {
  return (
    <span className="tag-pill hall" title={firstBallot ? 'First ballot' : undefined}>
      Hall of Fame {classOf}
    </span>
  );
}
