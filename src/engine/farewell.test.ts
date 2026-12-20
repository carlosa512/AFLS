import { beforeAll, describe, expect, it } from 'vitest';
import { farewellVoice } from './farewell';
import { createLeague } from './generate';
import { beginOffseason } from './offseason/index';
import { retireCastoffs } from './personnel/futures';
import { PERSONALITIES } from './playerQuote';
import type { League } from './types';

let l: League;
beforeAll(() => {
  l = createLeague({ seed: 'farewell-1' });
  l.phase = 'complete';
  beginOffseason(l);
});

describe('the voice saved at retirement', () => {
  it('keeps the voice through slimming', () => {
    const gone = Object.values(l.players).filter((p) => p.retired);
    expect(gone.length).toBeGreaterThan(20);
    for (const p of gone) {
      expect(PERSONALITIES).toContain(p.farewell?.voice);
      expect(p.farewell?.season).toBe(l.season);
      expect(p.farewell?.camp).toBeUndefined();
      expect(p.traits).toBeUndefined();
    }
  });

  it('gives camp retirees a voice too', () => {
    const c = createLeague({ seed: 'farewell-camp' });
    const free = Object.values(c.players).filter((p) => !p.retired && p.teamId === null && !p.contract);
    expect(free.length).toBeGreaterThan(0);
    c.personnel!.enabled = true;
    c.personnel!.futures = { ...(c.personnel!.futures ?? {}), released: free.map((p) => p.id) } as never;
    const gone = retireCastoffs(c);
    expect(gone.length).toBeGreaterThan(0);
    for (const p of gone) {
      expect(PERSONALITIES).toContain(p.farewell?.voice);
      expect(p.farewell?.camp).toBe(true);
    }
  });

  it('reads null for an old save', () => {
    const p = Object.values(l.players).find((x) => x.retired)!;
    expect(farewellVoice({ ...p, farewell: undefined })).toBeNull();
    expect(farewellVoice(p)).toBe(p.farewell!.voice);
  });
});
