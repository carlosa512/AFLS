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

Specialists in the draft, 2011-2026 (nflverse, 61 in all): kickers 32 (2.1 a year, rounds 2-7, mostly 5-6), punters 29
(2.1 a year, rounds 3-7, mostly 5-7). None in round 1; 3 of 61 (a kicker in round 2, a kicker in round 3, a punter in
round 3) before round 4, so 58 of 61 = 0.95 go in round 4 or later.

First-round picks by group, 2011-2026: OL 106, QB 51, RB 22, WR/TE 83, defense 248.

## Consensus All-Americans (measured, selections 2015-2025)

From each season's Wikipedia page (the consensus selections table: name, position, class year, school) against the next
spring's draft. Seasons 2010-2014 use a table the script does not parse, so the window is 2015-2025 (298 selections).
**"In the class" means drafted that spring** (an underclassman who returns to school is outside the class).

| Group | Selections | Drafted | Round 1 | Rounds 1-2 | Rounds 3-7 | Not drafted |
|---|---|---|---|---|---|---|
| Seniors | 115 | 91 | 36 | 55 | 36 | 24 |
| Underclassmen | 183 | 122 | 68 | 93 | 29 | 61 |
| All | 298 | 213 | 104 | 148 | 65 | 85 |

Of the drafted, 148 of 213 = 0.69 went in rounds 1-2. Underclassmen not drafted that spring: 61 of 298 selections =
0.20, the upper bound for the share of a first-team spot that goes outside the class. Kickers and punters among them: 22
selections, 6 drafted (rounds 4-7, none before round 4).

Heisman: 54 of 81 draft-eligible winners went in round 1, nearly all since 2007 (published summary, not measured, from
https://en.wikipedia.org/wiki/List_of_Heisman_Trophy_winners); the measurement above agrees (10 of 11).

## Gaps for Task 13

- **Final college season totals by position and draft round are not measured.** nflverse `draft_picks` carries pro stats
  only; college season stats (cfbfastR, Sports Reference) are not fetched by the script. `COLLEGE.lines` and
  `COLLEGE.standout` are unresearched AFLS estimates; the check's season-totals line stays a warning until sourced.
- Second-team All-America share outside the class: no table parsed, AFLS estimate.
- A Lou Groza winner is not "outside the class": 14 of 16 were simply not drafted that spring (kickers are seniors, and
  most go undrafted). The kicker's outside share is an AFLS estimate (0.05, a rare underclassman).

## Targets for AFLS

| Line | Value | Source |
|---|---|---|
| Player of the Year in round 1 | 0.90 of those drafted that spring (10 of 11) | measured |
| First-team All-Americans in rounds 1-2 | 0.69 of those drafted that spring (148 of 213) | measured, consensus selections 2015-2025 |
| Kickers and punters not drafted before round 4 | 0.95 of those drafted (58 of 61) | measured |
| Share outside the class: stars | 0.25-0.31, bounded by the 3-5 of 16 winners not drafted that spring | AFLS estimate under a measured ceiling |
| Share outside the class: first-team All-America | 0.20 (61 of 298 underclassmen not drafted) | measured upper bound |
| Share outside the class: second team, kicker | 0.15, 0.05 | AFLS estimate |
| Board churn: a kickoff top 32 that goes in round 1 | about 0.5 | AFLS estimate (the owner's), no clean source |

Board churn has no clean source: published preseason big boards vary and shift weekly. The owner's estimate stands
(about half of a kickoff top 32 goes in round 1) until a source is found.
