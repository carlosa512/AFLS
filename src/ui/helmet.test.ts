import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEAM_SEEDS } from '../engine/data/teams';
import type { HelmetModel } from '../engine/types';
import { contrast } from './color';
import { HELMET_LABEL, HELMET_WEIGHTS, helmetModelOf } from './helmet';

describe('helmet', () => {
  it('picks each position group its shells by their weights, and your pick wins', () => {
    const groups = { qb: 'QB', skill: 'WR', middle: 'LB', line: 'OL', kick: 'K' } as const;
    for (const [group, position] of Object.entries(groups)) {
      const w = HELMET_WEIGHTS[group as keyof typeof HELMET_WEIGHTS];
      const total = Object.values(w).reduce((a, b) => a + (b ?? 0), 0);
      const picks = Array.from({ length: 4000 }, (_, i) => helmetModelOf({ id: i + 1, position }));
      for (const m of Object.keys(HELMET_LABEL) as HelmetModel[])
        expect(picks.filter((x) => x === m).length / 4000, `${group} ${m}`).toBeCloseTo((w[m] ?? 0) / total, 1);
    }
    expect(helmetModelOf({ id: 9, position: 'QB', gear: { helmet: 'retro' } })).toBe('retro');
    // gear chosen before helmets existed: his own shell
    expect(helmetModelOf({ id: 9, position: 'QB', gear: {} })).toBe(helmetModelOf({ id: 9, position: 'QB' }));
  });

  it("reads every club's design so its stripe and number stand off the shell", () => {
    for (const s of TEAM_SEEDS) {
      const d = s.helmet!;
      const stripe = Math.max(
        contrast(d.shell, d.stripeA ?? d.shell),
        contrast(d.shell, d.stripeB ?? d.stripeA ?? d.shell),
      );
      if (d.stripe !== 'none') expect(stripe, s.abbrev).toBeGreaterThanOrEqual(2);
      if (d.number)
        expect(
          Math.max(contrast(d.shell, d.number.ink), contrast(d.shell, d.number.trim)),
          s.abbrev,
        ).toBeGreaterThanOrEqual(2.4);
    }
  });

  it('names the shells in our own words', () => {
    // makers' and models' names, as written ("shadow" and "the trenches" are ordinary words)
    const banned = /Riddell|Schutt|Vicis|Xenith|Axiom|SpeedFlex|\bF7\b|Vengeance|Zero2|\bTrench\b|Shadow XR/;
    expect(readFileSync('src/ui/helmet.ts', 'utf8')).not.toMatch(banned);
    for (const n of Object.values(HELMET_LABEL)) expect(n).not.toMatch(banned);
  });
});
