# Portraits in the game, round 1: faces, sizes and speed — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every player, coach, scout, medic and general manager in the game wears his Sunday Ink portrait, at three named
sizes set in one place, without slowing a long list on a phone.

**Architecture:** Pure builders (`src/ui/portraits/inGame.ts`) turn a player, a staff member or a GM into `Portrait`'s
props. One component (`GameFace`) draws them at a named size: a row or a tile waits as an empty ring until it nears the
screen (one shared `IntersectionObserver`), a card draws at once, and a drawn face redraws only when what it draws
changes. `PlayerAvatar`, `StaffAvatar` and `GmAvatar` keep their names and draw through it; then the back view and the
faceless figures are deleted.

**Tech Stack:** React 19, TypeScript, Vitest (Node, `renderToStaticMarkup`, no DOM), CSS custom properties, Playwright
for the speed check and the screenshots.

**Spec:** `docs/superpowers/specs/2026-12-17-portraits-in-game-design.md` (round 1 = §1 faces, §2 sizes, §3 speed, the
back-view part of §6, and §7's first round). Rounds 2 and 3 (the editors, the save field) are not in this plan, nor is
§6's move of the studio's face-to-choices conversion into `src/ui/portraits/`: the editor is its first reader, so it
moves in round 2.

**One call against the spec's letter:** §1 names other staff `${family}:${id}`; this plan uses the record's family
(`coaches:`, `staff:`, `medics:`), as the game's figures do today, because a scout promoted to director keeps his record
and a director who becomes a GM keeps `staff:${id}` as his `appearanceId`. With the job's name instead, both would change
faces on promotion. The faces differ from the preview screenshots for that reason.

## Global Constraints

- Sizes (spec §2): row 36 px on a phone and 40 px on a computer; tile 64 and 64; card 112 and 160. A phone is
  `max-width: 640px`. The values live only in `src/styles.css`; a call site names `'row' | 'tile' | 'card'`, never pixels.
- No save change in round 1: `SAVE_VERSION` stays as it is, nothing in `migrate.ts`.
- Fog of war (`CLAUDE.md`): a face never reads `player.ratings`, `playerOvr`, `potential` or hidden traits. The
  expression comes from your team's read (`personalityRead(league, league.userTeamId, p)`), and a retired player has none.
- A roster mod's `player.portrait` still replaces the drawing.
- A free agent, a retired player and staff or a GM without a team wear the market's colors (`FREE_AGENT`); a prospect
  wears his school's (`paletteFor`).
- The board's phone rule (`.board-rank + .player-link .avatar { display: none }` at ≤ 560 px) stays.
- UI only: `npm run typecheck`, the touched tests (`npx vitest run <files>`), `npm run format`, `npm run copy`. No sims,
  no `npm run check`, no full `npm test`.
- Version `0.5.5` → `0.5.6` in `package.json` with one entry in `src/ui/changelog.ts` (title ≤ 40 characters, text ≤ 200;
  `docs/VERSIONING.md`). Not an MVP item: `docs/MVP.md` is untouched.
- American spelling. Commit on `claude/wizardly-brahmagupta-do97hx`; push once at the end (Task 6). Every commit message
  ends with:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01M3omQuSnYn8DVVktxL6FiJ
  ```
  and names no model.
- The owner's save, for the speed check and the screenshots only, never committed:
  `/root/.claude/uploads/a164d8d4-851a-5d69-ab7b-08de901ac89c/5b565e14-afls-jax-2042-freeAgency_1.json`.

## Review Focus

1. **A list that re-renders** (advancing a step, a live game that redraws every play): a face already drawn must not
   be drawn again unless its picture changed. Pinned in Task 2 (`samePortrait`).
2. **A player traded, renumbered or given new sleeves while on screen**, and the card's gear editor changing his sleeves
   as you pick: the face must redraw. Pinned in Task 2 (colors, number and gear make `samePortrait` false).
3. **People with no team or no read:** a retired player (slim record, no traits), a free agent, a coach on the market,
   your GM between jobs. Each draws in the market's colors without reading a trait. Pinned in Task 3.
4. **A director who becomes a GM** keeps his face, as the game promises today (`appearanceId` is `staff:${id}`).
   Pinned in Task 3: staff faces use the record's family (`coaches`, `staff`, `medics`), not the job.
5. **A waiting face on a dark theme or inside a grid:** the empty ring is the same element, size and classes as the face,
   so the dark theme's edge, the board's phone rule and the matchup card's grid area still apply. Pinned in Task 2 (the
   placeholder's classes).

---

## File Structure

| File | Change | What it holds |
| --- | --- | --- |
| `src/styles.css` | modify | the three sizes, the size classes, the empty ring; the old `.sheet-head .avatar` phone rule goes |
| `src/ui/portraits/Portrait.tsx` | modify | `className` prop; `size` optional (absent: no width or height) |
| `src/ui/portraits/nearScreen.ts` | create | one shared observer: `watchNear` |
| `src/ui/portraits/GameFace.tsx` | create | `FaceSize`, `FaceLook`, `samePortrait`, `GameFace` |
| `src/ui/portraits/inGame.ts` | create | `playerFace`, `staffFace`, `gmFace`, `STAFF_RECORDS` |
| `src/ui/portraits/inGame.test.tsx` | create | every round 1 test |
| `src/ui/color.ts` | modify | `FREE_AGENT` moves here (components re-exports it) |
| `src/ui/components.tsx`, `staffAvatar.tsx`, `gm.tsx` | modify | the avatars draw `GameFace`; `PlayerLink`'s `avatar` becomes a boolean |
| call sites (Task 4 table) | modify | a named size instead of pixels |
| back-view modules (Task 5 list) | delete | once nothing reads them |
| `docs/AVATARS.md`, `docs/UI.md` | rewrite / modify | the portraits as the game draws them |

---

### Task 1: The three sizes, in one place

**Files:**
- Modify: `src/styles.css` (the "avatars & depth chart dragging" section, about line 2877)
- Modify: `src/ui/portraits/Portrait.tsx`
- Test: `src/ui/portraits/inGame.test.tsx` (create)

**Interfaces:**
- Produces: CSS classes `face-row`, `face-tile`, `face-card` (used with `avatar`), `.avatar[data-wait]`; variables
  `--face-row`, `--face-tile`, `--face-card`. `PortraitProps.className?: string` (appended after `avatar`) and
  `PortraitProps.size?: number` (absent: the root `<svg>` has no `width`/`height`; the studio keeps passing it).

- [ ] **Step 1: Write the failing tests**

```tsx
describe('Sizes in one place (round 1)', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  it('sets a row, a tile and a card for a computer and a phone', () => {
    expect(css).toMatch(/:root \{\s*--face-row: 40px;\s*--face-tile: 64px;\s*--face-card: 160px;\s*\}/);
    expect(css).toMatch(/@media \(max-width: 640px\) \{\s*:root \{\s*--face-row: 36px;\s*--face-card: 112px;\s*\}/);
  });
  it('sizes every picture from those three, and nothing else sizes a card', () => {
    for (const s of ['row', 'tile', 'card'])
      expect(css).toMatch(new RegExp(`\\.avatar\\.face-${s} \\{\\s*width: var\\(--face-${s}\\);\\s*height: var\\(--face-${s}\\);`));
    expect(css).not.toMatch(/\.sheet-head \.avatar \{/);
  });
  it('lets the page size a portrait: its class, and no width or height of its own', () => {
    const root = /^<svg[^>]*>/.exec(
      renderToStaticMarkup(<Portrait identity="P1" role="pro" colors={BLUE} age={24} className="face-row" />),
    )![0];
    expect(root).toContain('class="avatar face-row"');
    expect(root).not.toMatch(/ (width|height)=/);
  });
});
```

(`BLUE = { primary: '#1D4ED8', secondary: '#F8FAFC' }` at the top of the file.)

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx`
Expected: FAIL, 3 tests (no variables; `.sheet-head .avatar` still there; `size` required and no `className`).

- [ ] **Step 3: Implement**

In `styles.css`, right after the `.avatar` rule: a `:root` block with the three computer values, a `@media (max-width:
640px)` block with the two phone values, the three `.avatar.face-*` rules (width and height from the variable), and
`.avatar[data-wait] { background: var(--surface-2); }`. Delete the `.sheet-head .avatar` width/height inside the existing
640 px block and keep its `.sheet-head .captain-patch` rule. In `Portrait.tsx`, add `className` and make `size` optional
as in Interfaces.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx src/ui/portraits/portrait.test.tsx` then `npm run typecheck`
Expected: PASS; typecheck clean.

- [ ] **Step 5: Commit** `git add src/styles.css src/ui/portraits/Portrait.tsx src/ui/portraits/inGame.test.tsx` and
  commit "Portraits in game: row, tile and card sizes in one place".

---

### Task 2: A face drawn only when near the screen, and only once

**Files:**
- Create: `src/ui/portraits/nearScreen.ts`, `src/ui/portraits/GameFace.tsx`
- Test: `src/ui/portraits/inGame.test.tsx`

**Interfaces:**
- Consumes: Task 1's classes and `PortraitProps.className`.
- Produces:
  - `NEAR = '300px 0px'`; `watchNear(el: Element, onNear: () => void): () => void` (one `IntersectionObserver`, made on
    first use with `{ rootMargin: NEAR }`; calls `onNear` once when `el` intersects, then stops watching it; the
    returned function stops watching).
  - `type FaceSize = 'row' | 'tile' | 'card'`; `type FaceLook = Omit<PortraitProps, 'size' | 'className'>`.
  - `samePortrait(a: PortraitProps, b: PortraitProps): boolean` (equal when their JSON is equal).
  - `GameFace({ size, look }: { size: FaceSize; look: () => FaceLook }): ReactElement`. A card draws at once; a row or
    a tile draws at once only when `typeof IntersectionObserver === 'undefined'`, else renders
    `<span className={'avatar face-' + size} data-wait="" aria-hidden="true" />` until `watchNear` fires. `look` is
    called only when drawing. It draws `memo(Portrait, samePortrait)` with `className={'face-' + size}`.

- [ ] **Step 1: Write the failing tests**

```tsx
describe('Drawn near the screen, and once (round 1)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const look = (n: number): FaceLook => ({ identity: 'P' + n, role: 'pro', colors: BLUE, age: 24, number: n });
  const io: FakeIO[] = [];
  class FakeIO {
    observed = new Set<Element>();
    constructor(public cb: (e: { target: Element; isIntersecting: boolean }[]) => void, public options: IntersectionObserverInit) { io.push(this); }
    observe(el: Element) { this.observed.add(el); }
    unobserve(el: Element) { this.observed.delete(el); }
    disconnect() {}
  }

  it('draws at once where nothing can watch the screen', () => {
    expect(renderToStaticMarkup(<GameFace size="row" look={() => look(1)} />)).toContain('data-outfit="pro"');
  });
  it("holds a row's place with an empty ring and builds nothing for it; a card draws at once", () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    let built = 0;
    const html = renderToStaticMarkup(
      <>
        {Array.from({ length: 300 }, (_, i) => <GameFace key={i} size="row" look={() => (built++, look(i))} />)}
        <GameFace size="card" look={() => look(0)} />
      </>,
    );
    expect(html.match(/<span class="avatar face-row" data-wait=""/g)).toHaveLength(300);
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toContain('class="avatar face-card"');
    expect(built).toBe(0);
  });
  it('watches every face with one observer, 300px ahead, and lets go once one is near', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    const a = {} as Element, b = {} as Element;
    let near = 0;
    watchNear(a, () => near++);
    const stopB = watchNear(b, () => near++);
    expect(io).toHaveLength(1);
    expect(io[0].options.rootMargin).toBe('300px 0px');
    io[0].cb([{ target: a, isIntersecting: true }]);
    expect(near).toBe(1);
    expect(io[0].observed.has(a)).toBe(false);
    stopB();
    expect(io[0].observed.size).toBe(0);
  });
  it('redraws only when the picture changes', () => {
    expect(samePortrait(look(1), look(1))).toBe(true);
    expect(samePortrait(look(1), { ...look(1), colors: { primary: '#B91C1C', secondary: '#FFFFFF' } })).toBe(false);
    expect(samePortrait(look(1), look(2))).toBe(false);
    expect(samePortrait(look(1), { ...look(1), gear: { sleeve: { length: 'full', color: 'black', side: 'both' } } })).toBe(false);
  });
});
```

(With Task 1's optional `size`, a `FaceLook` is a `PortraitProps`: no casts.)

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx`
Expected: FAIL: `GameFace`, `watchNear`, `samePortrait` not exported.

