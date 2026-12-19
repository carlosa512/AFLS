# Face Editor Shuffle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to
> implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a `Shuffle ▾` menu in the card's face editor (players and staff) that rolls a new whole face or only the open
tab, and an Undo that steps back through every change in the edit.

**Architecture:** the rolling and picking are pure functions in a new `src/ui/portraits/shuffle.ts`, built on the
generator (`features`) and the editor's own rules (`drawnEdit`, `onlyChanges`). `FaceTabs` in `src/ui/faceEditor.tsx`
renders the menu and hands the result to `onLook`, like any dropdown. Undo is a small hook (`src/ui/undo.ts`) the two
edit forms wrap their `onDraft` with.

**Tech Stack:** React 19, TypeScript, Vitest (static markup only: no DOM in tests).

**Spec:** `docs/superpowers/specs/2026-12-19-face-editor-shuffle-design.md`

## Global Constraints

- UI only: nothing in `src/engine/`, no save shape change. Randomness is `Math.random` behind an injectable `random`.
- A shuffle never changes skin tone, expression, sleeves, outfit or tailoring.
- A shuffled look goes through `drawnEdit`: nothing the dropdowns couldn't set for that person.
- Words on screen: `Shuffle`, `Whole face`, `{Tab} tab only` (Shape, Face, Hair, Details), `Undo`.
- `docs/UI.md`: a bordered button does something; the menu is keyboard-reachable (Escape closes it).
- Version 0.5.12 with a `src/ui/changelog.ts` entry (title ≤ 40 characters, text ≤ 200).

## Review Focus

- A woman shuffled gets no beard or mustache stored (Task 1 test).
- A player out of pads never gets eye black or a nose strip from a shuffle (Task 1 test).
- A man on staff keeps to studs, may get glasses, never a piercing (Task 1 test).
- Skin tone and expression you set by hand survive both shuffles (Task 1 test).
- A section shuffle leaves every other tab exactly as shown, your own edits included (Task 1 test).

---

### Task 1: The roll and the pick (`shuffle.ts`)

**Files:**

- Create: `src/ui/portraits/shuffle.ts`
- Test: `src/ui/portraits/shuffle.test.ts`

**Interfaces:**

- Consumes: `features(id, age, weight, woman, staff, portraitVersion)` (`face.tsx`); `choicesOf`, `drawnEdit`,
  `onlyChanges`, `cutsOffered`, `LABELS`, `Choices`, `Wearer` (`choices.ts`).
