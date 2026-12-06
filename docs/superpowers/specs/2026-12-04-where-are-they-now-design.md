# Where are they now — design

Agreed with the owner 2026-12-04. One pull request when ready.

## What it is for

People you worked with disappear from view once they leave your team. A player you drafted wins the MVP somewhere else,
your old defensive coordinator becomes a head coach, a captain you traded retires, and today nothing tells you. The owner
wants the game to follow *you*, the general manager, so the league feels alive and your history carries across teams and
jobs. The model is Football Manager's "favoured personnel": a short list of people tied to you by real history, and news
about them now and then, never a report on everyone.

**Success:** you recognise every name in the letter, and now and then one of them makes you stop. "We let him go, and
he was first-team All-League." "Our old coordinator got the head job in Denver."

## Goals

- **Your key people:** worked out from history whenever a letter is written, never kept by hand. Only people who
  mattered make it, and the list follows your GM to any new job. (First built with a cap of 15; dropped in 0.5.5 because
  after a job change the starters left behind filled it and pushed out people with real news.)
- **One yearly letter** from your scouting director, filed after the title game: what 3 to 6 of your key people did
  this season, in his voice.
- **A short note when something big happens** to one key person, from the same director, the week it happens: an honor,
  a title, a retirement, a former coach getting a head coaching job, a key player coming back to face you. About 2 to 4
  a league year, never more than one a week.
- **Honest but fair.** A player you let go who had a great year is said plainly, once, with no dig. A player struggling
  is not dwelt on.

## Non-goals

- No screen and no list to manage. The watch list stays the one list you keep.
- No change to SNN. It may cover the same MVP in its own voice; that is fine.
- No availability alerts. A key person coming free is the watch list's job (`watchMail.ts`), not this one.
- Nobody from before the save began. A new league has no history with you, so the list starts empty and fills as you
  play.

## Anti-goals (a failure even if it works)

- **A roll call.** Not everyone who ever wore your jersey. If the list reads like a roster, it is wrong.
- **A list of numbers.** A judgment with the facts behind it, in the house voice (`docs/NEWS.md`, "Words in a letter"):
  at most two numbers a sentence.
- **A flood.** More than one note in a week, or notes that stop meaning something.
- **The fog of war breaks.** Public facts only: stats, starts, honors, team results, jobs, retirements. Never ratings,
  `player.ratings`, `playerOvr`, `potential`, traits or anything a scout reads.
- **Play changes.** Nothing in the sim reads it, nothing draws from any stream, and a season played with the letters
  filed and never filed comes out the same.

## Approaches considered

**When the in-season news comes** (the owner picked C):

- **A. Ride along** in the director's next letter (draft letters after weeks 4, 9, 13 and 16). No extra mail, but news
  can be four weeks stale.
- **B. Its own note for any news,** the week it happens. Timely, but needs a hard cap or it floods.
- **C. Its own note only for the biggest moments; everything else waits for the yearly letter. Chosen.** Timely where
  it matters, rare enough that each note counts.

**How "your key people" is known** (the builder's call, recorded here):

- **Work it out from records each time a letter is written. Chosen.** Drafts (`Player.draft`), seasons played by team
  (`Player.splitStats`), how he left (`Player.left`), your GM's jobs (`GeneralManager.appointments`, `career`), the big
  trades and signings kept on his record (`GeneralManager.deals`, `gmMoves.ts`), coaches' careers (`Coach.career`,
  `records.ts`), captains. Nothing new is saved, old saves just work, and no `SAVE_VERSION` bump.
- Keep a stored list on your GM, updated as things happen. Rejected: a migration, and a second record that can drift
  from the first.

## Who is a key person

A person is a candidate once they have **left you**: a player no longer on the team you run, or on a team you ran before;
a coach no longer on your staff. Someone still with you is not "where are they now".

Each candidate gets a weight from what they did with you. A proposal for the builder to tune (see "Tuning"):

- **Players:** drafted by your team while you were its GM (more for an early round); seasons as a regular starter for
  you (read from snaps, as `seasonRole` does); captain under you; brought in by you in a trade with a first-round pick
  or as a big outside signing (both on your record in `gmMoves.ts`). A player who was only a backup for a season, with
  none of the above, never makes it.
- **Coaches:** your head coach or a coordinator under you; a position coach under you only once he has become a
  coordinator or head coach elsewhere.

The list is everyone over the weighting's bar, strongest first (no cap since 0.5.5). A retired player or coach stays on it for the season he
retires, then leaves it.

