# Who fights: fights across the field, and the league's fine for them

Owner's ask (2026-11-28): "Way too many QBs getting into fights, which you don't really see irl." Chosen: fights
where the NFL has them (not the small swap), and the NFL's norm for punishing them (a fine first, a ban for a repeat).

## Why

The discipline spec (`2026-11-23-discipline-design.md`, "On the field") meant fights to start from "a sack, a late hit,
a scrum after a turnover". Only the sack was built: `fight()` in `match/gameSim.ts` hangs off the after-the-whistle
unsportsmanlike foul a rusher draws on a sack, and the man who swings back is always the quarterback
(`EJECT.fightBack`). So every fight in the league is a pass rusher against a quarterback.

In the owner's save (`afls-jax-2038-complete.json`, 2037–38): 13 fight ejections, 3 of them quarterbacks (23%), every
one of them EDGE, DT or QB; EDGE players took 16 of all 25 ejections. Every fight ejection is also a one-game league
suspension (`reviewWeek` in `conduct.ts`), so a quarterback's fight cost his team its starter for a week.

## What the NFL does

Quirky Research's ejection list (https://www.quirkyresearch.com/football-lists/nfl-ejections/), rows labelled
"Fighting", 2016–2025: 56 ejections. These go in `docs/research/discipline.md` as a new section, "Who fights".

| Position | Fight ejections | Share |
|---|---|---|
| WR | 14 | 25% |
| CB | 11 | 20% |
| DL (DE, DT, NT) | 11 | 20% |
| OL | 9 | 16% |
| S (and one listed DB) | 8 | 14% |
| LB | 3 | 5% |
| RB | 2 | 4% |
| TE, QB, K, P | 0 | 0% |

- **Areas:** receivers and the secondary (WR, TE, CB, S) 33 of 56, 59%; the lines (OL, DL) 20 of 56, 36%; backs and
  linebackers 5 of 56, 9%.
- **No quarterback** was ejected for anything in the list back to 2005.
- **Pairs:** in 19 of 32 fights (59%) both teams lost a man. Cross-team pairings: CB–WR 6, DL–OL 5, S–WR 4, S–CB 2, and
  one each of WR–DB, OL–CB, OL–S, RB–DL, RB–LB, LB–DL.
- The list gives no play context beyond a few notes (three after a touchback, two on a kickoff).
- The count of fights here (rows labelled "Fighting" only) is lower than `discipline.md`'s 84 of 145 (which also counts
  punches and striking): the mix above is the sample for *who*; the existing table stays the sample for *how many*.

## Goals

- Fights start where the NFL's do: after a sack (the lines), after a late hit on a catch (receivers and the secondary),
  after a late hit on a run (backs, linebackers, the lines).
- A quarterback never fights.
- Both men go in about six fights of ten.
- A first fight ejection is a league fine; a second ejection in the same league year is a suspension (the ladder as
  today, 1, 2, 4 games).
- The discipline check judges who fights, so this can't drift back.

## Non-goals

- Kickoff and punt scrums: about three of 56 NFL fights; nothing in the engine flags a kick play's after-the-whistle foul
  to hang one on.
- A scrum after a turnover: personal fouls aren't rolled on a turnover (`personalFouls` returns early); a fight there
  would need a new foul, which moves the penalty lines.
- Who throws the first punch on the page: the man who drew the foul starts it, as today; nothing on a screen says who
  started it beyond the play text.
- The off-field "fight away from the stadium" (`TROUBLE`, kind `fight`): unchanged, still a suspension.

## Anti-goals

- Any change to a penalty's rate, yards or enforcement: a fight draws only on the game's `:eject` stream, as today, so
  with `EJECT.on` false every other roll is unchanged.
- A quarterback ejected for fighting, ever.
- A fight with no foul behind it.

## Approaches

