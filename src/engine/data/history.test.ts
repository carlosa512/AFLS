import { describe, expect, it } from 'vitest';
import { createLeague } from '../generate';
import { cityColor, FOUNDERS, REAL_CATEGORIES, REAL_RECORDS, realMarks } from './history';

const SPANS = ['season', 'career'] as const;

describe('The NFL record book through 2025', () => {
  it('keeps the top five of every category, single season and career, each with its source', () => {
    for (const c of REAL_CATEGORIES)
      for (const s of SPANS) {
        const marks = realMarks(c, s);
        expect(marks.length, `${c} ${s}`).toBeGreaterThanOrEqual(5);
        for (const m of marks) {
          expect(m.source, `${c} ${s} ${m.holder}`).toMatch(/^https:\/\//);
          expect(m.from).toBeLessThanOrEqual(m.to);
          expect(m.to).toBeLessThanOrEqual(2025);
          expect(m.cities.length).toBeGreaterThan(0);
          if (s === 'season') expect(m.from).toBe(m.to);
        }
        // Ranked by value, the earlier one first on a tie.
        for (let i = 1; i < marks.length; i++) {
          const [a, b] = [marks[i - 1], marks[i]];
          expect(a.value > b.value || (a.value === b.value && a.from <= b.from), `${c} ${s} order`).toBe(true);
        }
      }
  });

  it('sacks count from 1982, when they became official', () => {
    for (const s of SPANS) for (const m of realMarks('sacks', s)) expect(m.from).toBeGreaterThanOrEqual(1982);
  });

  it('founds the Hall with the retired holders of a first place, and no one else', () => {
    const firsts = new Map<string, number>();
    for (const c of REAL_CATEGORIES)
      for (const s of SPANS) {
        const top = realMarks(c, s)[0];
        firsts.set(top.holder, top.to);
      }
    const keys = new Set(FOUNDERS.map((f) => f.key));
    expect(keys.size).toBe(FOUNDERS.length);
    for (const f of FOUNDERS) {
      expect(firsts.has(f.key), f.key).toBe(true);
      expect(f.to).toBeLessThan(2025);
      expect(f.source).toMatch(/^https:\/\//);
    }
    // A holder who played in 2025 is still active: his marks stand, the Hall waits.
    const active = new Set(REAL_RECORDS.filter((m) => m.to === 2025).map((m) => m.holder));
    for (const [holder] of firsts) if (!active.has(holder)) expect(keys.has(holder), holder).toBe(true);
  });

  it('names no one', () => {
    const cities = new Set([...REAL_RECORDS, ...FOUNDERS].flatMap((x) => x.cities));
    const text = JSON.stringify([REAL_RECORDS, FOUNDERS]);
    const names = (text.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) ?? []).filter((x) => !cities.has(x));
    expect(names).toEqual([]);
    // A key is a position, a jersey number and a city, never a name.
    for (const x of [...REAL_RECORDS.map((m) => m.holder), ...FOUNDERS.map((f) => f.key)])
      expect(x).toMatch(/^[a-z]+\d+[a-z]+$/);
  });

  it("colors a city by the league's team there, and a city with none in neutral", () => {
    const l = createLeague({ seed: 'h' });
    const denver = l.teams.find((t) => t.city === 'Denver')!;
    expect(cityColor(l, 'Denver')).toBe(denver.colors[0]);
    expect(cityColor(l, 'Oakland')).toBe('var(--muted)');
  });
});
