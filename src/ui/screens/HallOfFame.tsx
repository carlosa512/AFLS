import { useEffect, useState, type CSSProperties } from 'react';
import { holderColor, realMarks, REAL_CATEGORIES, REAL_MEMBERS, type RealMember } from '../../engine/data/history';
import {
  ballotBar,
  HALL,
  hallMembers,
  lastSeason,
  playerCases,
  type HallCandidate,
  type HallVote,
} from '../../engine/hall';
import { LEADER_CATEGORIES } from '../../engine/stats';
import type { Coach, GeneralManager, League, Player, Position } from '../../engine/types';
import { Panel, PlayerLink, PositionFilter } from '../components';
import { GmLink } from '../gm';
import { CoachLink } from './Coaches';
import { teamRuns } from './PlayerCard';

/** The plaque a Records row asked for: the tab scrolls to it once it has drawn. */
let plaqueWanted: string | null = null;
export const askForPlaque = (key: string) => {
  plaqueWanted = key;
};

/** The votes a reader can look back on, newest first: a year with nobody yet eligible is no class. */
export const hallVotes = (league: League): HallVote[] =>
  (league.hall ?? []).filter((v) => v.ballot.length > 0).sort((a, b) => b.season - a.season);

const pct = (votes: number) => Math.round((votes / HALL.voters) * 100);
const ELECTS = Math.round((HALL.elect / HALL.voters) * 100);
const yearsOf = (from: number, to: number) => (from === to ? String(from) : `${from}–${to}`);
const ordinal = (n: number) =>
  `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

/** His teams in order and his years, as "PIT, DAL · 2026–2042". */
function runsText(league: League, runs: { teamId: number; from: number; to: number }[]): string {
  if (!runs.length) return '';
  const teams = [...new Set(runs.map((r) => league.teams[r.teamId].abbrev))].join(', ');
  return `${teams} · ${yearsOf(Math.min(...runs.map((r) => r.from)), Math.max(...runs.map((r) => r.to)))}`;
}

/** A coach's (as head coach) or GM's teams, in order, from his career. */
function staffRuns(kind: 'coach' | 'gm', person: Coach | GeneralManager) {
  const seasons = [...(person.career ?? [])]
    .filter((s) => kind === 'gm' || ('role' in s && s.role === 'headCoach'))
    .sort((a, b) => a.season - b.season);
  const runs: { teamId: number; from: number; to: number }[] = [];
  for (const s of seasons) {
    const last = runs.at(-1);
    if (last && last.teamId === s.teamId && last.to >= s.season - 1) last.to = s.season;
    else runs.push({ teamId: s.teamId, from: s.season, to: s.season });
  }
  return runs;
}

const coachOf = (league: League, id: number): Coach | undefined => league.retiredCoaches[id] ?? league.coaches[id];

/** Did he play, coach or run a team for us? His row is ours. */
function wasOurs(league: League, c: HallCandidate): boolean {
  const us = league.userTeamId;
  if (c.kind === 'player') {
    const p = league.players[c.id];
    return !!p && Object.values(p.statTeams ?? {}).some((teams) => teams.includes(us));
  }
  const person = c.kind === 'coach' ? coachOf(league, c.id) : league.gms[c.id];
  return !!person && staffRuns(c.kind, person).some((r) => r.teamId === us);
}

/** His share of the vote on a bar, with the line that elects. */
function VoteBar({ votes, elected }: { votes: number; elected: boolean }) {
  const share = pct(votes);
  return (
    <span className="hall-vote">
      <span
        className="meter hall-meter"
        role="img"
        aria-label={`${share}% of the vote, ${ELECTS}% elects`}
        title={`${ELECTS}% of the vote elects`}
        style={{ '--elects': `${ELECTS}%` } as CSSProperties}
      >
        <i className={elected ? 'yes' : undefined} style={{ width: `${share}%` }} />
      </span>
      <span className="num">{share}%</span>
    </span>
  );
}

/** The records a member holds: first place in a real category. */
function recordsOf(f: RealMember): string[] {
  return REAL_CATEGORIES.flatMap((cat) =>
    (['season', 'career'] as const).flatMap((span) =>
      realMarks(cat, span)[0]?.holder === f.key
        ? [`${LEADER_CATEGORIES.find((c) => c.key === cat)?.label ?? cat}, ${span === 'season' ? 'season' : 'career'}`]
        : [],
    ),
  );
}

function Plaque({ league, f }: { league: League; f: RealMember }) {
  const times = (n: number, what: string) => (n === 1 ? what : `${n}× ${what}`);
  const honors = [
    f.titles ? `${f.titles} ${f.titles === 1 ? 'title' : 'titles'}` : '',
    f.mvps ? times(f.mvps, 'MVP') : '',
    f.dpoys ? times(f.dpoys, 'Defensive Player of the Year') : '',
    f.firstTeam ? times(f.firstTeam, 'All-League') : '',
  ].filter(Boolean);
  return (
    <article className="plaque" id={`plaque-${f.key}`}>
      {f.image ? (
        <img className="plaque-picture" src={f.image} alt="" loading="lazy" />
      ) : (
        <span
          className="chip chip-jersey plaque-picture"
          style={{ '--c1': holderColor(league, f.key, f.cities) } as CSSProperties}
          aria-hidden="true"
        >
          {f.jersey}
        </span>
      )}
      <div className="plaque-body">
        <b>
          {f.position} · No. {f.jersey}
        </b>
        <span className="muted small">
          {f.cities.join(', ')} · {yearsOf(f.from, f.to)}
        </span>
        <span className="small">Class of {f.inducted}</span>
        {honors.length > 0 && <span className="small">{honors.join(' · ')}</span>}
        <span className="pill-row">
          {recordsOf(f).map((r) => (
            <span key={r} className="tag-pill">
              {r}
            </span>
          ))}
        </span>
      </div>
    </article>
  );
}

/** A Hall candidate's name, through the link that marks him. */
function Name({ league, c }: { league: League; c: HallCandidate }) {
  if (c.kind === 'player') {
    const p = league.players[c.id];
    return p ? <PlayerLink league={league} player={p} avatar /> : null;
  }
  if (c.kind === 'coach') {
    const coach = coachOf(league, c.id);
    return coach ? <CoachLink league={league} c={coach} avatar /> : null;
  }
  const gm = league.gms[c.id];
  return gm ? <GmLink league={league} gm={gm} avatar /> : null;
}

function teamsOf(league: League, c: HallCandidate): string {
  if (c.kind === 'player') {
    const p = league.players[c.id];
    return p ? runsText(league, teamRuns(p)) : '';
  }
  const person = c.kind === 'coach' ? coachOf(league, c.id) : league.gms[c.id];
  return person ? runsText(league, staffRuns(c.kind, person)) : '';
}

const posOf = (league: League, c: HallCandidate) =>
  c.kind === 'player' ? (league.players[c.id]?.position ?? '') : c.kind === 'coach' ? 'Head coach' : 'General manager';

/**
 * Retired players whose first vote is still to come and whose case would make a ballot today (`ballotBar`), the
 * strongest a ballot holds, by the class they can join.
 */
function eligibleSoon(league: League): { p: Player; classOf: number }[] {
  // The last vote held, a ballot on it or not: a player whose first vote has come and gone has had his chance.
  const latest = [...(league.hall ?? [])].sort((a, b) => b.season - a.season)[0];
  const seen = new Set((league.hall ?? []).flatMap((v) => v.ballot.map((c) => `${c.kind}:${c.id}`)));
  const read = playerCases(league);
  const bar = ballotBar(league);
  const out: { p: Player; classOf: number; score: number }[] = [];
  for (const p of Object.values(league.players)) {
    if (!p.retired || seen.has(`player:${p.id}`)) continue;
    const last = lastSeason(league, 'player', p.id);
    if (last === null) continue;
    const firstVote = last + HALL.wait;
    if (latest && latest.season >= firstVote) continue;
    const score = read(p);
    if (score >= bar) out.push({ p, classOf: firstVote + 1, score });
  }
  return out
    .sort((a, b) => b.score - a.score)
    .slice(0, HALL.ballotPlayers)
    .sort((a, b) => a.classOf - b.classOf || b.score - a.score)
    .map(({ p, classOf }) => ({ p, classOf }));
}

function BallotTable({ league, vote, kinds }: { league: League; vote: HallVote; kinds: 'player' | 'staff' }) {
  const elected = new Set(vote.elected.map((c) => `${c.kind}:${c.id}`));
  const rows = vote.ballot
    .filter((c) => (kinds === 'player') === (c.kind === 'player'))
    .sort((a, b) => b.votes - a.votes);
  if (!rows.length) return null;
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>{kinds === 'player' ? 'Pos' : 'Role'}</th>
            <th className="num">Year</th>
            <th>Vote</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={`${c.kind}:${c.id}`} className={wasOurs(league, c) ? 'is-user' : undefined}>
              <td>
                <Name league={league} c={c} />
              </td>
              <td className="muted">{posOf(league, c)}</td>
              <td className="num">{ordinal(c.year)}</td>
              <td>
                <VoteBar votes={c.votes} elected={elected.has(`${c.kind}:${c.id}`)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClassTable({
  league,
  members,
  role = 'Pos',
}: {
  league: League;
  members: (HallCandidate & { classOf?: number })[];
  role?: 'Pos' | 'Role';
}) {
  const withClass = members.some((c) => c.classOf !== undefined);
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>{role}</th>
            <th>Teams</th>
            {withClass && <th className="num">Class</th>}
            <th>Vote</th>
          </tr>
        </thead>
        <tbody>
          {members.map((c) => (
            <tr key={`${c.kind}:${c.id}`} className={wasOurs(league, c) ? 'is-user' : undefined}>
              <td>
                <Name league={league} c={c} />
              </td>
              <td className="muted">{posOf(league, c)}</td>
              <td className="small" style={{ whiteSpace: 'normal' }}>
                {teamsOf(league, c)}
              </td>
              {withClass && <td className="num">{c.classOf}</td>}
              <td>
                <span className="num">{pct(c.votes)}%</span>
                {c.year === 1 && <span className="tag-pill hall">First ballot</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The Hall of Fame: the class picked (the newest by default), its ballot, who is next, the staff, then the real members it opened with. */
export function HallOfFame({ league, classOf }: { league: League; classOf?: number }) {
  // A position at a time, up to twenty plaques: the quarterbacks first, or the position of the plaque a record asked for.
  const [pos, setPos] = useState<Position | 'ALL'>(
    () => REAL_MEMBERS.find((m) => m.key === plaqueWanted)?.position ?? 'QB',
  );
  useEffect(() => {
    const key = plaqueWanted;
    if (!key) return;
    plaqueWanted = null;
    const frame = requestAnimationFrame(() =>
      document.getElementById(`plaque-${key}`)?.scrollIntoView({ block: 'center' }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const votes = hallVotes(league);
  const vote = votes.find((v) => v.classOf === classOf) ?? votes[0];
  const players = vote?.elected.filter((c) => c.kind === 'player') ?? [];
  const soon = eligibleSoon(league);
  const staff = hallMembers(league)
    .filter((c) => c.kind !== 'player')
    .reverse();
  return (
    <>
      {vote && (
        <div className="grid-2">
          <Panel title={<h3>Class of {vote.classOf}</h3>}>
            {players.length ? (
              <ClassTable league={league} members={players} />
            ) : (
              <p className="muted" style={{ margin: 0 }}>
                No player elected.
              </p>
            )}
          </Panel>
          <Panel title={<h3>The ballot</h3>}>
            <BallotTable league={league} vote={vote} kinds="player" />
          </Panel>
        </div>
      )}
      {soon.length > 0 && (
        <Panel title={<h3>Eligible soon</h3>}>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Pos</th>
                  <th>Teams</th>
                  <th className="num">Class</th>
                </tr>
              </thead>
              <tbody>
                {soon.map(({ p, classOf: y }) => (
                  <tr
                    key={p.id}
                    className={wasOurs(league, { kind: 'player', id: p.id, votes: 0, year: 0 }) ? 'is-user' : undefined}
                  >
                    <td>
                      <PlayerLink league={league} player={p} avatar />
                    </td>
                    <td className="muted">{p.position}</td>
                    <td className="small" style={{ whiteSpace: 'normal' }}>
                      {runsText(league, teamRuns(p))}
                    </td>
                    <td className="num">{y}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <Panel title={<h3>Coaches and general managers</h3>}>
        {staff.length ? (
          <ClassTable league={league} members={staff} role="Role" />
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            None elected yet.
          </p>
        )}
        {vote?.ballot.some((c) => c.kind !== 'player') && (
          <>
            <span className="eyebrow hall-subhead">On the ballot for {vote.classOf}</span>
            <BallotTable league={league} vote={vote} kinds="staff" />
          </>
        )}
      </Panel>
      <Panel title={<h3>Earlier members</h3>} action={<PositionFilter value={pos} onChange={setPos} />}>
        <div className="plaques">
          {REAL_MEMBERS.filter((m) => pos === 'ALL' || m.position === pos).map((f) => (
            <Plaque key={f.key} league={league} f={f} />
          ))}
        </div>
      </Panel>
    </>
  );
}
