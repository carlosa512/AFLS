/**
 * The moment before your game: both teams' colors slide in, the visitors first, with their records and the week. It
 * goes by itself; a tap or a key skips it. The game is drawn under it meanwhile.
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import { ROUND_NAMES } from '../../engine/season/playoffs';
import type { Game, League } from '../../engine/types';
import { badgeOn } from '../color';
import { weekLabel } from '../format';
import { recordBefore } from '../gameRead';
import { recordText } from '../../engine/words';

export const MATCHUP_MS = 1500;

export function Matchup({ league, game, onDone }: { league: League; game: Game; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const finish = () => done.current();
    const timer = setTimeout(finish, MATCHUP_MS);
    document.addEventListener('keydown', finish, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', finish, true);
    };
  }, []);
  const week = game.playoffRound ? ROUND_NAMES[game.playoffRound] : weekLabel(game.week);
  return (
    <div className="matchup-screen" role="dialog" aria-label={`Your game, ${week}`} onClick={onDone}>
      {[game.awayId, game.homeId].map((id) => {
        const team = league.teams[id];
        const { bg, ink } = badgeOn(team.colors[0]);
        return (
          <div
            key={id}
            className="mu-side"
            style={{ '--mu-bg': bg, '--mu-ink': ink, '--mu-trim': team.colors[1] } as CSSProperties}
          >
            <span className="mu-chip">{team.abbrev}</span>
            <strong>{team.name}</strong>
            <span>{recordText(recordBefore(league, id, game))}</span>
          </div>
        );
      })}
      <span className="mu-week">{week}</span>
    </div>
  );
}
