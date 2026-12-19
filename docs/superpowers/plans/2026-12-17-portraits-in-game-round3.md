# Portraits in game, round 3: every staff and GM card's editor

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The pencil on every coach, strength coach, scout, director, medic and general manager card edits that person's
face and outfit, with the options the generator gives that kind of person, saving only what changed.

**Architecture:** A `StaffEdit` (a `FaceEdit` plus the outfit) saved as `look` on `Coach`, `Staff`, `Medic` and
`GeneralManager`, written by one engine function. `staffFace` and `gmFace` draw it through the same rules as round 2
(`drawnEdit`). The round 2 editor's tabs are shared; staff get an Outfit tab where players get Sleeves.

**Tech Stack:** TypeScript, React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-portraits-in-game-design.md` (§4 "Staff and general managers", §5, §7 step 3).

## Global Constraints

- Branch `claude/wizardly-brahmagupta-do97hx`; no PR, no merge. Commits end with the session's two trailer lines.
- UI checks only: `npm run typecheck`, the touched tests, `npm run format`, `npm run copy`. No sims, no `npm run check`.
- American spelling on screen (Color, Gray, Graying, Mustache). Never offer Grin. Players never wear glasses.
- A woman: the women's cuts, no facial hair. Coaches have no `woman` field: every coach is a man.
- Not offered: the headset, a lanyard, a stethoscope, a whistle (the season and the job decide them).
- `SAVE_VERSION` 108 → 109, with a no-op step in `migrate.ts`. `League` stays plain JSON.
- Names stay editable only for players and your own GM.
- `package.json` 0.5.7 → 0.5.8 and a changelog line (`docs/VERSIONING.md`: a PATCH bump, not an MVP item).

## Review Focus

1. A coach who played: the coach card's edit lays over his player face and leaves the player card as it was; the
   expression chosen on the player card still shows on the coach (round 2's deferred minor). Test in Task 2.
2. A director appointed GM keeps the face you gave him. Test in Task 1.
3. A saved top his job no longer has (a scout made director or GM, a coach moved to strength) draws his own top, and the
   editor opens on what is drawn. Tests in Tasks 2 and 3.
4. A woman GM is never offered a tie or facial hair; a man on the staff never draws hoops, even from a hand-edited save.
   Tests in Tasks 2 and 3.
5. A retired coach (`league.retiredCoaches`) can be edited and saved. Test in Task 1.

---

### Task 1: The save field

**Files:**
- Modify: `src/engine/types.ts`, `src/engine/generate.ts` (`SAVE_VERSION`), `src/engine/migrate.ts`, `src/engine/gm.ts`
- Create: `src/engine/personLook.ts`, `src/engine/personLook.test.ts`
- Test: `src/engine/migrate.test.ts`

**Interfaces:**
- Produces: `interface StaffEdit extends FaceEdit { garment?: string; cloth?: number; tie?: number; necklace?: number;
  pin?: boolean; pocket?: number }` in `types.ts`; `look?: StaffEdit` on `Coach`, `Staff`, `Medic`, `GeneralManager`.
- Produces: `type LookOwner = { kind: 'coach' | 'scout' | 'medic' | 'gm'; id: number }` and
  `editPersonLook(league: League, who: LookOwner, edit: StaffEdit | null): void` in `personLook.ts`.

- [ ] **Step 1: Write the failing tests** in `personLook.test.ts`:
  - `stores a copy of the edit`: `editPersonLook(l, {kind:'scout', id}, e)`; mutating `e` after leaves
    `l.staff[id].look` unchanged and equal to the first value.
  - `an empty or null edit removes the look`: after `{}` and after `null`, `'look' in record` is false.
  - `finds each kind`: a coach in `league.coaches`, a medic in `league.medics`, a GM in `league.gms`.
  - `edits a retired coach`: a coach moved into `league.retiredCoaches` (delete from `coaches`) gets the look.
  - `throws for no one`: an unknown id throws.
  - `a director appointed GM keeps his look`: give a director `look: { cut: 'crew', specs: 2 }`, run
    `appointDirectorAsGm`, expect `gm.look` to equal it.
  - In `migrate.test.ts`: a v108 save migrates to 109 unchanged but for the version.
- [ ] **Step 2: Run** `npx vitest run src/engine/personLook.test.ts src/engine/migrate.test.ts`. Expected: FAIL (no module,
  version 108).
- [ ] **Step 3: Implement** the types, `editPersonLook` (records: `coaches` then `retiredCoaches`, `staff`, `medics`,
  `gms`; a copy stored, removed when null or empty), `look` carried in `appointDirectorAsGm` from `scouting.look`,
  `SAVE_VERSION` 109 and the no-op migrate step.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** "Portraits in game: a staff member's and GM's saved look (save v109)".

### Task 2: Draw a saved staff look

**Files:**
- Modify: `src/ui/portraits/choices.ts`, `src/ui/portraits/inGame.ts`, `scripts/portrait-studio.tsx`
- Test: `src/ui/portraits/choices.test.ts`, `src/ui/portraits/inGame.test.tsx`, `scripts/portrait-looks.test.ts` (unchanged,
  must pass)

**Interfaces:**
- Consumes: `StaffEdit`, `look` from Task 1.
- Produces in `choices.ts`: `GARMENT_NAMES: Record<Garment, string>`, `CLOTH_NAMES: Partial<Record<Garment, readonly
  string[]>>`, `TIE_NAMES`, `NECKLACE_NAMES`, `POCKET_NAMES` (moved from the studio, `'Gray'` for the third suit cloth;
  the studio imports them); `outfitOf(edit: StaffEdit): { garment?: Garment; tailoring?: Partial<Tailoring> }`.
- Produces in `inGame.ts`: `staffOwn(league: League | null, person: Coach | Medic | Staff | GeneralManager): { identity:
  string; job: StaffJob; woman: boolean; own: Choices; ownMouth?: Mouth }`, the face a staff member has before his own
  look (a coach who played: his player face with the player card's look, glasses off); `staffFace` and `gmFace` apply
  `person.look` over it.

- [ ] **Step 1: Write the failing tests.**
  - `choices.test.ts`, `a man on the staff wears studs only`: `allowedEdit({ earring: 3 }, { woman: false, player: false },
    0)` is `{}`; `{ earring: 4 }` is kept; for `{ woman: true, player: false }` hoops (3) are kept.
  - `outfitOf` returns `{ garment: 'suit', tailoring: { tie: 2, pin: true } }` for `{ garment: 'suit', tie: 2, pin: true,
    cut: 'crew' }` and `{}` for a face-only edit.
  - `inGame.test.tsx`: a scout with `look: { cut: <a cut his tone rolls>, specs: 2, mouth: 4 }` gets `face.cut`,
    `face.glasses === 2` and `mouth === 'Smile'` from `staffFace`; a scout with `look: { garment: 'suit' }` (not in a
    scout's wardrobe) draws `data-garment` of his own top (render `Portrait` to a string); a GM with `look: { garment:
    'suit', cloth: 2, tie: 3 }` gets `garment: 'suit'` and `tailoring: { cloth: 2, tie: 3 }`; a woman GM's `look: { beard:
    2 }` draws no beard; a man on the staff with `look: { earring: 3 }` draws no hoops.
  - `a coach who played`: player look `{ beard: 1, mouth: 6 }`, coach look `{ cut: <offered cut> }`: `staffFace` shows the
    beard, the cut and `mouth === 'Easy'`; `playerFace` for the player shows no change of cut; with coach look `{ specs: 1
    }` glasses are 1, else 0.
- [ ] **Step 2: Run** `npx vitest run src/ui/portraits`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** In `allowedEdit`, a man not a player keeps `earring` only in `[0, 1, 2, 4]`. Move the outfit
  names; add `outfitOf`. `staffOwn` rolls `features(identity, age, 225, woman, true)` (a coach who played: as today in
  `staffFace`), clears a scar `keepsScar` drops; `staffFace`/`gmFace` add `face`, `mouth` (`mouthOf(look) ?? ownMouth`),
  `garment` and `tailoring` only when the person has a `look` (or played), so a row of faces rolls nothing more.
- [ ] **Step 4: Run** `npx vitest run src/ui/portraits scripts/portrait-looks.test.ts`, then `node scripts/portrait-studio.mjs`.
  Expected: PASS; the golden test unchanged; the studio builds.
- [ ] **Step 5: Commit** "Portraits in game: draw a staff member's and GM's saved look".

### Task 3: The staff editor

**Files:**
- Modify: `src/ui/faceEditor.tsx`
- Test: `src/ui/faceEditor.test.tsx`

**Interfaces:**
- Consumes: `staffOwn`, the outfit names and `outfitOf` from Task 2.
- Produces: `StaffFaceEditor({ league, person, draft, onDraft }: { league: League; person: Coach | Medic | Staff |
  GeneralManager; draft: StaffEdit; onDraft: (d: StaffEdit) => void })`, and `outfitChanges(job: StaffJob, identity:
  string, woman: boolean, picked: { garment: Garment; tailoring: Tailoring }): Partial<StaffEdit>` (only what differs
  from `staffGarment(job, identity, undefined, woman)` and `tailoring(identity, woman, garment)`). `FaceEditor` keeps its
  round 2 props; the four face tabs become one internal component both editors use, with a fifth tab passed in (Sleeves
  for a player, Outfit for staff).

- [ ] **Step 1: Write the failing tests** (`describe('staff')`, rendered to a string as the player tests are):
  - `a scout is offered glasses, not a player's extras`: contains `Glasses` and `Frame color`; no `Eye black`, `Piercing`,
    `Sleeves`; Face detail's words are `None, Freckles, Brow scar, Mole`.
  - `a man on the staff wears studs`: the Earrings options are `None, Left stud, Right stud, Both studs`.
  - `a woman's hair`: a woman scout's Hair style holds only `cutsOffered(tone, true)` names, and no `Facial hair` row.
  - `a coach's outfit is his job's`: Outfit offers `Quarter zip`, `Hoodie`, `Club polo` and no `Suit and tie`; no `Cloth`.
  - `a GM's suit`: a man GM drafted `{ garment: 'suit' }` gets `Cloth` with `Gray`, and `Tie`; a woman GM gets no `Tie`.
  - `opens on what is drawn`: a scout whose draft holds `garment: 'suit'` opens on his own top's name, `selected`.
  - `no headset`: no `Headset` anywhere; `speaks American`: no `Colour`, `Grey`, `Moustache`.
  - `outfitChanges` returns `{}` for his own top and tailoring, `{ garment: 'opencollar' }` for a GM's other top, and
    `{ tie: t }` for another tie.
