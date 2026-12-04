# Where Are They Now Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Your scouting director follows your key former people: one letter a year after the title game, and a short
note the week something big happens to one of them.

**Architecture:** Mail-side only. `formerPeople.ts` works out your key people from records each time it is read;
`formerNews.ts` reads what happened to one of them from public facts; `formerMail.ts` (words in `formerVoice.ts`) files
the yearly letter and the notes from `deliverMail`. Nothing is stored but the mail itself (`covered` keys), nothing
draws, nothing in the sim reads it.

**Tech Stack:** TypeScript, Vitest, the existing voice system (`voice.ts`: `say`, `seasonSaid`, `aroundShape`,
`markLetter`, `toldKeys`).

**Spec:** `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`

## Global Constraints

- Public facts only: stats (`p.stats`, `statTeams`, `splitStats`), awards (`league.awards`), `league.history`, coach
  careers, injuries' public history, the schedule. Never `player.ratings`, `playerOvr`, `potential`, traits,
  `ratingHistory` or a scout's read.
- No `Rng`, no draws, no new `League` field, no `SAVE_VERSION` bump. Nothing outside the new files and `inbox.ts`'s
  wiring calls them.
- "Under you" = seasons inside `league.gms[league.userGmId].appointments` (interim included), at that appointment's
  `teamId`; an appointment with no `end` runs through `league.season`.
- Sender: `director(league)` (`senders.ts`); category `'scouting'`; asks nothing (`needsYou` false); never filed while
  `!employed(league)`.
- House rules (`docs/NEWS.md`, "Words in a letter"): plain complete sentences, players never "men", a team never a
  club, no semicolon, no colon or dash inside a sentence, at most two numbers a sentence, stops on a fact. Every
  sentence through `say`; new word files listed in `LETTER_FILES` (`letterRules.ts`).
