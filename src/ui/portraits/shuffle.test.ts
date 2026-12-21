import { describe, expect, it } from 'vitest';
import type { FaceEdit } from '../../engine/types';
import { choicesOf, cutsOffered, LABELS, type Choices, type Wearer } from './choices';
import { features, piercingIds, tones } from './face';
import { rollChoices, SHUFFLE_TABS, shuffledLook, type Body } from './shuffle';

/** A seeded stand-in for Math.random, so every roll here is the same each run. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const PLAYER: Wearer = { woman: false, player: true };
const MAN_ON_STAFF: Wearer = { woman: false, player: false };
const WOMAN: Wearer = { woman: true, player: false };
const playerBody: Body = { age: 27, weight: 240, woman: false, staff: false };
const own = choicesOf(features('P1', 27, 240, false, false, 2));
const drawnOver = (base: Choices, look: FaceEdit) => ({ ...base, ...look }) as Choices;

describe('shuffling a face', () => {
  it('the tabs cover every choice but skin tone and expression, once', () => {
    const all = [...Object.keys(LABELS), 'cut'].filter((k) => k !== 'tone' && k !== 'mouth').sort();
    expect(SHUFFLE_TABS.flat().sort()).toEqual(all);
  });

  it('rolls land on the skin tone asked for, with a cut that tone offers', () => {
    const rng = seeded(7);
    for (let t = 0; t < tones.length; t++) {
      const c = rollChoices(playerBody, t, rng);
      expect(c.tone).toBe(t);
      expect(cutsOffered(t, false)).toContain(c.cut);
    }
  });

  it('a stuck random still returns, on the tone asked for', () => {
    const c = rollChoices(playerBody, 3, () => 0);
    expect(c.tone).toBe(3);
    expect(cutsOffered(3, false)).toContain(c.cut);
  });

  it('whole face keeps skin tone and expression', () => {
    const shown = { ...own, tone: own.tone === 0 ? 1 : 0, mouth: 4 };
    const fresh = rollChoices(playerBody, shown.tone, seeded(11));
    const look = shuffledLook(shown, own, { ...fresh, mouth: 2 }, 'all', PLAYER, true);
    const drawn = drawnOver(own, look);
    expect(drawn.tone).toBe(shown.tone);
    expect(drawn.mouth).toBe(4);
  });

  it('a section shuffle touches only its tab', () => {
    // An edit on every tab: a head shape, an eye shape, a beard and a mole.
    const shown = { ...own, shape: (own.shape + 1) % 5, eye: (own.eye + 1) % 3, beard: 2, detail: 5 };
    const fresh = rollChoices(playerBody, shown.tone, seeded(3));
    const drawn = drawnOver(own, shuffledLook(shown, own, fresh, 2, PLAYER, true));
    const hair = new Set<string>(SHUFFLE_TABS[2]);
    for (const key of Object.keys(shown) as (keyof Choices)[]) if (!hair.has(key)) expect(drawn[key]).toBe(shown[key]);
  });

  it('a woman gets no beard', () => {
    const hers = choicesOf(features('W1', 40, 225, true, true, 2));
    const fresh = { ...hers, beard: 2, stache: 1 };
    const look = shuffledLook(hers, hers, fresh, 'all', WOMAN, false);
    expect(look.beard).toBeUndefined();
    expect(look.stache).toBeUndefined();
  });

  it('out of pads, no eye black or nose strip', () => {
    for (const detail of [2, 3]) {
      const look = shuffledLook(own, own, { ...own, detail }, 3, PLAYER, false);
      expect(drawnOver(own, look).detail).toBe(0);
    }
  });

  it('a man on staff keeps to studs and wears no piercing', () => {
    const his = choicesOf(features('C1', 50, 225, false, true, 2));
    const fresh = { ...his, earring: 3, piercing: piercingIds[1] };
    const look = shuffledLook(his, his, fresh, 'all', MAN_ON_STAFF, false);
    expect(look.piercing).toBeUndefined();
    expect([0, 1, 2, 4]).toContain(drawnOver(his, look).earring);
  });
});
