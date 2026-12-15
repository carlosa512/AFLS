import { memo, useEffect, useState } from 'react';
import { TEAM_SEEDS } from '../src/engine/data/teams';
import { Portrait, type Role } from '../src/ui/portraits/Portrait';
import { portraitPick as pick } from '../src/ui/portraits/face';
import { names, characters, references, roll, art, type Look } from './portrait-looks';

// A review pass: twenty rolled faces on a page, each marked Good, Bad (with
// what is wrong) or swapped for a new face. The marks are kept in the browser
// and saved as JSON with every look in full, so a set can be read back and the
// rolls tuned toward the faces marked Good.

const SIZE = 20,
  PAGE = 20;
// Each build starts a fresh set; an older build's marks stay under its own key.
const reviewKey = (version: string) => 'afls-portrait-review-' + version;
export const modes = ['Players', 'Staff', 'Mixed', '10 men, 10 women'];
// The default set: ten men (mostly players) and ten women on staff, every
// other face. A woman's id starts with W, so a new face in her slot is a woman.
const SPLIT = 3;
// Everyone starts on the same v31 portraits: home and away captains, the
// combinations v30's marks found wide (a broad skull on a heavy build, a
// tapered face with full cheeks), a steep tilt under an angled brow, almond
// eyes on a heavy face, the closer eye pair, a light build, a coach and an
// older medic, and women in glasses, curtain bangs and older. New 20 still
// rolls fresh IDs.
export const reviewIds = [
  'R290691',
  'W114599',
  'R749697',
  'W999058',
  'R872395',
  'W995775',
  'R376063',
  'W126226',
  'R255909',
  'W695017',
  'R985024',
  'W892891',
  'R027442',
  'W416089',
  'R700332',
  'W696837',
  'R951380',
  'W256132',
  'R021268',
  'W056793',
];
export const tags = ['Colours', 'Head shape', 'Eyes', 'Hair', 'Chin / jaw', 'Beard', 'Body', 'Expression', 'Other'];
type Verdict = 'good' | 'bad' | 'meh';
type Mark = { verdict: Verdict; tags: string[]; note: string; look: Look };
type Saved = { mode: number; ids: string[]; page: number; marks: Record<string, Mark> };

const newId = (woman = false) => (woman ? 'W' : 'R') + String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
const newSet = (mode: number) => Array.from({ length: SIZE }, (_, i) => newId(mode === SPLIT && i % 2 === 1));

// Everything about a face comes from its id, so a mark can be redrawn exactly.
export function reviewLook(id: string, mode: number): Look {
  // Mix all bits for each draw. The raw low bits sent every captain to the same staff job.
  const slotWoman = id.startsWith('W');
  const staff =
    slotWoman ||
    mode === 1 ||
    (mode === 2 && pick(id, 'kind', 10) < 3) ||
    (mode === SPLIT && pick(id, 'kind', 4) === 0);
  const role: Role = slotWoman
    ? (['scout', 'medic', 'gm'] as const)[pick(id, 'job', 3)]
    : staff
      ? (['coach', 'scout', 'medic', 'gm'] as const)[pick(id, 'job', 4)]
      : 'pro';
  const woman = slotWoman || (mode !== SPLIT && staff && role !== 'coach' && pick(id, 'woman', 3) === 0);
  return roll(
    {
      ...references[0],
      id,
      role,
      woman,
      club: TEAM_SEEDS[pick(id, 'club', TEAM_SEEDS.length)].abbrev,
      age: staff ? 30 + pick(id, 'age', 38) : 21 + pick(id, 'age', 14),
      character: characters[pick(id, 'character', characters.length)],
      number: 1 + pick(id, 'number', 98),
      away: pick(id, 'away', 3) === 0,
      // About one player in three wears a special set, so a page shows them all.
      uniform: ([undefined, undefined, undefined, undefined, undefined, 'rush', 'classic', 'blackout'] as const)[
        pick(id, 'uniform', 8)
      ],
      sleeve: pick(id, 'sleeve', 3),
      base: pick(id, 'base', 4),
      color: pick(id, 'color', 4),
      side: pick(id, 'side', 3),
      captain: pick(id, 'captain', 8) === 0 ? 1 + pick(id, 'stars', 5) : 0,
      headset: role === 'coach' && pick(id, 'headset', 2) === 0,
      grey: 0,
      mouth: 0,
    },
    false,
    id,
  );
}

function load(key: string): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '');
    if (Array.isArray(saved.ids) && saved.ids.length === SIZE && saved.marks) return saved;
  } catch {
    // Nothing saved yet, or storage is blocked: start a fresh set.
  }
  return { mode: SPLIT, ids: [...reviewIds], page: 0, marks: {} };
}