1. **Swap who swings back (not chosen).** On a sack, an offensive lineman swings back instead of the quarterback.
   Smallest change, keeps every count; but fights stay rusher-against-lineman only, so receivers and the secondary
   (59% of the NFL's) never fight and the EDGE pile-up stays.
2. **Fights where the NFL has them (chosen by the owner).** Fights also hang off the late hits the engine already flags
   on catches and runs, the sack fight gets the beaten lineman, and quarterbacks are out of it. Matches the NFL's mix and
   finishes what the discipline spec described. Costs a new tuning pass and new check lines.

## The design

### Where a fight starts

Each is drawn on the game's `ejectRng` only, at the moment the foul it hangs on is pushed (before acceptance: a man who
throws a punch is out whether or not the flag is taken, as today).

1. **A sack.** Unchanged trigger: the after-the-whistle unsportsmanlike conduct foul on the rusher (`personalFouls`,
   `UNSPORTSMANLIKE`). The other man is the lineman charged with the sack (the stats buffer's `sacksAllowed` entry on
   this play); with none charged, the offensive lineman with the shortest temper in the lineup. Never the quarterback.
2. **A late hit after a catch.** The unnecessary-roughness foul on a tackler (`personalFouls`, the tackle branch, only
   `unnecessaryRoughness`: a face mask or horse collar is during the play, not after the whistle). The other man is the
   receiver who was tackled.
3. **A late hit after a run.** The same foul on a run. The other man is the ball carrier or one of his blockers (an
   offensive lineman or tight end in the lineup); the split between them is a knob, tuned to the NFL's mix. A
   quarterback carrier (a designed run or a scramble) is never the other man: a blocker steps in instead.