- [ ] **Step 2: Run** `npx vitest run src/ui/faceEditor.test.tsx`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `StaffFaceEditor` and `outfitChanges`. Extras for staff: Face detail `[0, 1, 4, 5]`, Glasses,
  Frame color (off with no glasses), Earrings (`[0, 1, 4, 2]` for a man; a woman's as a player's order, hoops hidden by
  the cut), Stud shape, Stud size, Metal. Expression as round 2 (`EXPRESSIONS`). The Outfit tab: Outfit (the job's
  wardrobe, each top once, `GARMENT_NAMES`); for a GM's jacketed outfit or dress, Cloth, Tie (a suit only, order
  `[1, 2, 3, 4]`), Necklace (a woman, `showsSkin`), Lapel pin, Pocket square, as `tailorFor` shows them.
- [ ] **Step 4: Run** `npx vitest run src/ui/faceEditor.test.tsx`, then `npm run typecheck`. Expected: PASS, clean.
- [ ] **Step 5: Commit** "Portraits in game: the staff and GM face editor".

### Task 4: The pencil on every staff and GM card

**Files:**
- Create: `src/ui/staffEditor.tsx` (the form), `src/ui/staffCards.test.tsx`
- Modify: `src/ui/staffAvatar.tsx`, `src/ui/gm.tsx`, `src/ui/screens/Coaches.tsx`, `src/ui/screens/Staff.tsx`,
  `src/ui/screens/Medical.tsx`, `src/ui/screens/GeneralManagers.tsx`