function download(data: string, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

const Face = memo(({ look }: { look: Look }) => <Portrait {...art(look, look.role, 240)} />);

export function Review({ version, onOpen }: { version: string; onOpen: (look: Look) => void }) {
  const key = reviewKey(version);
  const [state, setState] = useState<Saved>(() => load(key));
  const [status, notify] = useState('');
  const { mode, ids, page, marks } = state;
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage blocked: the marks live until the page closes; Save marks keeps them.
    }
  }, [key, state]);
  const update = (patch: Partial<Saved>) => setState((s) => ({ ...s, ...patch }));
  const looks = ids.map((id) => reviewLook(id, mode));
  const shown = looks.slice(page * PAGE, page * PAGE + PAGE);
  const inSet = ids.map((id) => marks[id]?.verdict);
  const count = (v: Verdict) => inSet.filter((x) => x === v).length;
  const logged = Object.values(marks);

  function mark(look: Look, verdict: Verdict) {
    const next = { ...marks };
    if (marks[look.id]?.verdict === verdict) delete next[look.id];
    else next[look.id] = { verdict, tags: marks[look.id]?.tags ?? [], note: marks[look.id]?.note ?? '', look };
    update({ marks: next });
  }
  function tag(look: Look, name: string) {
    const m = marks[look.id];
    const list = m.tags.includes(name) ? m.tags.filter((t) => t !== name) : [...m.tags, name];
    update({ marks: { ...marks, [look.id]: { ...m, tags: list } } });
  }
  function note(look: Look, text: string) {
    update({ marks: { ...marks, [look.id]: { ...marks[look.id], note: text } } });
  }
  // A new face takes the slot; one left unmarked is logged as a pass.
  function replace(look: Look) {
    const next = { ...marks };
    if (!next[look.id]) next[look.id] = { verdict: 'meh', tags: [], note: '', look };
    update({ ids: ids.map((id) => (id === look.id ? newId(id.startsWith('W')) : id)), marks: next });
  }
  function report() {
    const tally: Record<string, number> = {};
    for (const m of logged) if (m.verdict === 'bad') for (const t of m.tags) tally[t] = (tally[t] ?? 0) + 1;
    return JSON.stringify(
      {
        version,
        saved: new Date().toISOString(),
        counts: {
          good: logged.filter((m) => m.verdict === 'good').length,
          bad: logged.filter((m) => m.verdict === 'bad').length,
          passed: logged.filter((m) => m.verdict === 'meh').length,
        },
        badFor: tally,
        marks: logged,
      },
      null,
      2,
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(report());
      notify('Marks copied.');
    } catch {
      download(report(), 'portrait-review-' + version + '.json');
      notify('Clipboard blocked. Saved the marks as JSON.');
    }
  }
  function turn(to: number) {
    update({ page: to });
    window.scrollTo(0, 0);
  }

  return (
    <section className="review">
      <div className="review-bar">
        <label>
          <span>Faces</span>
          <select
            value={mode}
            onChange={(e) => update({ mode: Number(e.target.value), ids: newSet(Number(e.target.value)), page: 0 })}
          >
            {modes.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <div className="tally">
          <b className="good">{count('good')} good</b> · <b className="bad">{count('bad')} bad</b> ·{' '}
          {SIZE - count('good') - count('bad')} to mark
          <small>{logged.length} marked in all</small>
        </div>
        <button onClick={() => update({ ids: newSet(mode), page: 0 })}>New {SIZE}</button>
        <button onClick={copy}>Copy marks</button>
        <button
          className="solid"
          onClick={() => download(report(), 'portrait-review-' + version + '.json')}
          disabled={!logged.length}
        >
          Save marks ↓
        </button>
      </div>
      <div className="status" role="status">
        {status}
      </div>
      <Pager page={page} turn={turn} />
      <div className="cards">
        {shown.map((look) => {
          const m = marks[look.id];
          return (
            <article key={look.id} className={'card ' + (m?.verdict ?? '')}>
              <button className="face" title="Open in the editor" onClick={() => onOpen(look)}>
                <Face look={look} />
              </button>
              <div className="who">
                {look.id} · {names[look.role]}
                {look.woman ? ' (W)' : ''} · {look.age} · {look.club}
              </div>
              <div className="verdict">
                <button aria-pressed={m?.verdict === 'good'} className="good" onClick={() => mark(look, 'good')}>
                  Good
                </button>
                <button aria-pressed={m?.verdict === 'bad'} className="bad" onClick={() => mark(look, 'bad')}>
                  Bad
                </button>
                <button onClick={() => replace(look)}>New face</button>
              </div>
              {m?.verdict === 'bad' && (
                <div className="why">
                  {tags.map((t) => (
                    <button key={t} aria-pressed={m.tags.includes(t)} onClick={() => tag(look, t)}>
                      {t}
                    </button>
                  ))}
                  <input
                    aria-label="What is off"
                    placeholder="What is off?"
                    value={m.note}
                    onChange={(e) => note(look, e.target.value)}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
      <Pager page={page} turn={turn} />
      <button
        className="clear"
        disabled={!logged.length}
        onClick={() => {
          if (confirm('Clear all ' + logged.length + ' marks? Save them first to keep them.')) update({ marks: {} });
        }}
      >
        Clear marks
      </button>
    </section>
  );
}

function Pager({ page, turn }: { page: number; turn: (to: number) => void }) {
  return (
    <nav className="pager">
      {Array.from({ length: SIZE / PAGE }, (_, i) => (
        <button key={i} className={i === page ? 'on' : ''} onClick={() => turn(i)}>
          {i * PAGE + 1}–{i * PAGE + PAGE}
        </button>
      ))}
    </nav>
  );
}
