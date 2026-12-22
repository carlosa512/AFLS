import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { playWeek, regularSeasonWeeks, seasonWeeks } from './league';
import type { League } from './types';

describe('a long sim in steps', () => {
  it('hands back once a week and ends with the league that playing the weeks one by one gives', () => {
    const start = createLeague({ seed: 'steps' });
    while (start.week < 16) playWeek(start);
    const saved = JSON.stringify(start);
    const [stepped, plain] = [JSON.parse(saved), JSON.parse(saved)] as League[];

    const weeks: number[] = [];
    for (const _ of regularSeasonWeeks(stepped)) weeks.push(stepped.week);
    expect(weeks).toEqual([17, 18, 19]);
    expect(stepped.phase).toBe('playoffs');
    let rounds = 0;
    for (const _ of seasonWeeks(stepped)) rounds++;
    expect(rounds).toBe(4);

    while (plain.phase !== 'complete') playWeek(plain);
    expect(JSON.stringify(stepped)).toBe(JSON.stringify(plain));
  });
});
