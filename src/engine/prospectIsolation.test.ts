import { beforeAll, describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { advanceOffseason, beginOffseason } from './offseason';
import type { League, Player } from './types';
import { playOutSeason, tick } from '../testSeason';

// What later tasks legitimately change on a prospect (his college season, his scouting) stays out of the snapshot.
// `ratingHistory` is not among them: the kickoff row (the college year's) and the draft year's row stay as made.
const LEGIT = new Set(['ratings', 'scouting', 'college']);
const snap = (p: Player): string => JSON.stringify(p, (k, v) => (LEGIT.has(k) ? undefined : v));

/** One league played from kickoff to the draft phase, before the first pick. */
async function toTheDraft(seed: string, personnel = false) {
  const l: League = createLeague({ seed, personnel });
  const ids = [...l.draftClass];
  const before = new Map(ids.map((id) => [id, snap(l.players[id])]));
  await playOutSeason(l);
  beginOffseason(l);
  let guard = 0;
  while (l.phase !== 'draft' && guard++ < 20) {
    advanceOffseason(l, { autoUser: true });
    await tick();
  }
  return { l, ids, before };
}

describe.each([
  ['a league', false],
  ['a league with practice squads and waivers', true],
])('prospects stay in college until the draft in %s', (_name, personnel) => {
  let run!: Awaited<ReturnType<typeof toTheDraft>>;
  beforeAll(async () => {
    run = await toTheDraft(`prospect-isolation-${personnel ? 2 : 1}`, personnel);
  }, 600_000);

  it('reaches the draft with the class intact', () => {
    expect(run.l.phase).toBe('draft');
    expect(run.l.draftClass).toEqual(run.ids);
  });

  it('a prospect is untouched from kickoff to the draft', () => {
    const moved: string[] = [];
    for (const id of run.ids) {
      const now = JSON.parse(snap(run.l.players[id]));
      const was = JSON.parse(run.before.get(id)!);
      for (const k of new Set([...Object.keys(now), ...Object.keys(was)]))
        if (JSON.stringify(now[k]) !== JSON.stringify(was[k])) moved.push(k);
    }
    expect([...new Set(moved)]).toEqual([]);
    for (const id of run.ids) expect(snap(run.l.players[id])).toBe(run.before.get(id));
  }, 240_000);

  it('no prospect signs, is claimed or joins a squad before the draft', () => {
    const set = new Set(run.ids);
    expect(run.l.transactions.filter((t) => t.playerId !== undefined && set.has(t.playerId))).toEqual([]);
    for (const id of run.ids) {
      const p = run.l.players[id];
      expect(p.teamId).toBeNull();
      expect(p.contract ?? null).toBeNull();
      expect(p.squad).toBeUndefined();
      expect(p.waiver).toBeUndefined();
    }
  });

  it('after the draft no class member keeps a ratings row from before his draft year, so entry overalls are draft day', () => {
    const l = run.l;
    const draftYear = l.college!.draftYear;
    let guard = 0;
    while (l.college && guard++ < 20) advanceOffseason(l, { autoUser: true });
    expect(l.college).toBeUndefined();
    for (const id of run.ids) {
      const keys = Object.keys(l.players[id].ratingHistory ?? {}).map(Number);
      // the one row left is the draft year's (`generateDraftClass`): the kickoff row went with the college season
      for (const k of keys) expect(k).toBeGreaterThanOrEqual(draftYear);
    }
  }, 240_000);
});
