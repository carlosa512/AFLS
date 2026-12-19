// The face editor's Shuffle (spec docs/superpowers/specs/2026-12-19-face-editor-shuffle-design.md): a fresh face rolled
// the way the game rolls a new person, on the skin tone he has, then kept to what the editor's dropdowns could set for
// him. Screens only: the shuffle draws from `Math.random` (or the `random` a test passes) and saves nothing but a look.
import type { FaceEdit } from '../../engine/types';
import { choicesOf, cutsOffered, drawnEdit, onlyChanges, type Choices, type Wearer } from './choices';
import { features } from './face';

/** The choices each of the editor's tabs holds (Shape, Face, Hair, Details), in its order. Never skin tone or expression. */
export const SHUFFLE_TABS: readonly (readonly (keyof Choices)[])[] = [
  ['shape', 'breadth', 'cheek', 'chin', 'jaw', 'spacing', 'brow', 'browHeight'],
  ['iris', 'eye', 'tilt', 'nose', 'bridge', 'lipShape', 'lips', 'volume'],
  ['cut', 'hair', 'grey', 'beard', 'stache'],
  ['detail', 'tape', 'specs', 'frame', 'earring', 'piercing', 'stud', 'studSize', 'metal'],
];

/** Who the face is rolled for, as the generator reads him. */
export interface Body {
  age: number;
  weight: number;
  woman: boolean;
  staff: boolean;
}

/** The whole face, or one tab's index. */
export type ShufflePart = 'all' | number;

// Seven tones: a tone comes up within a few rolls. The cap only guards a stuck `random`.
const TRIES = 400;

/** A fresh face on the skin tone asked for, rolled until the generator lands on it, so hair and tone go together. */
export function rollChoices(body: Body, tone: number, random: () => number = Math.random): Choices {
  let last: Choices | undefined;
  for (let i = 0; i < TRIES; i++) {
    const id = 'X' + Math.floor(random() * 1e9);
    last = choicesOf(features(id, body.age, body.weight, body.woman, body.staff, 2));
    if (last.tone === tone) return last;
  }
  const offered = cutsOffered(tone, body.woman);
  return { ...last!, tone, cut: offered.includes(last!.cut) ? last!.cut : offered[0] };
}

/**
 * The look after a shuffle: what he shows now, with the part's choices taken from `fresh`, kept to the editor's rules
 * and to only what differs from his own face. `kit`: he is in pads, so eye black and a nose strip can be drawn.
 */
export function shuffledLook(
  shown: Choices,
  own: Choices,
  fresh: Choices,
  part: ShufflePart,
  who: Wearer,
  kit: boolean,
): FaceEdit {
  const keys = part === 'all' ? SHUFFLE_TABS.flat() : SHUFFLE_TABS[part];
  const next: Choices = { ...shown };
  for (const key of keys) (next as Record<string, unknown>)[key] = fresh[key];
  // Out of pads the editor offers no eye black or nose strip, so a shuffle doesn't either.
  if (!kit && keys.includes('detail') && (next.detail === 2 || next.detail === 3)) next.detail = 0;
  return drawnEdit(onlyChanges(next, own), who, own);
}
