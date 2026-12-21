# Retirement, the record book and the Hall of Fame

Spec, 2026-12-19. Reviewed with the owner against an example page of real careers from a played league (letters,
the Hall tab, the record book, the pill).

## Why

A long save should feel like it has a history. Today a career ends with one stock sentence (and a stray ",,"), nothing
tells the league when a star walks away, the record book starts empty in 2026, and there is nowhere the greats are
kept. This adds three things that build on each other:

1. **Retirement that means something**: the player tells you himself, in his own voice, about the moments that
   mattered, with the numbers in a card beneath. SNN tells the league when a star retires.
2. **A record book with real history**: the NFL's records through 2025 are the league's records on day one, shown by
   jersey number, city and year, never by name. Our players chase them, and SNN says whose mark fell.
3. **A Hall of Fame**: a founding class of the real record holders, then a class voted in each year from the league's
   own retired players, head coaches and general managers, with letters, an SNN story when the gold jackets go on, a
   Hall of Fame tab and a gold pill on every member.

## Goals

- Every retirement letter reads like a person wrote it: first person, to you, short, about people and moments.
- Every position gets a real letter (linemen, kickers and punters included).
- The record book and the Hall are full from the first day of a new league, without inventing a career nobody played.
- The Hall grows from what is played: who goes in is decided by a vote on public records only.
- A Hall of Famer is marked everywhere his name appears, quietly: a gold pill, and a small gold HOF tag in lists.

## Non-goals

- Nothing in the sim reads any of it: no prestige, no hiring lean, no mood, no price. It is record-keeping and mail.
- No gold jacket drawn on a portrait (a later piece for the portrait studio; drawn on main and switched on here after
  the merge, `2026-12-20-hall-of-fame-jacket-design.md`).
- Coaches' records (most wins) in the record book, and real coaches among the founders.
- Your own general manager in the Hall.
- Real names, NFL nicknames, logos, "Super Bowl" or "AFC/NFC" anywhere (CLAUDE.md conventions).

## Anti-goals (it fails even if it works)

- A player reading his own stat line aloud, or signing a subject line about himself in the third person.
- A Hall that lets in a good-not-great player most years, or one that stays empty in a mature league.
- A tacky Hall of Famer mark (the owner turned down a gold banner on the card: a pill only).
- Any figure a screen or letter shows that the league could not know (fog of war holds; ratings never decide a vote).

## Decisions made with the owner

