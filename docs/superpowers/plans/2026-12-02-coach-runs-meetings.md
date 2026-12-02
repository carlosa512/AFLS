# The Head Coach Runs the Meetings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Your head coach holds every team meeting himself and his weekly letter tells you his plan and how it went, in
his own voice; SNN stops printing the "teammate everyone wants" story, which becomes a note in his letter; every line
of his letter is reread and varies by his style.

**Architecture:** Your team takes the meeting path AI teams already take (`aiChoice` + `holdMeeting` in
`meetingsStep`), with a narrower choice of what he puts behind it. The letter editor (`coachWeek.ts`) gains a plan row
for a meeting held this step, a teammate note, and a subject that names two items. The wording pass adds the coach's
`style` to each fact his lines read and new style-conditioned lines in the existing banks, held by a bank-range test
and a season test, and read in a new preview.

**Tech Stack:** TypeScript, Vitest, React (one component), tsx scripts.

**Spec:** `docs/superpowers/specs/2026-12-02-coach-runs-meetings-design.md`

## Global Constraints

- Every line follows `docs/NEWS.md`, "Words in a letter" (plain complete sentences, players never "men" or "the guys",
  no figure of speech, stops on a fact, no semicolon, no colon or dash inside a sentence, a team never a club, no
  screen named). `letterRules.test.ts` must stay green.
- Within those rules: a head coach talking to his GM. Short direct sentences with contractions, one idea a sentence,
  no explaining what the GM knows, no line echoing a button or label.
- Styles are `Style` from `meetings/facts.ts`: `'terse' | 'plain' | 'warm'` (`styleOf(discipline)`: ≥14 terse, ≤7 warm).
- The head coach never promises `talks`, `feud`, `move`, `jobs` or `notice` on your team. Only `words`, or `snaps` per
  Task 2.
- No change to any AI team's choices or numbers. No `Math.random`; nothing new draws from any stream.
- `League` stays plain JSON: `SAVE_VERSION` 105 → 106 with a `migrate.ts` step.
- Unchanged: player asks, benched starters' questions, trouble rulings and "Let the head coach handle discipline",
  holdouts and trade requests, your own address to the team (its card and choices stay).
- One CPU-heavy command at a time. Never `npm run check`. `npm run format` before each commit.
- Version 0.5.1 → 0.5.2 with a `src/ui/changelog.ts` entry (title ≤40 characters, text ≤200).

## Review Focus

1. A meeting held in a step that files no letter (`LETTER_GAP`): its plan is never told late, and only its result is
   told next. Test in Task 4.
2. An old save with the coach's card waiting on you: it loads with nothing stuck, and an old letter's card still
   renders. Tests in Tasks 2 and 3.
3. A warm coach when you sort the depth chart yourself: he promises words, never snaps. Test in Task 2.
4. A teammate whose player leaves the team before the letter files, or whose room reads Split or Down: no note. Test in
   Task 5.
5. Your own address to the team in a crisis: still a card with your choices, untouched by the coach. Test in Task 3.

---

### Task 1: SNN stops printing the teammate story

**Files:**
- Modify: `src/engine/snnConduct.ts` (`ConductAngle`, `GOOD_ANGLES`, `freshGood`, the good-side loop in
  `conductCandidates`)
- Modify: `src/engine/snnConductVoice.ts` (the `TEAMMATE` bank, `goodTeammate` headlines and bank entry, the kind
  mapping near line 1140, `goodDayStory`)
- Test: `src/engine/snnConduct.test.ts`

**Interfaces:**
- Produces: `teammateWeek(l: League, clock: number, teamId: number): number[]` in `snnConduct.ts`: player ids on
  `teamId` that `goodSideWeek` rolled as `'teammate'` at `clock` and whose room passes `roomFine`. Sorted by id.
- Produces: `freshGood(...)` returns `{ playerId: number; kind: 'community' | 'family' }[]`.

- [ ] **Step 1: Write the failing tests** in `snnConduct.test.ts`:
  - `it('never prints a teammate story')`: for weeks 1–60, `freshGood(l, at(w), new Set())` has no `kind ===
    'teammate'`.
  - `it('keeps the roll as it was')`: `goodSideWeek(l, at(w))` still returns some `'teammate'` kinds over 60 weeks
    (the roll is unchanged, so community and family draws are the same players as before).
  - `it('hands your teammate moments to the coach')`: over weeks 1–60, every id from `teammateWeek(l, at(w), t)` is a
    `'teammate'` draw of `goodSideWeek` for a player with `teamId === t`, and passes `roomFine`; at least one week
    returns one for some team.
  - Update the `deeds()` helper's angle mapping to two kinds.
