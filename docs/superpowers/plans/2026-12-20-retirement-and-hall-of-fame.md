# Retirement, the Record Book and the Hall of Fame Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A retiring player writes to you in his own voice, the record book opens with the NFL's real marks (by number,
city and year), and a Hall of Fame of real founders plus a class voted each year from the league's retired players,
head coaches and general managers.

**Architecture:** Mail-side and record-keeping only. The player's voice is saved on him at retirement (`farewell`), his
letter is assembled from hand-written lines through `say`; real records and founders are constants in a data file;
the Hall vote is the one new draw (its own stream, at the step that schedules the final) and is stored in
`League.hall`. Screens read everything through pure engine readers.

**Tech Stack:** TypeScript engine (`src/engine/`), React screens (`src/ui/`), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md` (approved). The owner approved the
sample letters reproduced in Task 2; read the spec before starting any task.

## Global Constraints

- Branch `claude/amazing-lamport-91jwhh`; one PR at the end, opened only when the owner asks.
- Nothing in the sim reads `League.hall`, `Player.farewell` or `data/history.ts`. The vote draws only from
  `new Rng(\`${league.seed}:hall:${season}\`)`.
- `SAVE_VERSION` 110 → 111 with a `migrate.ts` step that sets `league.hall ??= []` and nothing else. `League` stays plain JSON.
- `package.json` 0.5.12 → 0.5.13, one `src/ui/changelog.ts` entry, a `docs/MVP.md` line, "a hall of fame" off
  `docs/GAME_DESIGN.md`'s "Later" list.
- Every letter line follows `docs/NEWS.md` "Words in a letter"; every new file that words a letter joins
  `LETTER_FILES` in `letterRules.ts` (`quotes: true` where a person speaks). SNN stories pass `ruleBreaks`
  (`storyRules.ts`): two numbers a sentence, no sentence twice a league year.
- No real name anywhere, comments included. Never "Super Bowl", "AFC/NFC", NFL nicknames or logos. Real holders are a
  key (`wr80sf`), a position, a jersey number, cities as they were then, and years.
- Fog of war: no rating, trait or scout read appears in or decides anything here. The saved personality only picks
  words.
- Hall numbers (the owner's): wait 3 seasons; ballot 10 years at most, off under 5%; 48 voters, 39 (80%) elect; ballot
  15 players and 5 coaches/GMs; class 7 players and 2 coaches/GMs at most. Your own GM is never a candidate.
- Players are "players", never "men"; a team, never a club, on screens and in letters. American spelling.
- Local checks only (CLAUDE.md): `npm run typecheck`, the tests a task touches (`npx vitest run <file>`),
  `npm run format` before each commit. No `npm run check`. Commits end with the session's attribution lines.

## Review Focus

1. **An old save's veteran retiring** (no `farewell`, stats only from 2026, eleven seasons of experience): the letter
   is in the plain voice, the card says "Since 2026", no ",," and no crash. Test in Task 3.
2. **A tie at the class cap** (eight players clear 39 votes, two tied for seventh): exactly seven go in, the tie broken
   by the stronger case then the lower id, the eighth stays on the ballot. Test in Task 8.
3. **Your own GM retires or is fired**: never on a ballot, never in the Hall, even with titles. Test in Task 8.
4. **A save migrated during the final's week** (the hook already ran in v110): that season still votes, once, when the
   season finishes. Test in Task 8.
5. **A player who became a head coach**: elected as a player, he is not put on the coaches' ballot as well; one
   plaque, one pill. Test in Task 8.

---

### Task 1: Save the player's voice at retirement

**Files:**
- Modify: `src/engine/types.ts` (Player), `src/engine/roster.ts` (`RETIRED_KEEP`), `src/engine/offseason/index.ts`
  (the retirement roll in `beginOffseason`), `src/engine/personnel/futures.ts` (camp retirements, ~line 134)
- Create: `src/engine/farewell.ts` (this task adds only `saveFarewell` and `farewellVoice`)
- Test: `src/engine/farewell.test.ts`

**Interfaces:**
- Produces: `Player.farewell?: { voice: PersonalityName; season: number; camp?: true }`;
  `saveFarewell(league: League, p: Player, camp = false): void` (sets `p.farewell = { voice: personalityOf(trueCharacter(p)), season: league.season }`,
  plus `camp: true` from the camp path, called before `slimRetired`; `camp` is my addition to the spec's shape so the
  new league year's mail can leave camp retirees out without guessing from the phase); `farewellVoice(p: Player): PersonalityName | null` (null for old saves: the plain voice).

- [ ] **Step 1: Write the failing tests** in `farewell.test.ts`:
  - `it('keeps the voice through slimming')`: `createLeague({ seed: 'farewell-1' })`, play to `complete`, `beginOffseason`;
    every player with `retired` set this league year has `farewell.voice` in `PERSONALITY_NAMES` and
    `farewell.season === league.season`, and has no `traits`.
  - `it('gives camp retirees a voice too')`: a player retired through the futures path (call the function at
    `personnel/futures.ts:134` on a built scene) has `farewell` with `camp: true`.
  - `it('reads null for an old save')`: `farewellVoice({ ...p, farewell: undefined })` is `null`.
- [ ] **Step 2:** `npx vitest run src/engine/farewell.test.ts` fails (no `farewell`).
- [ ] **Step 3:** Add the field (documented: read only by the letter writers), add `'farewell'` to `RETIRED_KEEP`, call
  `saveFarewell` at both retirement sites before slimming. Confirm with `git grep "retirePlayer("` that no third site
  exists; if one does, call it there too.
- [ ] **Step 4:** The test passes; `npm run typecheck` clean.
- [ ] **Step 5:** Commit `Save a retiring player's voice`.

### Task 2: The farewell words

**Files:**
- Create: `src/engine/farewellLines.ts` (whole lines by personality and slot), and extend `src/engine/farewell.ts`
- Modify: `src/engine/letterRules.ts` (`LETTER_FILES` gains both files, `quotes: true`)
- Test: `src/engine/farewell.test.ts`, `src/engine/letterRules.test.ts` (unchanged; it now reads the new files)

**Interfaces:**
- Consumes: `farewellVoice` (Task 1); `say`, `Line`, `seasonSaid` (`voice.ts`); `seasonRole` (`scouting.ts`);
  `coachOfPlayer` (`coaching.ts`); `playerHonors` (`awards.ts`).
- Produces:
  - `type FarewellCase = 'oneTeam' | 'title' | 'captain' | 'starter' | 'hurt' | 'coaching' | 'drafted'`
  - `interface FarewellFacts { voice: PersonalityName | null; cases: FarewellCase[]; seasons: number; withUs: number;
    city: string; team: string; draftYear?: number; titleYear?: number; captainYear?: number; starterYear?: number;
    concussions?: number; coachRole?: string; coachCity?: string }` (words and plain numbers only)
  - `type FarewellSlot = 'subject' | 'open' | 'moment' | 'close' | 'elected' | 'electedMoment' | 'electedClose'`
  - `FAREWELL_LINES: Record<PersonalityName, Partial<Record<FarewellSlot, Line<FarewellFacts>[]>>>` and
    `FAREWELL_PLAIN: Record<FarewellSlot, Line<FarewellFacts>[]>` in `farewellLines.ts`
  - `heldRole(league: League, p: Player, teamId: number): boolean` — a starter season for `teamId` (`seasonRole`
    role `'starter'`), any honor from `playerHonors` in a season he ended with `teamId`, a captaincy there
    (`captainSeasons`), or four or more seasons with `teamId` (`statTeams`)
  - `farewellFacts(league: League, p: Player, teamId: number): FarewellFacts` — cases most specific first:
    `hurt` (`retiredConcussions` ≥ 1) always first when true, then `coaching` (`coachOfPlayer`), `oneTeam` (every
    season with `teamId`), `title`, `captain`, `starter`, `drafted`
  - `retirementLetter(league: League, p: Player, teamId: number): { subject: string; body: string }` — subject from
    the `subject` slot; body two or three paragraphs: `open` (the news), at most two `moment` lines (one per case,
    in case order), `close`; each through `say` with key `retirement:${season}:${p.id}` and a slot per part,
    recent = `seasonSaid` for the sender
  - `backupNote(league: League, players: Player[], teamId: number): { subject: string; body: string }`
- The voices are the personalities `playerQuoteLines.ts` already speaks in (one voice per player across the game);
  the lines live in their own file so `npm run quotes`' bank and checks are untouched.
- Approved samples (the owner read these; match their tone and length):
  - Company Man: "I wanted you to hear it from me first. I'm retiring." / "Buffalo drafted me in 2023, and I never
    played anywhere else. I'm proud of that." / "Thank you for everything."
  - Quiet Pro: "I'm retiring. Eight seasons is enough for me." / "Thank you for letting me play all of them in Buffalo."
  - Fiery Competitor: "I'm retiring. I hate leaving without a title, but I can't play the way this team needs
    anymore." / "I played eight seasons in Buffalo, and I gave the team everything I had."
  - Easygoing, a one-season starter: subject "Ten seasons is enough"; "I'm retiring after ten seasons. I only had three
    of them in Buffalo, but I started every game for you in 2027, and that's the year I'll remember." / "Thanks for the chance."
  - Born Leader, concussions: "I'm retiring. I've had three concussions, and the doctors and I agree it's time to
    stop." / "Please thank the trainers for me. They looked after me every time. Being voted a captain here in 2029
    is what I'm proudest of."
  - Elected: "I got the call today. I'm in the Hall of Fame." / "Buffalo drafted me and gave me the ball for six
    years. The offensive line earned this as much as I did." / "I hope you'll be there when I get my jacket."
  - Head coach's note: subject "Four more players retire"; "Ty Reynolds, Drake Roberts, Eli Parker and Zavier Newton
    have retired. All four were backups with us in 2026."
- Coverage rule (spec, "Left to the builder"): every personality has at least one line with no condition in
  `subject`, `open` and `close`, `FAREWELL_PLAIN` has one in every slot, and every `FarewellCase` has at least one
  `moment` line somewhere (plain included). `hurt` lines put health first in every voice. Slots only for facts:
  `{city}`, `{team}`, `{seasons}`, `{year}`, `{n}`, `{role}`. No line recites a stat total or an honor's name.

- [ ] **Step 1: Write the failing tests** in `farewell.test.ts`:
  - `it('covers every voice and case')`: the coverage rule above, by iterating `PERSONALITY_NAMES`, the slots and the
    cases.
  - `it('writes every built letter to the house rules')`: on the league from Task 1, for every retiree and every
    voice (override `farewell.voice` in turn), `retirementLetter`'s body and subject have `letterBreaks(text)`
    empty, no `,,` or `..`, no `p.firstName`/`p.lastName` in the subject, and the body contains `I` and never
    `he ` as its own subject (regex `/\b(He|he) (was|played|retires)/` absent).
  - `it('puts health first')`: a retiree with `retiredConcussions = 3` has a body whose first paragraph contains
    `concussion`.
  - `it('says coaching next only when he coaches')`: `coaching` in `cases` iff `coachOfPlayer(league, p.id)`.
  - `it('writes one note for the backups')`: `backupNote` with four players names all four in its first sentence,
    `letterBreaks` empty; with one player the subject is singular.
- [ ] **Step 2:** The tests fail (no exports).
- [ ] **Step 3:** Write `farewellLines.ts` (about four lines a slot per voice is enough: the bank's depth, not
  breadth, is what keeps a letter fresh within a league year) and the functions above in `farewell.ts`. Lists of
  names join with commas and "and" (reuse the joiner other letters use: `git grep "function listWords\|function andList"`).
- [ ] **Step 4:** `npx vitest run src/engine/farewell.test.ts src/engine/letterRules.test.ts` passes. Run
  `npm run letters` and read the new lines at the top of `.check/letters.txt`.
- [ ] **Step 5:** Commit `Retirement letters in the player's own voice`.

### Task 3: Retirement mail and its card

**Files:**
- Modify: `src/engine/inbox.ts` (`newYearMail`; delete `careerWords`; `MailSubject` gains
  `{ kind: 'retiredNote'; season: number }` keyed `retired:${season}`; `memberTitle`, `threadLabel`, `mailSubject`)
- Modify: `src/engine/stats.ts` (career totals by position), `src/ui/mail.tsx` (`RetirementCards` → his career card)
- Test: `src/engine/inbox.test.ts` (the retirement count at ~line 339), `src/engine/farewell.test.ts`,
  `src/ui/retirementCard.test.tsx` (new)

**Interfaces:**
- Consumes: `heldRole`, `retirementLetter`, `backupNote` (Task 2).
- Produces: `CAREER_TOTALS: Record<Position, StatKey[]>` in `stats.ts` (QB passYds, passTd; RB rushYds, rushTd; WR and
  TE rec, recYds, recTd; DT and EDGE sacks; LB tackles, sacks; CB and S defInt; K fgMade; P punts; OL none) and
  `MAIN_STAT: Record<Position, StatKey | null>` (passYds, rushYds, recYds, recYds, null, sacks, sacks, tackles,
  defInt, defInt, fgMade, punts) — Task 8's rank term reads `MAIN_STAT`;
  `bestSeason(p: Player, key: StatKey): { season: number; value: number } | null`.
- Mail: a role player's letter keeps the id `retirement:${season}:${p.id}`, `from` is `playerSender(p).from`,
  `category: 'retirement'`; the backups' note is one message `retired:${season}` from `headCoach(league)`. Neither
  needs you. Old saves' one-player notes still fold (`FOLDED`), the fold label stays "N players retire", and
  `memberTitle` returns the player's name for a new letter (its subject no longer ends in "retires").
- The card (screen words, `docs/UI.md`): eyebrow "His career · {pos} · No. {jersey}"; rows: his team with you and the
  years, how he came ("first round, 2023" or "signed in 2027"); "Since 2026" as the row label when his
  `experience` exceeds his seasons in `stats`, else "Career": games and `CAREER_TOTALS`, best season by `MAIN_STAT`;
  "Honors" from `honorBadges`; a "Hall of Fame" row left for Task 9. Numbers through `toLocaleString('en-US')`.

- [ ] **Step 1: Write the failing tests:**
  - `inbox.test.ts`: replace the count check with: letters `retirement:` = retirees with `heldRole` for the user
    team; one `retired:` note iff any retiree without a role; no message body contains `,,`.
  - `farewell.test.ts`, `it('writes an old save veteran in the plain voice')` (Review Focus 1): a retiree with
    `farewell` deleted, `experience` 11 and stats only from the league's first season gets a letter with
    `letterBreaks` empty and no `,,`.
  - `retirementCard.test.tsx`: `renderToStaticMarkup` of the mail card for that veteran contains `Since 2026` and
    `His career`; for a drafted-in-league player it contains `Career` and his draft round.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Rewrite `newYearMail`: retirees who finished last season with you and retired at the new league year
  (`farewell` without `camp`; an old save's retiree has no `farewell` and keeps today's rule), split by `heldRole`; one
  `retirementLetter` each, one `backupNote` for the rest. Add the subject kind and card.
- [ ] **Step 4:** The three test files pass; `npm run typecheck` clean. Run `npm run mail-preview` and
  `npm run screens -- --mail retirement,retired` and look at both.
- [ ] **Step 5:** Commit `Retirement mail: letters for the players who mattered, one note for the rest`.

### Task 4: SNN's retirement tile

**Files:**
- Modify: `src/engine/publicStanding.ts`, `src/engine/snnDays.ts` (`yearCandidates`, `DAY`), `src/engine/snnDayVoice.ts`
- Test: `src/engine/snnDays.test.ts` (or the existing big-day test; `git grep -l yearCandidates src/engine/*.test.ts`)

**Interfaces:**
- Produces: `careerStanding(l: League, p: Player): { named: boolean; worth: number }` in `publicStanding.ts` — named on
  any season award or All-League pick, a top-five season in a `LEADER_CATEGORIES` count stat, or
  `DAY.retiredStarts` (6) seasons as a starter; worth ranks them. `DAY.retiredTiles` (1): retirement tiles a page.
- A `DayCandidate` with `day: 'year'`, `angle: 'retired'`, `tier: 3`, `playerId`, `clubId` his last team,
  key `retired:${season}:${p.id}`; it never leads (keep it off the lead the way `cutDay` keeps the mentor tile).
  `writeDayStory` writes it: headline "{Surname} retires at {age} after {n} seasons in {city}"; paragraph one who he
  was and his top honors; paragraph two his main totals and his All-League count. Model: the spec's example page,
  section 5. The Hall ballot sentence comes in Task 9.

- [ ] **Step 1: Write the failing test** `it('tells one star retirement in the new league year')`: on a league played
  to a new league year with a named retiree, `dayCandidates(l, 'year', new Set())` holds one `retired` candidate for
  the best `careerStanding`; the edition from `dayMail` has at most `DAY.retiredTiles` retired stories, none as the
  lead, each with `ruleBreaks` empty.
- [ ] **Step 2:** It fails.
- [ ] **Step 3:** Implement; candidates offered: the top `DAY.offered` named retirees by worth.
- [ ] **Step 4:** The test passes; `npm run editions -- --days` and read the tile in `.check/day-editions.md`.
- [ ] **Step 5:** Commit `SNN tells a star's retirement`.

### Task 5: The real history data

**Files:**
- Create: `src/engine/data/history.ts`
- Test: `src/engine/data/history.test.ts`

**Interfaces:**
- Produces:
  - `REAL_CATEGORIES = ['passYds','passTd','rushYds','rushTd','rec','recYds','recTd','sacks','defInt','fgMade'] as const`
    and `type RealCategory`
  - `interface RealMark { holder: string; category: RealCategory; span: 'season' | 'career'; value: number;
    position: Position; jersey: number; cities: string[]; from: number; to: number; source: string }`
    (a season mark has `from === to`)
  - `interface Founder { key: string; position: Position; jersey: number; cities: string[]; from: number; to: number;
    titles: number; firstTeam: number; mvps: number; dpoys: number; image?: string; source: string }`
  - `REAL_RECORDS: readonly RealMark[]`, `FOUNDERS: readonly Founder[]`
  - `realMarks(category: RealCategory, span: 'season' | 'career'): RealMark[]` sorted by value, ties earlier first
  - `cityColor(league: League, city: string): string` — the color of our team in that city (`team.city === city`),
    else `var(--muted)`; Oakland, St. Louis, San Diego and other gone cities fall to neutral
- Compile by hand, regular season through the 2025 season, the top five of each category and span, ties kept
  (sacks from 1982). Check every value against Pro Football Reference's leader pages; honors (titles as league
  championships, the AP's first team All-Pro, AP MVP, AP Defensive Player of the Year) against the Hall of Fame's or
  PFR's player pages, with the page in `source`. The research can go to a `web-fetch` agent; facts already checked:
  5,477 and 55 (No. 18, Denver, 2013); 2,105 (No. 29, Los Angeles, 1984); 23 sacks (No. 95, Cleveland, 2025, active);
  22.5 (No. 92, New York, 2001) and (No. 90, Pittsburgh, 2021); career 1,549 catches, 22,895 yards, 197 TDs (No. 80,
  San Francisco, Oakland, Seattle, 1985–2004; 3 titles, 10 first teams); 18,355 rushing yards, 164 TDs (No. 22,
  Dallas, Arizona, 1990–2004; 3 titles, 4 first teams); 200 sacks (No. 78, Buffalo, Washington, 1985–2003; 2 DPOY).
- Founders: one per retired holder of a category's first place (season or career), about a dozen; an active holder
  has marks but no `Founder`. Keys are position + jersey + first city (`wr80sf`); no name anywhere.

- [ ] **Step 1: Write the failing tests** in `history.test.ts`:
  - every `REAL_CATEGORIES` × span has at least five marks, each with `source` set and `from <= to`;
  - every founder holds the first place of at least one list (`realMarks(c, s)[0].holder === f.key`), and every
    first-place holder whose `to < 2025` is a founder;
  - no string in the file's exports contains a capitalized two-word name (regex over `JSON.stringify` of both lists,
    allowing only the cities in use);
  - `cityColor(createLeague({seed:'h'}), 'Denver')` is Denver's team color; `'Oakland'` is neutral.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Compile the data; write the two helpers.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `The NFL's records through 2025, unnamed`.

### Task 6: The record book (career view and real rows)

**Files:**
- Modify: `src/engine/stats.ts`, `src/ui/screens/Stats.tsx` (`Records`)
- Test: `src/engine/stats.test.ts` (or the records test: `git grep -l seasonRecords src`), `src/ui/ui.test.ts` if a
  screen contract needs it

**Interfaces:**
- Consumes: `realMarks`, `RealMark`, `cityColor`, `FOUNDERS` (Task 5).
- Produces: `careerRecords(league: League, category: LeaderCategory, limit = 10): CareerRecordRow[]` with
  `CareerRecordRow { player: Player; value: number; from: number; to: number }`;
  `type BookRow = { real: RealMark } | { season: RecordRow } | { career: CareerRecordRow }`;
  `recordBook(league: League, category: LeaderCategory, span: 'season' | 'career', limit = 10): BookRow[]` — real and
  league rows merged by value, a tie the earlier year first (a real mark before a league player's equal), real rows
  only for `REAL_CATEGORIES`.
- The Career view lists the count categories only (a rate needs a career minimum the spec does not set).
- Screen: a "Single season / Career" switch in the panel's header (a segmented control already used on the Stats
  screen; `git grep "segmented" src/ui/screens/Stats.tsx`), the view in the route only if other Stats switches keep
  theirs there. A real row: a jersey tile (`--c1` from `cityColor` of its first city, the number in it), "Denver ·
  2013" or "San Francisco, Oakland, Seattle · 1985–2004"; a founder's row opens `#/stats/hall` at his plaque
  (`id="plaque-{key}"`; Task 10 makes the anchor). League rows as today.

- [ ] **Step 1: Write the failing tests:** `careerRecords` ranks retired and active players by career total;
  `recordBook(l, 'passYds', 'season')[0]` is the real 5,477; a league season set to exactly 5,477 ranks right after
  the real one; `recordBook(l, 'tackles', 'season')` holds no real row.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Implement and wire the screen.
- [ ] **Step 4:** Tests pass; `npm run typecheck`; `npm run screens -- --routes stats/records` and look.
- [ ] **Step 5:** Commit `The record book opens with real history`.

### Task 7: SNN's record story

**Files:**
- Modify: `src/engine/snnWeek.ts` (a candidate source), `src/engine/snnVoice.ts` (its writer)
- Test: `src/engine/snnWeek.test.ts`

**Interfaces:**
- Consumes: `recordBook` (Task 6).
- Produces: `recordCandidates(l: League, week: number, have: Set<string>): Candidate[]`, `angle: 'record'`,
  `record: { playerId: number; category: LeaderCategory; span: 'season' | 'career'; value: number; passed: BookRow }`.
- My call on "a record" (the spec leaves the bar open): a story when a league player moves into the merged book's top
  five; tier 1 when he takes first place, tier 3 otherwise. A career mark the week he passes it; a season mark in the
  edition of the regular season's last week. `passed` is the best row he moved past. Key
  `record:${season}:${span}:${category}`: one story a record a season. The sentence names a real mark by number, city
  and year ("He passed the 5,477 yards No. 18 threw for in Denver in 2013") and a league mark by the player's name.

- [ ] **Step 1: Write the failing tests:** a scene with a player's season stats set past the real fourth-best
  passing season at week 18 gives one `record` candidate whose `passed.real.value` is that mark; the written story
  contains "No. " and the city and has `ruleBreaks` empty; the same scene a second time in the season gives none.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Implement; read the player's totals the way `seasonRecords` and `careerRecords` do.
- [ ] **Step 4:** Tests pass; `npx vitest run src/engine/snnWeek.season.test.ts` still passes.
- [ ] **Step 5:** Commit `SNN reports a record falling`.

### Task 8: The Hall vote

**Files:**
- Create: `src/engine/hall.ts`
- Modify: `src/engine/types.ts` (`League.hall?: HallVote[]`), `src/engine/generate.ts` (`SAVE_VERSION = 111`,
  `hall: []` in `createLeague`), `src/engine/migrate.ts` (v111), `src/engine/league.ts` (the hooks)
- Test: `src/engine/hall.test.ts`, `src/engine/migrate.test.ts`

**Interfaces:**
- Consumes: `MAIN_STAT`, `careerLine` (`stats.ts`), `playerHonors`, `coachRecord`, `gmRecord`, `seasonRole`.
- Produces:
  - `HALL` (tunable, Task 11 sets the final values): `{ on: true, wait: 3, years: 10, dropBelow: 0.05, voters: 48,
    elect: 39, ballotPlayers: 15, ballotStaff: 5, classPlayers: 7, classStaff: 2, floor: 8, mid: 20, spread: 3.5,
    weights: { mvp: 10, opoy: 7, dpoy: 7, finalMvp: 3, roy: 1.5, comeback: 1, allLeague1: 4, allLeague2: 2,
    month: 0.3, week: 0.05, title: 1.5, starter: 0.5, preRecord: 0.25, captain: 0.3, rank1: 4, rank3: 3, rank10: 1.5 } }`
  - `type HallKind = 'player' | 'coach' | 'gm'`
  - `interface HallCandidate { kind: HallKind; id: number; votes: number; year: number }`
  - `interface HallVote { season: number; classOf: number; ballot: HallCandidate[]; elected: HallCandidate[] }`
  - `lastSeason(league: League, kind: HallKind, id: number): number | null`
  - `playerCase(league: League, p: Player): number`, `coachCase(league: League, c: Coach): number`,
    `gmCase(league: League, gm: GeneralManager): number`
  - `yesChance(score: number): number` = `1 / (1 + Math.exp(-(score - HALL.mid) / HALL.spread))`
  - `holdVote(league: League): HallVote | null` — idempotent by `season`; null when `!HALL.on`
  - `hallMember(league: League, kind: HallKind, id: number): { classOf: number; firstBallot: boolean; share: number } | null`
  - `hallMembers(league: League): Array<HallCandidate & { classOf: number; firstBallot: boolean }>`
- Rules (spec, "Eligibility", "The case", "The vote"):
  - Eligible in season `last + HALL.wait` through `last + HALL.wait + HALL.years - 1`, while retired; `year` on the
    ballot = `season - (last + HALL.wait) + 1`. Off for good after a vote under `dropBelow` of `voters`.
  - Players: retired, one season or more in `stats`. Head coaches: in `league.retiredCoaches` with one season as a head
    coach. GMs: `gm.retired` and `id !== league.userGmId`. A coach already in the Hall as a player is skipped.
  - The case uses public records only; titles count with eight or more games for the champion that season; a season
    before the record is `experience - seasons in stats`; the rank term compares league careers at `MAIN_STAT` among
    retired and active league players (OL none); K and P all-League picks count half (my starting fix for the
    punter problem; Task 11 tunes it).
  - The ballot: eligible cases ≥ `floor`, strongest first, capped by kind; candidates past their first year return
    unless dropped. Each candidate's votes: `HALL.voters` draws of `rng.chance(yesChance(case))` on
    `new Rng(\`${league.seed}:hall:${league.season}\`)`, in ballot order. Elected: votes ≥ `elect`, most votes first,
    ties by the stronger case then the lower id, capped by kind. `classOf = season + 1`.
- Hooks in `league.ts`: `holdVote(league)` right after `scheduleNextRound(league)` in the playoffs branch when it
  returns with a FINAL scheduled, and again at the start of `finishSeason` (idempotent: Review Focus 4).

- [ ] **Step 1: Write the failing tests** in `hall.test.ts` (build scenes: retire players by `retirePlayer`, set their
  `stats`, `statTeams` and awards, move `league.season`):
  - `it('waits three seasons')`: a player whose last season is S is not on the ballot voted in S+2 and is in S+3.
  - `it('elects at 80 percent')`: `yesChance(60) > 0.999`, `yesChance(HALL.mid) === 0.5`; a candidate with 39 votes
    is elected and one with 38 is not (stub the votes through a small exported `electFrom(ballot)` helper).
  - `it('caps a class and breaks ties')` (Review Focus 2): eight players at 40+ votes, two tied for seventh → seven
    elected, the stronger case of the tie in.
  - `it('drops a candidate under 5 percent and after ten years')`.
  - `it('never puts your own GM on the ballot')` (Review Focus 3).
  - `it('does not elect a player twice as a coach')` (Review Focus 5): a Hall player who later coached and retired is
    absent from the coaches' ballot.
  - `it('votes once a season, also when migrated in the final week')` (Review Focus 4): `holdVote` twice → one entry;
    a league whose final is scheduled and `hall` emptied still votes when `finishSeason` runs.
  - `it('draws nothing the sim reads')`: `structuredClone` the league, `holdVote`, then the league minus `hall` is
    deep-equal to the clone minus `hall`, and `git grep "from './hall'"` style import check: only `league.ts`, mail
    and UI files import `hall.ts` (read `src/engine` with `fs` like `moduleLoad.test.ts` does).
  - `migrate.test.ts`: a v110 save loads with `hall` `[]` and `version` 111.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Implement `hall.ts`, the type, the save version, the migration and the hooks.
- [ ] **Step 4:** `npx vitest run src/engine/hall.test.ts src/engine/migrate.test.ts` passes; `npm run typecheck`.
- [ ] **Step 5:** Commit `The Hall of Fame vote`.

### Task 9: The Hall's moments

**Files:**
- Create: `src/engine/hallMail.ts` (letters), words in `src/engine/farewellLines.ts` (`elected*` slots, Task 2) and
  `src/engine/hallVoice.ts` (the league office's letter); add both new files to `LETTER_FILES`
- Modify: `src/engine/inbox.ts` (`deliverMail` calls `hallMail`; `MailSubject` kinds `hallClass` keyed
  `hallclass:${season}` and `hallElected` keyed `hall:${classOf}:${kind}:${id}`), `src/engine/snnDays.ts` and
  `src/engine/snnDayVoice.ts` (the cut-down day tile), `src/engine/snnDays.ts` retirement tile (the ballot sentence),
  `src/ui/mail.tsx` (the class letter's table, the Hall row on the retirement card)
- Test: `src/engine/hallMail.test.ts`

**Interfaces:**
- Consumes: `holdVote`, `hallMember`, `hallMembers`, `HallVote` (Task 8); `heldRole`, `farewellVoice` (Tasks 1–2).
- Produces: `hallMail(league: League, have: Set<string>): Draft[]`; `hallLine(league: League, p: Player): string | null`
  ("Hall of Fame, Class of 2035", "On the ballot for the Class of 2034", "Eligible for the Class of 2034" when his
  case clears the floor, else null) for the card and the SNN tile.
- The class letter (spec, "The moments" 1): from the league office, the week of the final, never needs you; names the
  class and its first-ballot members and when they are enshrined, a sentence for each of your former players on the
  ballot ("Dante Griffin, who played his last season for the Blizzard, received 10% of the vote and stays on the
  ballot."), then a table (player, teams, vote). An empty class says so in one sentence and still tables the ballot.
- The elected letter (2): for a player with `heldRole(league, p, league.userTeamId)`, from him in his saved voice; a
  head coach or GM who once worked for your team (`coachRecord`/`gmRecord` seasons there) in the plain voice. "Your
  former players" in the class letter are those with `league.userTeamId` anywhere in `statTeams`.
- Moment 4 (the director's "where are they now" notes): left out, my call. Those letters are tuned to their own bars
  (`FORMER`, `LETTER`, `NOTES`) and a Hall vote there would need its own tuning; the card's Hall line covers it.
- The tile (3): cut-down day of league year `classOf`, `angle: 'hall'`, tier 3, never leads, key
  `hall:${classOf}:enshrined`; "{A} and {B} receive their gold jackets", who they were and what they won, one plain
  quote at most, the gold jacket named once.

- [ ] **Step 1: Write the failing tests:** on a built scene with a vote held, `hallMail` files one `hallclass:` letter
  whose body names every elected member and has `letterBreaks` empty; one `hall:` letter for an elected former
  player of yours, first person, starting with the `elected` open line; nothing for a member who never played for
  you; the cut-down day edition has one `hall` tile with `ruleBreaks` empty; `hallLine` reads each of the three states.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Tests pass, plus `letterRules.test.ts`, `inbox.test.ts`; `npm run mail-preview` and shoot the two
  letters with `npm run screens -- --mail hallclass,hall`.
- [ ] **Step 5:** Commit `Hall of Fame letters and the gold jackets`.

### Task 10: The Hall of Fame tab and the mark

**Files:**
- Create: `src/ui/screens/HallOfFame.tsx`, `src/ui/hall.test.tsx`
- Modify: `src/ui/screens/Stats.tsx` (`StatsTab` gains `'hall'`, a tab after Awards), `src/ui/routes.ts`
  (`STATS_TABS`), `src/ui/screenNames.ts` if tabs are named there, `src/ui/components.tsx` (`PlayerLink`),
  `src/ui/screens/Coaches.tsx` (`CoachLink`, `CoachCard`), `src/ui/gm.tsx` (`GmLink`),
  `src/ui/screens/GeneralManagers.tsx` (`GmCard`), `src/ui/screens/PlayerCard.tsx` (`RetiredCard`), `src/styles.css`

**Interfaces:**
- Consumes: `FOUNDERS`, `REAL_RECORDS`, `cityColor` (Task 5); `hallMembers`, `hallMember`, `league.hall`, `playerCase`,
  `lastSeason`, `HALL` (Task 8).
- Produces: `HallMark` component (`<span className="tag-pill hall">HOF</span>`, `title="Hall of Fame, Class of {y}"`)
  and `HallPill` (`Hall of Fame {classOf}`), both in `src/ui/hall.tsx`; CSS `--gold` in light and dark themes,
  `.tag-pill.hall` only.
- The tab, top to bottom (spec, "The Hall of Fame tab"): founders' plaques (`id="plaque-{key}"`, picture
  `public/hall/{key}.png` when `image` is set, else the jersey tile in `cityColor`), the newest class (faces,
  position, teams and years, vote share, a gold "First ballot" pill), earlier classes newest first behind a class
  picker in the `PageHeader` aside, the ballot (year on it, a bar to the 80% line with the rule in its label, your
  former players `tr.is-user`), eligible soon (case ≥ floor, the class each is eligible for), coaches and GMs (or
  "None elected yet."). No paragraph that describes a panel.
- The mark: `HallPill` first in the honors row on `RetiredCard`, `CoachCard`, `GmCard`; `HallMark` after the name in
  `PlayerLink`, `CoachLink`, `GmLink` (in a list and in mail; never for founders).

- [ ] **Step 1: Write the failing tests** in `hall.test.tsx` with `renderToStaticMarkup`: the tab renders every
  founder's plaque anchor and, on a league with a vote, the class and the ballot rows; a member's `PlayerLink`
  contains `HOF`, a non-member's does not; `RetiredCard` of a member opens its honors row with `Hall of Fame 2035`.
  The screen contract tests in `ui.test.ts` pass for the new tab.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Build the screen and the mark.
- [ ] **Step 4:** Tests pass; `npm run typecheck`; `npm run copy` and read the new lines; `npm run screens -- --routes
  stats/hall` on a played league save and look.
- [ ] **Step 5:** Commit `The Hall of Fame tab and the gold pill`.

### Task 11: The preview script and calibration

**Files:**
- Create: `scripts/hall.ts`; Modify: `package.json` (`"hall": "tsx scripts/hall.ts"`), `src/engine/hall.ts` (`HALL`)

**Interfaces:**
- Consumes: everything above. `npm run hall [-- seed] [--seasons n] [--counts] [--from save.json]` writes every
  ballot, class and Hall letter to `.check/hall.md`; `--counts` heads it with class sizes a season (players, coaches
  and GMs, first-ballot share, positions elected); `--from` replays votes on a saved played league for a fast probe.
- [ ] **Step 1:** Write the script; run it on the scratch league (`/tmp/claude-0/s/151148439448/scratchpad/hof-long.json`
  if still there, else play two 20-season leagues, one CPU job at a time).
- [ ] **Step 2:** Tune `HALL` (the weights, specialists' All-League share, `mid`, `spread`, `floor`) until three seeds
  in a row sit inside the targets: from season 12 on, 2–5 players a class, about 3 on average, none over 7; 0–1 coach
  or GM a class on average; about half elected on the first ballot; punters and kickers rare (at most one a decade).
- [ ] **Step 3:** Write the numbers (per seed: classes, average, first-ballot share, specialists) into the PR notes
  draft for the owner. Re-run `npx vitest run src/engine/hall.test.ts`.
- [ ] **Step 4:** Commit `Tune the Hall to the owner's targets`.

### Task 12: Ship it

**Files:**
- Modify: `package.json` (0.5.13), `src/ui/changelog.ts`, `docs/MVP.md`, `docs/GAME_DESIGN.md`, `docs/NEWS.md` (the two
  new SNN tiles and the record story under SNN's sections; retirement letters under the letters), `CLAUDE.md`
  (`npm run hall` in Commands; `farewell.ts`, `hall.ts`, `data/history.ts` one line each in Architecture)
- [ ] **Step 1:** Changelog entry (200 characters at most, what changed for the player), e.g. title "Hall of Fame"
  and a sentence on letters, the record book and the gold jackets.
- [ ] **Step 2:** `npm run format`, `npm run typecheck`, then the touched test files one at a time:
  `farewell`, `inbox`, `letterRules`, `snnDays`, `snnWeek`, `stats`, `history`, `hall`, `hallMail`, `migrate`,
  `ui/hall`, `ui/ui`. Then `npx vitest run src/engine/snnWeek.season.test.ts src/engine/former.season.test.ts`
  (slow; they prove mail leaves play untouched) and `npm run quotes -- --check` (the new letters share `say`).
- [ ] **Step 3:** A fresh reviewer (one agent, the most capable model) reads the whole branch against the spec.
  Fix what it finds.
- [ ] **Step 4:** Commit `Version 0.5.13: retirement, the record book and the Hall of Fame`, push, and tell the owner
  the calibration numbers. Open the PR only when the owner asks; then read CI and fix what is red.
