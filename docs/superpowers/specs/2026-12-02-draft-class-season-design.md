# The draft class's season — design

Agreed with the owner 2026-12-02. One pull request when ready.

## What it is for

Today the draft class appears at the new league year, a few weeks before the draft, and the league's opinion of each
prospect is rolled once and never moves. There is nothing to follow during the season. This change makes the next class
something you follow from kickoff to draft day: prospects rise and fall on what they do in their final college season
(a deep playoff run, a title, an award, an All-America team), your scouting director tells you which moves are real and
which are hype, and you keep your own watch list of prospects and pros.

**Success:** a player checks the board and the director's letters during the season because they change what he does
on draft day. A riser the director believes is worth a visit; a hyped title-team star may go earlier than he deserves to
someone else; a second-round All-American is a name worth knowing.

## Goals

- The class is created at **kickoff** (the step that starts week 1) and lives through the season, the March new league
  year, the combine and the draft.
- Each prospect has a **final college season**: his school's results, his own line game by game, the school's playoff
  run, and honors. It is public.
- **Two things move a prospect** during the season:
  - **His real self** (the owner's "some B"): a senior-year change in his true ratings. Most move a little, a few jump,
    a few stall or slip.
  - **His reputation** (the owner's "C"): the league consensus moves week by week. Most of the movement is the season
    revealing the truth; on top of it, **hype** from team success, honors and big games pushes a reputation past the
    truth. Hype fades a little by spring but not all the way, so some hyped players are drafted too high.
- **Honors are rare and unique.** Each award has one winner a season; All-America first and second teams have one
  player per spot. Some honors go to players outside the class (underclassmen), so a class can have no player of the
  year. Honors and draft rounds follow real history (aim for the average, not hyper-realism).
- **The scouting director's draft letter** through the season: where we'd pick today, our needs and fits there, risers
  and fallers we've scouted with his call (real or hype), players worth a visit, big names we haven't seen, and the
  moves of the players on your watch list.
- **Your watch list** (the user GM's): prospects and pros, added and removed by you. Prospects clear when the draft ends;
  pros roll over from season to season and with you to a new job. The director starts it with 10 prospects when the
  class arrives. A watched pro becoming available (cut, shopped, about to be a free agent) gets a line in your mail.
- **SNN** writes about the class on the two big college days: the semifinals and the title game. Buzz only.
- **The card** leads with the college season from kickoff until the player's first NFL kickoff, then folds it into his
  career record, kept through retirement for a future Hall of Fame.

## Non-goals

- **No college page.** No standings, top 25 or bracket screen (the owner dropped it). College shows on a prospect's card,
  in the director's letters and in SNN.
- **No college games played by the engine.** School results and prospect lines are rolled, not simulated.
- **No college injuries** in this change. A prospect never misses a game hurt and his injury history stays empty, so the
  injury system is untouched. A later step can add them.
- **No underclassmen as players.** An honor that goes outside the class names no one; it is simply not in this class.
- **No change to how AI teams scout or draft** beyond reading a consensus that now has a history. AI clubs do not act on
  the class during the season.
- **No Hall of Fame.** The college record is kept so one can read it later.

## Anti-goals (a failure even if it works)

- **Draft day changes.** The class on draft day must look like today's class: the same strength by rank, the same ages,
  the same consensus error in size, the same knowledge per team. Every check that reads the draft (`careers`, `trades`,
  `offseason`, `morale`) holds without retuning. The season is a path to draft day, not a new draft.
- **Negative stories in SNN.** No faller is ever written up. Fallers live on the board and in the director's letter.
- **A letter that is a list of numbers.** The director gives a judgment with a reason, in the house voice
  (`docs/NEWS.md`, "Words in a letter").
- **The fog of war breaks.** The real-or-hype call, the watch list's reads and everything on screen read through our
  scouts (`perceive`, `viewOf`); never `player.ratings`, `playerOvr` or `potential`.
- **Prospects leak into the pro world.** No weekly or yearly step (signings, morale, quirks, conduct, ties, aging,
  development, retirement, jerseys) touches a prospect before the draft.

## Approaches considered

1. **Roll the whole college season at kickoff, reveal it week by week. Chosen.** When the class is created its entire
   season is rolled at once on its own stream: school results, each prospect's game lines, his senior-year change, the
   honors and the hype. The game reveals it a week at a time. This is the weather's and the crews' pattern (a pure
   function of the seed and season), honors are decided with the whole class in view so "one winner" and "honors by
   round" are easy to hold, and the new check is fast (no games to play). The cost is a few numbers per prospect per
   week in the save.
2. **Roll a college week each NFL week.** More live, but awards and All-America teams need the whole season in view, so
   balancing them against draft rounds is harder, and it adds a step to every week of play.
3. **Keep the class in spring and write its season after the fact.** Cheapest, but there is nothing to follow during the
   season. Dropped: it fails the reason for the change.

## The calendar

AFLS weeks are the NFL's. The college season sits on them as the real one does (2025–26 calendar):

| College | AFLS moment |
|---|---|
| Season opens (the class is created) | Kickoff (end of `preseason`, `offseason/index.ts`, where `phase` becomes `regular`) |
| Regular season, 12 games | Weeks 1–13 (one bye) |
| Championship weekend | Week 14 |
| Honors: awards and All-America teams | Week 15 |
| Playoff first round (12 teams, seeds 1–4 bye) | Week 16 |
| Quarterfinals | Week 17 |
| Semifinals | Wild card round |
| Title game | Divisional round |
| Combine (unchanged) | Free agency opens |
| Draft (unchanged) | `draft` phase |

The class is revealed at the end of each AFLS week (and playoff round) through the title game. After the title game its
season is complete; the consensus drifts to its draft-day value by draft day (some hype fades).

*Builder's call:* the exact week mapping above may shift by a week if it lands better with the letters and SNN, as long
as the semifinal and the title game fall in two different NFL playoff rounds and the honors come before week 16's
letter.

## The class

**Created at kickoff, on its own stream** (`${seed}:class:${season}`), not the league's main stream. Moving the call out
of `beginOffseason` reshuffles every seeded world once (the main stream loses its draws); fix the moved tests once at the
end (`CLAUDE.md`, lessons from the front offices). The class's own stream keeps later changes from reshuffling it again.

**Draft day is today's class.** `generateDraftClass`'s draws produce the draft-day player exactly as today (ratings,
potential, size, origin, the consensus's total error). The class size counts compensatory picks as today; they are not
awarded until the new league year, so at kickoff the size is read from the frozen tally (`League.compOwed`, frozen when
camp opens). The season is then rolled backwards from that point:

- **Senior-year change** (`Δ`, overall points, per prospect): his kickoff ratings are his draft-day ratings less `Δ`,
  and the change is released in steps over the college weeks (like `developBlock`'s steps), so by the title game he is
  exactly his draft-day self. `Δ` is drawn from a shape set in one tuning object (most a little up, a few a lot, a few
  none, a few slightly down). **The room to grow after the draft is unchanged:** draft-day ratings and `potential` are
  today's, so the season only decides where he *starts* at kickoff, and the drafted league's strength and `careers` hold
  untouched. (This keeps the owner's aim, "the league's talent and the career tuning stay where they are", more simply
  than borrowing growth from after the draft would.)
- **Ratings on the way:** the draft-day ratings are kept as the target (in `League.college`) and his live ratings step
  toward them each revealed week. Which attributes carry `Δ` follows the aging families (physical shows most in a senior
  year); the per-attribute changes net to `Δ` in `playerOvr` within rounding. His development chart (`recordRatings`)
  shows his kickoff ratings and his draft-day ratings. *Builder's call* on the per-attribute split.
- **Ages:** a prospect is created a year younger than today's draw, so after March he is the age today's class is at the
  draft. *Builder's call* whether that is done by the birth age or by the new league year skipping prospects; the check
  is that draft-day ages match today's.
- **What prospects skip:** everything `beginOffseason` does to players before today's `generateDraftClass` call, and
  every weekly step in season, must skip prospects, so his record on draft day is what the generator plus his college
  season made. Today none of those steps ever met a prospect (the class was created after them). Prospects stay in
  `activePlayers` (the draft and the board read them there). One predicate, `inCollege(league, p)` (a member of
  `league.draftClass`, read through a set cached like the roster indexes), and an audit of every loop over
  `activePlayers`, `unsignedPlayers`, `teamId === null` or all players in `playWeek`, `beginOffseason` and the steps
  they call (quirks, conduct, ties, morale, jerseys, aging, development, retirement, injuries, signings, squads). Free
  agency already skips them (`freeAgents`), as do practice squads. A test is the net: a prospect's fields other than the
  college season's, his ratings and the consensus are the same at the draft as at kickoff.
- **Which year:** the college season is labelled with the league year it is played in (`N`); the class is the draft
  class of `N + 1`, the league year its draft is held in ("the 2027 draft"). `Player.college.season` is `N`. Anything
  about the draft (letters, the board, `p.draft.season`) uses the draft's year; caches keyed on `league.season` keep
  working because the class doesn't change when the year ticks over.
- **A new league** starts at week 1 (`createLeague`, phase `regular`), so it creates its first class at once, as at
  kickoff, on the class's own stream (no other draw moves).
- **Combine** stays at the opening of free agency. Until then his card says the combine is in the spring; it is drawn
  from his draft-day self as today.
- **Visits** reset at kickoff instead of the new league year (`resetScouting` moves): one budget, 30 visits, covers a
  class from kickoff to draft day, and pros in the same year.
- **Film:** a prospect's league-wide film (`knowledge` in `scouting.ts`) starts lower at kickoff and grows with each
  revealed week, reaching today's spring value by the title game. Draft-day knowledge matches today's.

## The college season

**Schools.** Every school in `data/origins.ts` with a prospect in the class, plus enough power and Group of 5 schools to
make a 12-team playoff, gets a season. A school's strength comes from its tier, its weight (NFL output), the class's
talent at the school and a draw. *Builder's call* on the formula; the check is that playoff teams carry about the real
share of first-round picks. Two prospects at one school share its results.

**Results.** 12 regular-season games from strength and luck, a championship-weekend game for the best (no conferences
in the data: the top teams play one), a top-12 ranking by record and strength, a 12-team bracket (seeds 1–4 bye), and a
champion. FCS and small schools get a record and no playoff.

**His line.** A prospect plays every game of his school's (no injuries). His role reads his rank within his school at his
position (the best starts; a deep school shares snaps). Each game's line comes from his kickoff-to-draft ratings that
week, the school's strength and the opponent's, and a draw. Lines are position-shaped:

| Position | Line |
|---|---|
| QB | completions, attempts, yards, touchdowns, interceptions, rushing yards |
| RB | carries, yards, touchdowns, catches, receiving yards |
| WR, TE | catches, yards, touchdowns |
| OL | games started |
| DT, EDGE | tackles, tackles for loss, sacks |
| LB | tackles, tackles for loss, sacks, interceptions |
| CB, S | tackles, interceptions, passes defended |
| K | field goals made and tried, long |
| P | punts, average |

Season totals by position and draft round are tuned against real final seasons (the research note below).

**Stored.** The class's season lives on the league until the draft (`League.college`: schools' results by week, the
bracket, honors, and each prospect's weekly lines and `Δ` path, compact); what a prospect keeps afterwards goes on him
(`Player.college`, below). `finishDraft` clears `League.college`. *Builder's call* on the exact shape; keep it plain
JSON and small (target: under 300 KB for a class).

## Honors

Decided at week 15 from the regular season and championship weekend: season lines, school success and the consensus
(voters favor known names). **One winner per award per season**, one player per All-America spot.

**Awards** (plain names of our own; never a real trophy's name or a person's name):

- Player of the Year
- Quarterback of the Year
- Running Back of the Year
- Receiver of the Year (WR and TE)
- Lineman of the Year (offensive)
- Defensive Player of the Year
- Kicker of the Year

**All-America teams:** a first team and a second team, each shaped like the AP's (offense: QB, two RB, three WR, TE,
five OL; defense: four DL, three LB, two CB, two S; specialists: K, P). *Builder's call* to match the AP's shape exactly
if it differs.

**Outside the class:** each honor has a share that goes outside the class (an underclassman), set from history by honor
and position. Such an honor has no winner in `League.college`, and screens, letters and SNN simply don't mention it.

## Reputation: the consensus over the season

The consensus is `Player.scouting` (`grade`, `ceiling`), which AI boards, `consensusRank` and a retired player's card
already read. Today it is drawn once. Now:

- **Draft-day consensus** = draft-day truth + an error with exactly today's size (`CONSENSUS_SD`: grade 1, ceiling 1.4,
  scaled by film). That error is split into **hype** (tied to the season: school success, honors, big games, playoff
  run) and a plain part, their variances summing to today's. So the draft's quality holds, and its mistakes now have a
  cause: hyped players go early.
- **At kickoff** the consensus sits on kickoff truth with a wider error (less film). Each revealed week moves it toward
  that week's truth plus the hype earned so far. Between the title game and the draft it drifts to the draft-day value
  (some hype fades).
- `p.scouting` is updated as each week is revealed and on draft day holds the draft-day consensus, as today. A board
  move is a change in consensus rank (`consensusRank`).

The share of a kickoff top 32 still in the draft-day top 32 is a judged line (below).

**The order things are rolled in** (all at kickoff, on the class's stream), so nothing depends on itself:

1. Draft-day truth (today's generator), then `Δ` and the kickoff truth.
2. Schools' seasons and the bracket.
3. Each prospect's game lines, from his truth week by week, his school and his opponents.
4. **Name recognition** = the kickoff consensus (kickoff truth plus the wide kickoff error). Voters read this, never the
   later consensus.
5. Honors, from the lines, the school's success and name recognition.
6. **Hype**, from honors, the playoff run and big games.
7. The plain part of the draft-day error, drawn with the variance left once the class's hype variance is taken out of
   today's total (by position group, so the total holds at every position).
8. The week-by-week consensus path from kickoff to draft day.

**AI clubs** read the consensus and their own scouts on draft day exactly as today (`aiScouted`, `draftBoards`). They
don't scout during the season; their draft-day knowledge is today's.

## Our scouts' read: real or hype

For a prospect our scouts know (knowledge at least `MIN_KNOWLEDGE` in `directorAdvice.ts`), the director compares our
read of how much he has really changed since kickoff (our perceived overall now against our perceived overall at
kickoff; perceive reads the moving truth through our seeded error, so a better read sees the real change better) with how
far his consensus rank moved. A rise mostly backed by our read is **real**; a rise our read doesn't back is **hype**; a
fall works the same way (**real** or **overdone**). The call is only as good as our department (`readFor`), so a good
director earns his pay. The call is ours alone, shown on his card and in the letters, and never stored.

## The director's draft letter

From the director of scouting (`senders.ts`), filed through `deliverMail` like the rest of the mail, written to the house
rules (`docs/NEWS.md`, "Words in a letter"; its file goes in `LETTER_FILES`, `letterRules.ts`), laid out as a report
(`MailSection.layout: 'report'`, the layout of his other advice).

**When:** kickoff (the class arrives), after weeks 4, 9, 13 and 16 (the league at weeks 5, 10, 14 and 17), and after
the title game. Week 6 and 9's trade letters
(`adviceMoment`) are untouched; none of these land on them. In spring his existing letters carry on (`draftTargets` at
the re-sign window and free agency). No letter while you have no job (`employed`).

**What it says**, all on our read, each section only when it has something:

1. **Where we'd pick today:** our first pick's spot if the season ended today (from current records and the draft
   order's own rule, applied to the next draft's picks we own, which already exist and trade), and our biggest needs
   there (`draftNeeds.ts`). Compensatory picks are not counted until awarded (the comp spec: never projected before).
2. **Your watch list:** the moves of the prospects on your list since the last letter, with his call on each.
3. **Risers and fallers we've scouted:** the biggest board moves since the last letter among prospects we know, each with
   his call (real, hype, overdone) and one reason drawn from what happened (honors, the school's run, his line, our
   read).
4. **Worth a visit:** prospects ranked near our picks (any round we hold a pick in) who fill a need or fit what our
   coordinators run (`fit` in `schemes.ts`) and whom we barely know, each with a Scout button.
5. **Big names we haven't seen:** the consensus top of the class we have no read of our own on.

The kickoff letter also **starts your watch list** with 10 prospects (each marked as his pick): about 3 near our first
pick, 3 in our day-two range and 4 day-three players who fill a need or fit, skipping ranges where we hold no pick. The
letter after the title game sums up the class's season: honors in the class, the champion's prospects, the biggest moves
since kickoff.

Text sketch:

```
Week 8 · Director of Scouting

We would pick 9th if the season ended today. Edge rusher and cornerback are
the biggest needs at that spot.

Your list
 ▲6   J. Okafor  EDGE  Iowa     Real. He is stronger and it shows.
Risers
 ▲22  T. Banks   QB    Oregon   Hype. Oregon is 8–0 and he gets the credit.
                                His reads look the same.
Fallers
 ▼11  M. Reyes   CB    Clemson  Overdone. Beaten deep three times. We still
                                like his ceiling.
Worth a visit
 R. Hale  CB  Boise State  Near our 2nd-round pick and fits our press
          coverage. We have one game of film.                    [Scout]
```

## The watch list

**Yours, the GM's** (`League.watch`, a plain list: player id, when added, by you or the director). It belongs to the user's
GM, not a team: it is kept when you change jobs and while you have none.

- **Prospects:** this year's class only. They clear when the draft ends (`finishDraft`); the next class starts fresh with
  the director's 10.
- **Pros:** any player not on your team (another team's, or unsigned). They roll over from season to season.
- A player who joins your team, or retires, comes off the list.
- **Add and remove** with one toggle on his card and on the draft board's rows; remove from the list itself.
- **Where:** a Watch list view under Office (`#/office/watch`), two sections, Prospects and Pros. Prospects show
  position, school, consensus rank and its move since kickoff, his honors and our read; pros show team, position, our
  read, contract (years left) and an availability note. The director's picks carry a small mark. Follows `docs/UI.md`
  (`PlayerLink`, `TeamLink`, `SortTh`, tabs as routes).
- *Builder's call:* no cap on the list's size.

**The pro alert.** When a watched pro becomes available, one line in your mail (one letter a step at most, all of that
step's alerts in it, each keyed so it is never told twice):

- **released** (a `release` transaction, or put on waivers),
- **shopped** (a public rumor about him in `league.market`, or a trade request that has gone public, through what a
  screen may already show: `disputeView`, the market tab),
- **about to be a free agent** (his contract expires at this league year and his team hasn't re-signed him when the
  re-sign window opens), and **a free agent** when free agency opens.

Sender: the director (his pro scouts watch the league). Written to the house rules.

## The card

| When | What his card leads with |
|---|---|
| Kickoff → draft | **College** open: school, its record and playoff finish, his season line so far, honors, his consensus rank and move since kickoff, our director's call (when we know him). **Draft & combine** beside it (combine from spring). Watch toggle. |
| Draft → camp → cut-down day | The same, still open, with where he was picked. |
| His first NFL kickoff | The normal pro view and our live read. College folds into one closed line in his career history. |

Today "Draft & combine" opens only on draft day (`draftDay` in `PlayerCard.tsx`); it stays open until his first kickoff.
No honor tag on roster rows in camp (the owner: not relevant by then).

**Kept for life.** `Player.college`: the season, school, the school's record and playoff finish, his season totals, his
honors, and his consensus rank at kickoff and on draft day. It joins `RETIRED_KEEP` (`roster.ts`) and shows on the
retired card's career view. Undrafted prospects keep it too. Players created before this change have none and show
nothing.

## SNN

Two stories, in the weekly edition (`snnWeek.ts`) for the wild card round (the semifinals) and the divisional round (the
title game), as tiles (never the lead; the NFL's own playoff games lead). Each tells the class's game: who won and went
on, and the prospects who stood out in it (the best lines, an honoree who played), with a rough draft standing from the
consensus ("a likely first-round pick"). **Buzz only:** no prospect is written up for a bad game. A game with no
prospect worth naming files nothing. A school with a prospect from your watch list ranks higher among candidates.

Written by a new voice file to `storyRules.ts` and the house rules (two paragraphs, two numbers a sentence, no sentence
twice a season), public facts only, mail-side only: nothing in the sim reads it. No player quotes in this change.

## Save

`SAVE_VERSION` 106 → 107, with a `migrate.ts` step:

- `League.watch = []`.
- A save in season (`regular`, `playoffs`, `complete`) with no class: create the class now, roll its season and reveal it
  up to the current week, so the coming draft has a class.
- A save after the new league year (class already made the old way): keep it, with no college season. Its prospects
  show no College section.
- A save in `preseason` after the draft: nothing; kickoff creates the class.

## Research and tuning

**Research note** `docs/research/college-honors.md` with a script `scripts/research-college.py`, 2010–2025 (the shape of
the project's other research):

- each award's winners and consensus All-Americans (first and second team): the share in that year's draft class, and
  the round they went in (undrafted included), by honor and position group;
- kickers and punters: drafted share;
- final college season totals by position and draft round;
- board churn: the share of a preseason top 32 that goes in the first round (from published preseason big boards; if no
  clean source, an AFLS estimate the owner signs off).

Sources: Wikipedia's award and All-America lists, nflverse draft picks. Numbers go into one tuning object with their
source in a comment, the way `DRAFT_CLASS` and `CUT` do.

**Checks.** A new script, `npm run college [-- classes]`, fast (no NFL games: it creates classes on built leagues and
rolls their seasons; draft round read from draft-day consensus rank, with two full leagues drafted to report the real
rounds alongside). Lines:

| Line | Judged |
|---|---|
| One winner per award, every All-America spot filled once, no player on both teams | fails (also a unit test) |
| Nonsense (the owner: anything that breaks realism is a hard stop): a kicker or punter as Player of the Year, an honoree at a spot not his position, a line not shaped for his position or with a negative count, a school with too many games, a champion outside the bracket, a prospect touched by a pro step before the draft | fails on any one |
| Draft day as today: class strength by rank, ages, consensus error size, draft-day knowledge | fails outside ±5% of today's generator |
| Each honor's share outside the class | warns outside its usual band, fails outside its normal band |
| Honors by round (Player of the Year in round 1, first-team All-Americans in rounds 1–2, specialists undrafted) | warns / fails by band |
| Board churn (kickoff top 32 still in the draft-day top 32) | warns / fails by band |
| Hype's lean: honorees' draft-day consensus rank against their true rank (they go earlier) | fails if it leans the wrong way |
| Season totals by position against the research | warns / fails by band |

Bands live in `scripts/band.ts` as the others do; both bands are the owner's call, never moved to get green. The planner
(`scripts/check.ts`) runs `college` when the class, the college season or honors change. `careers`, `trades`,
`offseason`, `morale` and `audit` must hold; run them once at the end.

**Tuning step:** a fast probe (200 classes) to steer; stop when every line is inside its usual band, or after three
rounds that don't move the worst line, and bring that line to the owner.

**Tolerance** (the owner, 2026-12-02): anything that breaks realism outright fails (the rules and the nonsense lines
above, and draft-day sameness). The lines matched to history warn outside their usual band and fail only outside their
normal band: aim for the average, judged over many classes, not for any one class. Board churn without a clean source
uses an AFLS estimate (about half of a kickoff top 32 goes in round 1), judged loosely.

## Docs, version

- `docs/GAME_DESIGN.md` (scouting and the draft), `docs/NEWS.md` (the director's draft letter, the pro alert, SNN's
  college stories), `CLAUDE.md` (the new modules, `npm run college`).
- `docs/MVP.md`: the Deep scouting network line stays Partial and names the season-long class and the watch list.
- `package.json` patch bump (0.5.2 → 0.5.3, no MVP item finished) and a `src/ui/changelog.ts` entry.

## Tests

- The class: draft-day sameness against today's generator (same draws give the same draft-day player); `Δ` lands
  exactly by the title game; ages; prospects untouched by every weekly and March step; prospects never in a signing pool.
- The season: two prospects at one school share results; a bracket of 12 with one champion; lines position-shaped; the
  same seed gives the same season.
- Honors: one per award and spot, a share outside the class, deterministic.
- Consensus: moves only on revealed weeks; on draft day equals the draft-day draw; total error size as today.
- Real or hype: reads only our perceived values (a test with a sharp and a weak department calls a known hype case
  differently at the expected rates).
- Letters: every line through `letterRules.test.ts`; the kickoff letter adds 10 to the list, spread by our picks; no
  letter while unemployed; no letter on the trade letters' weeks.
- Watch list: prospects clear at `finishDraft`; pros roll over; kept through a job change; a player joining your team
  leaves it; each alert fires once.
- SNN: the two college tiles fire in their rounds, buzz only, pass `storyRules`.
- Save upgrade from 106 at each phase.
- UI: the screen contract tests (`ui/ui.test.ts`); `npm run copy` read for every new line.

## Left to the builder

The module layout (a suggestion: `college.ts` for the class's season and honors, `collegeView.ts` for what a screen may
read, `draftNotes.ts` and `draftNotesVoice.ts` for the director's letter, `watch.ts` and `watchMail.ts`, `snnCollege.ts`
and its voice); the tuning object's shape; the per-attribute split of `Δ`; the school strength formula; the exact shape
of `League.college`; the week mapping within the rule above.
