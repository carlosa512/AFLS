/**
 * Career backups: the IndexedDB autosave is the only copy of a career, and clearing site data or
 * starting over loses it. A backup is the same JSON document, downloaded as a file and loaded back
 * through the usual save upgrades.
 */
import { useRef, useState, type ReactNode } from 'react';
import { SAVE_VERSION } from '../engine/generate';
import { migrateLeague } from '../engine/migrate';
import type { League } from '../engine/types';
import { Dialog } from './components';
import { PHASE_LABELS } from './format';
import { installed } from './install';
import { live } from './live';
import { sealedSave, store } from './store';

export function backupFileName(league: League): string {
  const team = league.teams[league.userTeamId];
  return `afls-${team.abbrev.toLowerCase()}-${league.season}-${league.phase}.json`;
}

/** Saves the career as a file. */
export const downloadBackup = (league: League) => downloadSave(JSON.stringify(league), backupFileName(league));

/** Saves a career's text as a file. The app on a phone's Home Screen has no downloads: the share menu saves it instead. */
async function downloadSave(text: string, name: string) {
  const blob = new Blob([text], { type: 'application/json' });
  if (installed()) {
    const files = [new File([blob], name, { type: blob.type })];
    if (navigator.canShare?.({ files }))
      try {
        return await navigator.share({ files });
      } catch (e) {
        // Closed without picking anywhere: that is an answer. Anything else falls back to the download.
        if ((e as Error).name === 'AbortError') return;
      }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  // Revoke after the click has been handled, or some browsers cancel the download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Reads a backup file's text into an upgraded league, or explains why it can't. */
export function parseBackup(text: string): { league: League } | { error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: "That file isn't an AFLS backup." };
  }
  const l = raw as Partial<League> | null;
  if (
    !l ||
    typeof l !== 'object' ||
    typeof l.version !== 'number' ||
    !Array.isArray(l.teams) ||
    typeof l.players !== 'object' ||
    !l.teams[l.userTeamId ?? -1]
  ) {
    return { error: "That file isn't an AFLS backup." };
  }
  if (l.version > SAVE_VERSION)
    return { error: 'That backup was made by a newer version of AFLS. Update the game to load it.' };
  const league = migrateLeague(l as League);
  return league ? { league } : { error: "That backup couldn't be upgraded." };
}

function describe(league: League): string {
  const team = league.teams[league.userTeamId];
  return `${team.city} ${team.name}, ${league.season} (${PHASE_LABELS[league.phase].toLowerCase()})`;
}

/** Downloads the current career as a file. */
export function BackupButton({ league }: { league: League }) {
  return (
    <button
      className="btn btn-sm btn-ghost"
      onClick={() => void downloadBackup(league)}
      title="Download this career as a file you can load later"
    >
      Download backup
    </button>
  );
}

/** Where a career can be started or loaded: says when this device holds one the game couldn't open, before it is lost. */
export function SealedSaveNote() {
  const save = sealedSave();
  if (!save) return null;
  return (
    <div className="callout callout-bad sealed-save" role="alert">
      <p style={{ margin: 0 }}>
        {save.newer
          ? 'The career on this device was saved by a newer version of AFLS. Open the game again with a signal to get that version.'
          : "The career on this device couldn't be opened."}{' '}
        A new career, or one you load, replaces it.
      </p>
      <button className="btn btn-sm" onClick={() => void downloadSave(save.raw, 'afls-career.json')}>
        Download a copy
      </button>
    </div>
  );
}

/** Asks before the career in progress gives way to another. */
export function ReplaceCareer({
  current,
  ok,
  children,
  onReplace,
  onClose,
}: {
  current: League;
  ok: string;
  /** What replaces it, as the start of a sentence: "Loading the … ". */
  children: ReactNode;
  onReplace: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title="Replace your current career?"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} data-autofocus>
            Keep playing
          </button>
          <button className="btn" onClick={() => void downloadBackup(current)}>
            Back up current first
          </button>
          <button className="btn btn-primary" onClick={onReplace}>
            {ok}
          </button>
        </>
      }
    >
      <p style={{ margin: 0 }}>
        {children} replaces <strong>{describe(current)}</strong>. Download a backup of it first if you want to come back
        to it.
      </p>
    </Dialog>
  );
}

/** Loads a career from a backup file, asking first when it would replace the one in progress. */
export function LoadBackupButton({
  className = 'btn btn-sm btn-ghost',
  onLoaded,
}: {
  className?: string;
  onLoaded?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<League | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = (league: League) => {
    setPending(null);
    live.clear();
    store.set(league);
    onLoaded?.();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const result = parseBackup(await file.text());
    if ('error' in result) return setError(result.error);
    setError(null);
    const current = store.get();
    if (current) setPending(result.league);
    else load(result.league);
  };

  const current = store.get();
  return (
    <>
      <button className={className} onClick={() => input.current?.click()}>
        Load backup…
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          // Reset so picking the same file again still fires a change.
          e.target.value = '';
        }}
      />
      {error && (
        <Dialog title="Couldn't load that file" onClose={() => setError(null)}>
          <p style={{ margin: 0 }}>{error}</p>
        </Dialog>
      )}
      {pending && current && (
        <ReplaceCareer
          current={current}
          ok="Load backup"
          onReplace={() => load(pending)}
          onClose={() => setPending(null)}
        >
          Loading <strong>{describe(pending)}</strong>
        </ReplaceCareer>
      )}
    </>
  );
}
