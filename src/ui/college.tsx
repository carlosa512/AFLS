/**
 * The college season on screens (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`, "The card"):
 * a prospect's school, record, line, honors, consensus rank and our director's call, the watch toggle and the move
 * marks the board and the Watch list share. Public facts and our own read only; `collegeView.ts` holds the fog.
 */
import { boardRankAt } from '../engine/collegeBoard';
import { COLLEGE_WEEKS } from '../engine/college';
import { LINE_STATS } from '../engine/collegeLines';
import { collegeCard, type CollegeCardView } from '../engine/collegeView';
import { riseCall, type RiseCall, type RiseReason } from '../engine/draftRead';
import { AWARD_LABEL } from '../engine/draftNotesVoice';
import { canWatch, isWatched, toggleWatch } from '../engine/watch';
import type { CollegeFinish, CollegeHonor, CollegeStat, League, Player } from '../engine/types';
import { TipPill } from './components';
import { Icon } from './icons';
import { store } from './store';

/** The combine is run when free agency opens: before that a prospect's drills are not in. */
export const combineOpen = (league: League): boolean =>
  !['regular', 'playoffs', 'complete', 'resign'].includes(league.phase);

const STAT_LABEL: Record<CollegeStat, string> = {
  cmp: 'Completions',
  att: 'Attempts',
  passYds: 'Passing yards',
  passTd: 'Passing TDs',
  int: 'Interceptions',
  rushAtt: 'Carries',
  rushYds: 'Rushing yards',
  rushTd: 'Rushing TDs',
  rec: 'Catches',
  recYds: 'Receiving yards',
  recTd: 'Receiving TDs',
  gs: 'Starts',
  tkl: 'Tackles',
  tfl: 'Tackles for loss',
  sacks: 'Sacks',
  defInt: 'Interceptions',
  pd: 'Passes defensed',
  fgm: 'Field goals made',
  fga: 'Field goals tried',
  fgLong: 'Longest field goal',
  punts: 'Punts',
  puntAvg: 'Punt average',
};

const FINISH_WORDS: Record<CollegeFinish, string> = {
  champion: 'Won the title',
  final: 'Lost the final',
  semi: 'Lost in the semifinals',
  quarter: 'Lost in the quarterfinals',
  first: 'Lost in the first round',
  none: 'Missed the playoffs',
};

/** His school's finish in words. In season, "none" only means the bracket has not been reached or has not played. */
function finishWords(card: CollegeCardView, over: boolean): string | null {
  return card.finish === 'none' && !over ? null : FINISH_WORDS[card.finish];
}

const honorWords = (h: CollegeHonor): string =>
  'award' in h ? AWARD_LABEL[h.award] : `${h.team === 1 ? 'First' : 'Second'}-team All-America`;

const CALL_WORDS = { real: 'Real', hype: 'Hype', overdone: 'Overdone' } as const;
const REASON_TIP: Record<RiseReason, string> = {
  honor: 'An honor moved him.',
  run: 'His school’s playoff run moved him.',
  line: 'A big game moved him.',
  stronger: 'Our film shows him getting better.',
  same: 'Our film shows no real change.',
  slipped: 'Our film shows him slipping.',
};

/** The director's call on a move, as a pill: real or hype for a rise, real or overdone for a fall. */
export function CallPill({ call }: { call: RiseCall }) {
  const good = call.move > 0 ? call.call === 'real' : call.call === 'overdone';
  return (
    <TipPill className={good ? 'tag-good' : 'tag-warn'} tip={REASON_TIP[call.reason]}>
      {CALL_WORDS[call.call]}
    </TipPill>
  );
}

/** Places gained since kickoff (or in a week): up is toward the top of the board. */
export function Move({ places, title }: { places: number; title?: string }) {
  if (places === 0)
    return (
      <span className="muted" title={title}>
        –
      </span>
    );
  const up = places > 0;
  return (
    <span className={`tag-pill move-pill ${up ? 'tag-good' : 'tag-warn'}`} title={title}>
      <Icon name={up ? 'caret-up' : 'caret-down'} label={up ? 'Up' : 'Down'} />
      {Math.abs(places)}
    </span>
  );
}

