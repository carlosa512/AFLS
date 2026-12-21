import { memo, useEffect, useState } from 'react';
import { TEAM_SEEDS } from '../src/engine/data/teams';
import { Portrait, type Role } from '../src/ui/portraits/Portrait';
import { portraitPick as pick } from '../src/ui/portraits/face';
import {
  names,
  characters,
  coachReads,
  drawnMouth,
  playerReads,
  references,
  roll,
  art,
  armsFor,
  schools,
  type Look,
} from './portrait-looks';

// A review pass: twenty rolled faces on a page, each marked Good, Bad (with
// what is wrong) or swapped for a new face. The marks are kept in the browser
// and saved as JSON with every look in full, so a set can be read back and the
// rolls tuned toward the faces marked Good.

const SIZE = 20;
// A set's marks live under the set's own name, not the studio's version: a
// revision that keeps the set keeps its marks, and a new set never opens on
// an older one's faces. Name a new set when reviewIds change.
const REVIEW_SET = 'v40';
const reviewKey = 'afls-portrait-review-' + REVIEW_SET;
export const modes = [
  'Players',
  'Staff',
  'Mixed',
  '10 men, 10 women',
  'Front office',
  'Sideline',
  'Expressions',
  'Hall of Fame',
];
// The default set: ten men (mostly players) and ten women on staff, every
// other face. A woman's id starts with W, so a new face in her slot is a woman.
export const SPLIT = 3;
// GMs only, every other face a woman: the outfits a front office wears (v36).
export const OFFICE = 4;
// Coaches, strength coaches, scouts and medics, every other face a woman (a
// scout or a medic): the sideline wardrobe and what each top wears around the
// neck (v37, the strength coach v38).
export const SIDELINE = 5;
// Each face with the read the game would give him (a player's personality, a
// coach's) and the expression it rolls, shown on the card: fifteen men, most
// of them players and one in four a coach, and five women on staff (v39).
export const EXPRESSIONS = 6;
// The gold jacket (spec 2026-12-20): players in the Hall, one man in four a coach or a GM in it, and every fifth face a
// woman GM in the gold blazer.
export const HALL = 7;
const alternate = (mode: number) => mode === SPLIT || mode === OFFICE || mode === SIDELINE;
const womanSlot = (mode: number, i: number) =>
  alternate(mode) ? i % 2 === 1 : mode === HALL ? i % 5 === 4 : mode === EXPRESSIONS && i % 4 === 3;
// The set the review opens on.
export const REVIEW_MODE = EXPRESSIONS;
// v40 is the expressions set again: each card shows the read the game would
// give the face and the expression it rolls, every look at least three times
// (the grin is never rolled); fifteen men (four coaches) and five women on
// staff, every skin tone. Ordinary generated looks, reproducible by ID.
export const reviewIds = [
  'R100127',
  'R100029',
  'R100081',
  'W100023',
  'R100107',
  'R100005',
  'R100056',
  'W100002',
  'R100196',
  'R100134',
  'R100011',
  'W100001',
  'R100012',
  'R100009',
  'R100018',
  'W100000',
  'R100376',
  'R100226',
  'R100128',
  'W100003',
];
export const tags = [
  'Colours',
  'Head shape',
  'Eyes',
  'Nose',
  'Mouth',
  'Hair',
  'Chin / jaw',
  'Beard',
  'Body',
  'Arms',
  'Expression',
  'Other',
];
type Verdict = 'good' | 'bad' | 'meh';
type Mark = { verdict: Verdict; tags: string[]; note: string; look: Look };
type Saved = { mode: number; ids: string[]; closeUp: boolean; marks: Record<string, Mark> };

const newId = (woman = false) => (woman ? 'W' : 'R') + String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
const newSet = (mode: number) => Array.from({ length: SIZE }, (_, i) => newId(womanSlot(mode, i)));

// The read the game would give this person: a player's personality, a coach's
// character, none for anyone else.
function readFor(id: string, role: Role) {
  const list = role === 'coach' || role === 'strength' ? coachReads : staffRoles.includes(role) ? [] : playerReads;
  return list.length ? list[pick(id, 'character', list.length)] : 'Unscouted';
}
const staffRoles: Role[] = ['scout', 'medic', 'gm'];
/** What a card says about the face's expression: its read, then the mouth it is drawn with. */
export function expressionLine(look: Look) {
  const mouth = drawnMouth(look);
  const read = look.mouth ? 'Set by hand' : look.character === 'Unscouted' ? 'No read' : look.character;
  return read + ' → ' + mouth[0].toUpperCase() + mouth.slice(1);
}

