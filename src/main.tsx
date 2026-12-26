import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { migrateLeague } from './engine/migrate';
import type { League } from './engine/types';
import { App } from './ui/App';
import { enter } from './ui/entered';
import { keepOnDevice } from './ui/install';
import { LoadingHost } from './ui/loading';
import { loadSave, saveNow, store } from './ui/store';
import { watchZoom } from './ui/zoom';
import './styles.css';

interface HotApi {
  snapshot?: (capture: () => unknown) => void;
  ready?: (start: (data: unknown) => void) => void;
  data?: unknown;
}
declare global {
  interface Window {
    claude?: { hot?: HotApi };
  }
}

function leagueFromHot(data: unknown): League | null {
  try {
    const raw = (data as { league?: string } | undefined)?.league;
    return raw ? (JSON.parse(raw) as League) : null;
  } catch {
    return null;
  }
}

async function start(hotData: unknown) {
  watchZoom();
  const kept = leagueFromHot(hotData);
  // A live update mid-visit goes on where it was, not back to the title screen.
  if (kept) enter();
  const league = kept ? migrateLeague(kept) : await loadSave();
  if (league) store.set(league);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow();
  });
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
      <LoadingHost />
    </StrictMode>,
  );
  keepOnDevice();
}

// When the page is hosted as a shared artifact, keep the career across live updates.
const hot = window.claude?.hot;
hot?.snapshot?.(() => {
  const league = store.get();
  return { league: league ? JSON.stringify(league) : null };
});
if (hot?.ready) hot.ready(start);
else void start(hot?.data ?? {});
