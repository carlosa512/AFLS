# GM Wardrobe (Staff Wardrobe, Round 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** GMs in the Sunday Ink portraits dress in more than one way: men in suits of four colors with or without a tie or in a quarter-zip, women in a suit cut for them, a dress with a blazer, a dress, or a quarter-zip, with a necklace, lapel pin or pocket square on some.

**Architecture:** A GM's outfit is a `Garment` like a scout's or a medic's: picked per person from a wardrobe by `staffGarment` (now aware of the wearer being a woman), overridable from a saved look. The small choices inside an outfit (cloth color, tie, necklace, pin, pocket square) are a `Tailoring` rolled per person by `tailoring()`, overridable field by field. New drawing lives in a new `src/ui/portraits/office.tsx`. `Suit` in `kits.tsx` gains options whose defaults reproduce today's draft-day suit exactly.

**Tech Stack:** React SVG components rendered with `react-dom/server`, Vitest, esbuild studio build (`node scripts/portrait-studio.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-16-staff-wardrobe-design.md` (round 1)

## Global Constraints

- Staff only. Players, the combine and draft day look as they do today.
- Each person wears the same outfit every time: every pick goes through `portraitPick(identity, key, n)`; no `Math.random` in `src/ui/portraits/`.
- A saved look's choice wins only when the wearer's wardrobe has it; anything else falls back to his or her own pick.
- Men never get a necklace or a women's garment; women never get a tie.
- American spelling in studio text. No screen text describing how the sim works.
- Prettier before committing; typecheck and the touched tests only (no sims).
- Commits end with the session's attribution lines; push to `claude/wizardly-brahmagupta-do97hx`.

## Review Focus

1. A heavy, tall woman GM: the fitted blazer's shoulders still meet the neck with no gap, and the cream keyline follows the fitted coat, not the men's. Test in Task 3.
2. An old saved GM look with no garment, or one carrying another role's garment (`'scrubs'`) or the other gender's (`'dress'` on a man): it renders the wearer's own pick, no crash. Test in Task 1.
3. Draft day: a player's draft suit is unchanged (club-striped tie, white pocket square, no pin). Test in Task 2.
4. Long hair (lob, curtain, ponytail, locs) over the narrower fitted shoulders: the hair still falls in front of the coat and the keyline stays behind it. Visual check in Task 3.
5. The studio: switching a GM's gender with a dress on, or loading JSON with a garment from another role, falls back instead of drawing nothing. Test in Task 1 (same rule) and the studio smoke run in Task 4.

---

### Task 1: The GM wardrobe and tailoring

**Files:**
- Create: `src/ui/portraits/office.tsx` (logic part)
- Modify: `src/ui/portraits/staff.tsx` (`Garment`, `WARDROBE`, `staffGarment`, `garmentFit`)
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Produces:
  - `type Garment = 'polo' | 'scrubs' | 'jacket' | 'suit' | 'opencollar' | 'pantsuit' | 'blazerdress' | 'dress'` in `staff.tsx`.
  - `staffGarment(role: 'coach' | 'scout' | 'medic' | 'gm', identity: string, worn?: Garment, woman?: boolean): Garment`.
  - `garmentFit`: `jacket → 'coach'`, `polo → 'scout'`, `scrubs → 'medic'`, every other garment → `'gm'`.
  - In `office.tsx`: `interface Tailoring { cloth: number; tie: number; necklace: number; pin: boolean; pocket: number }`, `tailoring(identity: string, woman: boolean, garment: Garment): Tailoring`, and the palettes `SUIT_CLOTH`, `WOMENS_CLOTH`, `DRESS_CLOTH`, `TIES`.

- [ ] **Step 1: Write the failing tests** (`describe('GM wardrobe')`)

```ts
const ids = Array.from({ length: 600 }, (_, i) => 'GM' + i);
const share = (list: string[], g: string) => list.filter((x) => x === g).length / list.length;
it('dresses men GMs in a suit, an open collar or a quarter zip', () => {
  const men = ids.map((id) => staffGarment('gm', id, undefined, false));
  expect(new Set(men)).toEqual(new Set(['suit', 'opencollar', 'jacket']));
  expect(share(men, 'suit')).toBeGreaterThan(0.4);
  expect(share(men, 'suit')).toBeLessThan(0.6);
});
it('dresses women GMs in clothes cut for them', () => {
  const women = ids.map((id) => staffGarment('gm', id, undefined, true));
  expect(new Set(women)).toEqual(new Set(['pantsuit', 'blazerdress', 'dress', 'jacket']));
  for (const g of ['pantsuit', 'blazerdress', 'dress', 'jacket']) expect(share(women, g)).toBeGreaterThan(0.1);
});
it("keeps a saved GM outfit only when the wearer's wardrobe has it", () => {
  expect(staffGarment('gm', 'GM1', 'opencollar', false)).toBe('opencollar');
  expect(staffGarment('gm', 'GM1', 'dress', true)).toBe('dress');
  expect(staffGarment('gm', 'GM1', 'dress', false)).toBe(staffGarment('gm', 'GM1', undefined, false));
  expect(staffGarment('gm', 'GM1', 'scrubs', true)).toBe(staffGarment('gm', 'GM1', undefined, true));
  expect(staffGarment('scout', 'GM1', 'suit')).toBe(staffGarment('scout', 'GM1'));
});
it('rolls jewelry and trim on some GMs, never a necklace on a man or with a quarter zip', () => {
  for (const id of ids) {
    expect(tailoring(id, false, 'suit').necklace).toBe(0);
    expect(tailoring(id, true, 'jacket').necklace).toBe(0);
    expect(tailoring(id, true, 'pantsuit').tie).toBe(0);
  }
  const women = ids.map((id) => tailoring(id, true, 'pantsuit'));
  expect(women.filter((t) => t.necklace > 0).length / ids.length).toBeGreaterThan(0.5);
  expect(women.filter((t) => t.necklace > 0).length / ids.length).toBeLessThan(0.85);
  const men = ids.map((id) => tailoring(id, false, 'suit'));
  expect(men.filter((t) => t.pin).length / ids.length).toBeGreaterThan(0.35);
  expect(men.filter((t) => t.pin).length / ids.length).toBeLessThan(0.65);
  expect(new Set(men.map((t) => t.cloth)).size).toBe(4);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/ui/portraits/portrait.test.tsx -t "GM"`
Expected: FAIL (`tailoring` is not exported; `staffGarment('gm', …)` is a type error or returns undefined).

- [ ] **Step 3: Implement**

`staff.tsx`: `WARDROBE.gm` becomes two lists, men `['suit', 'suit', 'opencollar', 'jacket']`, women `['pantsuit', 'pantsuit', 'blazerdress', 'dress', 'jacket']`; `staffGarment` picks from the list for the wearer's gender (key `'wardrobe'`, as today). `office.tsx`, `tailoring()` picks:
- `cloth`: index into `SUIT_CLOTH` (navy `#172842`, charcoal `#353943`, grey `#5A616C`, black `#17191E`) for men; `WOMENS_CLOTH` (the four plus burgundy `#4A1F2B`) for a woman's blazer; `DRESS_CLOTH` (black, navy, burgundy, emerald `#1E5546`, and `-1` for the club's primary) for a dress. Key `'cloth'`.
- `tie` (men in `'suit'` only, else 0): 1 club stripe (today's), 2 club solid, 3 navy, 4 burgundy. Key `'tie'`.
- `necklace` (women, not in `'jacket'`): 0 none 3/10, 1 chain 3/10, 2 pendant 2/10, 3 pearls 2/10. Key `'necklace'`.
- `pin`: half of anyone in a jacketed outfit (`suit`, `opencollar`, `pantsuit`, `blazerdress`). Key `'pin'`.
- `pocket` (jacketed outfits): men 0 none 1/2, 1 white 1/3, 2 club 1/6; women 0 none 3/4, 1 white 1/4. Key `'pocket'`.

- [ ] **Step 4: Run the tests and see them pass** (same command). Expected: PASS.
- [ ] **Step 5: Typecheck** (`npm run typecheck`). Expected: clean (callers of `staffGarment` still compile; `woman` is optional).
- [ ] **Step 6: Commit** `Sunday Ink v36: the GM wardrobe and tailoring rolls`

---

### Task 2: Men's GM outfits

**Files:**
- Modify: `src/ui/portraits/kits.tsx` (`Suit`), `src/ui/portraits/Portrait.tsx` (routing and props)
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Consumes: Task 1's `staffGarment`, `garmentFit`, `tailoring`, palettes.
- Produces:
  - `Suit` props add `tie?: number` (0 open collar, 1–4 as `TIES`; default 1), `pin?: boolean` (default `gm`), `pocket?: number` (default 1). Draft calls it with no new props.
  - `PortraitProps.tailoring?: Partial<Tailoring>`, merged over `tailoring(identity, woman, garment)`.
  - The svg carries `data-garment={garment}` for staff; pieces carry `data-tie="club|solid|navy|burgundy"`, `data-gear="pin"`, `data-gear="pocket"`.

- [ ] **Step 1: Write the failing tests**

```ts
it('draws a GM man in each outfit with its own trim', () => {
  const man = { ...references[0], id: 'R777002', role: 'gm' as const };
  const svg = (garment: Garment, t: Partial<Tailoring> = {}) =>
    renderToStaticMarkup(<Portrait {...art({ ...man, garment }, 'gm', 200)} tailoring={t} />);
  expect(svg('suit', { tie: 3 })).toContain('data-tie="navy"');
  expect(svg('opencollar')).not.toContain('data-tie=');
  expect(svg('jacket')).toContain('data-garment="jacket"');
  expect(svg('suit', { pin: true, pocket: 0 })).toContain('data-gear="pin"');
  expect(svg('suit', { pin: false, pocket: 0 })).not.toMatch(/data-gear="(pin|pocket)"/);
  const coatFill = (s: string) => s.match(/<path[^>]*data-part="coat"[^>]*>/)![0].match(/fill="([^"]+)"/)![1];
  expect(new Set([0, 1, 2, 3].map((cloth) => coatFill(svg('suit', { cloth })))).size).toBe(4);
});
it("keeps a player's draft suit as it was: club-striped tie, white pocket square, no pin", () => {
  const svg = renderToStaticMarkup(<Portrait {...art(references[0], 'draft', 200)} />);
  expect(svg).toContain('data-tie="club"');
  expect(svg).toContain('data-gear="pocket"');
  expect(svg).not.toContain('data-gear="pin"');
});
```

(`art()` passes `a.garment`; the `tailoring` prop given after the spread wins.)

- [ ] **Step 2: Run them and see them fail** (`-t "GM man|draft suit"`). Expected: FAIL (no `data-tie`, no `tailoring` prop).

- [ ] **Step 3: Implement**
  - `Suit`: the coat's body path carries `data-part="coat"`. The tie block draws only when `tie > 0`, colored by `TIES[tie]` and tagged `data-tie`; `tie === 0` leaves the open shirt V and the collar points (no knot). The lapel pin (`data-gear="pin"`) and pocket square (`data-gear="pocket"`, white or the club's secondary) draw only when asked. Remove the woman branch (no woman wears `Suit` any more).
  - `Portrait.tsx`: a GM's garment comes from `staffGarment('gm', identity, worn, woman)`; `fitAs = garmentFit[garment]`; `suit`/`opencollar` → `Suit` with `jacket = SUIT_CLOTH[cloth]`, `tie` (`0` for `opencollar`), `pin`, `pocket`; `jacket` → `CoachJacket` as a coach's. Draft keeps its tailor pick and calls `Suit` with defaults.

