/**
 * App state: one League object, mutated in place by engine functions, plus a
 * version counter that tells React to re-render. Saves go to IndexedDB.
 */
import { useSyncExternalStore } from 'react';
import { SAVE_VERSION } from '../engine/generate';
import { deliverMail } from '../engine/inbox';
import { freshChemistry } from '../engine/chemistry';
import { migrateLeague } from '../engine/migrate';
import { freshStaff } from '../engine/staffEdge';
import type { League } from '../engine/types';

let league: League | null = null;
let version = 0;
const listeners = new Set<() => void>();

function emit() {
  version++;
  for (const l of listeners) l();
}

/** After any change: the mail it brings, then the screens and the autosave. */
function settle(l: League) {
  // Whatever you just did (a trade, a signing, a talk answered) counts in each room's chemistry from here on.
  freshChemistry(l);
  freshStaff(l);
  deliverMail(l);
  emit();
  scheduleSave();
}

export const store = {
  get: () => league,
  set(next: League | null) {
    league = next;
    sealed = null;
    emit();
    scheduleSave();
  },
  /** Run an engine mutation against the current league, file any new mail, then re-render and autosave. */
  mutate(fn: (l: League) => void) {
    if (!league) return;
    fn(league);
    settle(league);
  },
  /** The same for a long job that hands back between its parts: shown, mailed and saved only once it is whole. */
  *mutateInParts<T>(fn: (l: League) => Iterable<T>): Generator<T, void> {
    if (!league) return;
    // What you did just before is saved now: a save falling due between two parts would keep half of this job.
    saveNow();
    yield* fn(league);
    settle(league);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  version: () => version,
};

export function useLeague(): League | null {
  useSyncExternalStore(store.subscribe, store.version);
  return league;
}

// ───────────── persistence ─────────────

const DB_NAME = 'afls';
const STORE_NAME = 'saves';
const SAVE_KEY = 'career';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** One request against the saves, its connection closed after it. */
async function ask(mode: IDBTransactionMode, request: (saves: IDBObjectStore) => IDBRequest): Promise<unknown> {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const req = request(tx.objectStore(STORE_NAME));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      // A device out of space can call a save off without an error.
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/**
 * A career on this device that this build can't open: saved by a newer one (a kept page, opened with no signal), or
 * damaged. It stays where it is until another career replaces it, and the screens say so (`SealedSaveNote`).
 */
export interface SealedSave {
  raw: string;
  newer: boolean;
}
let sealed: SealedSave | null = null;
export const sealedSave = () => sealed;

/** The career in a save's text, upgraded to this build, or null with the text kept as `sealedSave`. */
export function openSave(raw: string): League | null {
  let newer = false;
  try {
    const parsed = JSON.parse(raw) as League;
    newer = parsed.version > SAVE_VERSION;
    const opened = migrateLeague(parsed);
    if (opened) return opened;
  } catch {
    // Damaged, or an upgrade it broke: kept below, never thrown away.
  }
  sealed = { raw, newer };
  return null;
}

export async function loadSave(): Promise<League | null> {
  try {
    const raw = await ask('readonly', (saves) => saves.get(SAVE_KEY));
    return typeof raw === 'string' ? openSave(raw) : null;
  } catch {
    return null;
  }
}

/** Whether the last save failed, so the career on screen is nowhere but on screen. */
let unsaved = false;
export const saveFailed = () => unsaved;

async function writeSave(data: League | null): Promise<void> {
  let failed = false;
  try {
    // Copied out now, before storage opens: by then a sim may be halfway through a week.
    const json = data && JSON.stringify(data);
    await ask('readwrite', (saves) => (json ? saves.put(json, SAVE_KEY) : saves.delete(SAVE_KEY)));
  } catch {
    // Storage can be full or unavailable (private mode, sandboxed previews): the game still runs, and says so.
    failed = !!data;
  }
  if (failed === unsaved) return;
  unsaved = failed;
  emit();
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function clearSave() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
}
/** Writes a save that is waiting on its timer: before a long job, and as the app is left (a phone may close it). */
export function saveNow() {
  if (!saveTimer) return;
  clearSave();
  void writeSave(league);
}
function scheduleSave() {
  clearSave();
  saveTimer = setTimeout(() => {
    saveTimer = undefined;
    void writeSave(league);
  }, 400);
}
