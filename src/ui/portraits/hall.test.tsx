import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { art, samples, stages } from '../../../scripts/portrait-looks';
import { HALL as HALL_SET, modes, reviewLook } from '../../../scripts/portrait-review';
import type { Player } from '../../engine/types';
import { shade, tint } from '../color';
import { keepsScar } from './face';
import { clothTone, HALL } from './hall';
import { HistoryAvatar } from './HistoryAvatar';
import { paletteFor } from './look';
import { Portrait, type PortraitProps } from './Portrait';

const colors = { primary: '#0B2265', secondary: '#A71930' };
const draw = (props: Partial<PortraitProps> = {}) =>
  renderToStaticMarkup(
    <Portrait identity="P42" role="hall" age={44} weight={240} size={200} colors={colors} {...props} />,
  );
// The breast pocket's welt in each cut: the gold jacket has none (the owner, after the first build).
const SUIT_WELT = 'd="M129 158L156 155L154 159L129 161Z"';
const BLAZER_WELT = 'd="M131 156.5L153 154L151.5 157.5L131 159.5Z"';
const shoulders = (svg: string) => +(svg.match(/data-layer="outline" transform="[^"]*scale\(([\d.]+) 1\)/)?.[1] ?? 0);

describe('the gold jacket', () => {
  it("dresses a Hall of Famer in the gold jacket and his team's tie, with no crest or pocket", () => {
    const svg = draw();
    expect(svg).toContain('data-hall=""');
    expect(svg).toContain('data-outfit="hall"');
    expect(svg).toMatch(new RegExp('data-part="coat"[^>]*fill="' + HALL.gold + '"'));
    expect(svg).not.toContain('data-trim="crest"');
    expect(svg).not.toContain(SUIT_WELT);
    expect(draw({ role: 'draft' })).toContain(SUIT_WELT);
    expect(svg).toContain('data-tie="club"');
    expect(svg).toContain('fill="#0B2265"');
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

  const gold = new RegExp('data-part="coat"[^>]*fill="' + HALL.gold + '"');

  it('puts a coach in the jacket without his headset', () => {
    const svg = draw({ role: 'coach', identity: 'coaches:7', hall: true, headset: true });
    expect(svg).toContain('data-hall=""');
    expect(svg).toContain('data-garment="suit"');
    expect(svg).toMatch(gold);
    expect(svg).not.toContain('data-trim="crest"');
    expect(svg).not.toContain(SUIT_WELT);
    expect(svg).not.toContain('data-layer="headset"');
  });

  it('hangs nothing around the neck in the jacket', () => {
    for (const role of ['strength', 'scout', 'medic'] as const)
      for (const n of [1, 2, 3, 4, 5, 6]) {
        const svg = draw({ role, identity: `staff:${role}${n}`, hall: true });
        expect(svg).toMatch(gold);
        for (const trim of ['whistle', 'lanyard', 'badge', 'stethoscope'])
          expect(svg, role + n).not.toContain(`data-trim="${trim}"`);
      }
  });

  it("a saved top or a GM's own trim never shows through", () => {
    const coach = draw({ role: 'coach', identity: 'coaches:9', garment: 'hoodie', hall: true });
    expect(coach).toContain('data-garment="suit"');
    expect(coach).not.toContain('data-part="hoodie"');
    const gm = draw({
      role: 'gm',
      identity: 'staff:8',
      hall: true,
      tailoring: { tie: 3, pin: true, pocket: 2 },
    });
    expect(gm).toContain('data-tie="club"');
    expect(gm).not.toContain('data-trim="pin"');
    expect(gm).not.toContain('data-trim="pocket"');
  });

  it('dresses a woman general manager in the gold blazer', () => {
    const svg = draw({
      role: 'gm',
      woman: true,
      identity: 'staff:3',
      hall: true,
      tailoring: { necklace: 2, pin: true, pocket: 2 },
    });
    expect(svg).toContain('data-garment="pantsuit"');
    expect(svg).toMatch(gold);
    expect(svg).not.toContain('data-trim="crest"');
    expect(svg).not.toContain(BLAZER_WELT);
    expect(draw({ role: 'gm', woman: true, identity: 'staff:3', garment: 'pantsuit' })).toContain(BLAZER_WELT);
    expect(svg).toContain(`fill="${HALL.blouse}"`);
    for (const trim of ['necklace', 'pin', 'pocket']) expect(svg).not.toContain(`data-trim="${trim}"`);
  });

  it("dresses the studio's fifth stage in the club's colors", () => {
    expect(stages.at(-1)).toBe('hall');
    expect(art(samples[0], 'hall', 200).colors).toEqual({ primary: '#00338d', secondary: '#c60c30' });
    expect(art({ ...samples[2], hall: true }, 'coach', 200).hall).toBe(true);
  });

  it('fills the Hall of Fame review set with players, coaches and women GMs in the jacket', () => {
    expect(modes[HALL_SET]).toBe('Hall of Fame');
    const ids = Array.from({ length: 200 }, (_, i) => (i % 5 === 4 ? 'W' : 'R') + String(300000 + i));
    const looks = ids.map((id) => reviewLook(id, HALL_SET));
    const men = looks.filter((l) => !l.woman);
    for (const l of looks.filter((l) => l.woman)) expect([l.role, l.hall]).toEqual(['gm', true]);
    for (const l of men) expect(l.role === 'hall' || (['coach', 'gm'].includes(l.role) && l.hall === true)).toBe(true);
    const players = men.filter((l) => l.role === 'hall');
    expect(players.length / men.length).toBeGreaterThanOrEqual(0.6);
    expect(players.length / men.length).toBeLessThanOrEqual(0.85);
    expect(men.some((l) => l.role === 'coach')).toBe(true);
    for (const l of players) expect(l.age).toBeGreaterThanOrEqual(36);
  });

  // The owner: a member stands on gold, not his team's colors, the same circle as the earlier members' silhouettes.
  it("stands every member on the Hall's gold circle, his team only in the tie", () => {
    const circle = (svg: string) => svg.match(/<rect width="200" height="200" fill="([^"]+)"/)?.[1];
    const stripe = (svg: string) => svg.match(/<path d="M0 135L200 31V65L0 169Z" fill="([^"]+)"/)?.[1];
    const man = [draw(), draw({ role: 'coach', identity: 'coaches:7', hall: true })];
    for (const svg of [...man, draw({ role: 'gm', identity: 'gms:3', hall: true, woman: true })]) {
      expect(circle(svg)).toBe(HALL.field);
      expect(stripe(svg)).toBe(HALL.stripe);
    }
    for (const svg of man) expect(svg).toContain('data-tie="club"');
    const silhouette = renderToStaticMarkup(<HistoryAvatar role="player" hallOfFame />);
    expect(circle(silhouette)).toBe(HALL.field);
    expect(stripe(silhouette)).toBe(HALL.stripe);
    const pro = draw({ role: 'pro' });
    expect(circle(pro)).toBe(colors.primary);
    expect(stripe(pro)).toBe(colors.secondary);
  });
});
