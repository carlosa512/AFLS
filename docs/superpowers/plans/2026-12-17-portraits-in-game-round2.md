# Portraits in Game, Round 2: the Player Editor — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The pencil on a player's card becomes the portrait studio's editor cut down to one player (tabs Shape, Face, Hair,
Details, then the sleeve rows), saving only what you changed (`Player.look`); the old gear form and its words are gone.

**Architecture:** The studio's choice lists and its two conversions (a face to its choices, choices back to a face) move
from `scripts/portrait-looks.ts` into `src/ui/portraits/choices.ts`, which the studio and the game both import. A save holds
a `FaceEdit` (only the choices that differ from his own); `playerFace` and `staffFace` lay it over the generated face,
skipping what the person can't have. The card's editor keeps a draft (`LookDraft`) that the card's portrait wears live.

**Tech Stack:** TypeScript, React 19, Vitest (`renderToStaticMarkup`), the existing `Portrait` renderer.

**Spec:** `docs/superpowers/specs/2026-12-17-portraits-in-game-design.md` (sections 4 to 6). The owner's latest word
(2026-12-17, after round 1): "import the editor we have into the pencil editor, and
remove all the previous stuff as that was for our old system." So the editor offers the studio's options that make sense for the person, with its layout and labels; gear is only what
the portrait draws. Staff (coaches, scouts, medics, your GM) get the same editor in round 3.

## Global Constraints

- The studio's labels, verbatim, except American spelling on every word a reader sees: "Hair color", "Frame color",
  "Color", "Center part" (the studio's "colour" and "Centre part" change in the shared lists, so the studio shows them too).
- Tabs as the studio's: **Shape**, **Face**, **Hair**, **Details**; the sleeve rows sit under the tabs, as the studio's
  gear block does. On a phone everything stacks in one column.
- Sleeve rows as the studio's: **Sleeves** (Bare arms, Undershirt, Compression), **Arm** (Both, Right, Left: his own arms,
  `Gear` already counts them so), **Color** (White, Black, Club, Accent). No length row: the four lengths the portrait
  draws look the same in the circle. A new sleeve is `full`; changing the arm or color of a sleeve keeps its length.
