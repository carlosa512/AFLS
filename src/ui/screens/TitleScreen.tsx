/**
 * The front door: your stadium at night, and the way back into your career. With no career it is any team's stadium,
 * and starting one is the button that stands out.
 */
import { TEAM_SEEDS } from '../../engine/data/teams';
import { employed } from '../../engine/employment';
import { computeRecords } from '../../engine/season/standings';
import type { League, Team } from '../../engine/types';
import { TeamChip } from '../components';
import { PHASE_LABELS, recordText, resultsSeason, weekLabel } from '../format';
import { type Kept, useKept } from '../install';
import { Football } from '../loading';
import { LoadBackupButton } from '../saves';
import { plainView } from '../stadiums/gameLook';
import { ThemeSelect } from '../theme';
import { APP_VERSION } from '../version';
import { VersionTag } from '../versionHistory';
import { ZoomSelect } from '../zoom';
import { IdleField } from './BroadcastField';

/** Where the career stands: the team, the week or the step of the offseason, the record. */
export function whereYouAre(league: League): string {
  const team = league.teams[league.userTeamId];
  const when =
    league.phase === 'regular' || league.phase === 'playoffs' ? weekLabel(league.week) : PHASE_LABELS[league.phase];
  if (!employed(league)) return `Between GM jobs · ${when}`;
  const record = computeRecords(league, resultsSeason(league)).get(team.id)!;
  return `${team.city} ${team.name} · ${when} · ${recordText(record)}`;
}

const OFFLINE: Record<Kept, string> = {
  coming: 'Downloading for offline play…',
  ready: 'Ready to play offline',
  failed: 'Offline download failed',
  refused: 'This browser needs a signal to open the game',
};

/** Whose stadium a visitor with no career sees: a different one each day. */
const guest = () => TEAM_SEEDS[Math.floor(Date.now() / 86_400_000) % TEAM_SEEDS.length] as unknown as Team;

export function TitleScreen({
  league,
  onContinue,
  onNew,
}: {
  league: League | null;
  /** Into the career, the one that was here or one just loaded from a backup. */
  onContinue: () => void;
  onNew: () => void;
}) {
  const team = league ? league.teams[league.userTeamId] : guest();
  const kept = useKept();
  const view = plainView(team.abbrev, team.colors as [string, string], league?.season);
  return (
    <main className="title-screen">
      <div className="ts-stadium viewer-scene" aria-hidden="true">
        <IdleField home={team} away={team} stadium={{ ...view, look: { ...view.look, night: true } }} />
      </div>
      <div className="ts-in">
        <div className="ts-logo">
          <Football />
          <div>
            <strong>AFLS</strong>
            <span>Front Office</span>
          </div>
        </div>
        <div className="ts-menu">
          {league && (
            <button className="ts-go" onClick={onContinue}>
              {employed(league) && <TeamChip team={team} large />}
              <span>
                <strong>Continue</strong>
                <small>{whereYouAre(league)}</small>
              </span>
            </button>
          )}
          <div className="ts-two">
            <button className={league ? 'ts-btn' : 'ts-btn ts-first'} onClick={onNew}>
              New career
            </button>
            <LoadBackupButton className="ts-btn" onLoaded={onContinue} />
          </div>
          {kept && (
            <p className="ts-offline" role="status">
              {OFFLINE[kept]}
            </p>
          )}
          <div className="ts-foot">
            <ThemeSelect />
            <ZoomSelect />
            <VersionTag className="ts-link" label="What's new" />
            <span className="ts-version">{APP_VERSION}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
