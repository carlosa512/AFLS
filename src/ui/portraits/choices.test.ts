import { describe, expect, it } from 'vitest';
import {
  allowedEdit,
  choicesOf,
  cutsOffered,
  drawnEdit,
  faceOf,
  HAIR_NAMES,
  LABELS,
  mouthOf,
  onlyChanges,
  outfitOf,
  type Choices,
} from './choices';
import { eyeSpacing, features, greys, irises, leanJaw, piercingIds, tones } from './face';

const player = { woman: false, player: true };
const staff = { woman: false, player: false };
const own = features('P1234', 27, 240);

describe('the studio choices', () => {
  it('opens every dropdown on his own value', () => {
    for (let n = 1; n <= 3000; n++) {
      const c = choicesOf(features('P' + n, 21 + (n % 20), 180 + (n % 151), false, false));
      for (const key of Object.keys(c) as (keyof Choices)[]) {
        if (key === 'cut') expect(HAIR_NAMES[c.cut], `P${n} cut ${c.cut}`).toBeDefined();
        else if (key === 'piercing') expect(piercingIds as readonly number[], `P${n} piercing`).toContain(c.piercing);
        else expect(LABELS[key][c[key]], `P${n} ${key} ${c[key]}`).toBeDefined();
      }
    }
  });

  it('stores nothing and draws nothing for an unchanged face', () => {
    expect(onlyChanges(choicesOf(own), choicesOf(own))).toEqual({});
    expect(faceOf({}, own, 'P1234')).toEqual({});
    expect(mouthOf({})).toBeUndefined();
    expect(mouthOf({ mouth: 0 })).toBeUndefined();
  });

  it('stores only what changed', () => {
    const mine = choicesOf(own);
    const beard = mine.beard === 1 ? 2 : 1;
    expect(onlyChanges({ ...mine, beard, cut: mine.cut }, mine)).toEqual({ beard });
  });

  it('carries each choice to the face', () => {
    expect(faceOf({ beard: 1 }, own, 'P1234').beard).toBe(1);
    const toned = faceOf({ tone: 5 }, own, 'P1234');
    expect([toned.skin, toned.shadow, toned.light]).toEqual(tones[5]);
    expect(faceOf({ jaw: 2 }, own, 'P1234').jaw).toBeCloseTo(22 + leanJaw(own.fullness));
    expect(faceOf({ grey: 3 }, own, 'P1234').hair).toBe(greys[1]);
    expect(faceOf({ iris: 6 }, own, 'P1234').iris).toBe(irises[6]);
    expect(faceOf({ spacing: 3 }, own, 'P1234').spacing).toBe(eyeSpacing[3]);
    expect(faceOf({ cheek: 0, chin: 2 }, own, 'P1234')).toEqual({ cheek: -1, chin: 1 });
    expect(mouthOf({ mouth: 4 })).toBe('smile');
  });

  it("keeps the owner's rules", () => {
    expect(allowedEdit({ cut: 'locs' }, player, 0)).toEqual({});
    expect(allowedEdit({ cut: 'locs' }, player, 5)).toEqual({ cut: 'locs' });
    expect(allowedEdit({ cut: 'locs', tone: 5 }, player, 0)).toEqual({ cut: 'locs', tone: 5 });
    expect(allowedEdit({ specs: 2, detail: 2 }, player, 0)).toEqual({ detail: 2 });
    expect(allowedEdit({ specs: 2, detail: 2 }, staff, 0)).toEqual({ specs: 2 });
    expect(allowedEdit({ beard: 1, stache: 1 }, { woman: true, player: false }, 0)).toEqual({});
    expect(allowedEdit({ iris: 99 }, player, 0)).toEqual({});
    expect(allowedEdit({ piercing: 2 }, player, 0)).toEqual({});
    expect(allowedEdit({ piercing: 3 }, player, 0)).toEqual({ piercing: 3 });
  });

  it('draws a cut the drawn skin tone rolls, and never a Grin', () => {
    const deep = { ...choicesOf(own), tone: 4, cut: 'locs' as const };
    const drawn = drawnEdit({ tone: 0 }, player, deep);
    expect(cutsOffered(0, false)).toContain(drawn.cut);
    expect(drawnEdit({ tone: 0, cut: 'locs' }, player, deep).cut).toBe(drawn.cut);
    expect(drawnEdit({ beard: 1 }, player, deep)).toEqual({ beard: 1 });
    // his own cut, still offered on the new tone, stays his own: the edit names no cut
    expect(drawnEdit({ tone: 0 }, player, { ...deep, cut: 'crew' })).toEqual({ tone: 0 });
    expect(allowedEdit({ mouth: 5 }, player, 0)).toEqual({});
  });

  it('never offers a woman with fair skin braids or locs', () => {
    for (const cut of ['braids', 'locs', 'puff', 'twa']) expect(cutsOffered(0, true)).not.toContain(cut);
    expect(cutsOffered(4, true)).toContain('braids');
    expect(cutsOffered(4, true)).toContain('curtain');
  });

  it('a man on the staff wears studs only; a woman any earrings', () => {
    expect(allowedEdit({ earring: 3 }, staff, 0)).toEqual({});
    expect(allowedEdit({ earring: 5 }, staff, 0)).toEqual({});
    expect(allowedEdit({ earring: 4 }, staff, 0)).toEqual({ earring: 4 });
    expect(allowedEdit({ earring: 3 }, { woman: true, player: false }, 0)).toEqual({ earring: 3 });
    expect(allowedEdit({ earring: 3 }, player, 0)).toEqual({ earring: 3 });
  });

  it('reads the outfit out of a saved look', () => {
    expect(outfitOf({ garment: 'suit', tie: 2, pin: true, cut: 'crew' })).toEqual({
      garment: 'suit',
      tailoring: { tie: 2, pin: true },
    });
    expect(outfitOf({ cut: 'crew', beard: 1 })).toEqual({});
    expect(outfitOf({ garment: 'hoodie' })).toEqual({ garment: 'hoodie' });
  });
});