/** Places gained in the last revealed week, or null before the first week or after the title game. */
export function weekMove(league: League, p: Player): number | null {
  const week = league.college?.revealed ?? 0;
  if (week < 1 || week >= COLLEGE_WEEKS.final || !league.college?.prospects[p.id]) return null;
  return boardRankAt(league, p, week - 1) - boardRankAt(league, p, week);
}

/** Whether the board shows the season's weekly columns: while the class is still playing. */
export const inCollegeSeason = (league: League): boolean =>
  !!league.college && league.college.revealed < COLLEGE_WEEKS.final;

/** Add or take off the watch list, for anyone a toggle could add or already on it. `short` is the eye alone. */
export function WatchToggle({ league, player, short }: { league: League; player: Player; short?: boolean }) {
  const on = isWatched(league, player.id);
  if (!on && !canWatch(league, player)) return null;
  return (
    <button
      className={short ? 'btn btn-sm watch-short' : 'btn btn-sm'}
      aria-pressed={on}
      aria-label={short ? 'On your watch list' : undefined}
      title={on ? 'Take him off your watch list' : 'Add him to your watch list'}
      onClick={() => store.mutate((l) => void toggleWatch(l, player.id))}
    >
      <Icon name="eye" /> {!short && (on ? 'Watching' : 'Watch')}
    </button>
  );
}

/** His school and season in one line, for the card after he is in the league and for a retired player's draft. */
export function CollegeLine({ league, player: p }: { league: League; player: Player }) {
  const card = collegeCard(league, p);
  if (!card) return null;
  const finish = finishWords(card, true);
  return (
    <p className="muted small" style={{ margin: 0 }}>
      {card.school}, {card.record}
      {finish ? `, ${finish.toLowerCase()}` : ''}. Consensus No. {card.rank} on draft day.
    </p>
  );
}

/** The open College section's body: where he played, his line so far, his honors, where the consensus has him. */
export function CollegeSection({ league, player: p }: { league: League; player: Player }) {
  const card = collegeCard(league, p);
  if (!card) return null;
  const over = !league.college || league.college.revealed >= COLLEGE_WEEKS.final;
  const finish = finishWords(card, over);
  const call = league.college?.prospects[p.id] ? riseCall(league, p, 0) : null;
  const stats = LINE_STATS[p.position].filter((s) => card.line[s] !== undefined);
  return (
    <>
      <div className="facts">
        <span className="fact">
          <span className="eyebrow">School</span>
          <b>{card.school}</b>
        </span>
        <span className="fact">
          <span className="eyebrow">Record</span>
          <b className="num">{card.record}</b>
        </span>
        {finish && (
          <span className="fact">
            <span className="eyebrow">Playoffs</span>
            <b>{finish}</b>
          </span>
        )}
        <span className="fact">
          <span className="eyebrow">Consensus</span>
          <b className="num">#{card.rank}</b> <Move places={card.moveSinceKickoff} />
        </span>
        {call && (
          <span className="fact">
            <span className="eyebrow">Our call</span>
            <CallPill call={call} />
          </span>
        )}
      </div>
      {stats.length > 0 && (
        <div className="facts" aria-label="His season">
          {stats.map((s) => (
            <span key={s} className="fact">
              <span className="eyebrow">{STAT_LABEL[s]}</span>
              <b className="num">{card.line[s]}</b>
            </span>
          ))}
        </div>
      )}
      {card.honors.length > 0 && (
        <div className="pill-row" aria-label="College honors">
          {card.honors.map((h, i) => (
            <span key={i} className="tag-pill tag-good">
              {honorWords(h)}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

export { honorWords as collegeHonorWords };
