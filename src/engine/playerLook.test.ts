import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { editPlayerLook, slimRetired } from './roster';

describe("a player's look", () => {
  const l = createLeague({ seed: 'player-look' });
  const p = Object.values(l.players).find((x) => !x.retired)!;

  it('stores a look, drops an empty one', () => {
    const look = { beard: 1 };
    editPlayerLook(l, p.id, look);
    expect(p.look).toEqual({ beard: 1 });
    look.beard = 2;
    expect(p.look).toEqual({ beard: 1 });
    editPlayerLook(l, p.id, {});
    expect('look' in p).toBe(false);
    editPlayerLook(l, p.id, { cut: 'locs' });
    editPlayerLook(l, p.id, null);
    expect('look' in p).toBe(false);
  });

  it('a retired player keeps his look', () => {
    const q = { ...p, retired: true, look: { tone: 3 } };
    slimRetired(q);
    expect(q.look).toEqual({ tone: 3 });
  });
});