- [ ] **Step 3: Implement** `nearScreen.ts` and `GameFace.tsx` to the Interfaces above. `GameFace` keeps `near` in state,
  starts it as `size === 'card' || typeof IntersectionObserver === 'undefined'`, and in an effect calls `watchNear` on the
  span's ref while not near (returning its stop function). Once near it stays near.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx` then `npm run typecheck`
Expected: PASS; typecheck clean.

- [ ] **Step 5: Commit** the two new files and the test: "Portraits in game: draw a face when it nears the screen".

---

### Task 3: Who wears which face

**Files:**
- Create: `src/ui/portraits/inGame.ts`
- Modify: `src/ui/color.ts` (add `FREE_AGENT`), `src/ui/components.tsx` (replace its definition with
  `export { FREE_AGENT } from './color'`)
- Test: `src/ui/portraits/inGame.test.tsx`

**Interfaces:**
- Consumes: `FaceLook` (Task 2).
- Produces:
  - `playerFace(league: League | null, player: Player, team: Team | null, game?: Game): FaceLook`: identity
    `'P' + id`; role `outfitFor(league, player)`; colors `paletteFor(player, role, team colors or FREE_AGENT)`; kit, font
    and sleeves from `uniformFor(league, team, game)` only for a pro with a team; `age`, `number: jersey`,
    `weight: weightLb`, `height: heightIn`; `character`: `null` for a retired player or no league, else
    `personalityRead(league, league.userTeamId, player)?.name ?? null` (from `engine/personality`, not `ui/scouting`, so
    no import cycle through `components.tsx`); `captain: captainStreak(league, player)`;
    `gear: gearOf(player, team !== null && coldGame(league, team.id, game))`.
  - `STAFF_RECORDS: Record<'coach' | 'strength' | 'director' | 'scout' | 'medical', 'coaches' | 'staff' | 'medics'>`
    (coach and strength → coaches, director and scout → staff, medical → medics).
  - `staffFace(league: League | null, person: Coach | Medic | Staff): FaceLook`: family `STAFF_FAMILY[person.role]`;
    role by family (coach → `'coach'`, strength → `'strength'`, director and scout → `'scout'`, medical → `'medic'`);
    colors the team's or `FREE_AGENT`; `age`; `woman: 'woman' in person && person.woman === true`;
    `headset: role === 'coach' && person.teamId !== null && league !== null && !isOffseasonPhase(league)`. A coach who
    played (`playerId` set) has identity `'P' + playerId`, his player's `weight` and `height` when
    `league.players[playerId]` exists, and `face: features('P' + playerId, age, weight ?? 225, false, false)` so the
    staff-only rolls (glasses, a straight cut) don't change the face he had as a player. Everyone else's identity is
    `${STAFF_RECORDS[family]}:${id}`.
  - `gmFace(league: League, gm: GeneralManager): FaceLook`: identity `gm.appearanceId`, role `'gm'`, team colors or
    `FREE_AGENT`, `age`, `woman: gm.woman === true`.

