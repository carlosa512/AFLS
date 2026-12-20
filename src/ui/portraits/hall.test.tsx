import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Player } from '../../engine/types';
import { shade, tint } from '../color';
import { keepsScar } from './face';
import { clothTone, HALL } from './hall';
import { paletteFor } from './look';
import { Portrait, type PortraitProps } from './Portrait';

const colors = { primary: '#0B2265', secondary: '#A71930' };
const draw = (props: Partial<PortraitProps> = {}) =>
  renderToStaticMarkup(
    <Portrait identity="P42" role="hall" age={44} weight={240} size={200} colors={colors} {...props} />,
  );
const shoulders = (svg: string) => +(svg.match(/data-layer="outline" transform="[^"]*scale\(([\d.]+) 1\)/)?.[1] ?? 0);

describe('the gold jacket', () => {
  it("dresses a Hall of Famer in the gold jacket, the crest and his team's tie", () => {
    const svg = draw();
    expect(svg).toContain('data-hall=""');
    expect(svg).toContain('data-outfit="hall"');
    expect(svg).toMatch(new RegExp('data-part="coat"[^>]*fill="' + HALL.gold + '"'));
    expect(svg).toContain('data-trim="crest"');
    expect(svg).toContain('data-tie="club"');
    expect(svg).toContain('fill="#0B2265"');
    const crest = svg.split('data-trim="crest"')[1].split('</g>')[0];
    expect(crest).not.toContain('<ellipse');
    expect(svg).not.toContain('data-trim="pocket"');
    expect(svg).not.toContain('data-trim="pin"');
    expect(svg).not.toContain('data-layer="collar"');
    expect(draw({ role: 'pro' })).not.toContain('data-hall');
  });

  it('shades the gold with warm browns, never toward black', () => {
    const svg = draw();
    for (const k of [0.65, 0.6, 0.35, 0.31, 0.3]) expect(svg).not.toContain(`fill="${shade(HALL.gold, k)}"`);
    const navy = '#19283D';
    expect(clothTone(navy, false, 'suit')).toEqual({
      lapel: tint(navy, 0.14),
      fold: shade(navy, 0.65),
      under: shade(navy, 0.31),
      hi: tint(navy, 0.36),
      line: tint(navy, 0.48),
      seam: shade(navy, 0.35),
    });
  });

  it("cuts a heavier man's jacket broader", () => {
    expect(shoulders(draw({ weight: 320 }))).toBeGreaterThan(shoulders(draw({ weight: 200 })));
  });

  it('keeps the scar he wore in uniform', () => {
    for (let n = 1; n <= 60; n++) expect(keepsScar('P' + n, 'hall')).toBe(true);
  });

  it("dresses a Hall of Famer in his team's colors", () => {
    expect(paletteFor({} as Player, 'hall', colors)).toBe(colors);
  });
});
