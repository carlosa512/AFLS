import { useState } from 'react';

/**
 * An editor's Undo: every change goes through `change`, which keeps the draft it replaces, and `undo` puts the last one
 * back. The history lives in the form that calls this, so it ends when the editor closes.
 */
export function useUndo<T>(draft: T, onDraft: (d: T) => void) {
  const [past, setPast] = useState<T[]>([]);
  return {
    change: (d: T) => {
      setPast((p) => [...p, draft]);
      onDraft(d);
    },
    undo: () => {
      if (!past.length) return;
      onDraft(past[past.length - 1]);
      setPast(past.slice(0, -1));
    },
    canUndo: past.length > 0,
  };
}