- Expression offers **Auto** (stores nothing; the face follows the scouts' read), Calm, Focused, Wry, Smile, Easy. Never
  **Grin** (the owner: no grin). Only options that make sense for the person: nothing the game decides (personality,
  uniform, captain's patch, build), no glasses on a player.
- A player is never offered glasses, a frame or a woman's cut. The owner's cut rules hold (`cutsFor`): a cut a skin tone
  never rolls is not offered for that tone.
- Only changes are stored: an edit equal to his own value is not saved, and an empty edit removes `look`.
- Removed from the screen: the "Gear" legend, the old "Sleeve" / "Arm" / "Colour" rows, "Your pick.", "His own, as the
  game picked it.", "Back to his own" and "Edit name, number and gear". The buttons are **Reset**, **Cancel**, **Save**;
  the pencil reads "Edit name, number and face".
- `League` stays plain JSON: `SAVE_VERSION` 107 → 108 with a `migrate.ts` step; `RETIRED_KEEP` gains `'look'`.
- Checks are UI-only: `npm run typecheck`, the touched tests, `npm run format`, `npm run copy`. No sims, no `npm run check`.
- `package.json` 0.5.6 → 0.5.7 and a changelog line (`docs/VERSIONING.md`; not an MVP item).
- Commits end with the session's two trailer lines; no model names anywhere.

## Review Focus

1. A generated value the studio's list has no label for (irises 6 and 7, a detail roll past 5, the "Closer" spacing):
   every dropdown must open on his real value. Pinned in Task 1 (`choicesOf` over 3,000 identities stays in range).
2. Choosing a skin tone that rules out his current cut: his own cut comes back if it fits, else the first that fits.
   Pinned in Task 4.
3. A retired player (slimmed to `RETIRED_KEEP`), a prospect and a free agent open the editor and draw their edits.
   Pinned in Task 3 (retired) and Task 4 (render).
4. A roster mod's picture (`player.portrait`): the tabs and sleeve rows are hidden, name and number still edit.
   Pinned in Task 4.
5. A coach who played wears his player edits, minus what staff can't wear (eye black, nose strip, piercing).
   Pinned in Task 3.

---

### Task 1: One set of choices for the studio and the game

**Files:**
- Create: `src/ui/portraits/choices.ts`
- Create: `src/ui/portraits/choices.test.ts`
- Create: `scripts/portrait-looks.test.ts`, `scripts/portrait-art.golden.json`
- Modify: `scripts/portrait-looks.ts` (`roll`, `art`, and the lists it owns), `scripts/portrait-studio.tsx` (its local
  lists), `src/ui/portraits/face.tsx` (export `LATER`), `src/engine/types.ts` (the `FaceEdit` type only)

**Interfaces:**
- Produces, in `src/engine/types.ts` (the engine can't import the UI's `Cut`, so `cut` is a string):
  ```ts
  /** A face's edited parts as the portrait studio names its choices (`src/ui/portraits/choices.ts`): only changes. */
  export interface FaceEdit {
    shape?: number; breadth?: number; cheek?: number; chin?: number; jaw?: number; spacing?: number;
    brow?: number; browHeight?: number; tone?: number; iris?: number; eye?: number; tilt?: number;
    nose?: number; bridge?: number; lips?: number; volume?: number; mouth?: number;
    cut?: string; hair?: number; grey?: number; beard?: number; stache?: number;
    detail?: number; tape?: number; earring?: number; piercing?: number; stud?: number; studSize?: number; metal?: number;
    specs?: number; frame?: number;
  }
  ```
- Produces, in `src/ui/portraits/choices.ts`:
  - `type Choices = Required<Omit<FaceEdit, 'cut'>> & { cut: Cut }`. The meanings are the studio `Look`'s: `cheek`, `chin`
    0–2 (the face's value + 1); `jaw` the studio's three buckets; `spacing`, `iris`, `tone`, `hair` indexes into
    `eyeSpacing`, `irises`, `tones`, `hairColors`; `grey` 0 Auto, 1–3 `greyings`; `mouth` 0 Auto, else an index into
    `MOUTHS`; `piercing` an id from `piercingIds`.
  - `LABELS: { [K in Exclude<keyof Choices, 'cut'>]: readonly string[] }`, the studio's lists moved here (from
    `portrait-studio.tsx`'s `widths`, `lengths`, `beards`, `details` and its inline arrays, and `portrait-looks.ts`'s
    `shapes`), American spelling. `iris` gains two labels for the generator's irises 6 and 7: **Bright blue**,
    **Chestnut**. Append-only from now on (a comment says so).
  - `MOUTHS = ['Auto', 'Calm', 'Focused', 'Wry', 'Smile', 'Grin', 'Easy']` (the studio's `mouths`, moved; it is
    `LABELS.mouth`) and `SPACING_ORDER = [3, 0, 1, 2]`. `LABELS.piercing` is `PIERCINGS`, read through `piercingIds`.
  - `HAIR_NAMES: Record<Cut, string>` (the studio's `hairNames`, moved; "Center part").
  - `choicesOf(f: Face): Choices` — `roll`'s mapping (`tone` from `f.skin`, `iris` from `f.iris`, `cheek`/`chin` + 1,
    `jaw` `< 19 ? 0 : < 22 ? 1 : 2`, `spacing` from `eyeSpacing`, `hair` from `hairIndex`, `detail` 0 when the roll is
    past 5, `grey` 0, `mouth` 0, `specs` from `glasses`).
  - `faceOf(edit: FaceEdit, own: Face, id: string): Partial<Face>` — the face part of `art`, for the keys present only.
    Derived fields follow their inputs: `tone` sets `skin`/`shadow`/`light`; `hair` or `grey` sets `hairIndex` and
    `hair = greyed(hairColors[i], grey ? grey - 1 : greyStage(id, own.age))`; `jaw` is
    `(own.woman ? [16, 19, 21] : [18.2, 20, 22])[jaw] + leanJaw(own.fullness)`; `shape` or `breadth` sets
    `width = faceWidth(shape, breadth, own.fullness, own.woman)`; `piercing` goes through `piercingFor`; `specs` sets
    `glasses`; `cheek`/`chin` − 1. Nothing else is set, so an empty edit returns `{}`.
  - `mouthOf(edit: FaceEdit): Mouth | undefined` — `MOUTHS[edit.mouth]` lower-cased, `undefined` for 0 or absent.
  - `interface Wearer { woman: boolean; player: boolean }` and
    `allowedEdit(edit: FaceEdit, who: Wearer, ownTone: number): FaceEdit` — drops: an index outside its `LABELS` list
    (a retired entry; `piercing` outside `piercingIds`); a `cut` not in `cutsOffered(edit.tone ?? ownTone, who.woman)`; `beard`/`stache` on a woman;
    `detail` 2 or 3 and `tape` unless a player; `piercing` unless a player; `specs`/`frame` for a player.
  - `cutsOffered(tone: number, woman: boolean): readonly Cut[]` — a man: `cutsFor(tone)`; a woman: `cutsFor(tone, true)`
    plus `LATER`, less braids, locs, cornrows, twists, the short locs fade, the high puff and the short natural on the
    fair tones (0, 1, 6) (the owner's v24 and v38 rule, as `features` keeps it).
  - `onlyChanges(choices: Choices, own: Choices): FaceEdit` — the keys whose value differs.
- Consumes: `features`, `Face`, `cutsFor`, `tones`, `irises`, `hairColors`, `greyed`, `greyStage`, `faceWidth`, `leanJaw`,
  `piercingFor`, `eyeSpacing`, `brows`, `eyeShapes`, `TAPES`, `EARRINGS`, `PIERCINGS`, `STUDS`, `STUD_SIZES`, `METALS`,
  `greyings`, `frameStyles` (all in `src/ui/portraits/face.tsx` / `eyes.ts`).

- [ ] **Step 1: Pin the studio's drawing before touching it.** Write `scripts/portrait-looks.test.ts`
  ("the studio draws every saved look as it did"): for every look in `samples`, `references`, `reviewCases`, `fitCases`,
  `contourCases`, `collarCases`, `eyeCases`, `strongCases`, `revisitCases` and for `roll(samples[0], false, 'R' + n)`
  with n = 1…40, render `createElement(Portrait, art(look, look.role, 200))` with `renderToStaticMarkup` and compare a
  sha1 of the markup to `scripts/portrait-art.golden.json` (`{ [key]: sha1 }`, key `${i}:${look.id}:${look.role}`). When
  the file is missing the test writes it and fails with "golden written: run again".
- [ ] **Step 2: Run it twice on the current code.**
  Run: `npx vitest run scripts/portrait-looks.test.ts` (twice). Expected: first FAIL "golden written: run again", then PASS.
- [ ] **Step 3: Write `src/ui/portraits/choices.test.ts`:**
  - "opens every dropdown on his own value": for ids `'P' + n`, n = 1…3000, age 21–40 and weights 180–330 by n, every
    key of `choicesOf(features(...))` is a valid index of its `LABELS` list (`cut` is in `HAIR_NAMES`, `piercing` in
    `piercingIds`).
  - "an unchanged face stores nothing and draws nothing": `onlyChanges(choicesOf(f), choicesOf(f))` is `{}` and
    `faceOf({}, f, id)` is `{}`.
  - "each choice reaches the face": for a fixed own face, `faceOf({ beard: 1 }).beard === 1`, `faceOf({ tone: 5 }).skin
    === tones[5][0]`, `faceOf({ jaw: 2 }).jaw === 22 + leanJaw(f.fullness)`, `faceOf({ grey: 3 }).hair === greys[1]`,
    `faceOf({ iris: 6 }).iris === irises[6]`, `faceOf({ spacing: 3 }).spacing === eyeSpacing[3]`.
  - "keeps the owner's rules": `allowedEdit({ cut: 'locs' }, player, 0)` is `{}`; `allowedEdit({ cut: 'locs' }, player, 5)`
    keeps it; `allowedEdit({ specs: 2, detail: 2 }, { woman: false, player: true }, 0)` is `{ detail: 2 }` and with
    `{ woman: false, player: false }` it is `{ specs: 2 }`; `allowedEdit({ beard: 1 }, { woman: true, player: false }, 0)`
    is `{}`; `allowedEdit({ iris: 99 }, player, 0)` and `allowedEdit({ piercing: 2 }, player, 0)` are `{}`.
  - "never offers a woman with fair skin braids or locs": `cutsOffered(0, true)` has none of them; `cutsOffered(4, true)`
    has `braids` and `curtain`.
- [ ] **Step 4: Run them.** Run: `npx vitest run src/ui/portraits/choices.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 5: Write `choices.ts` and the `FaceEdit` type; export `LATER` from `face.tsx`.**
- [ ] **Step 6: Point the studio at it.** `roll` takes its face fields from `choicesOf(f)` (keeping its role filters on
  `detail` and `specs`); `art`'s `face` becomes
  `faceOf(edit, features(a.id, a.age, a.weight, a.woman, staffRole), a.id)` where `edit` is every choice of `a` with the
  studio's defaults for fields an old look lacks (`stache`, `tape`, `earring`, `stud`, `studSize`, `metal` → 0;
  `beard` 0 on a woman), and `mouth: mouthOf(a)`. `portrait-looks.ts` re-exports `shapes`, `mouths` and `hairNames` from
  the new module so the studio's imports hold; the studio's local `widths`, `lengths`, `beards`, `details` and inline label
  arrays read `LABELS`.
- [ ] **Step 7: Run both tests and build the studio.**
  Run: `npx vitest run src/ui/portraits/choices.test.ts scripts/portrait-looks.test.ts && node scripts/portrait-studio.mjs && npm run typecheck`.
  Expected: PASS, the golden unchanged (the studio draws every look as before), the studio builds, no type errors. A
  golden mismatch is a bug in Step 6, never a reason to rewrite the golden.
- [ ] **Step 8: Commit** "Portraits in game: one set of choices for the studio and the game".

### Task 2: The save field

**Files:**
- Modify: `src/engine/types.ts` (`Player.look`), `src/engine/generate.ts` (`SAVE_VERSION`), `src/engine/migrate.ts`,
  `src/engine/roster.ts` (`RETIRED_KEEP`, `editPlayerLook`)
- Test: `src/engine/migrate.test.ts`, `src/engine/roster.test.ts` (or the file that already tests `editPlayerIdentity`)

**Interfaces:**
- Consumes: `FaceEdit` (Task 1).
- Produces: `Player.look?: FaceEdit` (doc: "The parts of his face you changed (the card's pencil), as the studio names
  them; without it his face is the generator's. Never read by play."), and
  `editPlayerLook(league: League, playerId: number, look: FaceEdit | null): void` — stores a copy, or deletes `look` when
  `look` is null or has no keys. `editPlayerGear` stays as it is.

- [ ] **Step 1: Tests.** In `migrate.test.ts`, "save v108: a v107 save loads unchanged at 108" (a v107 league comes back
  at `SAVE_VERSION` 108 with every player's `look` undefined). Beside the identity tests: "stores a look, drops an empty
  one" (`editPlayerLook(l, id, { beard: 1 })` sets it, `{}` and `null` delete it) and "a retired player keeps his look"
  (`slimRetired` on a player with `look` keeps it).
- [ ] **Step 2: Run them.** Run: `npx vitest run src/engine/migrate.test.ts <the roster test file>`. Expected: FAIL.
- [ ] **Step 3: Implement** the field, `SAVE_VERSION = 108`, the step (`if (league.version < 108) league.version = 108;`
  with a one-line comment: nothing to convert, the field is new), `'look'` in `RETIRED_KEEP` after `'gear'`, and
  `editPlayerLook`.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Commit** "Portraits in game: a player keeps the parts of his face you changed".

### Task 3: The game draws the edits

**Files:**
- Modify: `src/ui/portraits/inGame.ts` (`playerFace`, `staffFace`)
- Test: `src/ui/portraits/inGame.test.tsx`

**Interfaces:**
- Consumes: `faceOf`, `mouthOf`, `allowedEdit`, `choicesOf` (Task 1); `Player.look` (Task 2).
- Produces: `playerFace` returns `face` and `mouth` only when the player has a `look` (no `portrait`):
  `face: faceOf(allowedEdit(look, { woman: false, player: true }, own tone), own, 'P' + id)`,
  `mouth: mouthOf(look)`, where `own = features('P' + id, age, weightLb, false, false)`. `staffFace` for a coach who played
  lays the same edit, with `{ woman: false, player: false }`, over the player face it already builds (its `glasses: 0`
  still wins).

- [ ] **Step 1: Tests** in `inGame.test.tsx`:
  - "draws a player's edits": a player with `look: { beard: 1, mouth: 4 }` gives `face.beard === 1` and `mouth === 'smile'`;
    rendered, the markup differs from the same player without the look.
  - "skips an edit the rules no longer allow": `look: { cut: 'locs' }` on a player whose own tone is 0 gives no `face.cut`.
  - "draws nothing extra for a player with no look": `playerFace(...).face` is undefined.
  - "a retired player keeps his edits": `slimRetired` then `playerFace` still has `face.beard === 1`.
  - "a coach who played wears his edits, not his eye black": a coach whose player has `look: { beard: 1, detail: 2 }`
    gives `face.beard === 1`, `face.detail` equal to the generated player face's, and `face.glasses === 0`.
- [ ] **Step 2: Run them.** Run: `npx vitest run src/ui/portraits/inGame.test.tsx`. Expected: FAIL on the four new cases.
- [ ] **Step 3: Implement** in `inGame.ts`; compute `own` only when there is a look, so a row of faces costs nothing more.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Commit** "Portraits in game: every screen draws the face you set".

### Task 4: The editor on the card

**Files:**
- Create: `src/ui/faceEditor.tsx`, `src/ui/faceEditor.test.tsx`
- Delete: `src/ui/gearEditor.test.tsx`
- Modify: `src/ui/screens/PlayerCard.tsx` (remove `GearEditor`, `GearSelect`, `GearDraft`, `COLOR_LABEL`, `SIDE_LABEL`,
  `SLEEVE_LABEL`; `IdentityEditor` takes the new draft), `src/styles.css` (`.gear-edit*` → `.face-edit*`)

**Interfaces:**
- Consumes: Tasks 1–3; `DRAWN_SLEEVES` (`portraits/kits.tsx`); `ownGear` (`playerGear.ts`); `editPlayerLook`,
  `editPlayerGear`, `editPlayerIdentity`.
- Produces, in `src/ui/faceEditor.tsx`:
  - `interface LookDraft { look: FaceEdit; gear?: Gear }` (`gear` absent: his own).
  - `draftFor(p: Player): LookDraft` — `{ look: p.look ?? {}, gear: p.gear }`; `RESET: LookDraft = { look: {} }`.
  - `interface SleeveRows { sleeves: 0 | 1 | 2; arm: 0 | 1 | 2; color: 0 | 1 | 2 | 3 }` and
    `sleeveRows(g: Gear): SleeveRows` (2 when `g.sleeve` has a drawn length, else 1 with an undershirt, else 0; arm over
    `['both', 'right', 'left']`, color over `['white', 'black', 'primary', 'secondary']`), and
    `withSleeves(g: Gear, rows: SleeveRows): Gear` (0 drops both; 1 sets `undershirt`, drops `sleeve`; 2 sets `sleeve`
    keeping a drawn length or `full`, drops `undershirt`; every other field of `g` kept).
  - `FaceEditor({ player, draft, onDraft }: { player: Player; draft: LookDraft; onDraft: (d: LookDraft) => void })` —
    the tab row (`seg seg-sm`, `role="group"`, `aria-label="Face editor"`, buttons with `aria-pressed`) and the four
    panels, the inactive ones `hidden`, then the sleeve rows. Each select is labeled as the studio labels it and opens on
    `{ ...choicesOf(own), ...allowedEdit(draft.look, player wearer, own tone) }`; a change stores
    `onlyChanges(next, choicesOf(own))`. Fields by tab:
    - **Shape:** Head shape, Head width, Cheeks, Chin length, Chin width, Eye spacing (in `SPACING_ORDER`), Brows, Brow height.
    - **Face:** Skin tone, Eyes, Eye shape, Eye tilt, Nose width, Nose bridge, Lip width, Lip fullness, Expression
      (Auto, Calm, Focused, Wry, Smile, Easy).
    - **Hair:** Hair style (`cutsOffered(tone, false)`), Hair color, Greying, Facial hair, Moustache (shown only with the
      Moustache facial hair).
    - **Details:** Face detail, Eye black (disabled unless the detail is Eye black), Earrings (the studio's order,
      hoops left out when `hoopsHidden(cut)`), Piercing, Stud shape, Stud size, Metal (disabled as the studio disables them).
    - Under the tabs: Sleeves, Arm (disabled unless Compression), Color (disabled for Bare arms), editing
      `draft.gear ?? ownGear(player)` through `withSleeves`.
    - A skin tone that rules out the current cut sets his own cut if `cutsOffered` has it, else its first.
    - With `player.portrait` set it renders nothing (the card keeps name and number).
    - His own face is `features('P' + id, age, weightLb, false, false)`, as `playerFace` builds it.
  - `pickTone(choices: Choices, tone: number, own: Choices): Choices` — the tone set, and the cut kept if
    `cutsOffered(tone, false)` has it, else his own cut if it has that, else its first.
- `IdentityEditor`: form `aria-label="Edit name, number and face"`, `<FaceEditor>` after the number, then **Reset**
  (`onDraft(RESET)`), **Cancel**, **Save**. Save runs `editPlayerIdentity`, `editPlayerLook(draft.look)` and
  `editPlayerGear(draft.gear ?? null)` in one `store.mutate`. The card's head draws
  `{ ...p, look: draft.look, gear: draft.gear }` while the editor is open; the pencil's label and title read
  "Edit name, number and face".

- [ ] **Step 1: Tests** in `src/ui/faceEditor.test.tsx` (a league from `createLeague({ seed: 'face-editor' })`):
  - "offers the studio's tabs and fields": the markup has Shape, Face, Hair, Details, and every field label above.
  - "keeps none of the old form": no "Gear", "Your pick.", "His own, as the game picked it.", "Back to his own",
    "Colour", "Helmet", "Wristband", "Grin", "Glasses", "Personality".
  - "offers the sleeves as the studio does": Bare arms, Undershirt, Compression; Both, Right, Left; White, Black, Club, Accent.
  - "opens on his own face": a player with no look has `<option value="<own shape>" selected` in Head shape; with
    `look: { shape: 4 }` it is 4.
  - "offers only cuts his skin tone rolls": for an own tone 0, no `Long locs` option; for tone 5, no `Crew cut`.
  - "hides the face for a roster mod's picture": `portrait: 'x.png'` renders no Shape tab and no Sleeves.
  - "draws for a retired player and a prospect": both render the Shape tab without throwing.
  - Draft logic (pure): `withSleeves(sleeveRows(g), g)` round-trips for a drawn sleeve and an undershirt;
    `withSleeves({ sleeve: { length: 'half', … } }, { sleeves: 2, arm: 2, color: 3 })` keeps `half`; a `shooter` sleeve
    reads `sleeves: 0`; a tone change from 5 to 0 with `cut: 'locs'` (via the exported `pickTone(choices, tone, own)`
    helper the editor uses) gives his own cut when it fits, else `cutsOffered(0, false)[0]`.
- [ ] **Step 2: Run them.** Run: `npx vitest run src/ui/faceEditor.test.tsx`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `faceEditor.tsx`, wire `PlayerCard.tsx`, delete the old editor and `gearEditor.test.tsx`,
  and rename the CSS (`.face-edit` the fieldset, `.face-edit-grid` a panel's selects in
  `repeat(auto-fit, minmax(min(100%, 140px), 1fr))`).
- [ ] **Step 4: Run the UI suite and typecheck.**
  Run: `npx vitest run src/ui && npm run typecheck`. Expected: PASS (the `ui.test.ts` screen contracts included).
- [ ] **Step 5: Commit** "Portraits in game: the pencil edits his face, as the studio does".

### Task 5: Ship round 2

**Files:**
- Modify: `docs/AVATARS.md` (section 7's "Your pick", section 9's "Not yet"), `src/ui/changelog.ts`, `package.json`

- [ ] **Step 1:** `docs/AVATARS.md`: "Your pick" describes the editor (the studio's tabs and sleeve rows, only changes
  saved in `Player.look`, the rules on draw, Reset); "Not yet" keeps only the GM editor, hats, club traditions and mod
  colors. Changelog first entry `0.5.7`, title "Edit a player's face", text "The pencil on a player's card edits his
  face, hair and details, as the portrait studio does." `package.json` 0.5.7.
- [ ] **Step 2: Checks.** Run: `npm run format && npm run typecheck && npx vitest run src/ui src/engine/migrate.test.ts scripts/portrait-looks.test.ts && npm run copy`.
  Expected: all pass; read the editor's lines in `.check/copy.txt` against `docs/UI.md` "Words on a screen".
- [ ] **Step 3: Screenshots** from the owner's save at 390×844 and 1280×800: the card with the editor on each tab, and
  the card's portrait after a beard, a cut and a sleeve change. No page errors. Send them to the owner.
- [ ] **Step 4: Commit and push** "Portraits in game, round 2: edit a player's face (0.5.7)".
