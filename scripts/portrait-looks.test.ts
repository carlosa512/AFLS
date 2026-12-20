import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Portrait } from '../src/ui/portraits/Portrait';
import {
  art,
  collarCases,
  contourCases,
  eyeCases,
  fitCases,
  references,
  revisitCases,
  reviewCases,
  roll,
  samples,
  strongCases,
  type Look,
} from './portrait-looks';

// The studio's drawing of every saved look, pinned before its lists and conversions moved to `src/ui/portraits/choices.ts`
// (round 2 of `docs/superpowers/specs/2026-12-17-portraits-in-game-design.md`). A mismatch after a change to the lists
// or conversions is a bug in that change. After a change to the art itself, look at the faces first, then delete the
// golden file and run this twice: once to write it, once to pass.
const GOLDEN = 'scripts/portrait-art.golden.json';

function drawings(): Record<string, string> {
  const looks: Look[] = [
    ...samples,
    ...references,
    ...reviewCases,
    ...fitCases,
    ...contourCases,
    ...collarCases,
    ...eyeCases,
    ...strongCases,
    ...revisitCases,
    // Retain the original forty rolls as a check on pre-expansion saves.
    ...Array.from({ length: 40 }, (_, n) => roll(samples[0], false, 'R' + String(n + 1).padStart(6, '0'), 1)),
    ...[0, 1, 2].map((i) => ({ ...samples[0], shape: 5 + i, eye: 6 + i, lipShape: 1 + i, beard: 0, mouth: 1 })),
    // The gold jacket (spec 2026-12-20): two players in the Hall, a coach, a GM and a woman GM in it.
    { ...samples[0], role: 'hall' },
    { ...samples[1], role: 'hall' },
    { ...samples[2], hall: true },
    { ...samples[3], role: 'gm', hall: true },
    { ...samples[5], hall: true },
  ];
  const out: Record<string, string> = {};
  looks.forEach((look, i) => {
    const markup = renderToStaticMarkup(createElement(Portrait, art(look, look.role, 200)));
    out[`${i}:${look.id}:${look.role}`] = createHash('sha1').update(markup).digest('hex');
  });
  return out;
}

describe('the portrait studio', () => {
  it('draws every saved look as it did', () => {
    const now = drawings();
    if (!existsSync(GOLDEN)) {
      writeFileSync(GOLDEN, JSON.stringify(now, null, 1) + '\n');
      throw new Error('golden written: run again');
    }
    expect(now).toEqual(JSON.parse(readFileSync(GOLDEN, 'utf8')));
  });
});
