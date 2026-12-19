import { useState, type ReactNode } from 'react';
import { editPersonLook, type LookOwner } from '../engine/personLook';
import type { Coach, GeneralManager, League, Medic, Staff, StaffEdit } from '../engine/types';
import { StaffFaceEditor } from './faceEditor';
import { Icon } from './icons';
import { store } from './store';
import { useUndo } from './undo';

// The pencil on a coach's, scout's, medic's or general manager's card (spec
// docs/superpowers/specs/2026-12-17-portraits-in-game-design.md, round 3): the face and outfit editor, and the card's
// portrait wearing the draft while it is open.

type Person = Coach | Medic | Staff | GeneralManager;

/** A draft and whose it is. */
type Held = { id: Person['id']; draft: StaffEdit } | null;

/**
 * The draft the card shows: none when the one it holds is someone else's. A link on a card (his head coach, his
 * mentor) opens another person in the same card, and his draft must not be saved onto them.
 */
export const heldDraft = (held: Held, person: Person): StaffEdit | null =>
  held && held.id === person.id ? held.draft : null;

/** The card's draft of a look: null while the editor is closed. */
export function useLookDraft(person: Person) {
  const [held, setHeld] = useState<Held>(null);
  const draft = heldDraft(held, person);
  return {
    draft,
    setDraft: (d: StaffEdit) => setHeld({ id: person.id, draft: d }),
    toggle: () => setHeld(draft ? null : { id: person.id, draft: { ...person.look } }),
    stop: () => setHeld(null),
  };
}

/** A person as his card's portrait draws him: wearing the draft while the editor is open. */
export const wearing = <P extends Person>(person: P, draft: StaffEdit | null): P =>
  draft ? { ...person, look: Object.keys(draft).length ? draft : undefined } : person;

/** The card's pencil, the same as a player card's. */
export function EditPencil({ label, open, onClick }: { label: string; open: boolean; onClick: () => void }) {
  return (
    <button className="edit-x" onClick={onClick} aria-label={label} aria-pressed={open} title={label}>
      <Icon name="edit" />
    </button>
  );
}

/**
 * The editor under a card's header: `head` above it (your GM's name), then Reset, Cancel and Save. Save writes the
 * look (only what you changed) and whatever `onSave` adds, in one change to the league.
 */
export function StaffLookForm({
  league,
  who,
  person,
  draft,
  onDraft,
  onDone,
  label,
  head,
  problem = null,
  onSave,
}: {
  league: League;
  who: LookOwner;
  person: Person;
  draft: StaffEdit;
  onDraft: (d: StaffEdit) => void;
  onDone: () => void;
  label: string;
  head?: ReactNode;
  problem?: string | null;
  onSave?: (l: League) => void;
}) {
  const { change, undo, canUndo } = useUndo(draft, onDraft);
  return (
    <form
      className="identity-edit"
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        if (problem) return;
        store.mutate((l) => {
          onSave?.(l);
          editPersonLook(l, who, draft);
        });
        onDone();
      }}
    >
      {head}
      <StaffFaceEditor league={league} person={person} draft={draft} onDraft={change} />
      <div className="row" style={{ gap: 8, gridColumn: '1 / -1', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={undo}
          disabled={!canUndo}
          style={{ marginRight: 'auto' }}
        >
          Undo
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => change({})}
          disabled={!Object.keys(draft).length}
        >
          Reset
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn btn-sm btn-primary" disabled={!!problem} title={problem ?? undefined}>
          Save
        </button>
      </div>
      {problem && (
        <p className="small muted" style={{ margin: 0, gridColumn: '1 / -1' }}>
          {problem}
        </p>
      )}
    </form>
  );
}
