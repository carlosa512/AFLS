import { describe, expect, it } from 'vitest';
import { COLLEGE } from './collegeTuning';

describe('COLLEGE tuning', () => {
  it('deltaFamily shares sum to 1', () => {
    const sum = Object.values(COLLEGE.deltaFamily).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 9);
  });
  it('every outside share is in [0, 1)', () => {
    for (const v of Object.values(COLLEGE.outside)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('odds in delta sum to at most 1', () => {
    expect(COLLEGE.delta.boomOdds + COLLEGE.delta.flatOdds + COLLEGE.delta.slipOdds).toBeLessThanOrEqual(1);
  });
  it('hype.keep is in (0, 1)', () => {
    expect(COLLEGE.hype.keep).toBeGreaterThan(0);
    expect(COLLEGE.hype.keep).toBeLessThan(1);
  });
  it('film.kickoff is in (0, 1)', () => {
    expect(COLLEGE.film.kickoff).toBeGreaterThan(0);
    expect(COLLEGE.film.kickoff).toBeLessThan(1);
  });
});
