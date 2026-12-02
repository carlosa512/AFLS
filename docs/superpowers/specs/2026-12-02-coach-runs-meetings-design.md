# The head coach runs the meetings (Pass 1)

Status: design, awaiting the owner's approval. Pass 2 (trust, staff meetings, a depth chart shared with the head
coach) gets its own design after this ships.

## Why

The head coach's weekly letter reads like a form. It asks the GM to pick a meeting's approach, what is behind it and
its timing, then echoes the picks back ("You went ahead: Say it straight · We're talking to Garrett's agent · Monday,
in film"). The owner wants the letter to be the head coach telling you what he plans to do and what he did, so his
personality shows and the letter reads as an update on the team, not a set of chores. Several lines also read stiff
("This is the first time his name has come up", "He starts for us, so a game without him would cost us on the
field"), and the letters should vary enough to stay worth reading.

Separately, SNN's "X is the teammate everyone wants" tile sits oddly among the league's news. It is inside-the-team
news, so it belongs in your own head coach's letter.

## Goals

1. Your head coach runs every team meeting himself. No meeting card, no approach, backing or timing to pick.
2. His letter tells the plan in the step he holds it, and how it went in a later letter.
3. He promises only what is his to give: words, and playing time when the staff sorts your depth chart.
4. The teammate story leaves SNN. A teammate moment on your team becomes a note in your head coach's letter.
5. Every line of the head coach's weekly letter is reread and rewritten where it is stiff, and the letter varies by
   his style (terse, plain, warm) and by what happened.

## Non-goals

- Player asks, a benched starter's question, trouble rulings (fine, sit, let it go), holdouts and trade requests stay
  yours, as they are.
- Your own address to the team in a crisis stays yours, card and all.
- How often meetings happen and how players take them (`suggest.ts`, `react.ts`) do not change.
- SNN changes nothing but the teammate story. Other senders' letters are not reworded in this pass.
- Pass 2: trust between you and your staff, staff meetings at camp, the bye, the deadline and season's end, and the
  head coach owning the depth chart with you able to ask and overrule.

## Anti-goals

- The head coach promising money, a roster move or a staff move on your behalf.
- A letter that reads like a form or echoes a button's label.
- The same opening week after week.
- Any change to the AI leagues' numbers.

## Approaches

**Meetings.** Chosen: your team takes the path AI teams already take (today's "let the coach handle it" switch, made
permanent). The head coach picks the approach by his style (`aiChoice`), holds it at once, and the letter tells it.
Rejected: a planned meeting that waits a step before it is held (a new state for no gain, since the letter can
already tell a plan, then a result). Rejected: keeping the card with the coach's pick filled in (it still asks you).

**The teammate story.** Chosen: the weekly roll of good deeds stays exactly as it is, so community and family stories
do not change. A teammate result prints nothing in SNN, and on your team becomes a coach's note. Rejected: turning
teammate results into community stories (more printed player quotes, and the quotes check's most printed line is
already at its limit of 3).

**Wording and variety.** Chosen: rewrite lines in the existing line tables and add lines conditioned on the coach's
`style` (from `coachSheet`), through `say` and the season's memory of what was said (`seasonSaid`, `around`).
Rejected: a new voice system.

## The design

### Meetings

- `meetingsStep` treats your team as it treats a team run by its coach today. `TeamMeetings.byCoach` and
  `setMeetingsByCoach` go (the morale and conduct scripts call it, so those calls go too). Bump `SAVE_VERSION`; the
  upgrade drops `byCoach` and a pending suggestion on your team that is not your own address.
- What he puts behind a meeting on your team: words, or snaps when it is on offer and the staff sorts your chart
  (`Team.autoDepth`). A warm coach (`style` warm) promises snaps when he can; the others use words. Never talks,
  feud, move, jobs or notice. `keepSnapsPromises` in `roster.ts` runs for your team while the staff sorts its chart,
  so he keeps his own promise.
- The approach stays `aiChoice`'s (a strict coach calls a player out or says it straight, a warm one lets a leader
  speak, the rest pick what the room takes best). He sometimes lets a calendar moment pass, as AI teams do.
- Asking for a meeting from the Locker Room hands it to him: he holds it at once his way, and his next letter tells it.

### The letter

- **His plan:** in the letter filed the step he held it, a row in the future tense, in his style: who, when, how he
  will say it, and what is behind it. When the room's trouble is money or the roster (a contract he cannot promise),
  he says it is your call and that he promised nothing. If no letter is filed that step (`LETTER_GAP`), the next
  letter tells only the result.
- **How it went:** the result rows (`resultRows`) keep their facts and are reworded in the past tense, in his style.
  "You went ahead: …" and the card's held state go for his meetings.
- **The teammate note:** a note (tier 5, the rooms) for a teammate result on your team whose room reads neither Split
  nor Down, at most one a player a league year. Plain and specific, for example "Matt Barnes has been great for the
  offensive line. He's a rookie, and the veterans already like having him around."
- **The subject:** with two items it names both ("Holmes broke curfew, and the quarterbacks are upset"), with more it
  names the top one and counts the rest in plain words. No "and one more".

### Wording

- Scope: every line the head coach's weekly letter can say: `coachWeekVoice.ts`, the letter's parts of
  `meetings/voice.ts` and `meetings/mail.ts`, `conductVoice.ts`, `benchVoice.ts`, `playerVoice.ts` (his rows),
  `roomVoice.ts`, `staffNotes.ts` and `subjectFor` in `coachWeek.ts`.
- The house rules in `docs/NEWS.md`, "Words in a letter", stay. Within them: a head coach talking to his GM. Short,
  direct sentences with contractions, one idea a sentence, no explaining what the GM already knows, and no line that
  echoes a label or a button.
- His personality: each line about a player or a meeting has wordings for each of the three styles.
- Variety, held by tests and read in a preview:
  - every slot the letter fills most weeks has at least three lines a style can say in a typical situation;
  - a season's letters (`coachWeek.season.test.ts`): no sentence twice (held today), and no two letters in a row open
    with the same four words;
  - `npm run letters` flags nothing.
- A preview for reading a season of your head coach's letters at each style, written to `.check/coach-letters.md`
  (like `npm run editions`). The owner judges "worth reading" from it.

## Checks

Local, one at a time: `npm run typecheck`, the touched tests (`meetings/*.test.ts`, `coachWeek*.test.ts`, the
`snnConduct` and `letterRules` tests, the meetings card's UI tests), `npm run letters`, `npm run quotes -- --check`,
`npm run morale` once, `npm run editions` and the new preview to read. Then CI on the pull request.

Lines near their edge on main: meetings a club a season 5.70 (fails at 6) and the quotes check's most printed line
at 3 (fails above 3). The scripts already run your team's meetings by the coach, so the meeting count should hold;
dropping the teammate stories prints fewer quotes, not more.

## Shipping

A fix to a Done item: version 0.5.1 to 0.5.2, a `src/ui/changelog.ts` entry, and the team meetings line in
`docs/MVP.md` changed from "your coach asks you first (0.3.5)" to say he runs them and tells you (0.5.2).

## Left to the builder

The exact lines; the subject's wording for three or more items; whether a meeting's day varies by style (only if it
changes nothing in how players take it); the preview's shape; the upgrade's details.

## Addendum (approved 2026-12-02): the result as one paragraph, and the quiet-week letter

The owner read the letters and found the meeting's result stiff and repetitive (a line each, a stock quote, "it buys
us a little time" every time), and a season with too few letters.

**The result, one paragraph.** A meeting's result is one row ("How it went") in his style, built from facts:
- what he told them in plain reported speech tied to the meeting's own trouble (the player whose contract it was, the
  snaps, the losing, the feud, the coordinator), never a stock quote;
- who took it how, players with the same reaction named together ("Collins and Ruiz took it well"), one who pushed
  back in his own clause, and what is still bothering a player who is down now;
- one fact about the room now against when they met;
- a look ahead only when a promise stands behind it ("Thompson expects more snaps over the next three games").
No "it buys us time" line. A row that needs you (a contract talk) keeps its own row and button.

**The quiet-week letter.** In season, when two weeks have passed without a letter, the head coach writes a short one
with no buttons, from what his staff can see (words only, no ratings): a young player of ours coming along this year,
a player learning a new position, a position coach's habit work or call, at most one line on a player who stood out in
the last game, and on the bye week a line on how the team is using the rest. The letters' cap of 12 a season stays.
