import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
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
