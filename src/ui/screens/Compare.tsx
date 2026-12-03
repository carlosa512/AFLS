import type { ReactNode } from 'react';
import { combineOpen } from '../college';
import { relevantAttributes } from '../../engine/attributes';
import { capHit } from '../../engine/finance/contract';
import type { Attribute, League, Player } from '../../engine/types';
import { useNav } from '../App';
import { Panel, PlayerLink } from '../components';
import { thruLabel } from '../contracts';
import { ATTR_LABELS, money } from '../format';
import {
  combineRows,
  drillVerdict,
  inches,
  KnowledgeMeter,
  MakeupPills,
  makeupOf,
  Ovr,
  QuirkPills,
  quirksOf,
  potentialText,
  RangeValue,
  Stars,
  starsOf,
  viewOf,
} from '../scouting';
import { Icon } from '../icons';

/** Side by side, with the same fog as everywhere else: you compare what your scouts believe. */
export function Compare({ league }: { league: League }) {
  const nav = useNav();
  // A player who retired since he was added has no ratings to compare (`slimRetired`).
  const players = nav.compareIds.map((id) => league.players[id]).filter((p): p is Player => !!p && !p.retired);
  const views = players.map((p) => viewOf(league, p));

  if (players.length === 0) {
    return (
      <Panel title="Compare players">
        <p className="muted" style={{ margin: 0 }}>
          Choose <b>Compare</b> on a player to start.
        </p>
      </Panel>
    );
  }

  // Ratings that matter for any of them, in the first player's order of importance.
  const attrs: Attribute[] = [];
  for (const p of players) for (const a of relevantAttributes(p.position)) if (!attrs.includes(a)) attrs.push(a);

  /** Index of the single best value in a row, or -1 when there's no clear winner. */
  const bestOf = (values: (number | undefined)[], lowerIsBetter = false) => {
    const known = values.map((v, i) => [v, i] as const).filter(([v]) => v !== undefined) as [number, number][];
    if (known.length < 2) return -1;
    const sorted = [...known].sort((a, b) => (lowerIsBetter ? a[0] - b[0] : b[0] - a[0]));
    return sorted[0][0] === sorted[1][0] ? -1 : sorted[0][1];
  };

  const row = (label: string, cells: ReactNode[], best = -1) => (
    <tr key={label}>
      <th scope="row" className="sticky-col">
        {label}
      </th>
      {cells.map((c, i) => (
        <td key={i} className={i === best ? 'best' : undefined}>
          {c}
          {i === best && <span className="visually-hidden"> (best)</span>}
        </td>
      ))}
    </tr>
  );

  const drills = combineRows(players[0]);
  // A prospect's drills are not in until the combine is run (the board and the card hold the same line).
  const combineOf = (p: Player) => (league.draftClass.includes(p.id) && !combineOpen(league) ? undefined : p.combine);

  return (
    <Panel
      title="Compare players"
      action={
        <button className="btn btn-sm" onClick={nav.clearCompare}>
          Clear all
        </button>
      }
    >
      <div className="table-scroll">
        <table className="compare-table">
          <thead>
            <tr>
              <th className="sticky-col" />
              {players.map((p) => {
                const team = p.teamId !== null ? league.teams[p.teamId] : null;
                return (
                  <th key={p.id}>
                    <span className="compare-head">
                      <PlayerLink league={league} player={p} avatar={32} />
                      <span className="muted small">
                        {p.position} · {team ? team.abbrev : p.scouting && !p.draft ? 'Prospect' : 'Free agent'}
                      </span>
                      <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => nav.toggleCompare(p.id)}
                        aria-label={`Remove ${p.firstName} ${p.lastName} from the comparison`}
                      >
                        Remove
                      </button>
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {row(
              'Overall',
              players.map((p) => <Ovr league={league} player={p} />),
              bestOf(views.map((v) => v.ovr)),
            )}
            {row(
              'Stars',
              players.map((p, i) => <Stars s={starsOf(league, p, 'league', views[i])} size={16} />),
            )}
            {row(
              'Potential',
              views.map((v) => <span className="num">{potentialText(v)}</span>),
              bestOf(views.map((v) => v.potHi)),
            )}
            {row(
              'Age',
              players.map((p) => <span className="num">{p.age}</span>),
            )}
            {row(
              'Makeup',
              players.map((p) => {
                const m = makeupOf(league, p);
                // The words are the content; "Unknown" and "Nothing stands out" stay plain, muted text.
                return m.notes.length ? (
                  <MakeupPills notes={m.notes} hedged={m.hedged} />
                ) : (
                  <span className="muted small">
                    {!m.known ? 'Unknown' : m.hedged ? 'Nothing yet (early word)' : 'Nothing stands out'}
                  </span>
                );
              }),
            )}
            {row(
              'Habits',
              players.map((p) => {
                const h = quirksOf(league, p);
                return h.notes.length ? (
                  <QuirkPills notes={h.notes} />
                ) : (
                  <span className="muted small">{h.known ? 'None on film' : 'Unknown'}</span>
                );
              }),
            )}
            {row(
              'Known',
              views.map((v) =>
                v.exact ? <span className="muted small">Your player</span> : <KnowledgeMeter value={v.knowledge} />,
              ),
            )}
            {row(
              'Cap hit',
              players.map((p) => (
                <span className="num">
                  {p.contract
                    ? `${money(Math.round(capHit(p.contract, league.season)))} thru ${thruLabel(league, p.contract)}`
                    : '–'}
                </span>
              )),
            )}
            <tr className="group-row">
              <td colSpan={players.length + 1}>
                <span className="group-label">Ratings</span>
              </td>
            </tr>
            {attrs.map((a) =>
              row(
                ATTR_LABELS[a][1],
                views.map((v) => <RangeValue r={v.ratings[a]} />),
                bestOf(views.map((v) => v.ratings[a].value)),
              ),
            )}
            <tr className="group-row">
              <td colSpan={players.length + 1}>
                <span className="group-label">Combine</span>
              </td>
            </tr>
            {row(
              'Arms',
              players.map((p) => <span className="num">{combineOf(p) ? inches(combineOf(p)!.arms) : '–'}</span>),
              bestOf(players.map((p) => combineOf(p)?.arms)),
            )}
            {drills
              .filter((d) => players.some((p) => combineOf(p)?.[d.key] !== undefined))
              .map((d) =>
                row(
                  d.label,
                  players.map((p) => {
                    const v = combineOf(p)?.[d.key];
                    if (v === undefined) return <span className="muted">–</span>;
                    const verdict = drillVerdict(combineRows(p).find((x) => x.key === d.key)!, v);
                    return (
                      <span className="num">
                        {d.fmt(v)}
                        {verdict && (
                          <span className={verdict === 'good' ? 'tone-good' : 'tone-bad'}>
                            {' '}
                            <Icon name={verdict === 'good' ? 'caret-up' : 'caret-down'} />
                          </span>
                        )}
                      </span>
                    );
                  }),
                  bestOf(
                    players.map((p) => combineOf(p)?.[d.key]),
                    d.lowerIsBetter,
                  ),
                ),
              )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