// Everything about a face comes from its id, so a mark can be redrawn exactly.
export function reviewLook(id: string, mode: number): Look {
  // Mix all bits for each draw. The raw low bits sent every captain to the same staff job.
  const slotWoman = id.startsWith('W');
  const staff =
    slotWoman ||
    ((mode === EXPRESSIONS || mode === HALL) && pick(id, 'kind', 4) === 0) ||
    mode === 1 ||
    mode === OFFICE ||
    mode === SIDELINE ||
    (mode === 2 && pick(id, 'kind', 10) < 3) ||
    (mode === SPLIT && pick(id, 'kind', 4) === 0);
  const role: Role =
    mode === OFFICE || (mode === HALL && slotWoman)
      ? 'gm'
      : mode === HALL
        ? staff
          ? (['coach', 'coach', 'gm'] as const)[pick(id, 'job', 3)]
          : 'hall'
        : mode === EXPRESSIONS && !slotWoman && staff
          ? (['coach', 'coach', 'strength'] as const)[pick(id, 'job', 3)]
          : mode === SIDELINE
            ? slotWoman
              ? (['scout', 'medic'] as const)[pick(id, 'job', 2)]
              : (['coach', 'coach', 'strength', 'scout', 'medic'] as const)[pick(id, 'job', 5)]
            : slotWoman
              ? (['scout', 'medic', 'gm'] as const)[pick(id, 'job', 3)]
              : staff
                ? (['coach', 'strength', 'scout', 'medic', 'gm'] as const)[pick(id, 'job', 5)]
                : // One player in six is in college and one at the combine, so a page shows
                  // the college jersey and the combine collar beside the pro ones (v35.2).
                  (['pro', 'pro', 'pro', 'pro', 'college', 'combine'] as const)[pick(id, 'stage', 6)];
  const coaching = role === 'coach' || role === 'strength';
  const woman = slotWoman || (!alternate(mode) && staff && !coaching && pick(id, 'woman', 3) === 0);
  return roll(
    {
      ...references[0],
      id,
      role,
      woman,
      club: TEAM_SEEDS[pick(id, 'club', TEAM_SEEDS.length)].abbrev,
      school: schools[pick(id, 'school', schools.length)],
      age: staff
        ? 30 + pick(id, 'age', 38)
        : role === 'hall'
          ? 36 + pick(id, 'age', 20)
          : role === 'pro'
            ? 21 + pick(id, 'age', 14)
            : 20 + pick(id, 'age', 3),
      character: mode === EXPRESSIONS ? readFor(id, role) : characters[pick(id, 'character', characters.length)],
      number: 1 + pick(id, 'number', 98),
      away: pick(id, 'away', 3) === 0,
      // About one player in three wears a special set, so a page shows them all.
      uniform: ([undefined, undefined, undefined, undefined, undefined, 'rush', 'classic', 'blackout'] as const)[
        pick(id, 'uniform', 8)
      ],
      // His arms as the game dresses him for a position (playerGear.ts).
      ...armsFor(id),
      base: pick(id, 'base', 4),
      captain: pick(id, 'captain', 8) === 0 ? 1 + pick(id, 'stars', 5) : 0,
      // Most coaches are caught on game day, in the headset (the owner, v38).
      headset: role === 'coach' && mode !== HALL && pick(id, 'headset', 4) !== 0,
      hall: mode === HALL && staff,
      grey: 0,
      mouth: 0,
    },
    false,
    id,
  );
}

function read(key: string): Saved | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '');
    if (Array.isArray(saved.ids) && saved.ids.length === SIZE && saved.marks) return saved;
  } catch {
    // Nothing saved yet, or storage is blocked.
  }
  return undefined;
}
function load(): Saved {
  return read(reviewKey) ?? { mode: REVIEW_MODE, ids: [...reviewIds], closeUp: false, marks: {} };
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
  const [state, setState] = useState<Saved>(load);
  const [status, notify] = useState('');
  const { mode, ids, closeUp, marks } = state;
  useEffect(() => {
    try {
      localStorage.setItem(reviewKey, JSON.stringify(state));
    } catch {
      // Storage blocked: the marks live until the page closes; Save marks keeps them.
    }
  }, [state]);
  const update = (patch: Partial<Saved>) => setState((s) => ({ ...s, ...patch }));
  const looks = ids.map((id) => reviewLook(id, mode));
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
  return (
    <section className="review">
      <div className="review-bar">
        <label>
          <span>Faces</span>
          <select
            value={mode}
            onChange={(e) => update({ mode: Number(e.target.value), ids: newSet(Number(e.target.value)) })}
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
        <button onClick={() => update({ ids: newSet(mode) })}>New {SIZE}</button>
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
      <div className="views framing" role="group" aria-label="Review framing">
        {['Full portrait', 'Face close-up'].map((label, index) => (
          <button key={label} aria-pressed={closeUp === !!index} onClick={() => update({ closeUp: !!index })}>
            {label}
          </button>
        ))}
      </div>
      <div className={closeUp ? 'cards close-up' : 'cards'}>
        {looks.map((look) => {
          const m = marks[look.id];
          return (
            <article key={look.id} className={'card ' + (m?.verdict ?? '')}>
              <button
                className="face"
                aria-label={`Edit ${look.id}`}
                title="Open in the editor"
                onClick={() => onOpen(look)}
              >
                <Face look={look} />
              </button>
              <div className="who">
                <strong>
                  {look.id} · {look.club}
                </strong>
                {names[look.role]}
                {look.woman ? ' (W)' : ''} · {look.age}
                <span className="read">{expressionLine(look)}</span>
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
