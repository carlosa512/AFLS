import { describe, expect, it } from 'vitest';
import { createLeague } from '../generate';
import { POSITIONS } from '../types';
import { cityColor, holderColor, REAL_CATEGORIES, REAL_MEMBERS, REAL_RECORDS, realMarks } from './history';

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

  it('opens the Hall with real members, each in his class, at least 20 of them holding a mark', () => {
    const keys = new Set(REAL_MEMBERS.map((m) => m.key));
    expect(keys.size).toBe(REAL_MEMBERS.length);
    const holders = new Set(REAL_RECORDS.map((m) => m.holder));
    expect(REAL_MEMBERS.filter((m) => holders.has(m.key)).length).toBeGreaterThanOrEqual(20);
    for (const m of REAL_MEMBERS) {
      // The real Hall waits five seasons after a player's last.
      expect(m.inducted - m.to, m.key).toBeGreaterThanOrEqual(5);
      expect(m.inducted, m.key).toBeLessThanOrEqual(2026);
      expect(m.source, m.key).toMatch(/^https:\/\//);
    }
  });

  it('fills each position with up to 20, all 20 where the real Hall has that many', () => {
    const count = (pos: string) => REAL_MEMBERS.filter((m) => m.position === pos).length;
    for (const pos of POSITIONS) {
      expect(count(pos), pos).toBeGreaterThan(0);
      expect(count(pos), pos).toBeLessThanOrEqual(20);
    }
    for (const pos of ['QB', 'RB', 'WR', 'OL', 'EDGE', 'LB', 'CB']) expect(count(pos), pos).toBe(20);
  });

  it("keeps a member's plaque and his career marks in step", () => {
    for (const m of REAL_MEMBERS)
      for (const r of REAL_RECORDS.filter((x) => x.holder === m.key && x.span === 'career'))
        expect([r.position, r.jersey, r.cities, r.from, r.to], m.key).toEqual([
          m.position,
          m.jersey,
          m.cities,
          m.from,
          m.to,
        ]);
  });

  it('keeps a record holder who is not in the real Hall in the record book only', () => {
    const keys = new Set(REAL_MEMBERS.map((m) => m.key));
    for (const holder of ['qb12ne', 'wr13no', 'k2phi']) expect(keys.has(holder), holder).toBe(false);
  });

  it('names no one', () => {
    const cities = new Set([...REAL_RECORDS, ...REAL_MEMBERS].flatMap((x) => x.cities));
    const text = JSON.stringify([REAL_RECORDS, REAL_MEMBERS]);
    const names = (text.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) ?? []).filter((x) => !cities.has(x));
    expect(names).toEqual([]);
    // A key is a position, a jersey number and a city, never a name.
    for (const x of [...REAL_RECORDS.map((m) => m.holder), ...REAL_MEMBERS.map((f) => f.key)])
      expect(x).toMatch(/^[a-z]+\d+[a-z]+$/);
  });

  it("colors a city by the league's team there, and a city with none in neutral", () => {
    const l = createLeague({ seed: 'h' });
    const denver = l.teams.find((t) => t.city === 'Denver')!;
    expect(cityColor(l, 'Denver')).toBe(denver.colors[0]);
    expect(cityColor(l, 'Oakland')).toBe('var(--muted)');
  });

  it('colors a holder in a city with two teams by his own team, read from his key', () => {
    const l = createLeague({ seed: 'h' });
    const team = (abbrev: string) => l.teams.find((t) => t.abbrev === abbrev)!.colors[0];
    expect(holderColor(l, 'edge92nye', ['New York'])).toBe(team('NYE'));
    expect(holderColor(l, 'edge99nyk', ['New York'])).toBe(team('NYK'));
    expect(holderColor(l, 'rb29las', ['Los Angeles', 'Indianapolis'])).toBe(team('LAS'));
    // A key whose team is not in the city on the row: the city's own team.
    expect(holderColor(l, 'qb4gb', ['Atlanta'])).toBe(team('ATL'));
    expect(holderColor(l, 'p8oak', ['Oakland'])).toBe('var(--muted)');
  });
});