The man who drew the foul starts it with odds `EJECT.<trigger> × hotHead(him)` (one knob per trigger: `fight` for the
sack as today, two new ones for the catch and the run). If he does, the other man swings back with odds
`EJECT.fightBack × hotHead(other)`, tuned up for the NFL's six pairs in ten. The man who swings back is flagged as today
(`flag(side, 'unsportsmanlike', him, 'offset')`: tallied, nothing enforced; the first man's foul stands).

A quarterback is never chosen as the other man and never starts one (he draws no personal fouls today; guard it
anyway). `hasCover` stays as it is.

### The league's review

`reviewWeek` in `conduct.ts`: an ejection for a fight becomes a league fine like any first ejection. A second ejection
of any kind in the same league year stays a suspension on the ladder. Comments and the discipline spec's "The league's
review" line change to match. Nothing else in the review changes.

### Words

- **Play text:** unchanged; the pair line ("X and Y are ejected for fighting.") already covers any two positions.
- **The league office's letter and the head coach's rows** (`conductVoice.ts`): a fined fight already has its lines
  (`The league has fined … for fighting … He was ejected for it.`). Check the selector reaches them now that fines are
  the norm.
- **SNN** (`snnConduct.ts`, `snnConductVoice.ts`): `angleOf` sends every fight ejection to `ejectFight`, whose lines all
  say "suspended". Split it: a fined fight gets its own lines (or its own angle), a suspended fight keeps today's. The
  new lines follow `docs/NEWS.md`'s house rules and `storyRules.ts`, and run through `npm run editions` and
  `npm run letters` for reading.
- **Quotes:** a story about a fight may quote the player as today (`playerQuote.ts`, the `trouble` and `suspended`
  moments); a fined fight uses `trouble`.

### The check (`scripts/conduct.ts`)

New lines, bands from the table above (owner's call, set here):

| Line | NFL | usual | normal |
|---|---|---|---|
| Quarterbacks ejected for fighting a league season | 0 | [0, 0] | [0, 0] (any fails) |
| Receivers and secondary share of fighters (WR, TE, CB, S) | 59% | [0.45, 0.75] | [0.30, 0.85] |
| Linemen share of fighters (OL, DT, EDGE) | 36% | [0.20, 0.50] | [0.10, 0.60] |
| Both men out, share of fights | 59% | [0.45, 0.75] | [0.30, 0.85] |

Printed only: fighters by position, and the backs-and-linebackers share (9%). A fight is counted from
`GameResult.ejections` (`why: 'fight'`): two ejections in one game within the same play's stoppage, one from each
side, are one fight with both out (the builder may record the pair on the result instead, if that is cleaner and stays
plain JSON with no save change).

Existing lines stay as they are, bands unmoved: ejections a league season [10, 20], fight share [0.45, 0.70], flagrant
[1, 6], league suspensions a season [3, 10], one-game share [0.60, 0.95], and the rest.

## Tuning, and when to stop

Knobs: the two new trigger odds (catch, run), the run's carrier-or-blocker split and `fightBack`. The sack's `fight`
odds may move too.

1. Steer with a fast probe: `npm run conduct -- --leagues 2 --seasons 4`.
2. Aim: the four new lines inside their usual bands, ejections a league season inside [10, 20] (today 9.2, warning), fight
   share inside [0.45, 0.70], flagrant unchanged.
3. Stop when all of those sit inside their usual bands on the fast probe, then confirm once on the full check
   (`npm run conduct`). Stop after six tuning steps regardless and report where each line sits.
4. **League suspensions a season may fall** now that a fight is a fine (today about 6.5; what remains is second
   ejections, dangerous-foul patterns and the off-field fight). If it lands under 3 (a warning), report the number to the
   owner. Do not raise ejection odds or move the band to lift it.

## Lines near their edge, and what may move

- Ejections a league season 9.2 warns under 10: this change should lift it.
- The quotes check's most printed line sits at 3 and fails above 3 (`npm run quotes -- --check`): more paired fights mean
  more fight stories that may quote a player. Run it once tuning is done.
- Meetings a club a season 5.72 (fails 6): fines jolt a mood less than bans (`REVIEW.jolt`: −0.4 against −0.9), and
  more men are ejected; run `npm run morale` once at the end.
- Who plays: an ejected man's lineup is rebuilt, so a game with a fight plays out differently after it; a handful of
  games a season. Seeded tests that pin a scene may move: find the scene instead of pinning a seed.
- Penalty lines in `npm run sim`: no foul's rate changes, but more swing-backs mean more offsetting unsportsmanlike flags
  tallied. Run `npm run sim -- 10` once to see the penalty rows hold.

## Tests

- `match/ejection.engine.test.ts`: each trigger can produce a fight and names the right other man (the charged lineman on
  a sack, the receiver on a catch, the carrier or a blocker on a run); a quarterback is never ejected for fighting over
  many games; with `EJECT.on` false nothing else in a game changes (as today).
- `conduct.test.ts`: a first fight ejection is a fine; a second ejection in the league year is a one-game suspension.
- `snnConduct.test.ts`: a fined fight gets a story that never says "suspended".
- `letterRules.test.ts` holds any new letter lines to the house rules.

## Version and docs

- `package.json`: a fix, the last number (0.5.0 → 0.5.1), per `docs/VERSIONING.md`.
- `docs/research/discipline.md`: the "Who fights" section and the new target rows.
- `2026-11-23-discipline-design.md`: the review line ("a fight … → a suspension") updated, pointing here.
- `CLAUDE.md`: the `conduct` check's description gains the new lines; the "lines near their edge" note updated after
  tuning.

## Left to the builder

- How to resolve "the receiver who was tackled" and "the carrier" from the play (the stats buffer's entries, or what the
  play already holds).
- Whether a pair is read from the ejections list or recorded on the result.
- The starting values of the new knobs (start the catch and run odds so the late-hit fights roughly match the sack's in
  count, then tune).
- Wording of the new SNN lines, within the house rules.

## Out of scope, next

The season-start reset of game-day edges and the playoff-workload hangover (owner, same day) are their own design, done
after this.
