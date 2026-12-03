import { collegeCard } from '../../engine/collegeView';
import { riseCall } from '../../engine/draftRead';
import { yearsLeft } from '../../engine/finance/contract';
import { POSITIONS, type League, type Player } from '../../engine/types';
import { toggleWatch, watchList } from '../../engine/watch';
import { CallPill, collegeHonorWords, Move } from '../college';
import { Panel, PlayerLink, SortTh, sortRows, TeamLink, useSort } from '../components';
import { Icon } from '../icons';
import { Ovr, seenOvr } from '../scouting';
import { store } from '../store';

type ProspectSort = 'player' | 'pos' | 'school' | 'rank' | 'move' | 'honors' | 'call';
type ProSort = 'player' | 'team' | 'pos' | 'ovr' | 'years' | 'available';

const CALL_ORDER = { real: 1, overdone: 2, hype: 3 } as const;

function Remove({ player }: { player: Player }) {
  return (
    <button
      className="btn btn-sm"
      aria-label={`Take ${player.firstName} ${player.lastName} off your watch list`}
      title="Take him off your watch list"
      onClick={() => store.mutate((l) => void toggleWatch(l, player.id))}
    >
      <Icon name="close" />
    </button>
  );
}

/** The director's own picks carry a small mark. */
function DirectorMark() {
  return (
    <span className="director-mark" title="The director's pick">
      <Icon name="star" label="The director's pick" />
    </span>
  );
}

/** What a pro's availability reads as: a free agent, on waivers, a deal that is up, or under contract. */
function availability(league: League, p: Player): string {
  if (p.teamId === null) return p.waiver ? 'On waivers' : 'Free agent';
  if (p.contract && yearsLeft(p.contract, league.season) === 0) return 'Contract is up';
  return 'Under contract';
}

/** The GM's own list (spec "The watch list"): prospects of the class and pros on other teams, yours to add to and take off. */
export function WatchList({ league }: { league: League }) {
  const [pSort, onPSort] = useSort<ProspectSort>({ key: 'rank', desc: false });
  const [oSort, onOSort] = useSort<ProSort>({ key: 'ovr', desc: true });
  const entries = watchList(league);
  const byDirector = new Set(entries.filter((e) => e.by === 'director').map((e) => e.playerId));
  const players = entries.map((e) => league.players[e.playerId]);
  const inClass = new Set(league.draftClass);
  const prospects = players.filter((p) => inClass.has(p.id));
  const pros = players.filter((p) => !prospects.includes(p));

  const cardOf = new Map(prospects.map((p) => [p.id, collegeCard(league, p)]));
  const callOf = new Map(prospects.map((p) => [p.id, riseCall(league, p, 0)]));
  const prospectRows = sortRows(prospects, pSort, (p, key) => {
    const c = cardOf.get(p.id);
    switch (key) {
      case 'player':
        return `${p.lastName} ${p.firstName}`.toLowerCase();
      case 'pos':
        return POSITIONS.indexOf(p.position);
      case 'school':
        return c?.school ?? '';
      case 'rank':
        return c?.rank ?? 9999;
      case 'move':
        return c?.moveSinceKickoff ?? 0;
      case 'honors':
        return c?.honors.length ?? 0;
      case 'call':
        return callOf.get(p.id) ? CALL_ORDER[callOf.get(p.id)!.call] : 9;
    }
  });
  const proRows = sortRows(pros, oSort, (p, key) => {
    switch (key) {
      case 'player':
        return `${p.lastName} ${p.firstName}`.toLowerCase();
      case 'team':
        return p.teamId === null ? '' : league.teams[p.teamId].abbrev;
      case 'pos':
        return POSITIONS.indexOf(p.position);
      case 'ovr':
        return seenOvr(league, p);
      case 'years':
        return p.contract ? yearsLeft(p.contract, league.season) : -1;
      case 'available':
        return availability(league, p);
    }
  });

  return (
    <div className="stack">
      <Panel title="Prospects">
        {prospectRows.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            {league.college ? 'No prospects on your list.' : 'Prospects return when the next class arrives at kickoff.'}
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <SortTh label="Player" k="player" sort={pSort} onSort={onPSort} desc={false} className="sticky-col" />
                  <SortTh label="Pos" k="pos" sort={pSort} onSort={onPSort} desc={false} />
                  <SortTh label="School" k="school" sort={pSort} onSort={onPSort} desc={false} />
                  <SortTh label="Consensus" k="rank" sort={pSort} onSort={onPSort} desc={false} className="num" />
                  <SortTh label="Since kickoff" k="move" sort={pSort} onSort={onPSort} />
                  <SortTh label="Honors" k="honors" sort={pSort} onSort={onPSort} />
                  <SortTh label="Our call" k="call" sort={pSort} onSort={onPSort} desc={false} />
                  <th className="sticky-end" />
                </tr>
              </thead>
              <tbody>
                {prospectRows.map((p) => {
                  const c = cardOf.get(p.id);
                  const call = callOf.get(p.id);
                  return (
                    <tr key={p.id}>
                      <td className="sticky-col">
                        <PlayerLink league={league} player={p} avatar={32} />
                        {byDirector.has(p.id) && <DirectorMark />}
                      </td>
                      <td>{p.position}</td>
                      <td>{c?.school ?? <span className="muted">–</span>}</td>
                      <td className="num">{c?.rank ?? <span className="muted">–</span>}</td>
                      <td>{c ? <Move places={c.moveSinceKickoff} /> : <span className="muted">–</span>}</td>
                      <td>
                        {c && c.honors.length ? (
                          c.honors.map(collegeHonorWords).join(', ')
                        ) : (
                          <span className="muted">–</span>
                        )}
                      </td>
                      <td>{call ? <CallPill call={call} /> : <span className="muted">–</span>}</td>
                      <td className="sticky-end">
                        <Remove player={p} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Pros">
        {proRows.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No pros on your list.
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <SortTh label="Player" k="player" sort={oSort} onSort={onOSort} desc={false} className="sticky-col" />
                  <SortTh label="Team" k="team" sort={oSort} onSort={onOSort} desc={false} />
                  <SortTh label="Pos" k="pos" sort={oSort} onSort={onOSort} desc={false} />
                  <SortTh label="OVR" k="ovr" sort={oSort} onSort={onOSort} className="num" />
                  <SortTh label="Years left" k="years" sort={oSort} onSort={onOSort} className="num" />
                  <SortTh label="Availability" k="available" sort={oSort} onSort={onOSort} desc={false} />
                  <th className="sticky-end" />
                </tr>
              </thead>
              <tbody>
                {proRows.map((p) => (
                  <tr key={p.id}>
                    <td className="sticky-col">
                      <PlayerLink league={league} player={p} avatar={32} />
                      {byDirector.has(p.id) && <DirectorMark />}
                    </td>
                    <td>
                      {p.teamId === null ? (
                        <span className="muted">–</span>
                      ) : (
                        <TeamLink team={league.teams[p.teamId]} chip />
                      )}
                    </td>
                    <td>{p.position}</td>
                    <td className="num">
                      <Ovr league={league} player={p} />
                    </td>
                    <td className="num">
                      {p.contract ? yearsLeft(p.contract, league.season) : <span className="muted">–</span>}
                    </td>
                    <td>{availability(league, p)}</td>
                    <td className="sticky-end">
                      <Remove player={p} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