- [ ] **Step 2: Run** `npx vitest run src/engine/snnConduct.test.ts`. Expected: FAIL (`teammateWeek` not exported).
- [ ] **Step 3: Implement.** `freshGood` drops `'teammate'` draws instead of converting them to community. Remove
  `'goodTeammate'` from `ConductAngle` and `GOOD_ANGLES`, the `TEAMMATE` bank, its headline lines and every
  `: 'goodTeammate'` fallback (`kind === 'community' ? 'goodCommunity' : 'goodFamily'`). Keep `GOOD.kinds.teammate` and
  `goodSideWeek` exactly as they are. Add `teammateWeek`.
- [ ] **Step 4: Run** `npx vitest run src/engine/snnConduct.test.ts src/engine/snnDays.test.ts
  src/engine/playerQuote.test.ts` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `SNN: the teammate story leaves the league's news`.

### Task 2: Your head coach runs your meetings

**Files:**
- Modify: `src/engine/meetings/index.ts` (`meetingsStep`, remove `setMeetingsByCoach`, `requestMeeting`)
- Modify: `src/engine/meetings/ai.ts` (`backingFor`)
- Modify: `src/engine/roster.ts` (`keepSnapsPromises`)
- Modify: `src/engine/types.ts` (`TeamMeetings.byCoach` removed)
- Modify: `src/engine/generate.ts` (`SAVE_VERSION = 106`), `src/engine/migrate.ts` (v106 step)
- Modify: `scripts/morale.ts:113`, `scripts/conduct.ts:97` (drop the `setMeetingsByCoach` calls and imports)
- Test: `src/engine/meetings/ai.test.ts`, `src/engine/meetings/mail.test.ts`, `src/engine/migrate.test.ts`

**Interfaces:**
- Produces: `yourCoachBacking(league: League, teamId: number, s: MeetingSuggestion): Backing` exported from
  `meetings/ai.ts`.