- [ ] **Step 4: Run the portrait tests** (`npx vitest run src/ui/portraits`). Expected: PASS, including the existing outline and staff-collar tests.
- [ ] **Step 5: Render a sheet and look** (scratch `spec_entry`): a GM man in each outfit and cloth, light and heavy, short and tall. Check: the open collar reads open (no knot left behind), no gap where the shirt meets the neck, the quarter zip sits like a coach's.
- [ ] **Step 6: Commit** `Sunday Ink v36: men GMs in four suit colors, with or without a tie, or a quarter zip`

---

### Task 3: Women's GM outfits and jewelry

**Files:**
- Modify: `src/ui/portraits/office.tsx` (drawing), `src/ui/portraits/staff.tsx` (`StaffOutline` takes the coat), `src/ui/portraits/Portrait.tsx`
- Test: `src/ui/portraits/portrait.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces:
  - `softCoat: string`, the fitted coat's outline: shoulder points at x 15 and 185 (the men's `coat` at 8 and 192), a steeper slope from the collar, the same neck corners (`L70 110` … `L130 110`).
  - `dressBody: string`, a dress with set-in sleeves on the same shoulders, its neckline a wrap V to y 136.
  - `<Blazer cloth top={'blouse' | 'dress'} dress? pin pocket open />`: lapels shorter than the men's, the fronts meeting at one button near y 172; under it a cream blouse with an open collar, or the dress's scoop neckline (to y 128) in its cloth.
  - `<Dress cloth open />` (no blazer).
  - `<Necklace kind={1 | 2 | 3} open />` (`data-gear="necklace"`): a fine chain, a chain with a drop pendant, or pearls; drawn on the skin inside the neckline, under the garment's edge at the sides.
  - `StaffOutline` gains `coat?: string`; Portrait passes `softCoat` for `pantsuit`/`blazerdress` and `dressBody` for `dress`.

- [ ] **Step 1: Write the failing tests**

```ts
it("cuts a woman GM's suit to her, and the keyline follows it (the owner, v35.3)", () => {
  for (const weight of [150, 200, 240])
    for (const height of [62, 70, 76])
      for (const garment of ['pantsuit', 'blazerdress', 'dress'] as const) {
        const look = { ...references[0], id: 'W777003', role: 'gm' as const, woman: true, cut: 'bob' as const, weight, height, garment };
        const svg = renderToStaticMarkup(<Portrait {...art(look, 'gm', 200)} />);
        const outline = svg.split('data-layer="outline"')[1].split('</g>')[0];
        expect(outline).toContain(garment === 'dress' ? dressBody : softCoat);
        expect(outline).not.toContain(coat);
        expect(svg).toContain(`data-garment="${garment}"`);
      }
});
it('hangs a necklace only where skin shows', () => {
  const look = { ...references[0], id: 'W777004', role: 'gm' as const, woman: true, cut: 'bob' as const };
  const draw = (garment: Garment, necklace: number) =>
    renderToStaticMarkup(<Portrait {...art({ ...look, garment }, 'gm', 200)} tailoring={{ necklace }} />);
  for (const g of ['pantsuit', 'blazerdress', 'dress'] as const) expect(draw(g, 3)).toContain('data-gear="necklace"');
  expect(draw('jacket', 3)).not.toContain('data-gear="necklace"');
  expect(draw('dress', 0)).not.toContain('data-gear="necklace"');
});
```

- [ ] **Step 2: Run them and see them fail** (`-t "woman GM|necklace"`). Expected: FAIL.
- [ ] **Step 3: Implement** the shapes above in `office.tsx`, in the house style (ink outline 1.3, a light plane and a shadow plane clipped to the cloth, the lapel seam line), and route them in `Portrait.tsx`. A necklace overrides nothing about earrings.
- [ ] **Step 4: Run the portrait tests** (`npx vitest run src/ui/portraits`). Expected: PASS.
- [ ] **Step 5: Render a sheet and look**: each women's outfit with each necklace, on light and heavy, short and tall women, with bob, lob, curtain, ponytail and locs. Run the magenta gap check (`meas/gaps.py`) on the same faces against today's build: no new gaps. Check the fitted shoulders read as hers, not a shrunk man's suit (W847327, W580430).
- [ ] **Step 6: Commit** `Sunday Ink v36: a suit cut for women GMs, a dress with or without a blazer, and necklaces`

---

### Task 4: The studio, a Front office review set, and shipping

**Files:**
- Modify: `scripts/portrait-looks.ts` (`Look`, `art`, `roll`), `scripts/portrait-studio.tsx` (menus, `whole`, JSON check, `VERSION`), `scripts/portrait-review.tsx` (mode, set), `docs/PORTRAIT-STUDIO.md`, `portrait-studio.html` (rebuilt)
- Test: `src/ui/portraits/portrait.test.tsx` (review set coverage)

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `Look` fields `cloth?`, `tie?`, `necklace?`, `pin?`, `pocket?` (unset means the person's own roll; `roll()` clears them like `garment`); `art()` passes them as `tailoring`. Review mode 4 `'Front office'` (R ids men GMs, W ids women GMs); `REVIEW_SET = 'v36'`, the set opening in mode 4.

- [ ] **Step 1: Write the failing test**

```ts
it('shows every GM outfit in the front office review set', () => {
  const looks = reviewIds.map((id) => reviewLook(id, 4));
  expect(looks.every((l) => l.role === 'gm')).toBe(true);
  expect(looks.filter((l) => l.woman)).toHaveLength(10);
  const worn = new Set(looks.map((l) => staffGarment('gm', l.id, l.garment, l.woman)));
  expect(worn).toEqual(new Set(['suit', 'opencollar', 'jacket', 'pantsuit', 'blazerdress', 'dress']));
});
```

- [ ] **Step 2: Run it and see it fail.** Expected: FAIL (no mode 4).
- [ ] **Step 3: Implement**
  - Studio, GM panel: **Outfit** lists the wearer's wardrobe (men: Suit and tie, Open collar, Quarter zip; women: Suit, Dress and blazer, Dress, Quarter zip); **Cloth** lists the outfit's palette; **Tie** (Club stripe, Club, Navy, Burgundy) only on a suit and tie; **Necklace** (None, Chain, Pendant, Pearls) only on a woman whose outfit shows skin; **Lapel pin** and **Pocket square** only on jacketed outfits. Each edit stores `undefined` when it equals the person's own roll. `whole()` resets the five fields; the JSON check rejects out-of-range values.
  - Review: mode 4 and twenty ids picked (scratch finder) so the set covers every outfit, every necklace and both palettes' ends, with W847327 and W580430 among the women.
  - `VERSION = 'v36'`; a `## v36 · The GM wardrobe` section on top of `docs/PORTRAIT-STUDIO.md`.
- [ ] **Step 4: Verify**
  - `npm run typecheck` → clean.
  - `npx vitest run src/ui/portraits src/ui/uniform.test.ts src/ui/ui.test.ts` → all pass.
  - `node scripts/portrait-studio.mjs` → `Wrote portrait-studio.html`; scratch `v27/smoke.cjs` → 20 cards, 0 errors.
  - A before/after sheet of the bad marks W847327 and W580430 plus one face in every outfit, saved to `.check/portrait-v36-gm-wardrobe.png`.
- [ ] **Step 5: Ship.** `npx prettier --write` on the touched files, commit `Sunday Ink v36: the GM wardrobe in the studio and a front office Review 20`, push, send the owner the studio and the sheet.
