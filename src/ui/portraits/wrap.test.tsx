import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { warpPath } from './wrap';
import { chestWrap } from './kits';
import { Portrait } from './Portrait';

/** Every point a path passes through, as numbers. */
const points = (d: string) =>
  [...d.matchAll(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);

describe('warping a path', () => {
  it('leaves a path where it was when the warp moves nothing, in straight lines only', () => {
    const d = warpPath('M0 0H8V6L0 6Z', (x, y) => [x, y]);
    expect(d).not.toMatch(/[HV]/);
    for (const [x, y] of points(d)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(8);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(6);
    }
    expect(d.startsWith('M0 0')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
  });

  it('bends a long straight edge: it is cut into short pieces, each point moved', () => {
    const d = warpPath('M-30 0H30', (x, y) => [x, y + (x * x) / 100]);
    const pts = points(d);
    expect(pts.length).toBeGreaterThan(10);
    // The middle stays, the ends drop: a curve, not one straight line.
    expect(pts.find(([x]) => x === 0)?.[1]).toBe(0);
    expect(pts.at(-1)).toEqual([30, 9]);
  });

  it('moves the control points of curves too', () => {
    expect(warpPath('M0 0Q5 5 10 0C12 2 14 2 16 0', (x, y) => [x * 2, y])).toBe('M0 0Q10 5 20 0C24 2 28 2 32 0');
  });
});

describe('a jersey number on a rounded chest', () => {
  const wrap = chestWrap(1.28, 1.5);

  it('keeps the middle of the chest where it was', () => {
    expect(wrap(0, 10)).toEqual([0, 10]);
  });

  it('draws its sides in as the chest turns away, the same on both sides', () => {
    const [right] = wrap(30, 0);
    const [left] = wrap(-30, 0);
    expect(right).toBeLessThan(30);
    expect(right).toBeGreaterThan(26);
    expect(left).toBeCloseTo(-right, 6);
  });

  it('lets its sides ride a little off the line, as on a curve seen from the face', () => {
    const [, y] = wrap(30, 0);
    expect(y).not.toBe(0);
    expect(Math.abs(y)).toBeLessThan(3);
  });

  it('draws a player’s number curved and shaded at its sides', () => {
    const svg = renderToStaticMarkup(
      <Portrait
        identity="R123456"
        role="pro"
        colors={{ primary: '#0b6e7c', secondary: '#d7a22a' }}
        age={27}
        number={85}
      />,
    );
    const number = /data-number="85"[^>]*>([\s\S]*?)<\/g>/.exec(svg)?.[1] ?? '';
    expect(number).toMatch(/<path d="M/);
    expect(number).not.toMatch(/ d="[^"]*[HV]/);
    expect(svg).toMatch(/data-number-shade/);
  });

  it('sews the number on: a stitched edge and a sheen kept inside the digits, holes and all (the owner, 0.5.11)', () => {
    const colors = { primary: '#4f2683', secondary: '#ffc62f' };
    const svg = renderToStaticMarkup(<Portrait identity="R123456" role="pro" colors={colors} age={27} number={40} />);
    const number = /<g data-number="40"[\s\S]*?data-number-shade/.exec(svg)?.[0] ?? '';
    expect(number).toMatch(/data-number-stitch="" fill="none"[^>]*stroke-dasharray/);
    const sheen = /data-number-sheen="" clip-path="url\(#([^)]+)\)"/.exec(number)?.[1];
    expect(sheen).toBeTruthy();
    // The clip follows the digits' even-odd rule, so the 0's hole stays the jersey's colour.
    expect(number).toContain(`<clipPath id="${sheen}" clip-rule="evenodd">`);
  });

  it('leaves the combine shirt’s small number printed flat', () => {
    const svg = renderToStaticMarkup(
      <Portrait
        identity="R123456"
        role="combine"
        colors={{ primary: '#4f2683', secondary: '#ffc62f' }}
        age={21}
        number={40}
      />,
    );
    expect(svg).toMatch(/data-number="40"/);
    expect(svg).not.toMatch(/data-number-(stitch|sheen)/);
  });
});
