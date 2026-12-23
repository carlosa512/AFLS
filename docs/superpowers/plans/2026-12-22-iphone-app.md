# AFLS on an iPhone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the game installs on an iPhone's Home Screen, reads well both ways up, and opens, loads and kicks off like an app.

**Architecture:** screens only, plus three step-by-step versions of the engine's long sims. Full-screen moments (title,
loading, matchup) are fixed layers over the shell. The app parts are static files in `public/` and one Vite plugin.

**Tech Stack:** React 19, Vite 7, Vitest (static render, no DOM), Playwright from the machine for screenshots.

**Spec:** `docs/superpowers/specs/2026-12-22-iphone-app-design.md`

## Global Constraints

- No new dependency; no `SAVE_VERSION` change; nothing in the sim reads anything here.
- Screens follow `docs/UI.md` (sizes from the scale, icons through `Icon`, names through links, no describing text).
- "Phone sideways" in CSS is `(orientation: landscape) and (max-height: 560px) and (pointer: coarse)`.
- Version 0.5.15, one changelog entry (title 40 characters, text 200, two sentences).

## Review Focus

- A sim that throws under the loading screen: the screen must leave and the error must surface, never a stuck cover.
- A tap or key while a sim runs in steps: no second sim may start, no other change may land on a half-simmed league.
- Storage blocked (private window): title, zoom and theme still work, nothing throws.
- A new version published while the old one is cached: next open with signal shows the new one.
- Long button labels in the slim header ("Submit the 53 and open cutdown claims"): no overflow, tabs still reachable.

## Task 1: Zoom

Files: create `src/ui/zoom.tsx`, `src/ui/zoom.test.tsx`; modify `index.html`, `src/main.tsx`, `src/styles.css`, `src/ui/screens/Home.tsx`.
Produces: `ZOOMS`, `zoomFor(side, phone, saved)`, `viewportFor(zoom)`, `applyZoom()`, `watchZoom()`, `ZoomSelect`, `zoomable()`.

- [ ] Test: defaults (phone 1 / 0.9, tablet 1 / 1), a bad saved value falls back, `viewportFor('1')` is the page's own
  content, others start with `initial-scale=`; the inline script in `index.html`, run with fakes, sets the same content as
  `viewportFor(zoomFor(…))` for every side, device and saved value.
- [ ] Implement. `--zoom` on `html`; text boxes and selects on touch are `max(16px, 16px / var(--zoom))` so an iPhone doesn't
  zoom in when one is tapped.

## Task 2: Slim header

Files: `src/styles.css`. The topbar is one grid row: chip and week line, tabs, actions; blockers span it.

- [ ] Screenshot check at 844x390: header at most 56 px high; longest labels fit.

## Task 3: Draft board and tables

Files: `src/ui/screens/Draft.tsx`, `src/ui/college.tsx`, `src/ui/draftRoom.tsx` (`usePhone`), `src/styles.css`; tests in `src/ui/draftRoom.test.tsx`.

- [ ] Test: with `phone`, a board row has position, need and school under the name, no Pos or School header, and "Your
  grade" is the first column after Player; without it the header order is unchanged. The eye button has an `aria-label`.
- [ ] Implement, then measure every screen's tables at 390 for a gap under 70 px between pinned ends; fix what is found.

## Task 4: Sims in steps

Files: `src/engine/league.ts`, `src/engine/offseason/index.ts`, `src/engine/steps.test.ts`.
Produces: `regularSeasonSteps(league, stopForJob?)`, `seasonSteps(league)`, `offseasonSteps(league, stopForJobs?)`: generators; the
existing functions drain them.

- [ ] Test: from one seed, draining by hand and calling the old function give equal JSON (a short season tail).

## Task 5: Loading screen

Files: create `src/ui/loading.tsx`, `src/ui/loading.test.tsx`; modify `store.ts` (`mutateSteps`), `App.tsx`, `LiveGame.tsx`, `NewGame.tsx`, `Draft.tsx`, `styles.css`.
Produces: `loading.run(info, work)` (a promise; `work` is a function or a generator that yields new info), `LoadingScreen`.

- [ ] Test: the cover is up while work runs and down after, also when work throws; a second run while one is on is refused.
- [ ] Implement and wire: week, sim to playoffs, sim to the title, offseason steps, sim offseason, auto-draft, the rest of
  the week after your game, a new career.

## Task 6: Title screen

Files: create `src/ui/screens/TitleScreen.tsx`, `src/ui/entered.ts`, `src/ui/titleScreen.test.tsx`; modify `App.tsx`, `NewGame.tsx`, `saves.tsx`,
`versionHistory.tsx`, `gameLook.ts` (`nightView`), `index.html` (a still football while the code loads), `scripts/screens.ts`.

- [ ] Test: with a career, Continue names the team, the week and the record; with none, no Continue and New career is the
  primary; a career survives New career until one starts; `showsTitle` is false after entering and for a link to a screen.

## Task 7: Matchup screen

Files: create `src/ui/screens/Matchup.tsx`, `src/ui/matchup.test.tsx`; modify `App.tsx`, `styles.css`. Away first, home second.

- [ ] Test: both nicknames, records and the week; the playoff round's name in the playoffs.

## Task 8: Home Screen app

Files: create `public/manifest.webmanifest`, `public/icons/*`, `scripts/offline.ts` (the Vite plugin and the worker's text),
`scripts/offline.test.ts`, `src/ui/install.ts`; modify `vite.config.ts`, `index.html`, `src/main.tsx`, `src/ui/saves.tsx`.

- [ ] Test: the worker's text lists every built file and changes its cache name when a file does; the single-file build
  has no worker.
- [ ] Check in Chromium: load the build, go offline, reload, the title shows; publish a changed build, reload online, the new one shows.

## Task 9: Finish

- [ ] `docs/UI.md`, `CLAUDE.md`, `README.md`, `docs/MVP.md` line 14, version, changelog.
- [ ] Typecheck, the UI tests, format, screenshots both ways up, one read of the whole diff with fresh eyes, push.