- [ ] **Step 1: Write the failing tests** (league: `createLeague({ seed: 'faces' })`; pick a rostered player, a coach,
  a director, a medic and the user's GM from it)

```tsx
describe('Who wears which face (round 1)', () => {
  it("dresses a pro in his club's uniform, numbered, with your scouts' read of him", () => {
    const f = playerFace(l, pro, team);
    expect(f).toMatchObject({ identity: 'P' + pro.id, role: 'pro', number: pro.jersey, weight: pro.weightLb, height: pro.heightIn, age: pro.age });
    expect(f.colors).toEqual({ primary: team.colors[0], secondary: team.colors[1] });
    expect(f.kit).toEqual(uniformFor(l, team).kit);
    expect(f.character).toBe(personalityRead(l, l.userTeamId, pro)?.name ?? null);
    expect(f.gear).toEqual(gearOf(pro, coldGame(l, team.id)));
  });
  it("puts a free agent and a retired player in the market's colors, and reads no trait of a retired one", () => {
    expect(playerFace(l, { ...pro, teamId: null }, null).colors).toEqual(FREE_AGENT);
    const slim = { ...Object.fromEntries(RETIRED_KEEP.map((k) => [k, pro[k]])), retired: true, teamId: null } as unknown as Player;
    const f = playerFace(l, slim, null);
    expect(f.character).toBeNull();
    expect(f.colors).toEqual(FREE_AGENT);
  });
  it('gives a coach a headset in season and none in the offseason or on the market', () => {
    expect(staffFace({ ...l, phase: 'regular' }, coach).headset).toBe(true);
    expect(staffFace({ ...l, phase: 'draft' }, coach).headset).toBe(false);
    expect(staffFace({ ...l, phase: 'regular' }, { ...coach, teamId: null }).headset).toBe(false);
  });
  it('keeps a person one face whatever his chair: a director is staff:id, as the GM he may become', () => {
    expect(staffFace(l, director)).toMatchObject({ identity: `staff:${director.id}`, role: 'scout' });
    expect(staffFace(l, medic)).toMatchObject({ identity: `medics:${medic.id}`, role: 'medic' });
    expect(staffFace(l, coach)).toMatchObject({ identity: `coaches:${coach.id}`, role: 'coach' });
  });
  it('draws a coach who played with the face he had as a player', () => {
    const f = staffFace(l, { ...coach, playerId: pro.id });
    expect(f).toMatchObject({ identity: 'P' + pro.id, role: 'coach', weight: pro.weightLb, height: pro.heightIn });
    expect(f.face).toEqual(features('P' + pro.id, coach.age, pro.weightLb, false, false));
  });
  it('dresses a GM as himself, in the market colors between jobs', () => {
    expect(gmFace(l, gm)).toMatchObject({ identity: gm.appearanceId, role: 'gm', woman: gm.woman === true });
    expect(gmFace(l, { ...gm, teamId: null }).colors).toEqual(FREE_AGENT);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx`
Expected: FAIL: `playerFace`, `staffFace`, `gmFace` not exported.

- [ ] **Step 3: Implement** `inGame.ts` to the Interfaces above and move `FREE_AGENT` into `color.ts`.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx src/ui/avatar.test.tsx` then `npm run typecheck`
Expected: PASS; typecheck clean (nothing calls the builders yet).

- [ ] **Step 5: Commit** "Portraits in game: who wears which face".

---

### Task 4: The game draws faces

**Files:**
- Modify: `src/ui/components.tsx` (`PlayerAvatar`, `PlayerLink`), `src/ui/staffAvatar.tsx` (`StaffAvatar`), `src/ui/gm.tsx`
  (`GmAvatar`, `GmLink`), every call site in the table below
- Modify tests: `src/ui/ui.test.ts`, `src/ui/avatar.test.tsx`, `src/ui/gm.test.tsx`, `src/ui/captainPatch.test.tsx`
- Test: `src/ui/portraits/inGame.test.tsx`

**Interfaces:**
- Consumes: `GameFace`, `FaceSize` (Task 2); `playerFace`, `staffFace`, `gmFace` (Task 3).
- Produces:
  - `PlayerAvatar({ player, team, size = 'row', game }: { player: Player; team: Team | null; size?: FaceSize; game?: Game })`:
    a mod's `player.portrait` as `<img className={'avatar face-' + size} src alt="" loading="lazy" />`, else
    `<GameFace size={size} look={() => playerFace(store.get(), player, team, game)} />`.
  - `PlayerLink`'s `avatar?: boolean` (draws `size="row"`); with `sub`, the indent is `calc(var(--face-row) + 8px)`.
  - `StaffAvatar({ person, size = 'row' })` and `GmAvatar({ league, gm, size = 'row' })` likewise through `staffFace`
    and `gmFace`. `NUMBER_MIN_PX` is removed.

Sizes by place (spec §2: a name in a list or a sentence is a row, a staff or mail card or a tile is a tile, a card's
header is a card):

| Size | Call sites (today's px) |
| --- | --- |
| row | all 25 `PlayerLink … avatar={32}` → `avatar`; `GmLink` (28); `App.tsx:386` top bar (44: the header has no room for a tile); `mail.tsx` 2429, 3627, 3629, 3792, 3794 (32), 2515, 2824, 2922, 3080, 3094 (28), `Face` (36, and 3733's `size={FACE}`; `FACE` goes); `game.tsx:132`, `offers.tsx:147` (36); `Staff.tsx:269`, `Medical.tsx:190`, `Coaches.tsx:568`, `1406` (28) |
| tile | `mail.tsx` 1079, 1100 (40), 1435 (52), 3572 (44); `edition.tsx` 398, 400 (48, a quote's speaker); `negotiation.tsx:197` (44); `Staff.tsx` 119, 356, `Medical.tsx` 114, 298, `Coaches.tsx` 995, 1555, 1629 (56); `GeneralManagers.tsx:315` (88, the owner's call) |
| card | `Staff.tsx:301`, `Medical.tsx:243`, `Coaches.tsx:696`, `GeneralManagers.tsx:120`, `PlayerCard.tsx` 930, 1054, 1412 (128); `edition.tsx` `Picture` at 190 (96) and 355 (104): a story's picture is its showcase |

`edition.tsx`'s `Picture` and `mail.tsx`'s `Face` take `size: FaceSize` and pass it through.

- [ ] **Step 1: Write the failing tests**

In `inGame.test.tsx`:

```tsx
describe('The game draws faces (round 1)', () => {
  it("draws a player's portrait at the size the place names", () => {
    const html = renderToStaticMarkup(<PlayerAvatar player={pro} team={team} />);
    expect(html).toContain('data-outfit="pro"');
    expect(html).toContain('class="avatar face-row"');
  });
  it("shows a mod's picture instead, at the same size", () => {
    expect(renderToStaticMarkup(<PlayerAvatar player={{ ...pro, portrait: 'p.png' }} team={team} size="card" />)).toMatch(/^<img class="avatar face-card"/);
  });
  it('draws coaches, scouts, medics and general managers as themselves', () => {
    expect(renderToStaticMarkup(<StaffAvatar person={director} size="tile" />)).toContain('data-outfit="scout"');
    expect(renderToStaticMarkup(<GmAvatar league={l} gm={gm} size="card" />)).toContain('data-outfit="gm"');
  });
});
```

(`PlayerAvatar` reads `store.get()`, which is `null` in tests: `playerFace` accepts `null` and then draws no club
uniform and no read.)

In `ui.test.ts`, replace "draws a player big enough to read his number…" with:

```ts
it('names a picture by its size, never in pixels', () => {
  const px: string[] = [];
  for (const f of files)
    for (const m of src(f).matchAll(/<(PlayerLink|PlayerAvatar|StaffAvatar|GmAvatar|Face|Picture)\b[^>]*?\b(avatar|size)=\{[^}]*\d[^}]*\}/g))
      px.push(`${f}: ${m[0].slice(0, 60)}`);
  expect(px).toEqual([]);
});
```

and drop the `NUMBER_MIN_PX` import.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/ui/portraits/inGame.test.tsx src/ui/ui.test.ts`
Expected: FAIL: no `data-outfit` (back view); `size` type error or pixel sizes listed.

