import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameFace, samePortrait, type FaceLook } from './GameFace';
import { watchNear } from './nearScreen';
import { Portrait } from './Portrait';

// Round 1 of the portraits in the game (docs/superpowers/plans/2026-12-17-portraits-in-game-round1.md).
const BLUE = { primary: '#1D4ED8', secondary: '#F8FAFC' };

describe('Sizes in one place (round 1)', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  it('sets a row, a tile and a card for a computer and a phone', () => {
    expect(css).toMatch(/:root \{\s*--face-row: 40px;\s*--face-tile: 64px;\s*--face-card: 160px;\s*\}/);
    expect(css).toMatch(/@media \(max-width: 640px\) \{\s*:root \{\s*--face-row: 36px;\s*--face-card: 112px;\s*\}/);
  });
  it('sizes every picture from those three, and nothing else sizes a card', () => {
    for (const s of ['row', 'tile', 'card'])
      expect(css).toMatch(
        new RegExp(`\\.avatar\\.face-${s} \\{\\s*width: var\\(--face-${s}\\);\\s*height: var\\(--face-${s}\\);`),
      );
    expect(css).not.toMatch(/\.sheet-head \.avatar \{/);
  });
  it('lets the page size a portrait: its class, and no width or height of its own', () => {
    const root = /^<svg[^>]*>/.exec(
      renderToStaticMarkup(<Portrait identity="P1" role="pro" colors={BLUE} age={24} className="face-row" />),
    )![0];
    expect(root).toContain('class="avatar face-row"');
    expect(root).not.toMatch(/ (width|height)=/);
  });
});

describe('Drawn near the screen, and once (round 1)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const look = (n: number): FaceLook => ({ identity: 'P' + n, role: 'pro', colors: BLUE, age: 24, number: n });
  type Entry = { target: Element; isIntersecting: boolean };
  const io: FakeIO[] = [];
  class FakeIO {
    observed = new Set<Element>();
    cb: (entries: Entry[]) => void;
    options: IntersectionObserverInit;
    constructor(cb: (entries: Entry[]) => void, options: IntersectionObserverInit) {
      this.cb = cb;
      this.options = options;
      io.push(this);
    }
    observe(el: Element) {
      this.observed.add(el);
    }
    unobserve(el: Element) {
      this.observed.delete(el);
    }
    disconnect() {}
  }

  it('draws at once where nothing can watch the screen', () => {
    expect(renderToStaticMarkup(<GameFace size="row" look={() => look(1)} />)).toContain('data-outfit="pro"');
  });
  it("holds a row's place with an empty ring and builds nothing for it; a card draws at once", () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    let built = 0;
    const html = renderToStaticMarkup(
      <>
        {Array.from({ length: 300 }, (_, i) => (
          <GameFace key={i} size="row" look={() => (built++, look(i))} />
        ))}
        <GameFace size="card" look={() => look(0)} />
      </>,
    );
    expect(html.match(/<span class="avatar face-row" data-wait=""/g)).toHaveLength(300);
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toContain('class="avatar face-card"');
    expect(built).toBe(0);
  });
  it('watches every face with one observer, 300px ahead, and lets go once one is near', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    const a = {} as Element,
      b = {} as Element;
    let near = 0;
    watchNear(a, () => near++);
    const stopB = watchNear(b, () => near++);
    expect(io).toHaveLength(1);
    expect(io[0].options.rootMargin).toBe('300px 0px');
    io[0].cb([{ target: a, isIntersecting: true }]);
    expect(near).toBe(1);
    expect(io[0].observed.has(a)).toBe(false);
    stopB();
    expect(io[0].observed.size).toBe(0);
  });
  it('redraws only when the picture changes', () => {
    expect(samePortrait(look(1), look(1))).toBe(true);
    expect(samePortrait(look(1), { ...look(1), colors: { primary: '#B91C1C', secondary: '#FFFFFF' } })).toBe(false);
    expect(samePortrait(look(1), look(2))).toBe(false);
    expect(
      samePortrait(look(1), { ...look(1), gear: { sleeve: { length: 'full', color: 'black', side: 'both' } } }),
    ).toBe(false);
  });
});