- Produces: `requestMeeting(league: League, scope: MeetingScope): MeetingRecord | null` (held at once now; returned
  null when today's rules refuse it).

- [ ] **Step 1: Write the failing tests.**
  - `ai.test.ts`, `it("holds your team's meetings without asking")`: from a league where `suggestMeeting` returns a
    suggestion for your team (reuse the test's existing setup that called `setMeetingsByCoach(l, true)`, minus that
    call), after `meetingsStep(l)`: `meetings.pending` is undefined and `meetings.log` has a record at `stepClock(l)`.
  - `ai.test.ts`, `it('never promises what is yours')`: for many suggestions on your team with every backing offered,
    `yourCoachBacking` returns only `'words'` or `'snaps'`.
  - `ai.test.ts`, `it('promises snaps only as a warm coach whose staff sort the chart')`: with `snaps` on offer and the
    named player within one overall of the last starter at his position: warm coach and `autoDepth` true → `'snaps'`;
    warm and `autoDepth` false → `'words'`; terse or plain → `'words'`; warm, `autoDepth`, player two points behind →
    `'words'`.
  - `ai.test.ts`, `it("keeps an AI team's choices as they were")`: `aiChoice` for an AI team with a fixed rng returns
    the same choice as before the change (pin one case taken before editing).
  - `mail.test.ts`, the test at line 41 becomes `it('asking for a meeting hands it to the coach')`:
    `requestMeeting(l, 'DL')` returns a record with `scope: 'DL'`; `meetings.pending` is undefined.
  - `migrate.test.ts`, `it('v106: the coach runs your meetings')`: a v105 save with `meetings.byCoach = true` and a
    pending `kind: 'trouble'` suggestion on your team loads with neither; one with a pending `kind: 'gm'` keeps it.
- [ ] **Step 2: Run** `npx vitest run src/engine/meetings/ai.test.ts src/engine/meetings/mail.test.ts
  src/engine/migrate.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `meetingsStep`: your team takes the `byCoach` branch always (no `m.pending` wait for a non-`gm` suggestion).
  - `backingFor` calls `yourCoachBacking` when `managesTeam(league, teamId) && s.kind !== 'gm'`. It returns `'snaps'` only when `s.backings`
    has it, the head coach's `styleOf(traitOf(hc, 'discipline')) === 'warm'`, `league.teams[teamId].autoDepth`, and
    each of `s.namedFor.snaps` is within 1 of `playerOvr` of the last starter at his position on the chart; otherwise
    `'words'`.
  - `keepSnapsPromises`: beside today's talk promises (still AI teams only), for your team while `autoDepth`, swap in a
    player named by an open `meetings.open` commitment with `backing === 'snaps'` by the same within-a-point rule.
  - `requestMeeting`: build the suggestion as today (`markOffered`, `m.pending = s`, `roomBeat`), then `aiChoice` with
    `meetingRng(league, teamId, s, scope + ':choice')` and `holdMeeting` (which clears `pending`), as `meetingsStep`
    does; null if `aiChoice` is null.
  - Remove `setMeetingsByCoach` and `TeamMeetings.byCoach`. `migrate.ts` v106: delete `byCoach`; delete your team's
    `pending` unless `kind === 'gm'`.
- [ ] **Step 4: Run** the Step 2 tests, then `npx vitest run src/engine/meetings` and `npm run typecheck`. Expected:
  PASS (fix tests that called `setMeetingsByCoach` or answered a coach suggestion: they now read the log).
- [ ] **Step 5: Commit** `Meetings: your head coach holds them himself`.

### Task 3: No card for the coach's meetings

**Files:**
- Modify: `src/ui/meetings.tsx` (drop the "Let the coach handle these himself" checkbox and the `DisciplineByCoach`
  inside the card)
- Modify: `src/ui/screens/LockerRoom.tsx:455-466` (the banner shows only your own address), the room ask button's label
- Modify: `src/engine/meetings/mail.ts` (`MeetingCardView.byCoach` removed)
- Test: `src/ui/meetings.test.tsx`

- [ ] **Step 1: Write the failing tests** in `meetings.test.tsx`:
  - `it('shows your own address as a card with your choices')`: a pending `kind: 'gm'` renders "Go ahead" and no
    "Let the coach" text.
  - `it("renders an old letter's held meeting")`: a log record from before (a `MeetingRecord` with `kind: 'trouble'`)
    renders its held state without throwing.
- [ ] **Step 2: Run** `npx vitest run src/ui/meetings.test.tsx`. Expected: FAIL on the checkbox text.
- [ ] **Step 3: Implement.** Remove the checkbox and the nested `DisciplineByCoach` (it stays in the Locker Room and the
  conduct letter). The Locker Room banner renders only when `pending.kind === 'gm'`, titled "Your word to the team".
  The room button reads "Ask the coach to meet with them".
- [ ] **Step 4: Run** `npx vitest run src/ui/meetings.test.tsx src/ui/ui.test.ts`, `npm run typecheck`, `npm run copy`
  (read the changed lines in `.check/copy.txt`). Expected: PASS.
- [ ] **Step 5: Commit** `Locker Room: the coach's meetings need no card`.

### Task 4: His plan in the letter

**Files:**
- Modify: `src/engine/meetings/voice.ts` (new banks; remove `ASK_OPEN`, `ASK_CALL`, `ASK_CALL_MOMENT`, `ASK`, `ASKED`
  once nothing reads them)
- Modify: `src/engine/meetings/mail.ts` (`planId`, `planRow`; remove `requestRow`, `requestWords` and the card's
  non-`gm` open state)
- Modify: `src/engine/coachWeek.ts` (the plan item; drop the request item; section `plan`)
- Modify: `src/engine/types.ts` (`MeetingRecord.owed?: number[]`), `src/engine/meetings/react.ts` (`holdMeeting` keeps it)
- Test: `src/engine/meetings/mail.test.ts`

**Interfaces:**
- Consumes: Task 2's held meetings (`meetings.log`).
- Produces: `planId(season: number, clock: number, scope: MeetingScope): string` = `meeting-plan:${season}:${clock}:${scope}`.
- Produces: `planRow(league: League, r: MeetingRecord, said: string[]): MailSection['rows'][number]` with
  `cells: [cap(noun), 'This week']` and a `note`, no `meeting` field.
- Produces: `PlanFact = SuggestFact & { approach: Approach; backing: Backing; timing: Timing }` and banks `PLAN_WHO`,
  `PLAN_HOW`, `PLAN_BEHIND`, `PLAN_YOURS` (`readonly Line<PlanFact>[]`) in `meetings/voice.ts`.

- [ ] **Step 1: Write the failing tests** in `mail.test.ts`:
  - `it('tells his plan in the letter of the step he held it')`: from `fresh()`, `l.moraleAt = stepClock(l) + 2`,
    `requestMeeting(l, 'DL')`, `deliverMail(l)`: one new coach letter whose rows include one with `cells[1] === 'This
    week'`, its note names "the D-line", has no digit, and its `covered` holds `planId(...)`.
  - `it('says money is yours when the trouble is a contract')`: `planRow` on a held record with `owed: [p.id]` → the
    note matches `/your call/i` and names `p.lastName`; with no `owed`, it doesn't match.
  - `it('never tells a plan late')`: hold it at a step where the last step filed a letter; at the next step's letter,
    no row is `'This week'` and the result rows are there (`resultId` covered).
  - `it('reads by his style')`: the same record worded with the head coach's discipline at 16, 10 and 4 gives three
    different notes.
- [ ] **Step 2: Run** `npx vitest run src/engine/meetings/mail.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `holdMeeting` keeps `owed` (the suggestion's `namedFor.talks`) on the record when the
  team is yours, the list is non-empty and the backing isn't `'talks'` (optional field, covered by Task 2's v106).
  `planRow` builds a `PlanFact` from `suggestFact(league, teamId, pendingFrom(league, r))` with `dealMen` read from
  `r.owed`, and the record, then `say`s, in order and keyed `planId`: who and when (`PLAN_WHO`), how he'll put it by
  `approach` and `style` (`PLAN_HOW`), what's behind it (`PLAN_BEHIND`: words or snaps for the named player), and when
  `dealMen` is non-empty that the contract is your call and he promised nothing (`PLAN_YOURS`). Each bank: at least
  three lines per style for its common case. In `gather`, for each `meetings.log` record with `kind !== 'gm'`,
  `r.clock === clock`, after you arrived, and `planId` untold: a tier 3 item, section `'plan'`, `head: { kind: 'room',
  beat: 'suggested', noun }`. Add `{ section: 'plan', title: 'This week' }` to `SECTIONS` after `'want'`, and
  `'plan'` to `WeekItem['section']`. Remove the request item and the now-unused request code and banks.
- [ ] **Step 4: Run** `npx vitest run src/engine/meetings src/engine/coachWeek.test.ts
  src/engine/letterRules.test.ts` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `Coach's letter: his plan for a meeting, in his voice`.

### Task 5: The teammate note and a subject that names two things

**Files:**
- Modify: `src/engine/coachWeek.ts` (`gather`: the note; `subjectFor`)
- Modify: `src/engine/coachWeekVoice.ts` (bank `TEAMMATE_NOTE`, `TeammateFact`)
- Test: `src/engine/coachWeek.test.ts`

**Interfaces:**
- Consumes: `teammateWeek` (Task 1).
- Produces: `TeammateFact = { man: ManSheet; style: Style; rookie: boolean; seasons: number; noun: string }`.

- [ ] **Step 1: Write the failing tests** in `coachWeek.test.ts`:
  - `it('tells a teammate moment on your team as a note')`: find a week where `teammateWeek(l, clock, l.userTeamId)`
    is non-empty (search the world, don't pin a seed); the letter that step (or the next) holds a row in "The rooms"
    naming him, key `mate:${season}:${id}` covered, no digit.
  - `it('tells him once a league year')`: a second teammate draw for the same player in the season adds no row.
  - `it('says nothing for a player who has left')`: move him off the team with `setTeam` before the letter files: no
    row.
  - `it('names two items in the subject')`: a letter with two headed items has subject `${a}, and ${lowerLead(b)}`
    ("Holmes broke curfew, and a word with the quarterbacks"); three or more keep `${a}, and ${n} more` as today.
- [ ] **Step 2: Run** `npx vitest run src/engine/coachWeek.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** In `gather`, for `teammateWeek(league, clock, user)` players still on your team and with
  `mate:${season}:${id}` untold: a tier 5 item, section `'rooms'`, row `cells: [nameOf(p), 'Teammate']`, note from
  `TEAMMATE_NOTE` (at least three lines per style; for example "Matt Barnes has been great for the offensive line. He's
  a rookie, and the veterans already like having him around."). `subjectFor`: when exactly two unique heads, the
  first candidate is `${heads[0]}, and ${lowerLead(heads[1])}` unless it is longer than 60 characters or used this
  year, then today's candidates. `lowerLead(h: string): string` lower-cases the first letter only when the head starts
  with `A`, `An`, `The`, `My`, `Our` or `We` as a whole word (a name keeps its capital).
- [ ] **Step 4: Run** `npx vitest run src/engine/coachWeek.test.ts src/engine/letterRules.test.ts`, `npm run
  typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `Coach's letter: the teammate note, and a subject that names both`.

### Task 6: His voice, part one: the letter's own lines and the meetings

**Files:**
- Modify: `src/engine/castSheet.ts` (`headCoachStyle`)
- Modify: `src/engine/coachWeekVoice.ts` (`HEADLINE`, `OPENING`, `SAME`, `BEFORE`, `LINK`, `CLOCK`, `CLOSING`,
  `STILL_WAITING`, `RESULT_MAN`, `RESULT_ROOM`, `COVERAGE`; add `style` to each fact the coach's lines read)
- Modify: `src/engine/meetings/voice.ts` (`TOLD`, `NEXT`, `DUE`, `CANDID`; the Task 4 banks reread)
- Modify: `src/engine/coachWeek.ts`, `src/engine/meetings/mail.ts` (pass `style` into the facts)
- Create: `src/engine/voiceRange.test.ts`

**Interfaces:**
- Produces: `headCoachStyle(league: League, teamId?: number): Style` in `castSheet.ts` (your team by default; `'plain'`
  with the chair empty).
- Produces: `bankRange<C>(bank: readonly Line<C>[], fact: C): { counts: Record<Style, number>; differs: boolean }` in
  `voiceRange.test.ts`: for each style, the lines whose `when` passes on `{ ...fact, style }`; `differs` when the
  terse and warm sets differ.

- [ ] **Step 1: Write the failing test** `voiceRange.test.ts`: `it.each` over the banks a letter fills most weeks
  (`OPENING`, `LINK`, `CLOCK`, `CLOSING`, `STILL_WAITING`, `RESULT_MAN`, `RESULT_ROOM`, `TOLD`, `NEXT`, Task 4's four
  and Task 5's `TEAMMATE_NOTE`), each with a typical fact written in the test (a starter, a room reading Down, a
  meeting said straight with words behind it): `counts.terse`, `counts.plain`, `counts.warm` each ≥ 3, and `differs`
  is true. Each of these facts carries a top-level `style: Style` (add it where the fact has none). Headlines
  (`HEADLINE`, `CONDUCT_HEAD`) and the rarer banks are reworded but not held to the range. `it('has a plain style with
  the chair empty')`: `headCoachStyle` on a team with no head coach is `'plain'`.
- [ ] **Step 2: Run** `npx vitest run src/engine/voiceRange.test.ts`. Expected: FAIL.
- [ ] **Step 3: Rewrite the lines.** Reread every line in these banks against the Global Constraints. Rewrite the stiff
  ones (for example "This is the first time his name has come up." → "It's the first time he's been in trouble with
  us."). Add terse, plain and warm wordings until each bank passes. Remove "You went ahead: …" and every line that
  echoes a label.
- [ ] **Step 4: Run** `npx vitest run src/engine/voiceRange.test.ts src/engine/coachWeek.test.ts src/engine/meetings
  src/engine/letterRules.test.ts`, `npm run typecheck`, `npm run letters -- coachWeek` and `npm run letters --
  meetings` (no rule breaks; read the lines). Expected: PASS.
- [ ] **Step 5: Commit** `Coach's letter: his own voice, part one`.

### Task 7: His voice, part two: trouble, benched starters, asks, rooms and the staff room

**Files:**
- Modify: `src/engine/conductVoice.ts` (`CONDUCT_LEAD`, `CONDUCT_BEFORE`, `CONDUCT_READ`, `CONDUCT_HEAD`,
  `CONDUCT_DONE`, `CONDUCT_RULED`) and `src/engine/conductMail.ts` (`conductFact` carries `style`)
- Modify: `src/engine/benchVoice.ts` (the head coach's banks: `BENCH_BEFORE`, `BENCH_STILL`, `BENCH_TOOK`,
  `CLEARED`, `BENCH_CLOSE`, `JOBS_ROW`, `BENCH_STANDS`; the player's own quotes untouched)
- Modify: `src/engine/playerVoice.ts` (the head coach's lines around an ask; the player's quotes untouched)
- Modify: `src/engine/roomVoice.ts`, `src/engine/staffNotes.ts` (the banks `staffRows` words its room and staff rows
  from)
- Test: `src/engine/voiceRange.test.ts` (add these banks)

- [ ] **Step 1: Add** `CONDUCT_LEAD`, `CONDUCT_READ`, `BENCH_STILL` and the room-row bank `staffRows` uses to
  `voiceRange.test.ts` with typical facts (curfew for a starter, a first offense, a benched starter waiting a week, a
  room reading Split); the other banks here are reworded only. Run it. Expected: FAIL.
- [ ] **Step 2: Rewrite the lines** as in Task 6 Step 3 ("He starts for us, so a game without him would cost us on the
  field." → "He's a starter, so sitting him would hurt us.").
- [ ] **Step 3: Run** `npx vitest run src/engine/voiceRange.test.ts src/engine/conduct.test.ts
  src/engine/conductMail.test.ts src/engine/benching.test.ts src/engine/coachWeek.test.ts
  src/engine/letterRules.test.ts`, `npm run typecheck`, `npm run letters` (no rule breaks; read the touched files).
  Expected: PASS.
- [ ] **Step 4: Commit** `Coach's letter: his own voice, part two`.

### Task 8: A season's letters stay fresh, and a preview to read them

**Files:**
- Modify: `src/engine/coachWeek.season.test.ts` (answer no coach suggestion; the new test)
- Create: `scripts/coach-letters.ts`; Modify: `package.json` (`"coach-letters": "tsx scripts/coach-letters.ts"`)

- [ ] **Step 1: Write the failing test** in `coachWeek.season.test.ts`, inside the `describe.each`: `it('never opens
  two letters in a row the same way')`: sort the coach's letters by clock; for each neighbouring pair, the first four
  words of the first sentence of the letter (its `body`, else its first row's note) differ. Remove the `answerMeeting`
  block from `playSeason` (no coach suggestion waits on you now). Keep every existing bound.
- [ ] **Step 2: Run** `npx vitest run src/engine/coachWeek.season.test.ts`. Expected: FAIL only on the new test, or
  PASS; if an existing bound fails, the letters count moved: report it, never move a bound.
- [ ] **Step 3: Fix** opening repeats in `OPENING` and the first lines of each row's banks until the test passes.
- [ ] **Step 4: Write** `scripts/coach-letters.ts` `[-- seed team]` (defaults `mail1`, `3`): play one season three
  times as `playSeason` does, with your head coach's discipline set to 16, 10 and 4 before kickoff, and write every
  coach letter (subject, body, each row's cells and note) under a heading per style to `.check/coach-letters.md`.
  Print the letter count per style.
- [ ] **Step 5: Run** `npm run coach-letters` and read `.check/coach-letters.md`. Expected: three styles that read
  differently, no stiff line left.
- [ ] **Step 6: Commit** `Coach's letters: no repeated openings, and a season preview`.

### Task 9: Ship

**Files:**
- Modify: `docs/MVP.md:142-146` (the meetings line: "your coach asks you first (0.3.5): his suggestion letter with
  three calls" → he runs them himself and his letter tells his plan and how it went (0.5.2))
- Modify: `CLAUDE.md` (the `meetings/` architecture lines on `setMeetingsByCoach` and `Team.meetings.pending`; the
  Commands list gains `npm run coach-letters`)
- Modify: `docs/NEWS.md` (the teammate story leaves SNN's good side; the coach's letter section if it describes the
  suggestion)
- Modify: `package.json` (`0.5.2`), `src/ui/changelog.ts` (newest first, for example title "Your coach runs the
  meetings", text "Your head coach now holds team meetings himself and tells you his plan and how it went, in his own
  voice.")

- [ ] **Step 1: Update** the files above; `npm run format`.
- [ ] **Step 2: Run, one at a time:** `npx vitest run src/ui/changelog.test.ts`, `npm run typecheck`, `npm run quotes
  -- --check` (most printed line ≤ 3, distinct ≥ 80%), `npm run morale` (nothing ✗; meetings a club a season under 6,
  5.70 on main), `npm run editions` (read: no teammate tile). Expected: all pass.
- [ ] **Step 3: Commit** `0.5.2: your head coach runs the meetings`, push, and open the pull request only when the
  owner asks for one; then read CI and fix what is red in one push.