- [ ] **Step 3: Implement** the three avatars and `PlayerLink` to the Interfaces, then every call site to the table.
  Update the tests that drew the old pictures:
  - `avatar.test.tsx`: delete the `PlayerAvatar`, `StaffFigure`, `StaffAvatar`, "helmet on the avatar" and "special
    uniforms on the avatar" blocks (`inGame.test.tsx` covers what the game draws now). Keep `color`, `kits`,
    `wearsWhite`, `playerLook`, `staffLook`, `staffDay` and `lookOf` until Task 5.
  - `gm.test.tsx`: the GmAvatar test renders `size="row"` and `size="card"`; keep its checks (two `<svg`, unique ids).
  - `captainPatch.test.tsx`: `avatar={avatar}` becomes a boolean and `size={32}` becomes `size="row"`.

- [ ] **Step 4: Run them to see them pass**

Run: `npm run typecheck` then
`npx vitest run src/ui/portraits src/ui/ui.test.ts src/ui/avatar.test.tsx src/ui/gm.test.tsx src/ui/captainPatch.test.tsx`
Expected: typecheck clean; all PASS.

- [ ] **Step 5: Commit** "Portraits in game: every player, coach, scout, medic and GM wears his face".

---

### Task 5: The back view and the faceless figures go

**Files:**
- Delete: `src/ui/playerLook.ts`, `src/ui/gearArt.tsx`, `src/ui/gearArt.test.tsx`, `src/ui/helmetArt.tsx`,
  `src/ui/helmetArt.test.tsx`, `src/ui/flags.tsx`