Settled after the builder check (the designer's calls, for the owner to check):

- **"Under you" means your GM's own jobs in this save:** `league.gms[league.userGmId].appointments`, interim ones
  included, and only seasons inside them. A generated opening tenure with no results counts from the save's start.
  Coaches and players at your team before you arrived are not yours.
- **A player you inherited counts once he has started a season for you.** The owner asked for "guys we've worked with",
  not only the ones you brought in.
- **Seasons by team:** a season at one team reads his whole line; a split season reads his part at your team
  (`statTeams`, `splitStats`). Saves too old to have snaps (before v33) count games started instead.
- **Brought in by you:** your team's draft picks while you were GM, trade-ups included (`Player.draft`, its `deal` and
  `via`); trades with a first-round pick in them and big outside signings from `GeneralManager.deals`. A trade for a
  second-round pick alone is not on record and does not count.
- **A coach under you:** a `Coach.career` season at your team inside your tenure. Retired coaches are read from
  `league.retiredCoaches`. A former player of yours on a staff is found through `Coach.playerId`.

## The yearly letter

- Filed once a league year, after the title game, from your scouting director (`director` in `senders.ts`). It asks
  nothing.
- **3 to 6 key people**, picked by how big their news is, weighted by how much they mattered to you. A season with
  nothing to tell files a shorter letter, and a season with no key people files none.
- The season is the one just played: after the title game `league.season` has not ticked over yet, so read the year
  the way `draftNotes.ts` does for its title moment.
- **What counts as news:** a starter's season that stood out (the stat bar `seasonNote` uses, taken out on its own: its
  growth branch reads ratings and stays out), an honor (awards,
  All-League, the final's MVP), a playoff run or a title, a new job (a coach promoted, a former player hired as a
  coach), a move to a new team, a retirement, a comeback from a long injury.
- Each person gets a sentence or two: who they were to you, then what they did. "Marcus Hall started at left tackle
  for us for three years. He made first-team All-League in Seattle this season."
- One opening line on the season and no sign-off padding. Laid out as the director's other letters are (the `report`
  layout, one row a person), each row with its face.

## The notes

- The same director, its own short letter, filed the week it happens, for these moments only:
  - an MVP or another season award, or first-team All-League;
  - a key person's team wins the title (or he is the final's MVP);
  - a retirement;
  - a former coach of yours hired as a head coach, or a former player of yours hired onto a staff;
  - a key player's first game against you since he left, if he starts for them (the note files the week before the game).
- **At most one a week and about four a league year.** When two moments land the same week, the bigger one files and
  the other waits for the yearly letter.
- A moment told in a note is not told again in the yearly letter, unless something new happened since.
- Two or three sentences, the same voice and rules as the letter.

## Words

- The director's voice: analytical and hedged, a judgment with its reason (`docs/NEWS.md`). The house rules hold:
  plain complete sentences, players are players, a team and never a club, no semicolons, no colon or dash inside a
  sentence, it stops on a fact.
- Every sentence goes through `say` in `voice.ts`, the new file is in `LETTER_FILES` (`letterRules.ts`), and no sentence
  repeats within a league year (`seasonSaid`, `around`) or within a letter with a name swapped (`aroundShape`).
- Variety: every slot the letter fills often has at least three lines in a typical case, held by a test like
  `voiceRange.test.ts`.
- How a player left sets the tone of his line: traded, cut, walked, or you left the team. A great year from a player you
  cut is said once and plainly. A retired player keeps no record of how he left (`RETIRED_KEEP`), so his line is about
  his career: his seasons with you and in all.

## What is remembered

No new league state and no `SAVE_VERSION` bump. What was told lives where the other letters keep it: the letters' and
notes' `covered` keys (`former:{season}:{person}:{moment}`, the builder's exact shape), read back to keep a moment out of
the yearly letter once a note told it, to hold the one-a-week and league-year caps, and to tell a moment only once.
The first-game note reads next week's schedule when the week before is filed.

## Tuning

Guessed numbers, each with a target and a stop rule:

- The key-people weights and cap: aim for 8 to 15 people after five seasons in one job. Stop when a five-season league
  lands there for three seeds.
- Note bars: aim for 2 to 4 notes a league year after season three, none in most weeks. Stop when three seeds land
  inside it.
- Yearly letter: 3 to 6 people from season three on.

A preview script, `npm run former-letters`, plays seasons and writes every letter and note to `.check/former-letters.md`
with the counts above at the top, for reading the words and steering the numbers. A preview, not a check.

## Checks

Mail-side only, so no sims. `npm run typecheck`, the new unit tests, `letterRules.test.ts`, `npm run letters` (nothing
flagged), and a season test that plays several seasons and holds the caps (one note a week, the league-year count, the
letter's size) and shows play is the same with the mail filed and never filed (`snnWeek.season.test.ts` is the pattern).
Then CI on the pull request.

## Shipping

Not an MVP item, so a patch bump (0.5.3 to 0.5.4), a `src/ui/changelog.ts` entry, and a mention on the "Full news and
media outlets" line in `docs/MVP.md`'s after-alpha list.

## Left to the builder

The exact weights, bars and caps (inside the targets above), the lines, the file names (one editor and one voice file,
like `watchMail.ts`), the mail's keys and category, how a row's face is chosen, and the preview's shape.