- Produces:
  - `SHUFFLE_TABS: readonly (readonly (keyof Choices)[])[]`, indexed like the editor's tabs:
    0 Shape `shape breadth cheek chin jaw spacing brow browHeight`; 1 Face `iris eye tilt nose bridge lipShape lips
volume`; 2 Hair `cut hair grey beard stache`; 3 Details `detail tape specs frame earring piercing stud studSize
metal`. Never `tone` or `mouth`.
  - `interface Body { age: number; weight: number; woman: boolean; staff: boolean }`
  - `rollChoices(body: Body, tone: number, random?: () => number): Choices`: rolls fresh ids (`'X' + digits`) through
    `features(..., 2)` until one lands on `tone`, at most 400 tries; past that, the last roll with `tone` set and
    `cut` = `cutsOffered(tone, woman)[0]`.
  - `type ShufflePart = 'all' | number` (a tab's index)
  - `shuffledLook(shown: Choices, own: Choices, fresh: Choices, part: ShufflePart, who: Wearer, kit: boolean): FaceEdit`:
    `shown` with the part's keys taken from `fresh`; a detail of 2 or 3 becomes 0 when `!kit`; then
    `drawnEdit(onlyChanges(next, own), who, own)`.

- [ ] **Step 1: Write the failing tests** in `shuffle.test.ts`, using a seeded `random` (e.g. a tiny LCG) and `own` from
      `choicesOf(features('P1', 27, 240, false, false, 2))`:
  - `the tabs cover every choice but skin tone and expression, once`: the flattened `SHUFFLE_TABS` sorted equals
    `[...Object.keys(LABELS), 'cut']` minus `tone`, `mouth`, sorted.
  - `rolls land on the skin tone asked for, with a cut that tone offers`: for each tone `0…tones.length-1`,
    `rollChoices(body, t, rng).tone === t` and `cutsOffered(t, false)` contains its `cut`.
  - `a stuck random still returns`: `rollChoices(body, 3, () => 0)` returns `tone === 3`.
  - `whole face keeps skin tone and expression`: `shown = { ...own, tone: own.tone === 0 ? 1 : 0, mouth: 4 }`; the
    result's drawn choices (`{ ...own, ...look }`) have `tone === shown.tone`, `mouth === 4`.
  - `a section shuffle touches only its tab`: with `shown` holding edits on every tab, `shuffledLook(..., 2, ...)`
    drawn over `own` equals `shown` on every key outside `SHUFFLE_TABS[2]`.
  - `a woman gets no beard`: `who = { woman: true, player: false }` → the look has no `beard`/`stache` keys.
  - `out of pads, no eye black or nose strip`: `fresh.detail = 2`, `kit = false` → drawn `detail === 0`.
  - `a man on staff: studs, no piercing`: `who = { woman: false, player: false }`, `fresh.earring = 3`,
    `fresh.piercing = piercingIds[1]` → look has no `piercing`, and its drawn `earring` is in `[0, 1, 2, 4]`.

- [ ] **Step 2: Run them to see them fail**
      Run: `npx vitest run src/ui/portraits/shuffle.test.ts` · Expected: FAIL (module not found).

- [ ] **Step 3: Implement `shuffle.ts`** to the interfaces above. `random` defaults to `Math.random`.

- [ ] **Step 4: Run them to see them pass**
      Run: `npx vitest run src/ui/portraits/shuffle.test.ts` · Expected: PASS.

- [ ] **Step 5: Commit** `src/ui/portraits/shuffle.ts`, `src/ui/portraits/shuffle.test.ts`.

### Task 2: The Shuffle menu in the editor

**Files:**

- Modify: `src/ui/faceEditor.tsx` (`FaceTabs`, `FaceEditor`, `StaffFaceEditor`; new `ShuffleMenu`)
- Modify: `src/styles.css` (next to `.face-edit`, line ~5060)
- Test: `src/ui/faceEditor.test.tsx`

**Interfaces:**

- Consumes: Task 1's `SHUFFLE_TABS`, `rollChoices`, `shuffledLook`, `Body`.
- Produces: `FaceTabs` takes `body: { age: number; weight: number }`. `FaceEditor` passes the player's `age`,
  `weightLb`; `StaffFaceEditor` passes `person.age`, `o.played?.weightLb ?? 225`. `body.staff` is `!who.player`.

- [ ] **Step 1: Write the failing test** in `faceEditor.test.tsx`: `both editors offer Shuffle`: the static markup of a
      `FaceEditor` and of a `StaffFaceEditor` each contains `aria-haspopup="menu"` and `>Shuffle`, and no `role="menu"`
      (closed at first).
- [ ] **Step 2: Run it to see it fail** · `npx vitest run src/ui/faceEditor.test.tsx` · Expected: FAIL.
- [ ] **Step 3: Build `ShuffleMenu({ tab, onShuffle }: { tab: string; onShuffle: (part: 'all' | 'tab') => void })`**:
      a `btn btn-sm btn-ghost` button `Shuffle` with `<Icon name="chevron-down" />`, `aria-haspopup="menu"`,
      `aria-expanded`; open, a `role="menu"` list of two `role="menuitem"` buttons, `Whole face` and `{tab} tab only`. It
      stays open after a pick and closes on Escape or a pointer down outside it (a document listener while open).
      `FaceTabs` renders it beside the tab `seg` in a `.face-edit-bar` row, keyed by `tab` so a tab change closes it, and
      shuffles with `onLook(shuffledLook(shown, own, rollChoices({ ...body, woman: who.woman, staff: !who.player },
shown.tone), part === 'all' ? 'all' : tab, who, kit))`. CSS: `.face-edit-bar` a flex row with the menu at the right;
      `.shuffle-menu` relative; its `[role='menu']` an absolute panel under the button, right-aligned, above the grid.
- [ ] **Step 4: Run it to see it pass** · same command · Expected: PASS, and `npx vitest run src/ui/ui.test.ts` PASS.
- [ ] **Step 5: Commit** the three files.

### Task 3: Undo, the version and the record

**Files:**

- Create: `src/ui/undo.ts`
- Modify: `src/ui/screens/PlayerCard.tsx` (`IdentityEditor`), `src/ui/staffEditor.tsx` (`StaffLookForm`)
- Modify: `package.json` (0.5.12), `src/ui/changelog.ts`, `docs/PORTRAIT-STUDIO.md`

**Interfaces:**

- Produces: `useUndo<T>(draft: T, onDraft: (d: T) => void): { change: (d: T) => void; undo: () => void; canUndo:
boolean }`: `change` pushes the current draft and sets the new one; `undo` sets the last pushed and drops it. The
  history lives in the form, so it ends when the editor closes.

- [ ] **Step 1: Write `useUndo`** (state hook; no DOM in tests, so its behaviour is checked in the app in Task 4).
- [ ] **Step 2: Wire both forms:** the editor and Reset call `change` instead of `onDraft`; an `Undo` button
      (`btn btn-sm btn-ghost`, `disabled={!canUndo}`) leads the bottom row, pushed left with `marginRight: 'auto'`.
- [ ] **Step 3: Version and record:** `package.json` 0.5.12; changelog entry dated 2026-12-19, title `Shuffle a face`,
      text `The face editor has a Shuffle menu: roll a whole new face or just the tab you are on, keeping the skin tone and expression. Undo brings back one you passed.`;
      a short "Shuffle" paragraph under the branch's section of `docs/PORTRAIT-STUDIO.md`.
- [ ] **Step 4: Check** `npm run typecheck` and `npx vitest run src/ui/faceEditor.test.tsx src/ui/ui.test.ts
src/ui/changelog.test.ts` · Expected: PASS (the changelog test may live elsewhere: `grep -rl CHANGELOG src --include=*.test.*`).
- [ ] **Step 5: Commit.**

### Task 4: See it in the app

- [ ] **Step 1:** `npm run format`, then `npm run copy` and read the new lines in `.check/copy.txt`.
- [ ] **Step 2:** start `npm run dev`, open a player card and a coach card in Playwright, open the pencil, then: open
      the menu, pick Whole face three times (the portrait changes each time, skin tone holds), switch to Hair and pick
      `Hair tab only` (only hair changes), Undo twice (the earlier faces return), Escape closes the menu, Cancel leaves
      the saved face alone. Screenshot the open menu at `deviceScaleFactor: 2` for the owner.
- [ ] **Step 3:** commit any fixes and push `claude/magical-hopper-hjidvr`.
