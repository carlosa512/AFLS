import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { viewportFor, ZOOM_KEYS, zoomFor, ZOOMS } from './zoom';

const html = readFileSync('index.html', 'utf8');
/** The script index.html runs before the first paint, on its own. */
const inline = /<script id="early">([\s\S]*?)<\/script>/.exec(html)![1];

/** Runs it on a pretend phone, tablet or computer and says what it set. */
function early(o: {
  sideways: boolean;
  touch: boolean;
  screen: [number, number];
  saved?: string | null;
  blocked?: boolean;
}) {
  const meta = { content: 'untouched' };
  const vars: Record<string, string> = {};
  const document = {
    documentElement: { dataset: {}, style: { setProperty: (k: string, v: string) => void (vars[k] = v) } },
    querySelector: () => meta,
  };
  const matchMedia = (q: string) => ({
    matches: q.includes('landscape') ? o.sideways : q.includes('coarse') ? o.touch : false,
  });
  const localStorage = {
    getItem: (k: string) => {
      if (o.blocked) throw new Error('blocked');
      return k === ZOOM_KEYS[o.sideways ? 'sideways' : 'upright'] ? (o.saved ?? null) : null;
    },
  };
  const screen = { width: o.screen[0], height: o.screen[1] };
  new Function('document', 'matchMedia', 'localStorage', 'screen', inline)(document, matchMedia, localStorage, screen);
  return { content: meta.content, zoom: vars['--zoom'] };
}

describe('zoom', () => {
  it('starts a phone at 100% upright and 90% sideways, a tablet at 100% both ways', () => {
    expect(zoomFor('upright', true, null)).toBe('1');
    expect(zoomFor('sideways', true, null)).toBe('0.9');
    expect(zoomFor('upright', false, null)).toBe('1');
    expect(zoomFor('sideways', false, null)).toBe('1');
  });

  it('keeps a saved choice and ignores one it never offered', () => {
    for (const z of ZOOMS) expect(zoomFor('sideways', true, z)).toBe(z);
    expect(zoomFor('sideways', true, '3')).toBe('0.9');
    expect(zoomFor('upright', true, '')).toBe('1');
  });

  it('leaves the page as it ships at 100%, and names only a scale at the others, so the page lays out to fit it', () => {
    const shipped = /<meta name="viewport" content="([^"]*)"/.exec(html)![1];
    expect(viewportFor('1')).toBe(shipped);
    expect(viewportFor('0.8')).toBe('initial-scale=0.8, viewport-fit=cover');
  });

  it('is set before the first paint exactly as the setting would set it', () => {
    for (const sideways of [false, true])
      for (const screen of [
        [390, 844],
        [820, 1180],
      ] as [number, number][])
        for (const saved of [null, 'junk', ...ZOOMS]) {
          const want = zoomFor(sideways ? 'sideways' : 'upright', screen[0] < 500, saved);
          expect(early({ sideways, touch: true, screen, saved })).toEqual({ content: viewportFor(want), zoom: want });
        }
  });

  it('leaves a computer alone, and a browser that blocks storage at the defaults', () => {
    expect(early({ sideways: true, touch: false, screen: [1440, 900] })).toEqual({
      content: 'untouched',
      zoom: undefined,
    });
    expect(early({ sideways: true, touch: true, screen: [390, 844], blocked: true }).zoom).toBe('0.9');
  });
});
