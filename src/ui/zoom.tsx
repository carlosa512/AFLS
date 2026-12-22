/**
 * How far in or out the whole page is drawn on a phone or a tablet (a computer's browser has its own zoom). It is the
 * viewport's starting scale, not a font size: at 80% the page lays out as if the phone were a quarter wider, so more
 * columns and rows fit and every breakpoint and measured position still tells the truth. Upright and sideways are
 * remembered apart. Per device, so it lives in localStorage like the theme, never in the save.
 */
import { useSyncExternalStore } from 'react';
import { readPref, writePref } from './viewerPrefs';

export const ZOOMS = ['0.8', '0.9', '1', '1.1'] as const;
export type Zoom = (typeof ZOOMS)[number];
type Side = 'upright' | 'sideways';

/** Also read by the inline script in index.html, which applies the zoom before the first paint. */
export const ZOOM_KEYS: Record<Side, string> = { upright: 'afls-zoom-upright', sideways: 'afls-zoom-sideways' };
/** A screen whose short side is under this is a phone's. */
const PHONE = 500;

const isZoom = (v: string | null): v is Zoom => ZOOMS.includes(v as Zoom);

/** The zoom in use: the saved one, else 100%, or 90% on a phone held sideways, where height is short. */
export const zoomFor = (side: Side, phone: boolean, saved: string | null): Zoom =>
  isZoom(saved) ? saved : side === 'sideways' && phone ? '0.9' : '1';

/** The viewport tag's content. With a scale and no width, the browser works out the width that fills the screen. */
export const viewportFor = (zoom: Zoom): string =>
  `${zoom === '1' ? 'width=device-width, initial-scale=1' : `initial-scale=${zoom}`}, viewport-fit=cover`;

const LANDSCAPE = '(orientation: landscape)';
const has = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';
const side = (): Side => (matchMedia(LANDSCAPE).matches ? 'sideways' : 'upright');

/** Whether zoom does anything here: a touch screen, and not a page inside another page (whose viewport isn't ours). */
export const zoomable = (): boolean => has() && matchMedia('(pointer: coarse)').matches && window.top === window;

const listeners = new Set<() => void>();
/** What was picked while storage was blocked: it holds until the page closes. */
const picked: Partial<Record<Side, Zoom>> = {};

function current(): Zoom {
  if (!has()) return '1';
  const at = side();
  const fallback = zoomFor(at, Math.min(screen.width, screen.height) < PHONE, null);
  return picked[at] ?? readPref(ZOOM_KEYS[at], ZOOMS, fallback);
}

function apply() {
  if (zoomable()) {
    const zoom = current();
    document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.setAttribute('content', viewportFor(zoom));
    document.documentElement.style.setProperty('--zoom', zoom);
  }
  for (const l of listeners) l();
}

/** Applies the zoom, now and each time the phone is turned. */
export function watchZoom() {
  if (!has()) return;
  apply();
  matchMedia(LANDSCAPE).addEventListener('change', apply);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The zoom for the way the phone is held now. */
export function ZoomSelect() {
  const zoom = useSyncExternalStore(subscribe, current, () => '1' as Zoom);
  if (!zoomable()) return null;
  return (
    <label className="theme-select">
      Zoom
      <select
        value={zoom}
        onChange={(e) => {
          const next = e.target.value as Zoom;
          picked[side()] = next;
          writePref(ZOOM_KEYS[side()], next);
          apply();
        }}
      >
        {ZOOMS.map((z) => (
          <option key={z} value={z}>
            {Math.round(Number(z) * 100)}%
          </option>
        ))}
      </select>
    </label>
  );
}
