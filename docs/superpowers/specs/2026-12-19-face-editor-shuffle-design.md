# Shuffle in the face editor

**Date:** 2026-12-19 · **Size:** small change · **Builds on:** `codex/portrait-quality-long-locs` (the long head, the
locs and nine new face options), carried on `claude/magical-hopper-hjidvr`.

## Why

The owner wants quick generations when editing a face: click through fresh faces until one looks right, instead of
setting twenty dropdowns one by one. Sometimes the whole face, sometimes only one part of it (keep the face, try new
hair).

## What the owner decided

- Two kinds of shuffle: the **whole face**, or **the section** (the tab that is open: Shape, Face, Hair or Details).
- One **Shuffle** button with a small menu holding both (approach B below).

**Changed after the build (the owner, 2026-12-19):** the menu became a selection. A dropdown beside the tabs picks
what to shuffle (Whole face, or "{Tab} tab only"), and a separate **Shuffle** button rolls it, so repeated shuffles are
one click each on the same choice. The dropdown keeps its pick across tabs.

```
[Shape] [Face] [Hair] [Details]          [Whole face ▾] [Shuffle]
```

## Approaches considered

- **A. Two buttons by the tabs** ("Shuffle hair", "Shuffle face"): one click each. Not picked.
- **B. One Shuffle button with a menu** (Whole face, this tab): fewer buttons, a menu to open. **Picked by the owner.**
- **C. A shuffle icon on each tab plus a whole-face button:** compact, easy to mis-hit. Not picked.

## The design

```
[Shape] [Face] [Hair] [Details]                      [Shuffle ▾]
                                                      Whole face
  …dropdowns…                                         Hair tab only
Undo                                     Reset   Cancel   Save
```

- **Where:** the in-game editor behind the card's pencil, for players and for staff (coaches, scouts, medics, GMs).
  The Portrait Studio dev tool keeps its own "New face" button.
- **The button:** `Shuffle ▾` at the right end of the tab bar opens a menu of two items: "Whole face" and
  "{Tab} tab only", named after the open tab. *(Builder's call: the menu stays open after a pick, so repeated
  shuffles are one click each; it closes on Escape, a click outside it, or a tab change.)*
- **How a face is rolled:** the way the game rolls a new person (same generator, newest version, his age and weight,
  man or woman, player or staff), rolling again until it lands on his current skin tone, so hair suits the tone and
  graying suits the age. The roll then goes through the editor's own rules (no glasses on players, studs only for men
  on staff, eye black only in pads), and only what differs from his own face is kept, like any dropdown change.
- **What a shuffle never changes:** skin tone, expression (it comes from his personality), sleeves, outfit and
  tailoring, name and number.
- **Section shuffle:** changes only the dropdowns on the open tab (Face: everything but skin tone and expression).
- **Undo:** steps back through every change made in this edit (shuffles, dropdowns, sleeves, outfit, Reset). Disabled
  with nothing to undo; the history ends when the editor closes.
- **Saving:** unchanged. The card's portrait shows each shuffle live; nothing is kept until Save; Cancel discards all.

## Non-goals

- No shuffle for gear, sleeves or outfit, and none in the Portrait Studio.
- No change to how the game rolls faces for new players.

## Anti-goals

- A shuffle that produces a face the editor could not set by hand (a cut his skin tone never rolls, glasses on a
  player). It goes through the same rules as the dropdowns.
- Randomness reaching `src/engine/`: the shuffle lives in `src/ui/` only and saves nothing but the usual `look`.

## Left to the builder

- The menu's markup and styles (no menu component exists yet; follow `docs/UI.md` and the editor's `seg seg-sm` look).
- Where the history hook lives, and a seedable random source so tests are reproducible.
- The version bump (`docs/VERSIONING.md`) and a line in `docs/PORTRAIT-STUDIO.md`.