**Interfaces:**
- Consumes: `editPersonLook`, `LookOwner` (Task 1); `StaffFaceEditor` (Task 3).
- Produces: `StaffAvatar({ person, size, look? })` and `GmAvatar({ league, gm, size, look? })`, drawing `look` in place of
  the saved one while a card edits; `StaffLookForm({ league, who, person, draft, onDraft, onDone, name? })`: the editor,
  then Reset, Cancel, Save; Save writes `editPersonLook` (and, for your GM, `editGmName` when the name changed).

- [ ] **Step 1: Write the failing tests** in `staffCards.test.tsx` (render each card to a string, as `playerCard.test.tsx`
  does): `CoachCard`, `ScoutCard`, `MedicCard` and another team's `GmCard` each hold a button labelled
  `Edit face and outfit`; your `GmCard` holds `Edit name, face and outfit`; a retired coach's card holds the pencil.
- [ ] **Step 2: Run** `npx vitest run src/ui/staffCards.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Each card keeps a draft (`StaffEdit | null`, opened from `person.look ?? {}`), the pencil in
  `actions` (`edit-x`, `aria-pressed`, `title` as the label), the header avatar wearing the draft, and the form under the
  header. Your GM's form starts with the name fields `GmNameEditor` has today (it merges into the form and goes).
- [ ] **Step 4: Run** `npx vitest run src/ui`, then `npm run typecheck`, `npm run format`, `npm run copy` (read the new lines
  in `.check/copy.txt`). Expected: all pass; the copy reads plainly.
- [ ] **Step 5: Commit** "Portraits in game: the pencil on every staff and GM card".

### Task 5: Ship

**Files:**
- Modify: `docs/AVATARS.md` ("Your pick": staff and GMs; "Not yet" loses the staff editor), the changelog (0.5.8, "Edit a
  coach’s, scout’s, medic’s or GM’s face"), `package.json` (0.5.8), `.check/face-shots.mts` (not committed).

- [ ] **Step 1:** Update the docs, changelog and version.
- [ ] **Step 2: Run** `npx vitest run src/ui src/engine/personLook.test.ts src/engine/migrate.test.ts scripts/portrait-looks.test.ts`,
  `npm run typecheck`, `npm run format`. Expected: all pass.
- [ ] **Step 3:** Screenshots from the owner's save (phone and computer): a coach, a scout, a medic and your GM, each
  before an edit, with the editor open, and after Save. Expected: no page errors; the saved look stays after Save.
- [ ] **Step 4: Commit** "Portraits in game: ship round 3 (0.5.8)" and push.
