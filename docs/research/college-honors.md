# College honors and the draft

Targets behind `COLLEGE` (`src/engine/collegeTuning.ts`) and the `college` check. Spec:
`docs/superpowers/specs/2026-12-02-draft-class-season-design.md`. Script: `scripts/research-college.py` (Wikipedia's
award lists against nflverse `draft_picks.csv`).

## Measured (the script, awards 2010-2025, drafts 2011-2026)

Each award has 16 winners. "Not drafted" is not drafted the next spring: an underclassman's winner who stays another year,
a name that does not match, or a player nobody picked. It is the ceiling on the share outside the class.

| Honor | Winners | Drafted | Round 1 | Rounds 2-3 | Rounds 4-7 | Not drafted |
|---|---|---|---|---|---|---|
| Player of the Year (Heisman) | 16 | 11 | 10 | 1 | 0 | 5 |
| Quarterback (Davey O'Brien) | 16 | 12 | 11 | 0 | 1 | 4 |
| Running back (Doak Walker) | 16 | 12 | 6 | 5 | 1 | 4 |
| Receiver (Biletnikoff) | 16 | 11 | 8 | 2 | 1 | 5 |
| Tight end (Mackey) | 16 | 13 | 4 | 6 | 3 | 3 |
| Lineman (Outland) | 16 | 12 | 10 | 2 | 0 | 4 |
| Defense (Bednarik) | 16 | 13 | 9 | 3 | 1 | 3 |
| Defense (Nagurski) | 16 | 12 | 7 | 3 | 2 | 4 |
| Kicker (Lou Groza) | 16 | 2 | 0 | 0 | 2 | 14 |

Of the winners drafted the next spring, Player of the Year went in round 1 in 10 of 11, the quarterback in 11 of 12, the
lineman in 10 of 12, the defensive winners 16 of 25. Kickers: a Lou Groza winner is almost never drafted that spring.

Specialists in the draft, 2011-2026: kickers 32 (2.1 a year, rounds 2-7, mostly 5-6), punters 29 (2.1 a year, rounds 3-7,
mostly 5-7). Neither goes in round 1; one in 61 goes in rounds 2-3.

First-round picks by group, 2011-2026: OL 106, QB 51, RB 22, WR/TE 83, defense 248.

## From published summaries, not measured

- Heisman winners: 54 of 81 draft-eligible winners went in round 1, nearly all of them since 2007 (the award's history
  and the draft: https://en.wikipedia.org/wiki/List_of_Heisman_Trophy_winners). Matches the 10 of 11 above.
- Consensus All-America first team (AP, https://en.wikipedia.org/wiki/College_football_All-America_Team): by the
  published summaries about two thirds of first-team seniors are drafted, about half of them in rounds 1-2, kickers and
  punters in rounds 5-7 or not at all. Not parsed here: team pages change shape by year.

## Targets for AFLS

| Line | Value | Source |
|---|---|---|
| Player of the Year in round 1 | 0.90 of those in the class | measured |
| First-team All-Americans in rounds 1-2 | 0.60 of those in the class | published summaries |
| Specialists undrafted by round 4 | 0.97 of Kickers and Punters of the Year | measured |
| Share of each honor outside the class | 0.2-0.3 stars, 0.15-0.2 All-America | measured ceiling (not drafted) |
| Board churn: a kickoff top 32 that goes in round 1 | about 0.5 | AFLS estimate (the owner's), no clean source |

Board churn has no clean source: published preseason big boards vary and shift weekly. The owner's estimate stands
(about half of a kickoff top 32 goes in round 1) until a source is found.
