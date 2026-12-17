# Sideline Wardrobe (Staff Wardrobe, Round 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Coaches, scouts and medics in the Sunday Ink portraits wear what the game dresses them in (`src/ui/staffLook.ts`): a hoodie, a tee and whistle, a lab coat and a blazer join the polo, quarter zip and scrubs, with a stethoscope, a credential lanyard or a whistle where the job calls for one.

**Architecture:** Each job's wardrobe in `staff.tsx` grows (a scout's now depends on the wearer, like a GM's), and what hangs around the neck is a rule of the job and the top (`staffGear`), not a roll. The lanyard and stethoscope already drawn inside `Polo` and `Scrubs` become components of their own so every top can wear them. A scout's blazer is the GM's open collar (men) or fitted suit (women) from round 1, drawn with the lanyard. New tops (hoodie, tee, lab coat) are drawn beside the ones they resemble.

**Tech Stack:** React SVG components rendered with `react-dom/server`, Vitest, esbuild studio build (`node scripts/portrait-studio.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-16-staff-wardrobe-design.md` (round 2)

## Global Constraints

- Staff only. Players, the combine, draft day and GMs look as they do in v36.
- Each person wears the same outfit every time: every pick goes through `portraitPick(identity, key, n)`; no `Math.random` in `src/ui/portraits/`.
- A saved look's choice wins only when the wearer's wardrobe has it; anything else falls back to his or her own pick.
- Match the game's wardrobe (`staffLook.ts`): the strength coach's tee wears a whistle and no headset; scouts carry a credential; medics in scrubs, a lab coat or a quarter zip wear a stethoscope.
- Staff details are tagged `data-trim` (`data-gear` is reserved for player gear; v36 ruling).
- Accessories stay sparse: one thing around the neck at most (no necklace with a lanyard).
- American spelling in studio text. Prettier before committing; typecheck and the touched tests only (no sims).
- Commits end with the session's attribution lines; push to `claude/wizardly-brahmagupta-do97hx`.

## Review Focus

1. A coach in a tee with the headset on (a saved look, or the review roll): no headset is drawn, the head isn't straightened for one, and the whistle shows. Test in Task 3.
2. Saved looks from v36 and before (a scout in `'jacket'`, a medic in `'polo'`, a coach in `'polo'`) keep their tops; a garment the wardrobe lacks (`'labcoat'` on a scout, `'opencollar'` on a woman scout) falls back to the wearer's own. Test in Task 1.
3. A woman scout in a blazer wears the fitted cut and keyline from v36 with a lanyard over it, and no necklace, pin or pocket square. Test in Task 2.
4. The cream keyline on a tee or hoodie shows no polo collar edge sticking out beside the neck. Test in Task 3.
5. Gear only on the right job: no stethoscope on a coach or scout, no whistle on a scout or medic, no lanyard on a coach. Test in Task 2.

---

### Task 1: The wardrobes and what each top wears around the neck

**Files:**
- Modify: `src/ui/portraits/staff.tsx` (`Garment`, `WARDROBE`, `wardrobeFor`, `staffGarment`, `garmentFit`; new `staffGear`), `scripts/portrait-studio.tsx` (the `garments` name map only, so it typechecks)
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Produces:
  - `Garment` adds `'hoodie' | 'tee' | 'labcoat'`.
  - Wardrobes (each slot equally likely): coach `['jacket','jacket','hoodie','polo','tee']`; scout man `['polo','polo','jacket','opencollar']`, woman `['polo','polo','jacket','pantsuit']`; medic `['scrubs','scrubs','labcoat','polo','jacket']`. GMs unchanged. `wardrobeFor(role, woman)` and `staffGarment(role, identity, worn?, woman?)` keep their signatures; `woman` now matters for scouts.
  - `garmentFit`: `hoodie → 'scout'`, `tee → 'scout'`, `labcoat → 'medic'`; the rest unchanged.
  - `type StaffGear = 'none' | 'lanyard' | 'stethoscope' | 'whistle'` and `staffGear(role: StaffJob, garment: Garment, headset: boolean): StaffGear`: scout → lanyard on every top; medic → stethoscope on scrubs, labcoat, jacket, lanyard on a polo; coach → whistle on a tee, and on a hoodie when the headset is off, else none; GM → none.
  - Studio names: `hoodie: 'Hoodie'`, `tee: 'Tee and whistle'`, `labcoat: 'Lab coat'`.

- [ ] **Step 1: Write the failing tests** (`describe('Sideline wardrobe')`)

```ts
const ids = Array.from({ length: 600 }, (_, i) => 'SL' + i);
const worn = (role: 'coach' | 'scout' | 'medic', woman = false) => ids.map((id) => staffGarment(role, id, undefined, woman));
const share = (list: string[], g: string) => list.filter((x) => x === g).length / list.length;
it('dresses coaches, scouts and medics from the game's wardrobe', () => {
  expect(new Set(worn('coach'))).toEqual(new Set(['jacket', 'hoodie', 'polo', 'tee']));
  expect(new Set(worn('scout'))).toEqual(new Set(['polo', 'jacket', 'opencollar']));
  expect(new Set(worn('scout', true))).toEqual(new Set(['polo', 'jacket', 'pantsuit']));
  expect(new Set(worn('medic', true))).toEqual(new Set(['scrubs', 'labcoat', 'polo', 'jacket']));
  for (const [role, g] of [['coach', 'tee'], ['scout', 'opencollar'], ['medic', 'labcoat']] as const) {
    expect(share(worn(role), g)).toBeGreaterThan(0.12);
    expect(share(worn(role), g)).toBeLessThan(0.33);
  }
});
it('keeps an older saved top and drops one the wardrobe lacks', () => {
  expect(staffGarment('scout', 'SL1', 'jacket')).toBe('jacket');
  expect(staffGarment('medic', 'SL1', 'polo', true)).toBe('polo');
  expect(staffGarment('coach', 'SL1', 'polo')).toBe('polo');
  expect(staffGarment('scout', 'SL1', 'labcoat')).toBe(staffGarment('scout', 'SL1'));
  expect(staffGarment('scout', 'SL1', 'opencollar', true)).toBe(staffGarment('scout', 'SL1', undefined, true));
});
it('hangs the right thing around the neck for the job', () => {
  expect(staffGear('scout', 'opencollar', false)).toBe('lanyard');
  expect(staffGear('medic', 'labcoat', false)).toBe('stethoscope');
  expect(staffGear('medic', 'polo', false)).toBe('lanyard');
  expect(staffGear('coach', 'tee', true)).toBe('whistle');
  expect(staffGear('coach', 'hoodie', false)).toBe('whistle');
  expect(staffGear('coach', 'hoodie', true)).toBe('none');
  expect(staffGear('coach', 'jacket', false)).toBe('none');
  expect(staffGear('gm', 'suit', false)).toBe('none');
});
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/ui/portraits -t "Sideline"`. Expected: FAIL (`staffGear` is not exported; the wardrobe sets differ).
- [ ] **Step 3: Implement** the Interfaces above in `staff.tsx`. Widening `Garment` breaks exhaustive consumers: give the studio name map its three names and keep `StaffTop`'s call narrowed in `Portrait.tsx` (new tops render nothing until Task 3).
- [ ] **Step 4: Verify.** `npx vitest run src/ui/portraits` → all pass; `npm run typecheck` → clean.
- [ ] **Step 5: Commit** `Sunday Ink v37: the sideline wardrobes and what each top wears around the neck`.

### Task 2: Lanyard, stethoscope and whistle on every top that wears them

**Files:**
- Modify: `src/ui/portraits/staff.tsx` (`Polo`, `Scrubs`; new `Lanyard`, `Stethoscope`), `src/ui/portraits/sideline.tsx` (new `Whistle`), `src/ui/portraits/Portrait.tsx` (gear routing)
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Consumes: `staffGear`, `garmentFit` (Task 1); `Suit`, `Blazer`, `tailorFor` (v36).
- Produces: `<Lanyard colors neck />` (`data-trim="lanyard"`), `<Stethoscope neck />` (`data-trim="stethoscope"`), `<Whistle colors neck />` (`data-trim="whistle"`), each drawn last in the body frame so it lies over the top. `Polo` and `Scrubs` stop drawing their own and look the same with the component in their place.

- [ ] **Step 1: Write the failing tests**

```ts
const staffSvg = (role: Role, garment: Garment, woman = false, headset = false) =>
  renderToStaticMarkup(
    <Portrait {...art({ ...references[0], id: woman ? 'W881201' : 'R881201', role, woman, cut: woman ? 'bob' : 'part', garment, headset }, role, 200)} />,
  );
it('puts the gear on the job that wears it and nowhere else', () => {
  for (const g of ['polo', 'jacket', 'opencollar'] as const) expect(staffSvg('scout', g)).toContain('data-trim="lanyard"');
  for (const g of ['scrubs', 'jacket'] as const) expect(staffSvg('medic', g)).toContain('data-trim="stethoscope"');
  for (const g of ['jacket', 'polo'] as const) {
    const coach = staffSvg('coach', g);
    for (const t of ['lanyard', 'stethoscope', 'whistle']) expect(coach).not.toContain(`data-trim="${t}"`);
  }
  expect(staffSvg('scout', 'jacket')).not.toContain('data-trim="stethoscope"');
  expect(staffSvg('medic', 'scrubs')).not.toContain('data-trim="whistle"');
});
it("dresses a woman scout's blazer in the fitted cut with only her credential", () => {
  const svg = renderToStaticMarkup(
    <Portrait {...art({ ...references[0], id: 'W881202', role: 'scout', woman: true, cut: 'lob', garment: 'pantsuit' }, 'scout', 200)} tailoring={{ necklace: 3, pin: true, pocket: 1 }} />,
  );
  expect(svg.split('data-layer="outline"')[1].split('</g>')[0]).toContain(softCoat);
  expect(svg).toContain('data-trim="lanyard"');
  for (const t of ['necklace', 'pin', 'pocket']) expect(svg).not.toContain(`data-trim="${t}"`);
});
```

- [ ] **Step 2: Run them and see them fail.** Expected: FAIL (no `data-trim` gear attributes yet; the scout's blazer draws a pin and necklace).
- [ ] **Step 3: Implement.** Move the polo's cord and badge into `Lanyard` and the scrubs' hose and chest piece into `Stethoscope`, keeping their paths (the polo and scrubs must look the same: compare a before/after sheet). Each takes the top's neck so it starts under the collar of a polo, quarter zip or open jacket. `Whistle` is a thin cord in the club's secondary color and a small metal whistle near the breastbone. In `Portrait`, draw the gear from `staffGear(role, garment, headset)` after the top; a non-GM in a GM garment gets `pin={false}`, `pocket={0}` and no necklace.
- [ ] **Step 4: Verify.** `npx vitest run src/ui/portraits` and `npm run typecheck`. Render a sheet of every staff top with its gear (men and women, light and heavy) and check the cord meets the collar on each.
- [ ] **Step 5: Commit** `Sunday Ink v37: a lanyard, a stethoscope or a whistle on the staff who wear one`.

### Task 3: Hoodie, tee and lab coat

**Files:**
- Modify: `src/ui/portraits/sideline.tsx` (new `Hoodie`, `Tee`), `src/ui/portraits/staff.tsx` (new `LabCoat`; `StaffOutline` gains `edge?: string | null`), `src/ui/portraits/Portrait.tsx` (routing, headset rule)
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Consumes: Task 1's garments and fits; Task 2's gear.
- Produces: `<Hoodie colors neck />` (team primary, the hood bunched round the back of the neck, drawstrings, a chest logo), `<Tee colors neck />` (crew neck in team primary or secondary by the person's own pick, `portraitPick(id, 'tee', 2)`), `<LabCoat neck />` (white coat open over the scrubs top). `StaffOutline`'s `edge`: `null` draws no collar edge; a string replaces the role's edge. Effective headset in `Portrait`: `headset && garment !== 'tee'`, used for both the headset and the head's angle.

- [ ] **Step 1: Write the failing tests**

```ts
it('draws a hoodie, a tee and a lab coat, the keyline following each', () => {
  for (const [role, g] of [['coach', 'hoodie'], ['coach', 'tee'], ['medic', 'labcoat']] as const) {
    const svg = staffSvg(role, g);
    expect(svg).toContain(`data-garment="${g}"`);
    expect(svg).toContain(`data-part="${g}"`);
  }
  for (const g of ['hoodie', 'tee'] as const) {
    const outline = staffSvg('coach', g).split('data-layer="outline"')[1].split('</g>')[0];
    expect(outline).not.toContain('L61.61 130.65');
  }
  expect(staffSvg('medic', 'labcoat')).toContain('data-trim="stethoscope"');
});
it('leaves the headset off a tee: the strength coach wears a whistle', () => {
  const svg = staffSvg('coach', 'tee', false, true);
  expect(svg).not.toContain('data-layer="headset"');
  expect(svg).toContain('data-trim="whistle"');
  expect(staffSvg('coach', 'hoodie', false, true)).toContain('data-layer="headset"');
});
```

- [ ] **Step 2: Run them and see them fail.** Expected: FAIL (the new tops draw nothing; the headset shows on a tee).
- [ ] **Step 3: Implement** the three tops, their outline edges and the headset rule. The hoodie and tee use the shirt's shoulders (`Shirt` in `staff.tsx`); the lab coat draws the scrubs top, then the coat's two fronts and lapels over it, leaving the scrubs' V and binding visible.
- [ ] **Step 4: Verify.** `npx vitest run src/ui/portraits`; `npm run typecheck`. A sheet of each new top across builds (light and heavy, short and tall) and hair (bob, ponytail, locs on women medics; crop, fade, curls on men); the magenta gap check (`gap2_entry.tsx`, `gaps.py`) on 16 people per new top, compared with the same people in v36: no new holes.
- [ ] **Step 5: Commit** `Sunday Ink v37: a hoodie, a tee and whistle, and a lab coat`.

### Task 4: The studio, a Sideline review set, and shipping

**Files:**
- Modify: `scripts/portrait-studio.tsx` (Outfit menu, headset toggle, notes, `VERSION`), `scripts/portrait-review.tsx` (mode, set), `docs/PORTRAIT-STUDIO.md`, `portrait-studio.html` (rebuilt)
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: review mode 5 `'Sideline'` (W ids are women scouts and medics, R ids men coaches, scouts and medics, every other face a woman); `REVIEW_SET = 'v37'`, the set opening in mode 5; `VERSION = 'v37'`.

- [ ] **Step 1: Write the failing test**

```ts
it('shows every sideline top and every piece of gear in the review set', () => {
  const looks = reviewIds.map((id) => reviewLook(id, 5));
  expect(looks.every((l) => ['coach', 'scout', 'medic'].includes(l.role))).toBe(true);
  expect(looks.filter((l) => l.woman)).toHaveLength(10);
  const tops = looks.map((l) => `${l.role}:${staffGarment(l.role as 'coach', l.id, l.garment, l.woman)}`);
  for (const t of ['coach:jacket', 'coach:hoodie', 'coach:polo', 'coach:tee', 'scout:polo', 'scout:jacket', 'scout:opencollar', 'scout:pantsuit', 'medic:scrubs', 'medic:labcoat', 'medic:polo', 'medic:jacket'])
    expect(tops).toContain(t);
  expect(looks.some((l) => l.role === 'coach' && l.headset)).toBe(true);
});
```

Rewrite the v36 test "opens with twenty fresh GMs…" for mode 5 the same way (20 unique, every other a woman, someone in glasses), and keep "shows every GM outfit in the front office review set" by pinning its v36 ids in the test (`OFFICE_IDS`), since `reviewIds` becomes the Sideline set.

- [ ] **Step 2: Run it and see it fail.** Expected: FAIL (no mode 5).
- [ ] **Step 3: Implement.**
  - Studio: the Outfit menu lists `wardrobeFor(role, woman)` without repeats for coaches, scouts and medics (replacing the fixed `sideline` and `medical` lists); the Headset toggle is disabled on a tee with the title "No headset with the tee"; the note under the menu names the gear (`Lanyard`, `Stethoscope`, `Whistle`) from `staffGear`. The role comparison grid keeps working when the coach or scout wears a new top.
  - Review: the studio's lookup of review faces (`?look=ID`) reads mode 5; mode 5 and twenty ids from a scratch finder covering the twelve tops above, a coach with the headset on, a tee, and men and women across skin tones and hair.
  - `VERSION = 'v37'`; a `## v37 · The sideline wardrobe` section on top of `docs/PORTRAIT-STUDIO.md`, saying that every coach, scout and medic without a saved top may now wear a different one, because the wardrobes grew.
- [ ] **Step 4: Verify.** `npm run typecheck`; `npx vitest run src/ui/portraits src/ui/uniform.test.ts src/ui/ui.test.ts`; `node scripts/portrait-studio.mjs`; the scratch studio smoke run (20 cards, 10 women, mode Sideline, 0 errors; switching a woman scout in a blazer to a man falls back to his own top). A sheet of one person in each new top and gear to `.check/portrait-v37-sideline-wardrobe.png`.
- [ ] **Step 5: Ship.** Prettier on the touched files, commit `Sunday Ink v37: the sideline wardrobe in the studio and a Sideline Review 20`, push, send the owner the studio and the sheet.