- **The wait**: a player is on the ballot three seasons after his last season (not the NFL's five).
- **Founding members and records**: use the real NFL record holders, identified by jersey number, the cities they
  played in and their years, never by name. Both the record book and the Hall carry them.
- **Placeholder art**: each founding member has a picture slot. Until the owner supplies art, the slot shows the jersey
  number in his team's colors.
- **The mark**: a gold pill (first in the honors row on a card) and a small gold HOF tag beside the name in tables,
  links and mail. No banner.
- **Voices**: the three sample voices (a Company Man, a Quiet Pro, a Fiery Competitor retiring) read right.
- **The first voted class** landing around a league's ninth season is fine: the founders fill the Hall before it
  (my call, as the owner left it open; the example league's first voted class was the Class of 2035).
- **Backups share one note** from the head coach instead of a letter each (my call, left open by the owner).

## Approaches considered

**How the Hall gets members early.**
- *Start empty and wait* — honest, but a new league has no Hall for about nine seasons (veterans' careers before 2026
  are not on record, so no early retiree clears the bar).
- *An invented founding class* — full on day one, but built on careers nobody played. Rejected.
- *Real record holders, unnamed* (chosen, the owner's idea) — real history, full on day one, and the same data seeds
  the record book.

**Who writes the retirement letter.**
- *The head coach, quoting the player* — natural third person, but the player's own voice is the point.
- *The player, from banks of whole hand-written lines by personality* (chosen) — the same machinery that already writes
  his quotes when he is drafted or signs (`playerQuote.ts`), so the voice is consistent across his career.

**How votes are cast.**
- *A threshold on a score* — predictable and dull, no near-misses.
- *48 voters, each voting yes with a chance read from the candidate's case* (chosen) — a binomial draw on its own
  stream: real vote shares, first-ballot moments, players who wait years, all reproducible from the seed.

## Part 1: retirement letters

### Who gets what

A player who finished last season with your team and retires at the new league year (today's rule in
`newYearMail`) gets one of:

- **His own letter** when he held a role for you: a season as a starter for you (`seasonRole`), any season honor or
  All-League pick, a captaincy, or four or more seasons with you.
- **A line in the head coach's one note** otherwise: "Ty Reynolds, Drake Roberts, Eli Parker and Zavier Newton have
  retired. All four were backups with us in 2026." One note a new league year, filed by the head coach, house rules.

Old saves' one-player notes keep folding as today (`FOLDED`, `threadLabel`); the fold's label stays "N players
retire", and `memberTitle` learns the new subjects.

### The letter

- **From** the player. **Subject** in his voice ("I'm retiring", "Ten seasons is enough"), never his own name.
- **Body**: two or three short paragraphs, first person, to you. It opens with the news. It mentions at most one or
  two moments, chosen by what is true, most specific first: he played his whole career here, he won a title here,
  he was a captain here, he started for you, he retires over concussions (health first, in every voice), he is going
  into coaching (`coachOfPlayer`: "I'll be coaching linebackers in Detroit"). It never recites his stats or honors.
- **The card** under the letter carries the numbers, in the screen's voice: "His career · EDGE · No. 55", his years
  with you and how he came (draft year, round, pick), his games and main totals ("Since 2026" when his career began
  before the league's record), his best season, his honors, and from Part 3 his Hall of Fame line ("On the ballot for
  the Class of 2034"). A card, not prose, so it is never his mouth.
- **Words**: whole hand-written lines per personality and moment, slots for facts only, chosen through `say` (the
  most specific line that fits, none said this league year, the plain voice when his own are spent), exactly as
  `playerQuoteLines.ts` does. New moments: `retired` (with narrower cases for one team, a title, a captaincy, a
  starting season, concussions, coaching next) and, in Part 3, `elected`. Every line goes through `letterRules.ts`
  (the file joins `LETTER_FILES` with `quotes: true`).
- **One voice per player across the game.** The letter uses the per-personality voices of `playerQuoteLines.ts` (the
  ones his SNN quotes use), not the three money-talk voices of the contract threads (`voiceOf` in `threadVoice.ts`:
  proud, loyal, plain). A retired player has no agent (`Player.agent` is absent once retired), so no agent writes for
  him.
- **His voice must be saved at retirement.** He is slimmed in the same `beginOffseason` call he retires in
  (`offseason/index.ts`), so his traits are gone by the time mail is delivered. Keep one small object on the player,
  added to `RETIRED_KEEP`: `farewell?: { voice: PersonalityName; season: number }`, his personality at retirement
  (`personalityOf(trueCharacter(p))`) and the league year he retired. Nothing reads it but the letter writers. Old
  saves have none: they use the plain voice, and the league year is read from his last season with games. Players who
  leave football from camp (`personnel/futures.ts`) get their `farewell` too, but no retirement letter or note: they
  left your team by a cut. Their voice waits for a Hall letter.

### SNN

In the new league year's edition (`snnDays.ts`), a tile for a retiring player with public standing
(`publicStanding.ts`: an award, an All-League pick, a top-five stat, a long career as a starter), told to SNN's rules:
who he was, the honors, two numbers a sentence, and from Part 3 when he goes on the ballot. One retirement tile at most
an edition unless the bars say otherwise (`DAY`). The lead stays with changes at the top.

### The ",," bug

Gone with the rewrite (`careerWords` ends in a comma and the sentence adds one). A test holds every new letter to no
doubled punctuation.

## Part 2: the record book with real history

### The data

A new data file (`src/engine/data/history.ts` or similar) holds the NFL's regular-season records through the 2025
season, compiled by hand and each checked against a public source (Pro Football Reference's leader pages, the Hall of
Fame's pages) with the source noted beside it:

- **Categories**: the count categories the Records tab already ranks: passing yards and TDs, rushing yards and TDs,
  receptions, receiving yards and TDs, sacks (official since 1982), interceptions, field goals. Rate categories,
  tackles, pressures and punting stay the league's own (the NFL's are unofficial or ruled differently).
- **Depth**: the top five of each, single season and career, ties kept.
- **Each entry**: the value, position, jersey number (a season record: the one he wore that season; a career record:
  the one from his longest stint), the cities
  (as they were then: Houston, Oakland, St. Louis keep their old city), the year or span, and for colors the league's
  team in that city if there is one, else a neutral color. No name, anywhere, including comments in the file: a key
  such as `wr80sf` is enough.
- Single-season records stand as set, whatever the schedule's length was (14, 16 or 17 games).
- An active real player may hold a record (23 sacks, No. 95, Cleveland, 2025). He is in the record book only.

### The Records tab

- A **Single season / Career** switch (today it is single season only).
- Real entries and the league's players in one list, ranked by value (a tie: the earlier one first). A real row shows
  a small jersey tile in its colors, the city and the year ("Denver · 2013"). A league row is as today.
- `seasonRecords` and a new `careerRecords` read both; the real entries are constants, never in the save.

### SNN

When a league player passes a real or league record (a single season when his season ends, a career the week he
passes it), SNN's weekly edition carries it, ranked high. It names the mark he passed by number, city and year ("He
passed the 5,477 yards No. 18 threw for in Denver in 2013"). One story a record a season. The leaders check
(`scripts/leaders.ts`) keeps judging against the NFL's ceiling as today; its sack ceiling (22.5) predates the 2025
record (23), a separate call for the owner.

## Part 3: the Hall of Fame

### Founding members

The retired holders of the records at the top of Part 2's categories (career and single season, about a dozen people:
the record holders still playing are not members). Each has a plaque: picture slot (the jersey tile until art
exists), position, cities, years, his record lines, titles (league championships, never "Super Bowl") and first-team
All-League picks and MVPs where they count (the AP's first team as the standard). These honors are a second
compilation in the same data file, each with its own source noted. Static data, never in the save. The
owner will add placeholder art: the plaque takes an optional image path (`public/hall/<key>.png` or similar) and falls
back to the tile.

**Changed in review (owner):** no founders. The Hall opens with real members of the NFL's Hall, up to 20 a position
(fewer where the real Hall has fewer, as at kicker and punter), modern careers (from 1950), every inducted holder of a
mark among them and the rest the most decorated; each plaque says his real class. A record holder the real Hall has not
elected keeps his marks and has no plaque. Below, "founder" means one of these earlier members.

A founder is not a league person: there is no `Player` behind him. He appears only on the Hall of Fame tab, in the
Records tab's real rows and in SNN's record stories (by number, city and year), never through `PlayerLink`, and the
gold pill and HOF tag are for league people only. A real record row whose holder is a founder opens the Hall tab at his
plaque (my call).

### Eligibility

- **Players**: retired, with at least one season in the league's record, three full seasons after his last one. His
  last season S puts him on the ballot voted the week of the final of season S+3, for the Class of S+4 (enshrined
  before season S+4 begins).
- **Head coaches**: retired from coaching (`league.retiredCoaches`) with at least one season as a head coach, on the
  same clock from his last season coaching. Assistants and coordinators are not eligible.
- **General managers**: retired (`gm.retired`), same clock, not your own GM.
- A candidate stays on the ballot ten years at most, and leaves it after a vote under 5%.

### The case

Read from public records only (awards, All-League teams, titles, the box scores' totals, seasons), never ratings:

- **Players**: season awards (MVP heaviest, then OPOY and DPOY, the final's MVP, the rookie and comeback awards
  lightest), All-League first and second teams, players of the month and week a little, titles (on the champion with
  eight or more games that season), seasons as a starter, captaincies a little, his place among the league's careers
  at his position's main stat (league players and the seasons on record only: the real history never enters a case or
  shares a ranking with one), and seasons before the league's record counted for longevity only (a fraction of a
  starting season each, since we know he played them but not how).
- **Head coaches**: titles heaviest, playoff wins, regular-season wins and winning seasons, a losing career weighed
  down (`coachRecord`).
- **General managers**: titles and playoff trips under him, winning seasons (`gmRecord`).
- Linemen, kickers and punters are judged on honors, titles and seasons, since they have no telling totals.

The weights are a tuning step (below); the scratch model the examples used is a starting point, not a decision.

### The vote

- **When**: the week of the final, when `scheduleNextRound` sets the final (`league.ts`), so the class is known before
  the game. Season awards are voted when the regular season ends, so every honor a candidate could have already exists. It runs on its own
  stream (`${seed}:hall:${season}`) and is stored, since it draws. Nothing else in the sim draws differently.
- **The ballot**: up to 15 players (the strongest eligible cases above a floor, first-year candidates included), and a
  separate short ballot for head coaches and general managers (up to 5).
- **Votes**: 48 voters. Each votes yes with a chance read from the candidate's case (a smooth curve, so a strong case
  is near-certain and a borderline one is a coin), drawn as one binomial per candidate. 80% (39 of 48) elects.
- **The class**: at most 5 players and 2 coaches or general managers (7 at first; the owner set 5 in review). If more clear 80%, the most votes go in and the
  rest stay on the ballot. A class may be empty.
- **First ballot** is noted when elected in his first year on it.

### What is kept

`League.hall` (save format 111, with a migration that adds it empty and needs nothing else): one entry a season voted,
each with its ballot (kind, id, votes, his year on the ballot) and who was elected. Members, the current ballot, who
dropped off and first-ballot status are all read from it. Founders are not stored. Retired players, coaches and GMs
are already kept whole enough to show (`RETIRED_KEEP`, `retiredCoaches`, `gms`).

### The moments

1. **The class is named** (the week of the final): the league office's letter to everyone. It names the class with
   who was a first-ballot pick and when they will be enshrined, then a line for each of your former players on the
   ballot ("Dante Griffin, who played his last season for the Blizzard, received 10% of the vote and stays on the
   ballot"), then a table of the ballot (player, teams, vote). Not "Needs you".
2. **Your former player is elected**: a short letter from him to you, in his voice (`elected` moment: "I got the call
   today. I'm in the Hall of Fame."), for a player with a role on your team (Part 1's rule) at any point in his career.
   His voice is the one saved at retirement. A former head coach or GM of yours gets the same letter in a plain voice.
3. **Enshrinement**: SNN's cut-down day edition carries a tile when the gold jackets go on ("Rodriguez and Ryan
   receive their gold jackets"), told to SNN's rules: who they were, what they won, one plain quote at most.
   Later (0.5.14, the owner): SNN also tells the vote, a tile in the edition before the final ("James Vincent leads the
   Hall of Fame's Class of 2046"), and a big class is named over short sentences, players before coaches.
4. **His retirement card** and the director's "where are they now" notes (`formerNews.ts`) can mention a Hall vote of
   a former player as a moment; the builder decides if it fits that letter's bars.

### The Hall of Fame tab

On the Stats screen beside Awards (`#/stats/hall`), following `docs/UI.md`:

1. **The newest class**: faces (`PlayerAvatar`), position, teams and years, vote share, a gold "First ballot" pill.
   Earlier classes follow, newest first, or behind a class picker in the header (`PageHeader` aside), the builder's
   call.
2. **The ballot**: the last vote's names with their year on the ballot and a bar to the 80% line; your former players'
   rows are `tr.is-user`.
3. **Eligible soon**: retired players whose case would make a ballot, with the class they are eligible for.
4. **Coaches and general managers**: their members and ballot, or one plain sentence when there are none.
5. **Earlier members**: the real Hall's plaques, a position at a time (quarterbacks first, or the position of the
   plaque a record row asked for). Last, so the league's own Hall leads once it has a class (changed in review: up to
   20 a position fills a screen).

Words follow "Words on a screen": no paragraph describing the panel; the 80% rule sits on the bar's label or tooltip.

### The mark

- A gold pill "Hall of Fame 2035" first in the honors row on a retired player's card, and on coach and GM cards.
- A small gold HOF tag after the name through `PlayerLink` (and the coach and GM links) wherever a Hall of Famer is
  named: tables, mail, the edition.
- One gold color added to `styles.css` (light and dark), used only for the Hall.

## Rules everywhere

- **Fog of war**: everything here is public record. No rating, trait or scout read appears or decides anything. The
  saved personality only chooses words, as quotes already do.
- **Sim isolation**: the election draws on its own stream. Nothing in the sim reads `League.hall`, the saved voice or
  the history data. A test plays a season with the Hall on and off (or with mail filed and never filed) and gets the
  same games.
- **House rules** (`docs/NEWS.md`, "Words in a letter" and SNN's rules) for every letter, note and story. American
  football English on every screen.
- **Save**: `SAVE_VERSION` 111 (main is at 110 with agents), a `migrate.ts` step, `League` stays plain JSON.

## Calibration

The owner's standard: aim for the NFL's average, not hyper-realism. Targets, judged over several 20-season leagues:

- From a league's twelfth season on, 2 to 5 players a class, about 3 on average; no class over 7.
- 0 to 1 head coach or general manager a class on average.
- About half of each class elected on its first ballot.
- Early seasons may be empty, and the first voted class lands around season 9.

**Where the scratch model stands** (the examples' model, `hof-long`, 20 seasons, about 210 retirements a season): the
first voted class came in 2037 (the twelfth season), and 2040–2047 averaged 1.6 a class with four empty years. Two of
the thirteen members were punters (six or more first-team All-League picks each). So the model is too strict for a
mature league and too generous to specialists: an All-League pick at kicker or punter needs to count for less, or
specialists need a higher bar. The seven-season example league (`hof-preview`) put its first class at season 9.

**The starting point** (the scratch model, not in the repo, written down here): award points MVP 10, OPOY and DPOY 7,
the final's MVP 3, rookie awards 1.5, comeback 1, All-League first team 4 and second team 2, a player of the month 0.3
and of the week 0.05; a title 1.5; a season as a starter (600 or more scrimmage snaps, or 12 games for a kicker or
punter) 0.5; a season before the league's record 0.25; a captaincy 0.3; his rank among the league's careers at his
position's main stat (passing yards, rushing yards, receiving yards for receivers and tight ends, sacks for linemen
on defense, tackles for linebackers, interceptions for the secondary, field goals, punts) first 4, top three 3, top ten
1.5; offensive linemen get no rank term. The vote curve: a yes chance of `1 / (1 + e^-((case - 20) / 3.5))`, a ballot
floor of a case of 8.

**Stop rule**: tune the case weights and the vote curve with a fast probe (two 20-season leagues), stop once three
seeds in a row sit inside the targets, and report the numbers to the owner before the PR. A preview script
(`npm run hall [-- seed] [--seasons n] [--counts]`) plays seasons and writes every ballot, class and Hall letter to
`.check/hall.md`, with class sizes a season under `--counts`, the figures the bars are set from. It is a preview, not a
check.

## How it ships

One pull request (the owner's call), one patch bump (0.5.12 on main, so 0.5.13) with one changelog entry. Inside it, build in this order so each
part stands on the last:

1. **Retirement letters**: the saved voice, the letter and its card, the head coach's note, SNN's retirement tile, the
   ",," fix.
2. **The record book**: the history data, the Records tab's career view and real rows, SNN's record story.
3. **The Hall of Fame**: founders, eligibility, the vote, `League.hall`, the three moments, the tab, the pill and tag,
   the Hall line on the retirement card, and the preview script.

`docs/MVP.md` gains a line for it, and `docs/GAME_DESIGN.md`'s "Later" list loses "a hall of fame".

## Left to the builder

- The exact hook for the vote (the step that sets the final) and for enshrinement (camp opening or cut-down day).
- Which narrower cases each personality's retirement lines cover, as long as every personality has plain lines for
  every moment and every case has at least one line somewhere.
- Where earlier classes live on the tab (a picker or a scroll).
- The founders' exact list once the record data is compiled (one plaque per retired holder of a top record).