- A title (or the final's MVP) is played in the step the yearly letter files, so it is told in the letter, never as a
  note: the one place this plan reads the spec's "no note in the letter's step" over its list of note moments.
- Caps: key people ≤ 15; yearly letter 3–6 people (fewer only when fewer have news, none when none); notes ≤ 1 a step
  (season, phase, week) and ≤ 4 a league year; no note in the step the yearly letter files.
- Keys: yearly letter id `former:{season}`; note id `former:{season}:n:{person}:{moment}`; each told item adds
  `former:{season}:{person}:{moment}` to `covered`, with `{person}` = `p{id}` or `c{id}`.
- Version 0.5.3 → 0.5.4 with a `src/ui/changelog.ts` entry; mention on "Full news and media outlets" in `docs/MVP.md`.

## Review Focus

1. **You change jobs mid-save.** Players from your old team count as left with `how: 'youLeft'`; your new team's
   players before you arrived are not yours. Test in Task 1.
2. **A player traded mid-season from you.** His split season counts only his part at your team toward starter seasons.
   Test in Task 1.
3. **A retired player** (slimmed: no `left`, no injuries) appears the league year he retires and is gone the next; his
   line never reads a missing field. Test in Tasks 1 and 3.
4. **No key people at all** (a new save, first season): no letter, no note, no crash. Test in Task 3.
5. **Two big moments in one step** (MVP and All-League for two people the same week): one note files, the other is told
   in the yearly letter, never both a note and a letter line for the same moment. Test in Task 3.

---

### Task 1: Who your key people are

**Files:**
- Create: `src/engine/formerPeople.ts`
- Test: `src/engine/formerPeople.test.ts`

**Interfaces:**
- Produces:
  - `FORMER: { on: boolean; cap: number; minWeight: number; weight: { starterSeason: number; round1: number; round2to3: number; roundLater: number; captain: number; firstRoundTrade: number; bigSigning: number; headCoach: number; coordinator: number; promoted: number } }` — starting values `on: true, cap: 15, minWeight: 3, starterSeason: 3, round1: 3, round2to3: 2, roundLater: 1, captain: 2, firstRoundTrade: 2, bigSigning: 2, headCoach: 4, coordinator: 3, promoted: 2` (Task 5 tunes).
  - `yourSeasons(league: League): { season: number; teamId: number }[]` — one row per season under you.
  - `type KeyPlayer = { kind: 'player'; id: number; weight: number; teamId: number; seasons: number; drafted?: { round: number }; captain: boolean; how: 'cut' | 'traded' | 'walked' | 'youLeft' | null }` (`teamId`: your team he played for, the latest; `seasons`: starter seasons with you; `how` null for a retired player).
  - `type KeyCoach = { kind: 'coach'; id: number; weight: number; teamId: number; role: CoachRole; seasons: number }` (`role`: his highest role with you).
  - `type KeyPerson = KeyPlayer | KeyCoach`; `personKey(k: KeyPerson): string` → `p{id}` / `c{id}`.
  - `keyPeople(league: League): KeyPerson[]` — weight descending, ties by id, at most `FORMER.cap`, only weights ≥ `FORMER.minWeight`, empty when `!FORMER.on`.
  - `findCoach(league: League, id: number): Coach | undefined` — `league.coaches[id] ?? league.retiredCoaches[id]`.
  - In `scouting.ts`: `roleOnLine(league: League, p: Player, season: number, line: StatLine): { role: SeasonRole; share: number } | null` — the share rule `seasonRole` used, on any line; `seasonRole` calls it with `p.stats[season]` and returns the same as before.

- [ ] **Step 1: Write the failing tests** in `formerPeople.test.ts`, building scenes on `createLeague({ seed: 'former' })` with players moved by `setTeam` and stats set by hand:
  - `yourSeasons` on a fresh league is `[{ season: l.season, teamId: l.userTeamId }]`; after ending the appointment and appointing your GM at another team two seasons on, it lists both teams' seasons.
  - A starter for you two seasons (snaps ≥ 60% of the position reference, set through `stats[s].snaps` and `statTeams[s]`), then traded (`noteDeparture(..., 'traded')`, `setTeam` to another team) → in `keyPeople`, `how: 'traded'`, `seasons: 2`.
  - The same player still on your team → not in `keyPeople`.
  - A one-season backup with nothing else → not in `keyPeople`.
  - Your first-round pick (`draft: { teamId: yours, season inside your seasons, round: 1 }`) who never started, now elsewhere → in, `drafted: { round: 1 }`.
  - A player who started for your team only in a season before your appointment → not in.
  - Split season: a player with `splitStats[s][yours]` at backup snaps and a whole-season starter line → not counted as a starter season with you.
  - You change jobs: a starter from your old team, still there → in, `how: 'youLeft'`.
  - Retired: a key player retired whose last `stats` season is `l.season - 1` → in with `how: null`; with last season `l.season - 2` → out.
  - A coach whose `career` has a coordinator season at your team inside your seasons, now on another staff → in, `role` the coordinator role; a position coach under you now a head coach elsewhere → in; a position coach still a position coach elsewhere → out; a coach still on your staff → out.
  - Never more than `FORMER.cap` people; `FORMER.on = false` → `[]`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/engine/formerPeople.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `formerPeople.ts`.** Starter seasons read `seasonRole(league, p, season)`'s share on the line for your team: `splitStats[season][teamId]` when present, else `stats[season]` when `statTeams[season]` is only your team (export a `roleOnLine(league, p, season, line)` from `scouting.ts` that `seasonRole` now calls, so the share rule lives once). Captain: `captainSeasons` inside your seasons at that team. First-round trade and big signing: the user GM's `deals` (`kind: 'trade'` whose `got.players` holds him and some `gave.picks` round 1; `kind: 'sign'` for him). How he left: his latest `left` entry for that team, else `'youLeft'` when the appointment there ended. Coaches: `career` rows at your team inside your seasons; head coach and coordinator rows weigh in, a position coach only when his current role is coordinator or head coach. A retired player counts while his last `stats` season ≥ `league.season - 1`; a retired coach while his last `career` season ≥ `league.season - 1`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx vitest run src/engine/formerPeople.test.ts src/engine/scouting.test.ts`
Expected: PASS (scouting's tests unchanged).

- [ ] **Step 5: Commit**

```bash
git add src/engine/formerPeople.ts src/engine/formerPeople.test.ts src/engine/scouting.ts
git commit -m "Where are they now: who your key people are"
```

### Task 2: What happened to them

**Files:**
- Create: `src/engine/formerNews.ts`
- Modify: `src/engine/scouting.ts` (extract the stat bar from `seasonNote`)
- Test: `src/engine/formerNews.test.ts`

**Interfaces:**
- Consumes: `KeyPerson`, `findCoach` (Task 1).
- Produces:
  - In `scouting.ts`: `standoutGap(league: League, p: Player, season: number, line: StatLine): { gap: number; words: string; who: string } | null` — the starter's stat gap and words `seasonNote` used (null when not a starter or not `enough`); `seasonNote` calls it and reads the same as before.
  - `type NewsKind = 'award' | 'allLeague' | 'finalMvp' | 'title' | 'playoffs' | 'standout' | 'headCoach' | 'joinedStaff' | 'promoted' | 'moved' | 'retired' | 'comeback' | 'facesYou'`.
  - `type FormerNews = { kind: NewsKind; size: number; teamId: number | null; award?: AwardKey; words?: string; round?: PlayoffRound; gameId?: number }` (`size` ranks news: award 10, finalMvp 9, title 9, allLeague 8, headCoach 8, retired 6, playoffs 5, standout 5, comeback 4, promoted 4, joinedStaff 4, moved 3, facesYou 3).
  - `seasonNews(league: League, k: KeyPerson, season: number): FormerNews[]` — everything about him in that season, biggest first.
  - `NOTE_KINDS: readonly NewsKind[] = ['award', 'allLeague', 'retired', 'headCoach', 'joinedStaff', 'facesYou']`.
  - `momentNow(league: League, k: KeyPerson): FormerNews | null` — a note-worthy moment that is new at this step: awards and All-League in the playoffs once `league.awards` holds this season; retired and headCoach and joinedStaff in the offseason (`OFFSEASON_PHASES`) of the league year it happened; facesYou in the regular season when next week's game is against his team, he started his team's last game, and it is the first meeting since he left you.

- [ ] **Step 1: Write the failing tests** in `formerNews.test.ts`, scenes by hand:
  - A key player who won `mvp` in `league.awards` for the season → `seasonNews` has `{ kind: 'award', award: 'mvp' }` first; in the playoffs phase `momentNow` returns it; in the regular season it returns null.
  - First-team All-League → `allLeague`; second team → no `allLeague`.
  - His team is `history[...].championId` → `title`; a playoff team that lost in the divisional round → `playoffs` with that round.
  - A starter's line well above average (`standoutGap` gap ≥ 1.5) → `standout` with `words`; a line at the average → none.
  - A player with an `InjuryRecord` of `weeks ≥ 8` the season before, a starter this season → `comeback`.
  - Retired last offseason → `retired` in `seasonNews(…, league.season - 1)` and `momentNow` in the `resign` phase; a slimmed retired player (run `slimRetired`) reads without throwing.
  - A key coach now `role: 'headCoach'` with `since === league.season` → `headCoach`; a former player of yours now on a staff (`Coach.playerId`) → `joinedStaff`.
  - facesYou: next week's game is against his team and he started his team's last game → `momentNow` returns `facesYou`; a second meeting the same season → null.
  - `seasonNote` returns the same sentence as before for a starter fixture (regression).
  - No fact here reads ratings: a test sets `p.ratings` to all 1s and to all 20s and `seasonNews` is the same.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/engine/formerNews.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `standoutGap` in `scouting.ts` (seasonNote keeps its words) and `formerNews.ts`.**

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx vitest run src/engine/formerNews.test.ts src/engine/scouting.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/formerNews.ts src/engine/formerNews.test.ts src/engine/scouting.ts
git commit -m "Where are they now: what happened to them, from public facts"
```

### Task 3: The letter and the notes

**Files:**
- Create: `src/engine/formerMail.ts`, `src/engine/formerVoice.ts`
- Modify: `src/engine/inbox.ts` (the `MailSubject` union, `mailSubject`, `deliverMail`), `src/engine/letterRules.ts` (`LETTER_FILES`)
- Test: `src/engine/formerMail.test.ts`

**Interfaces:**
- Consumes: `keyPeople`, `personKey`, `findCoach` (Task 1); `seasonNews`, `momentNow`, `NOTE_KINDS`, `FormerNews` (Task 2).
- Produces:
  - `LETTER: { min: 3; max: 6 }`, `NOTES: { perYear: 4 }`.
  - `formerLetterMail(league: League, have: Set<string>): Draft[]` — in phase `'complete'` only, once a league year.
  - `formerNoteMail(league: League, have: Set<string>): Draft[]` — any phase but `'complete'`; at most one draft.
  - `MailSubject` gains `{ kind: 'former'; season: number }`, read from ids starting `former:`.
  - In `formerVoice.ts`: line banks `OPEN` (the letter's first sentence, on the season), `WHO` (who he was to you: drafted, starter years, captain, coordinator; by `how`), `WHAT` (one bank per `NewsKind`), `NOTE_OPEN` (a note's first sentence per note kind), each `Line<Facts>` with at least three lines in a typical case.

- [ ] **Step 1: Write the failing tests** in `formerMail.test.ts`, on scenes from Tasks 1 and 2:
  - Phase `'complete'` with four key people with news → one draft, id `former:{season}`, `director` as sender, category `'scouting'`, a `report` section with one row a person (`playerId` on a player's row, `coachId` on a coach's), `covered` holding `former:{season}:{person}:{kind}` for each told item.
  - Eight key people with news → six rows, the biggest `size × weight` first.
  - One key person with news → one row; none with news → no letter; no key people → no letter.
  - A moment already in `toldKeys` (a note told it) is not a row, unless the person has other news.
  - `formerNoteMail` in the playoffs after awards with a key MVP → one note, id `former:{season}:n:p{id}:award`; called again the same step → nothing (`have`); a second key person's All-League the same step → still one note, and the All-League is a row in the yearly letter.
  - Five note moments across one league year → four notes.
  - `!employed(league)` → nothing from either.
  - `needsYou` on both is false; `mailSubject` reads `{ kind: 'former', season }`.
  - Every sentence of a letter and a note passes `letterBreaks` and `wordBreaks`, and no sentence repeats within the letter.
  - A slimmed retired key person's row reads his career ("seasons with us", in all) without throwing.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/engine/formerMail.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `formerMail.ts` and `formerVoice.ts`,** shaped like `watchMail.ts`: `seasonSaid(league, sender.from, 'former:')`, `markLetter(said)`, every sentence through `say` with `aroundShape(league, said)`. A row's note: a `WHO` sentence then a `WHAT` sentence for his biggest untold news. Pick people by `size × weight` of their biggest untold news. A note is two or three sentences: `NOTE_OPEN` then `WHO`. Actions: a player's row `{ kind: 'player', playerId }`, a coach's `{ kind: 'coaches' }`. Wire both into `deliverMail` beside `watchAlertMail` (the letter in `'complete'`, the note in every phase), add the subject to `mailSubject`, list both files in `LETTER_FILES`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx vitest run src/engine/formerMail.test.ts src/engine/letterRules.test.ts src/engine/inbox.test.ts`
Expected: PASS.

- [ ] **Step 5: Add the range test.** In `src/engine/voiceRange.test.ts`, a case for `WHO` and for `WHAT.standout` with typical facts: at least three lines fit. (The director has one voice, so no style split: assert the count only, with a `bankCount` helper beside `bankRange`.)

Run: `npx vitest run src/engine/voiceRange.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/engine/formerMail.ts src/engine/formerVoice.ts src/engine/formerMail.test.ts src/engine/inbox.ts src/engine/letterRules.ts src/engine/voiceRange.test.ts
git commit -m "Where are they now: the director's yearly letter and notes"
```

### Task 4: Over whole seasons

**Files:**
- Create: `src/engine/former.season.test.ts`, `scripts/former-letters.ts`
- Modify: `package.json` (script `"former-letters": "tsx scripts/former-letters.ts"`)

**Interfaces:**
- Consumes: everything above; `playWeek` (`league.ts`), `advanceOffseason(l, { autoUser: true })` (`offseason/`), `deliverMail` (`inbox.ts`).

- [ ] **Step 1: Write `former.season.test.ts`** (slow, like `snnWeek.season.test.ts`: a `tick` between steps). Play four seasons with offseasons, `deliverMail` after every step, and a twin league that never files mail. Assert:
  - never two `former:` notes in one step, never more than four in one league year, none in a step that filed the letter;
  - every letter has 3–6 rows from the third season on;
  - no `former:` key in `covered` twice across the save;
  - every sentence passes `letterBreaks`; no sentence twice within a league year from this sender;
  - both leagues' game scores are identical, season by season (mail moves nothing).

- [ ] **Step 2: Run it**

Run: `npx vitest run src/engine/former.season.test.ts`
Expected: PASS. If a cap fails, the fault is in Task 3's code, not the assertion.

- [ ] **Step 3: Write `scripts/former-letters.ts`**: `[seed] [--seasons n]` (defaults `former-preview`, 6); plays like `scripts/coach-letters.ts`, writes every letter and note to `.check/former-letters.md`, headed by counts a season (key people, letter rows, notes) for three seeds when `--counts` is given.

- [ ] **Step 4: Run it once** and read the words.

Run: `npm run former-letters`
Expected: `.check/former-letters.md` written, letters from season 2 or 3 on.

- [ ] **Step 5: Commit**

```bash
git add src/engine/former.season.test.ts scripts/former-letters.ts package.json
git commit -m "Where are they now: a season test and the preview"
```

### Task 5: Tune and ship

**Files:**
- Modify: `src/engine/formerPeople.ts` (`FORMER`), `src/engine/formerNews.ts` (sizes, if needed), `docs/MVP.md`, `src/ui/changelog.ts`, `package.json` (version), `CLAUDE.md` (one architecture line and the `former-letters` command)

- [ ] **Step 1: Tune.** Run `npm run former-letters -- --seasons 6 --counts` and move `FORMER`'s weights and `minWeight` until, for three seeds: 8–15 key people after season five in one job; 2–4 notes a league year from season three; 3–6 letter rows from season three. Stop as soon as all three seeds land inside; if a target can't be reached in five rounds, stop and report the numbers to the owner.

- [ ] **Step 2: Read the words** in `.check/former-letters.md` against the house rules; run `npm run letters -- former` and fix anything flagged.

- [ ] **Step 3: Ship notes.** Bump `package.json` to `0.5.4`; changelog entry (title ≤ 40 characters, e.g. "Where are they now", one or two sentences ≤ 200); in `docs/MVP.md`'s "Full news and media outlets" line, add the director following your former players and coaches; in `CLAUDE.md`, one line under `inbox.ts` for `formerPeople.ts`/`formerNews.ts`/`formerMail.ts` and the `npm run former-letters` command.

- [ ] **Step 4: Check.** `npm run typecheck`, `npx vitest run src/engine/former src/engine/letterRules.test.ts src/engine/voiceRange.test.ts src/ui/changelog.test.ts`, `npm run format`.
Expected: all pass.

- [ ] **Step 5: Commit and push**

```bash
git add -A
git commit -m "Where are they now: tuned, version 0.5.4"
git push -u origin claude/fervent-fermi-g1gspz
```
