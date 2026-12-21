# The gold jacket Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Portraits can draw a Hall of Famer, whether a player, a coach or a general manager, in a gold jacket. The
Portrait Studio shows it, and nothing in the game asks for it yet.

**Architecture:** A player in the Hall is a fifth player outfit, `'hall'` (after college, combine, draft day and pro),
drawn like draft day's suit but in gold, with a crest and his team's tie. A staff member in the Hall keeps his job's
role and face, and a new `hall` prop on `Portrait` dresses him in the same jacket. The studio gets the stage, a toggle
for staff and a review set.

**Tech Stack:** React SVG components (`src/ui/portraits/`), Vitest with `renderToStaticMarkup`, the esbuild studio page
(`scripts/portrait-studio.mjs`), and Playwright for the owner's screenshots.

**Spec:** `docs/superpowers/specs/2026-12-20-hall-of-fame-jacket-design.md`

## Global Constraints

- Nothing from the real Hall or the NFL: no crest, logo or wording. The crest is an original shield (no football).
  After the build the owner dropped the crest and the breast pocket from the gold jacket entirely (spec, "The mockup
  round"); the crest steps below are what was built first.
- No change to play, the save or any game screen. `outfitFor` never returns `'hall'` in this plan.
- Every portrait drawn today stays the same: `scripts/portrait-looks.test.ts` only gains new keys, and no old hash
  changes.
- Screen and studio words in American English. The stage's name is "Hall of Fame".
- No version bump. A player sees nothing new until the Hall switches the jacket on, and the Hall's changelog entry
  names it then. Record this in the spec's "Left to the builder" (Task 4).
- `npm run format` before each commit. Locally run `npm run typecheck` and the touched test files only, never
  `npm run check`.
- Commits end with the session's two attribution lines.

## Review Focus

1. A staff member's saved top, tie, necklace, pin or pocket square must not show through the jacket: the Hall wins
   (Task 2, "a saved top or a GM's own trim never shows through").
2. Nothing hangs around the neck in the jacket: no headset, whistle, lanyard, badge or stethoscope (Task 2).
3. The same man keeps his face from uniform to jacket, scar included (Task 1, "keeps the scar he wore in uniform").
4. A heavy lineman's jacket is broader than a lean player's (Task 1, "cuts a heavier man's jacket broader").
5. Gold on gold: many teams' second color is gold, and the circle's stripe sits behind the shoulders. No test can judge
   this, so the review set puts a gold-striped team in front of the owner (Task 3 picks clubs by `pick`, and Task 4's
   screenshots must include at least one of PIT, GB, MIN, LAC, NO or SF).

---

### Task 1: A player in the gold jacket

**Files:**
- Create: `src/ui/portraits/hall.tsx`
- Modify: `src/ui/portraits/look.ts`, `src/ui/portraits/kits.tsx` (`Suit`), `src/ui/portraits/face.tsx`
  (`keepsScar`), `src/ui/portraits/Portrait.tsx`, `scripts/portrait-looks.ts` (`names` only)
- Test: `src/ui/portraits/hall.test.tsx`

**Interfaces:**
- Produces, in `hall.tsx`:
  - `HALL = { gold: '#C4983A', shadow: '#7B5414', glow: '#F6DE93', blouse: '#FCFAF3' }`;
  - `HallCrest({ x, y }: { x: number; y: number })`, a `<g data-trim="crest">`: a navy (`#1C2A44`) shield about 12
    wide and 14 tall, centred on (x, y), with a light gold (`#E9CB78`) rim and no football (the owner);
  - `clothTone(jacket: string, hall: boolean, cut: 'suit' | 'blazer')`, returning `{ lapel, fold, under, hi, line,
    seam }` colors. Off the Hall these are today's values exactly, so no saved drawing moves: lapel `tint 0.14`,
    fold `shade 0.65` (blazer 0.6), under `shade 0.31` (blazer 0.3), highlight `tint 0.36`, line `tint 0.48` (blazer
    0.45), seam `shade 0.35`. In the Hall they `mix` toward `HALL.shadow` (fold 0.22, under 0.15, seam 0.2) and
    `HALL.glow` (lapel 0.08, highlight 0.25, line 0.35).
- Produces: `Outfit` gains `'hall'`, so `Role` does too. `paletteFor(p, 'hall', club)` returns `club`.
- Produces: `Suit` gains `hall?: boolean`. It shades with `clothTone(jacket, hall)` and draws
  `<HallCrest x={142} y={170} />` after the pocket welt.
- Produces: the portrait `<svg>` carries `data-hall=""` when the person is in the Hall, and nothing otherwise.

- [ ] **Step 1: Write the failing tests** in `hall.test.tsx`. Use one helper:
  `draw(props) = renderToStaticMarkup(<Portrait identity="P42" role="hall" age={44} weight={240} size={200} colors={{ primary: '#0B2265', secondary: '#A71930' }} {...props} />)`.
  - `dresses a Hall of Famer in the gold jacket, the crest and his team's tie`. The markup has `data-hall=""` and
    `data-outfit="hall"`. It matches `new RegExp('data-part="coat"[^>]*fill="' + HALL.gold + '"')`. It contains
    `data-trim="crest"`, `data-tie="club"` and `fill="#0B2265"`, and the crest has no `<ellipse`. It has no `data-trim="pocket"`, no
    `data-trim="pin"` and no `data-layer="collar"` (the jersey's). `draw({ role: 'pro' })` has no `data-hall`.
  - `shades the gold with warm browns, never toward black`. No fill in the jacket is a `shade()` of `HALL.gold`, and
    `clothTone('#19283D', false, 'suit')` equals today's values for the navy suit.
  - `cuts a heavier man's jacket broader`. Read the `scale(N 1)` in the `data-layer="outline"` group's transform:
    N at weight 320 is greater than N at weight 200.
  - `keeps the scar he wore in uniform`. `keepsScar('P' + n, 'hall')` is true for n from 1 to 60.
  - `dresses a Hall of Famer in his team's colors`. `paletteFor({} as Player, 'hall', colors)` is `colors`.

- [ ] **Step 2: Run** `npx vitest run src/ui/portraits/hall.test.tsx`. Expected: FAIL (`hall.tsx` does not exist).

- [ ] **Step 3: Implement.**
  - `look.ts`: `Outfit = 'college' | 'combine' | 'draft' | 'pro' | 'hall'`. `paletteFor` returns `club` for `'pro'`
    and `'hall'`.
  - `face.tsx`: `keepsScar` is also true for `'hall'`.
  - `kits.tsx`: add the `hall` prop to `Suit` and shade through `clothTone`.
  - `Portrait.tsx`: `const inHall = role === 'hall'` (Task 2 widens it). The collar fits `staff || role === 'draft'
    || role === 'hall'`. Next to the draft-day branch, draw
    `<Suit colors={colors} jacket={HALL.gold} open={collar.open} gm={false} tie={1} pin={false} pocket={0} hall />`.
    Add `data-hall={inHall ? '' : undefined}` to the `<svg>`.
  - `scripts/portrait-looks.ts`: `names.hall = 'Hall of Fame'`, which the `Record<Role, string>` type needs.

- [ ] **Step 4: Run** the new test, `npx vitest run src/ui/portraits/portrait.test.tsx scripts/portrait-looks.test.ts`
  and `npm run typecheck`. Expected: all pass, and the saved drawings are unchanged.

- [ ] **Step 5: Commit** `The gold jacket on a Hall of Famer`.

### Task 2: Coaches and general managers in the jacket

**Files:**
- Modify: `src/ui/portraits/Portrait.tsx`, `src/ui/portraits/office.tsx` (`Blazer`)
- Test: `src/ui/portraits/hall.test.tsx`

**Interfaces:**
- Consumes: `HALL`, `HallCrest`, `clothTone` and the `Suit` `hall` prop from Task 1.
- Produces: `PortraitProps.hall?: boolean`, documented as "A coach, strength coach, scout, medic or GM in the Hall of
  Fame: the gold jacket over his own face. A player in the Hall is `role: 'hall'`." On a player role, the prop does
  nothing.
- Produces: `Blazer` gains `hall?: boolean`: the jacket is `HALL.gold`, the blouse `HALL.blouse`, it shades through
  `clothTone` and it draws `<HallCrest x={142} y={167} />` after the pocket welt.

- [ ] **Step 1: Write the failing tests.**
  - `puts a coach in the jacket without his headset`. `draw({ role: 'coach', identity: 'coaches:7', hall: true,
    headset: true })` has `data-hall=""`, `data-garment="suit"`, the gold coat and the crest, and no
    `data-layer="headset"`.
  - `hangs nothing around the neck in the jacket`. For `strength`, `scout` and `medic` with `hall: true`, there is no
    `data-trim="whistle"`, `"lanyard"`, `"badge"` or `"stethoscope"`.
  - `a saved top or a GM's own trim never shows through`. A coach with `garment: 'hoodie', hall: true` has
    `data-garment="suit"` and no `data-part="hoodie"`. A man who is a GM with
    `tailoring: { tie: 3, pin: true, pocket: 2 }, hall: true` has `data-tie="club"`, no pin and no pocket.
  - `dresses a woman general manager in the gold blazer`. `draw({ role: 'gm', woman: true, identity: 'staff:3',
    hall: true, tailoring: { necklace: 2, pin: true, pocket: 2 } })` has `data-garment="pantsuit"`, the gold coat and
    the crest, the white blouse (`fill="#FCFAF3"`), and no `data-trim="necklace"`, `"pin"` or `"pocket"`.

- [ ] **Step 2: Run** `npx vitest run src/ui/portraits/hall.test.tsx`. Expected: the four new tests FAIL.

- [ ] **Step 3: Implement** in `Portrait.tsx`:
  - `inHall = role === 'hall' || (staff && !!hall)`.
  - A staff member in the Hall wears `woman ? 'pantsuit' : 'suit'`, in place of `staffGarment(...)`.
  - When `inHall`: no headset, no `neckGear`, no `Necklace`.
  - Before the other staff branches, draw a woman's jacket as
    `<Blazer colors garment="pantsuit" cloth={0} open={collar.open} pin={false} pocket={0} hall />`
    and a man's as Task 1's `Suit`.

- [ ] **Step 4: Run** the tests from Task 1, Step 4. Expected: all pass, and the saved drawings are unchanged.

- [ ] **Step 5: Commit** `Coaches and general managers in the gold jacket`.

### Task 3: The jacket in the Portrait Studio

**Files:**
- Modify: `scripts/portrait-looks.ts`, `scripts/portrait-studio.tsx`, `scripts/portrait-review.tsx`,
  `scripts/portrait-looks.test.ts`, `scripts/portrait-art.golden.json`
- Test: `src/ui/portraits/hall.test.tsx`

**Interfaces:**
- Consumes: the `'hall'` role (Task 1) and the `hall` prop (Task 2).
- Produces: in `portrait-looks.ts`:
  - `stages` is `['college', 'combine', 'draft', 'pro', 'hall']`.
  - A new `schoolDays: Role[] = ['college', 'combine', 'draft']`, the stages dressed in school colors.
  - `Look.hall?: boolean`, which `art()` passes on as `hall`.
  - `art()` gives `'hall'` the club's colors, as it does `'pro'`.
- Produces: in `portrait-review.tsx`, `HALL = 7`, with `modes[HALL] === 'Hall of Fame'`. `REVIEW_MODE` stays
  `EXPRESSIONS`.

- [ ] **Step 1: Write the failing tests.**
  - `dresses the studio's fifth stage in the club's colors`. `stages.at(-1)` is `'hall'`. `art(samples[0], 'hall',
    200).colors` equals BUF's `{ primary: '#00338d', secondary: '#c60c30' }`. `art({ ...samples[2], hall: true },
    'coach', 200).hall` is `true`.
  - `fills the Hall of Fame review set with players, coaches and women GMs in the jacket`. Take 200 ids, every fifth
    a `W`. In `reviewLook(id, HALL)`:
    - every woman is `role: 'gm', hall: true`;
    - every man is `'hall'` or a `'coach'`/`'gm'` with `hall: true`;
    - between 60% and 85% of the men are `'hall'`, and at least one is a coach;
    - every `'hall'` player is 36 or older.

- [ ] **Step 2: Run** `npx vitest run src/ui/portraits/hall.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - `portrait-looks.ts`: as in Interfaces.
  - `portrait-studio.tsx`:
    - `rolesMenu` offers every stage but `'pro'`.
    - The school picker shows for `schoolDays` only, so `'hall'` gets the team picker.
    - Staff roles get `choose('Hall of Fame', ['Off', 'On'], Number(!!a.hall), (i) => edit({ hall: !!i }))` beside
      the headset control.
  - `portrait-review.tsx`, in `reviewLook` for `HALL`:
    - A woman is a GM.
    - A man is staff when `pick(id, 'kind', 4) === 0`, as `(['coach', 'coach', 'gm'] as const)[pick(id, 'job', 3)]`;
      otherwise he is `'hall'`.
    - Staff are `hall: true`, a `'hall'` player's age is `36 + pick(id, 'age', 20)`, and there is no headset.
    - `womanSlot(HALL, i)` is `i % 5 === 4`.

- [ ] **Step 4: Pin the jacket in the saved drawings.**
  - At the end of `drawings()` in `portrait-looks.test.ts`, append these five looks:
    - `{ ...samples[0], role: 'hall' }`
    - `{ ...samples[1], role: 'hall' }`
    - `{ ...samples[2], hall: true }`
    - `{ ...samples[3], role: 'gm', hall: true }`
    - `{ ...samples[5], hall: true }`
  - Copy the golden file to the scratchpad, delete it, and run `npx vitest run scripts/portrait-looks.test.ts` twice.
    Run `npx prettier --write scripts/portrait-art.golden.json`.
  - Check with a short node script that every old key keeps its hash and that exactly five keys are new.

- [ ] **Step 5: Run** `npx vitest run src/ui/portraits scripts/portrait-looks.test.ts`, `npm run typecheck` and
  `node scripts/portrait-studio.mjs .check/portrait-studio.html`. Expected: all pass, and the studio page builds.

- [ ] **Step 6: Commit** `The gold jacket in the Portrait Studio`.

### Task 4: Docs, and the owner's first look

**Files:**
- Modify: `docs/PORTRAIT-STUDIO.md`, `docs/superpowers/specs/2026-12-20-hall-of-fame-jacket-design.md`

- [ ] **Step 1:** Add `## The gold jacket` to `docs/PORTRAIT-STUDIO.md` after the Shuffle section. In two or three
  sentences: the Hall stage and the staff toggle, the review set, and that the game shows it once the Hall knows who
  is enshrined. In the spec's "Left to the builder", replace the version line with Global Constraints' no-bump reason.

- [ ] **Step 2:** Screenshot the studio page in Chromium at `deviceScaleFactor: 2`:
  - one sample's five-stage row (`#roles`);
  - the Hall of Fame review set, with at least one gold-striped club among them (Review Focus 5);
  - one face at row size beside a few others, since the anti-goal is telling two Hall of Famers apart small.

  Save the shots to `.check/` and send them to the owner with `SendUserFile`.

- [ ] **Step 3:** `npm run format`, then commit `Docs: the gold jacket` and push `claude/hall-jacket` with
  `git push -u origin claude/hall-jacket`.
