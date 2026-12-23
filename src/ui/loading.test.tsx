import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createLeague } from '../engine/generate';
import type { League } from '../engine/types';
import { loading, LoadingScreen, offseasonWait, weeksAhead, weekWait } from './loading';
import { store } from './store';

const info = { eyebrow: '2026 season', title: 'Playing Week 7' };

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => setTimeout(fn));
  return () => vi.unstubAllGlobals();
});

describe('the loading screen', () => {
  it('is up before the work starts, stays while it runs and leaves as soon as it is done', async () => {
    const seen: (string | undefined)[] = [];
    const done = loading.run(info, () => void seen.push(loading.get()?.title));
    expect(loading.get()?.title).toBe('Playing Week 7');
    await done;
    expect(seen).toEqual(['Playing Week 7']);
    expect(loading.busy()).toBe(false);
  });

  it('shows where a long job is, part by part', async () => {
    const seen: (number | undefined)[] = [];
    const stop = loading.subscribe(() => loading.busy() && seen.push(loading.get()?.done));
    await loading.run(info, function* () {
      yield { ...info, done: 0.5 };
      yield { ...info, done: 1 };
    });
    stop();
    expect(seen).toEqual([undefined, 0.5, 1]);
  });

  it('leaves when the work breaks, and the error is not swallowed', async () => {
    await expect(
      loading.run(info, () => {
        throw new Error('broken');
      }),
    ).rejects.toThrow('broken');
    expect(loading.busy()).toBe(false);
  });

  it('refuses a second job while one is on', async () => {
    const second = vi.fn();
    const first = loading.run(info, () => {});
    await loading.run(info, second);
    await first;
    expect(second).not.toHaveBeenCalled();
  });

  it('draws a bar only when it knows how far along the job is', () => {
    const html = (done?: number) => renderToStaticMarkup(<LoadingScreen info={{ ...info, done }} />);
    expect(html()).toContain('Playing Week 7');
    expect(html()).not.toContain('progressbar');
    expect(html(0.5)).toContain('aria-valuenow="50"');
  });
});

describe('what it says', () => {
  const league = createLeague({ seed: 'loading' });

  it('names the week, its games and who is off', () => {
    expect(weekWait(league)).toMatchObject({ eyebrow: '2026 season', title: 'Playing Week 1', line: '16 games' });
    const bye = Array.from({ length: 18 }, (_, i) => i + 1).find(
      (w) => league.games.filter((g) => g.week === w).length < 16,
    )!;
    const games = league.games.filter((g) => g.week === bye).length;
    expect(weekWait({ ...league, week: bye }).line).toBe(`${games} games · ${32 - 2 * games} teams off`);
  });

  it('names a playoff round, and the title game', () => {
    expect(weekWait({ ...league, phase: 'playoffs', week: 20 }).title).toBe('Playing the Divisional round');
    expect(weekWait({ ...league, phase: 'playoffs', week: 22 }).title).toBe('Playing the title game');
  });

  it('counts the weeks and the offseason up to the end, never past it', () => {
    const from = weeksAhead({ ...league, week: 7 });
    expect(from({ ...league, week: 7 }).done).toBe(0);
    expect(from({ ...league, week: 13 }).done).toBe(0.5);
    expect(from({ ...league, week: 19, phase: 'playoffs' })).toMatchObject({ title: 'Regular season done', done: 1 });
    const off = (phase: League['phase'], faDay = 1) => offseasonWait({ ...league, phase, faDay }).done!;
    const order = [off('complete'), off('resign'), off('freeAgency', 1), off('freeAgency', 5), off('draft')];
    expect([...order, off('preseason'), off('regular')]).toEqual([...order, off('preseason'), 1].sort((a, b) => a - b));
  });
});

describe('a change made in parts', () => {
  it('shows the league once, when the whole of it is done', () => {
    store.set(createLeague({ seed: 'parts' }));
    const shown = vi.fn();
    const stop = store.subscribe(shown);
    const parts = store.mutateInParts(function* (l) {
      l.week = 2;
      yield 'a';
      l.week = 3;
    });
    expect(parts.next().value).toBe('a');
    expect(shown).not.toHaveBeenCalled();
    expect(parts.next().done).toBe(true);
    expect(shown).toHaveBeenCalledTimes(1);
    expect(store.get()!.week).toBe(3);
    stop();
  });
});