- Modify: `src/ui/components.tsx` (`SleeveStripes`, `SKIN`, `DECALS_MIN_PX`, `NAMEPLATE_MIN_PX`, `PLATE_EM` and the
  back-view imports), `src/ui/helmet.ts`, `src/ui/staffAvatar.tsx` (`StaffFigure`, `lookOf`, `staffDay`, its tables),
  `src/ui/staffLook.ts` (`staffLook` and its tables), `src/ui/gm.tsx` (`gmLook`), `src/ui/uniform.ts` (`Dressed.helmet` if
  unread), and their tests (`avatar.test.tsx`, `helmet.test.ts`, `gm.test.tsx`, `uniform.test.ts`)
- Rewrite: `docs/AVATARS.md`; modify `docs/UI.md` lines 11 and 19

**Interfaces:**
- Consumes: nothing new. Keeps: `gearOf`, `ownGear`, `coldGame` (`playerGear.ts`); `pick`, `STAFF_FAMILY` and the types
  still read (`staffLook.ts`); `HELMET_LABEL`, `helmetModelOf` (the card's gear editor until round 2). Engine types and
  data (`Gear.helmet`, `Team.helmet`, uniforms) stay: saves carry them.
- Rule: delete every export of these files that no non-test file reads after Task 4, and the tests of what was deleted.

- [ ] **Step 1: Delete and trim** to the rule. Then check nothing reads what went:
  Run: `grep -rn "playerLook\|gearArt\|helmetArt\|from './flags'\|StaffFigure\|gmLook\|staffDay\|lookOf" src scripts`
  Expected: no output.
- [ ] **Step 2: Rewrite `docs/AVATARS.md`** for the portraits: where they live (`src/ui/portraits/`, the studio), who
  wears which face (Task 3's identities, the coach who played, the director who becomes a GM), what a player wears by the
  league's phase (`outfitFor`), the three sizes and where they are set, drawing near the screen, a mod's picture winning,
  and why faces now (the generated faces are cartoons, not likenesses). In `docs/UI.md`, `avatar` is a flag for a row
  face, and the staff line names the portrait.
- [ ] **Step 3: Verify**
  Run: `npm run typecheck` then
  `npx vitest run src/ui/portraits src/ui/ui.test.ts src/ui/avatar.test.tsx src/ui/gm.test.tsx src/ui/helmet.test.ts src/ui/uniform.test.ts src/ui/playerGear.test.ts src/ui/captainPatch.test.tsx`
  Expected: typecheck clean (no unused import left); all PASS.
- [ ] **Step 4: Commit** "Portraits in game: the back view and faceless figures go".

---

### Task 6: Ship round 1, measure the speed and shoot the owner's save

**Files:**
- Modify: `package.json` (`0.5.6`), `src/ui/changelog.ts` (newest first)
- Scratch only (never committed): `/tmp/claude-0/s/469518677164/scratchpad/r1/` (scripts and pictures);
  pictures for the owner go to `.check/`

- [ ] **Step 1: Version and changelog.** `0.5.5` → `0.5.6`; entry title "Faces in the game", text "Players, coaches,
  scouts, medics and general managers wear their own portraits now, bigger in lists and on cards." Run
  `npx vitest run src/ui/changelog.test.ts` (or the test that holds the limits). Expected: PASS.
- [ ] **Step 2: Checks.** `npm run format`, `npm run typecheck`, `npm run copy` (read any line in `.check/copy.txt` from
  the files this round touched against `docs/UI.md`'s "Words on a screen"), and every test file named in Tasks 1–5.
  Expected: all clean.
- [ ] **Step 3: Speed check against the budget** (spec §3: a 100-row list opens without a visible stall on a mid-range
  phone). Build the base (`f8e23ae9`, in a `git worktree` under the scratch folder) and this branch with
  `npx vite build --outDir <dir>`; serve each with `npx vite preview --outDir <dir> --port <n>`. In Playwright (390×844,
  `isMobile`), load the owner's save into IndexedDB as
  `/tmp/claude-0/s/469518677164/scratchpad/ink-preview/ink-phone.ts` does (database `afls`, store `saves`, key `career`),
  set CDP `Emulation.setCPUThrottlingRate` to 4, observe `longtask` entries, then go from `#/` to `#/office/fa` and to
  `#/roster`. Record for each build: the longest task while opening each screen, and the count of
  `svg.avatar[data-outfit]` on screen after it opens; then scroll to the bottom and count again.
  Expected: on this branch the longest task opening each screen is at most the base's plus 100 ms; at most 40 faces drawn
  on opening; faces near the bottom drawn after the scroll. If the budget fails, profile, fix in the module that costs
  (with a test), and measure again before going on.
- [ ] **Step 4: Screenshots for the owner** at 390×844 (phone, deviceScaleFactor 2) and 1280×800 (computer): the roster,
  free agents, a player's card, the coaches' screen and a coach's card, the GM page, a letter with faces, SNN's edition
  front page. Save them as `.check/r1-phone-*.png` and `.check/r1-computer-*.png` and look at each: faces at the tier's
  size, names not pushed out on the phone, the card's name beside its portrait, no empty rings left on screen.
- [ ] **Step 5: Commit and push.** Commit `package.json` and `src/ui/changelog.ts`: "Portraits in game, round 1: faces,
  sizes and speed (0.5.6)". Push: `git push -u origin claude/wizardly-brahmagupta-do97hx`. Send the owner the
  screenshots and the speed numbers, with the calls to check: the top bar's GM picture is a row, the edition's story
  pictures are cards, staff faces follow the record's family.
