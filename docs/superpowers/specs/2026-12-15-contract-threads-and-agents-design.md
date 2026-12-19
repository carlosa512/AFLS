# Contract threads and agents

Date: 2026-12-15 · Branch: `claude/friendly-planck-lhox7b` · From the owner's brainstorm. A first step on `docs/NEWS.md`'s
"Not yet: one thread a story with the head coach, the owner, players and agents".

## Why

Talking money with your own players is a box of sliders today. You set an offer, the agent answers in one line ("Close.
A little more money or guarantees should get it done."), and nothing is kept: neither side has a history, the agent has
no name, and a player only speaks about money as a row in the head coach's letter. Extensions already work in season,
but nobody brings them up.

The owner wants a contract to feel like a conversation with people who remember what you said: an email chain with the
player's agent, the player speaking at the moments that matter, agents who differ (a pushy one, a steady one, a player
who represents himself), decisions with weight, and never a long drawn-out exchange. "This is where our game comes to
life." Quality feedback and worthwhile decisions matter more than realism.

## Decisions (agreed in the brainstorm)

1. **Your own players, all year.** Rookies after the draft, in-season extensions, the re-sign window, tags, fifth-year
   options and holdouts over a deal. Free agency keeps today's race, but its agents are the same people and remember
   you.
2. **The agent handles the money and the player speaks at key moments:** when talks open, when they get tense and when
   they end. A player who represents himself writes the whole thread.
3. **Agents are named people with several clients each,** and each remembers how you treated his clients. Memories fade
   over a few seasons. You never see a number, only his words.
4. **Agents differ.** Pushy, steady and friendly agents, and a handful of players in each league who represent
   themselves.
5. **The player sometimes goes around his agent,** writing to you directly. It is rare and dramatic: take his number
   and the agent is angry (and may be fired), or stay with the agent and the player is hurt.
6. **Short.** A thread holds at most 8 messages, yours included.
7. **No flood.** Agents start at most three threads that are open at once.
8. **Words that make sense.** Every line is chosen to fit the facts (his stats, the week, the money gap), no line is
   said twice in a league year, and the house rules for letters hold. A preview writes out every thread for reading
   start to finish, and screenshots show the thread screen.
9. **The league's market stays where it is tuned.** Agents change only talks with you. Each player is given an agent
   who fits his existing greed and patience, so AI clubs' talks, prices and every tuned check are untouched.

## Approaches

- **Threads and agents get their own saved records (picked).** `League.agents` beside `League.gms`; a thread record per
  contract talk holding every message as sent and every offer. Each incoming message is also filed as an inbox message,
  folded under its thread the way trade offers and their counters fold today (`threadKey`, `offerMailId`), so unread,
  "Needs you", search and archive work unchanged. The money stays in `offseason/negotiation.ts`, with the agent's
  memory and style added as bounded leans the way `contractLean` and `moodTerms` are.
- **Inbox messages only, with a section added for each reply.** Less new data, but a message that keeps growing fights
  how the inbox files mail by date and how `voice.ts` avoids repeats. Not picked.
- **Facts only, worded each time the thread is opened.** Ruled out: letters are kept as they read when sent, and
  words written on demand could change after a reload.

## 1. Agents

### Who they are

```ts
type AgentStyle = 'pushy' | 'steady' | 'friendly';

interface Agent {
  id: number;
  firstName: string;
  lastName: string;
  style: AgentStyle;
  /** What he remembers of his clients' dealings with your GM (§2). Absent: nothing yet. */
  withYou?: AgentMoment[];
}

// On Player:
/** His agent's id; null when he represents himself; absent for a prospect before the draft and a retired player. */
agentId?: number | null;
```

- **How many.** About 48 agents a league (`AGENTS.count`), made when a league is created, named through `identity.ts`
  (a new `NameFor` kind, `{ kind: 'agent' }`, drawn from the coaches' mix; agents can be women at the scouts' share).
  Styles: about 30% pushy, 45% steady, 25% friendly (tune).
- **A few big agents.** Each agent has a size weight drawn once (a long tail: the top five hold about a third of the
  league's key players). Big agents draw stars more, so you keep meeting the same few names on your best players.
- **Fit to the player.** A player is given an agent at the draft (an undrafted player when he first signs), on his own
  stream (`${seed}:agent:${playerId}`), weighting each agent by size and by how his style fits the player's dials: pushy
  toward high greed and low patience, friendly toward high loyalty, steady anywhere. The money a player asks for is
  still `demand()` as today; the agent's style colors the words and tactics, never the price (decision 9).
- **Self-represented.** About 2% of players (`AGENTS.selfShare`, tune) have `agentId: null`, drawn on the same stream.
- **No agent careers in this build.** Agents don't retire, join or change clients, except when a player fires his
  agent (§5). A later build can add them.
- **On a screen.** Agents are public in the NFL: the player card's contract section names his agent ("Agent: Dana
  Pryce", or "Represents himself"). His style and memory are never shown, only read in his words. No agent screen in
  this build.

## 2. What an agent remembers

Built on the pattern of `gmMemory.ts`: a short list of moments on the agent, a standing worked out from it each time
it is read, never stored, no dice.

```ts
type AgentMomentKind =
  | 'paidUp' // a client signed with you at or above his ask
  | 'fair' // a client signed with you between his walk-away and his ask
  | 'squeezed' // a client signed with you just above his walk-away
  | 'lowball' // an offer under 75% of his client's market (today's "insult"), once a thread
  | 'brokeOff' // talks with a client broke down, once a thread
  | 'promiseKept' // a deal you promised his client was signed in time
  | 'promiseBroken' // a deal you promised his client was not
  | 'tagged' // you tagged a client (a second tag in a row counts double)
  | 'cutSoon' // you cut a client within a league year of signing him
  | 'tradedSoon' // you traded a client within a league year of signing him
  | 'wentAround'; // you took his client's direct offer (§5)

interface AgentMoment {
  kind: AgentMomentKind;
  playerId: number;
  season: number;
  phase: Phase;
}
```

- **Not moments:** letting a client walk, a straight no, declining a rookie's guarantee ask, a fifth-year option either
  way. Just business.
- **Standing**, −1 to 1, from the moments' weights faded by age (half-life: friendly 1 season, steady 2, pushy 3: a
  pushy agent holds a grudge longest). Kept six seasons, twelve moments at most, oldest small ones first. Starting
  weights (the tests pin order and bounds, not decimals): paidUp +0.15, fair +0.1, squeezed 0, promiseKept +0.15,
  lowball −0.1, brokeOff −0.15, tagged −0.15, cutSoon −0.15, tradedSoon −0.2, promiseBroken −0.3, wentAround −0.5.
- **Bands:** warm, easy, neutral, cool, sour (as `standingBand`).
- **What it leans, in talks with you only:**
  - his opening ask and walk-away, up to 4% either way (`AGENT_MARGIN`). The lean sits in a wrapper that only your
    talks read (`talkDemand`: `makeOffer` for your club, the thread and the offer panel), never inside `demand()`,
    which trade value, `outlook`, `willExtend` and the AI read (my call);
  - his patience, one round more when warm, one fewer when sour (never below one);
  - his words: a cool or sour agent mentions the moment that cooled him ("Last spring you tagged Ray. I remember it."),
    a warm one the deal that warmed him;
  - free agency's race: your offer to his client is valued up to 3% higher or lower by his standing (`race.ts` reads it
    where it compares offers, for your team's offer only).
- **It follows the people.** Moments are between the agent and your GM (`league.userGmId`), like a GM's memory: they
  go with you to a new job. A moment about a player you no longer hold is kept (it is history). Pruning runs at the
  new league year, as `pruneMoments` does (my call).

## 3. Threads

### The record

```ts
type ThreadKind = 'rookie' | 'extension' | 'resign' | 'tag' | 'option' | 'holdout' | 'direct';
type ThreadEnd = 'signed' | 'shelved' | 'broken' | 'declined' | 'closed';

interface ContractThread {
  id: string; // `ct:${season}:${playerId}:${n}`
  playerId: number;
  /** The agent when it opened; null when he represents himself. */
  agentId: number | null;
  kind: ThreadKind;
  /** Morale's clock when it opened (`moraleClock`). */
  opened: number;
  /** A date the agent set: past it the thread shelves (§4). */
  deadline?: number;
  /** Your offers so far: three at most. */
  offers: number;
  end?: { how: ThreadEnd; at: number };
  entries: ThreadEntry[];
}

interface ThreadEntry {
  at: number;
  from: 'agent' | 'player' | 'you';
  /** What the message does: opens, counters, sets a deadline, closes, goes around the agent… */
  move: string;
  /** An offer made or named in it. */
  offer?: Offer;
  /** The words as sent. */
  text: string;
}
```

- `League.threads?: ContractThread[]`, your club's only. Closed threads are kept for two league years, then pruned.
- Every agent's and player's entry is also filed as an `InboxMessage` (category `contracts`, id
  `ct:${threadId}:${n}`, body the entry's text, sender the agent or the player), and `threadKey` folds them under the
  thread like trade-offer chains. Your own entries live only on the thread.
- A thread is about one player and one talk. Talks that start again later (a shelved thread in the re-sign window)
  open a new thread, whose first message may recall the last.
- **A layer over today's talks (my call).** Every offer in a thread goes through `makeOffer`, and the `Negotiation`
  record (patience, talks broken off) stays the authority, so the two can't disagree. For your own players the thread
  replaces the dialog: the Re-sign screen, the director's letter, the player card and Negotiate all open the player's
  thread. Free agency keeps today's dialog and race for other clubs' players.
- **Where it runs (my call).** Threads open and age in an engine step after the talk and dispute steps (in the morale
  step), on their own streams; `deliverMail` only files their mail. Nothing in AI decisions reads a thread.

### The caps

- **8 entries at most.** A thread holds at most three of your offers. Patience stays the authority on breaking off
  (an insult still costs two); three is a ceiling (my call: a very patient agent allows a fourth offer today, and a
  thread stops at three). After the third offer that falls short, with patience left, it ends: shelved in season
  ("Come back when you're ready"), and in the re-sign window counted as talks broken off for the window, the gate's
  existing answer, since there is no later step to talk in. The player's line at a key moment is its own entry while
  there is room; when the cap is near it rides inside the agent's message ("Marcus asked me to pass this on.").
- **Left unanswered (my call).** An agent-started thread you don't answer for three steps (`waitFor`) shelves itself
  until the re-sign window; the agent notes nothing. The player's own deal ask keeps today's clock: unanswered after
  `waitFor` it is ignored, with today's jolt, and the thread closes on a line from him. So a run where nobody answers
  (scripts, tests, the checks) behaves as today for deal asks.
- **The re-sign window's gate is unchanged.** Each expiring deal still needs signed, tagged, let walk or talks broken
  off (`openContracts`), and a thread's end maps onto those.
- **Three agent-started threads open at once.** Threads you start (from the player card, the re-sign window's letter or
  Negotiate) don't count. Rookie formalities (below) don't count.
- **Replies come at once.** The agent answers your message the moment you send it, as the dialog does today: the
  re-sign window is a single calendar step and can't wait a week. What the agent starts himself (an opening, a deadline
  passing, a leak, a player going direct) comes with the calendar steps, filed by `deliverMail`.

### When a thread opens

| Kind | When | Who writes first |
| --- | --- | --- |
| rookie | Draft day, for your first-round pick, and for a second- or third-round pick whose agent asks for more guaranteed money | His agent, with the rookie's own first note |
| extension | Camp through the season: a key or role player in the last year of his deal (rookies after three seasons), when his agent decides to raise it | His agent |
| extension | The player's own "wants a new deal" ask (`playerTalks.ts`, cause `deal`) | The player |
| resign | The re-sign window: for your key players whose deal ended, when their agents write first (up to the cap); anyone else when you start talks | His agent |
| tag | You tag him | His agent, reacting |
| option | You exercise or decline a fifth-year option | His agent |
| holdout | A dispute over a deal starts (`disputes.ts`, a hold-in or holdout) | His agent |
| direct | §5 | The player |

- **When an agent raises an extension himself** is a draw a step on his own stream, by style: a pushy agent at camp, a
  steady one by midseason, a friendly one rarely (he waits for you). A player your staff wouldn't keep (`resignCall`
  walk) draws no thread.
- **The player's deal ask moves here.** His "wants a new deal" ask becomes his thread's first message, in his own
  words, and no longer files a row in the head coach's letter for your club (`coachWeek.ts`). His thread's answers are
  the existing three (promise, reassure, firm: `answerTalk`), plus an offer when his deal can be extended. A promise is
  kept or broken by the existing rules, and the agent remembers which.
- **The re-sign window's director's letter stays** as his advice on every expiring deal. Its buttons open the player's
  thread instead of the dialog.
- **A holdout told in the thread:** a dispute over a deal is told by the agent in the player's thread (it starts, it
  leaks, it ends), and its answers (`answerDispute`: negotiate, promise, firm, shop) are the thread's, shop included:
  putting him on the block is a fair answer to a holdout (my call). The head coach's separate dispute letters stop for
  deal disputes; trade requests stay his.
- **A first-round rookie's thread is a formality (my call):** the agent sends the signed scale deal with the rookie's
  note, no buttons, closed as it is filed, outside every cap. The draft never waits: every pick signs at the scale at
  the pick, as today. A Day 2 guarantee ask comes the same day; a yes adds the guaranteed second year to the signed
  contract.

### Your answers

At each of your turns the thread offers the answers that fit the moment, as buttons under the chain:

- **Make an offer:** the existing offer sliders (years, money a year, bonus, guarantees, void years), shown under the
  thread rather than in a dialog. Sending it posts your entry and the agent answers.
- **Let's talk after the season:** shelves the thread until the re-sign window. In season only.
- **We're not extending now:** ends it, declined. His mood takes the existing firm answer's jolt.
- **We'll take care of you:** the existing deal promise, only on the player's own ask.
- In the re-sign window, **Tag** and **Let walk** too, as on the Re-sign screen.
- On a holdout, the dispute's answers.

## 4. How agents differ

The money is `demand()`'s. What differs is tactics, words and memory:

| | Pushy | Steady | Friendly | Represents himself |
| --- | --- | --- | --- | --- |
| Raises an extension | Early, at camp | By midseason | Rarely | When he feels it |
| Deadline | Always: week 1 when opened in camp, four weeks when opened in season | Never | Never | Sometimes, by his patience |
| Short of his number | "His price only goes up" | Says where the gap is | Says where the gap is, warmly | Says what it means to him |
| Leaks to the press | After a lowball or a passed deadline | Never | Never | Never |
| A tag | Angry | Business | Disappointed | Personal |
| Bluffs (other teams calling) | Yes, words only | No | No | Never |
| Holds a grudge | Three seasons | Two | One | Remembers as his own (no agent memory: his mood and his `Talk` record carry it) |

- **A deadline passing** shelves the thread until the re-sign window ("We'll talk after the season"). Waiting is a bet:
  his price then is his market then (his rank at his position after the season's growth or decline, his age, his
  mood), and in the re-sign window a good player may want to test the market (`wantsMarket`).
- **A leak** is a public rumor through the existing rumor list (`Rumor`, as a dispute's leak is), which SNN's weekly
  edition can print. It costs nothing else.
- **A self-represented player** weighs guarantees twice as much in talks with you (the guarantee term of `offerValue`,
  for your offers only) and never bluffs. He writes every message himself.
- **The rookie's guarantee ask** (rounds 2–3, pushy or steady agents, about one a draft for your team): the deal is the
  rookie scale's, and the ask is to guarantee his second year's base too (`rookieContract` gains an optional extra
  guaranteed year). Say yes: it is guaranteed (dead money if you cut him). Say no: a small mood dip for the rookie, and
  a pushy agent's client holds in through camp (the existing hold-in, the same `Dispute` with cause `deal`, ending when
  camp ends or you give the guarantee).

## 5. The player going around his agent

- **When:** a thread with an agent (never a self-represented player) that is stuck (two offers short, or broken off)
  while the player's own wish to stay is high (loyalty and his mood at your club) and his agent is pushy or the gap is
  the agent's greed rather than the market. A draw on its own stream; at most one a season for your club, tuned to
  about one every two seasons.
- **What he writes:** his own number, the least he'd take with no agent's greed in it (his walk-away with greed at
  zero), in his own voice, and that he wants it done ("Forget what Dana sent back. Give me $30M a year and I sign
  today.").
- **Take his number:** he signs at once. It is an offer like any other for the rules: the button is disabled with
  `offerProblem`'s reason when the cap or roster won't fit it. It isn't one of your three offers, and patience doesn't
  apply (my call). The agent notes `wentAround`. The player may fire the agent (likely when the
  agent is pushy, by the player's loyalty to the agent: a draw), then takes another agent or represents himself; the
  thread tells it.
- **Stay with the agent:** the thread goes on with the agent. The player takes a mood jolt (`addJolt`, a new
  `passedOver` kind, the size of a firm answer's).

## 6. Words

- Every line goes through `voice.ts` (`say`): the most specific line that fits, chosen by conditions on facts (his
  stats this season, his role, the week, the gap between offer and ask, the deadline, a moment the agent remembers), no
  sentence twice in a league year for that sender.
- Banks by style × moment (open, counter by gap band, deadline, deadline passed, deal, broken, shelved, tag, option,
  holdout, leak, direct, fired), at least three lines for each style in each common bank (as `voiceRange.test.ts`
  holds the coach's), and the player's own banks by personality (`personalityOf`, as `playerQuote.ts` does).
- The house rules in `docs/NEWS.md`'s "Words in a letter" hold: rule 7 (an agent is known by his client's case) and
  rule 8 (a person speaking may answer in two words). The new files go in `LETTER_FILES` with `quotes` set.
- A number in a line is a fact from the league (sacks, games, the money in an offer), never a figure the sim hides.
  No line names a style, a standing or a memory score.
- **Previews:** `npm run threads [-- seed] [--seasons n]` plays seasons with a scripted GM at a few habits (pays fair,
  lowballs, stalls, tags) answering every thread, and writes each thread in order to `.check/threads.md`, house-rule
  breaks at the top. `npm run screens` shoots the thread view.

## 7. The screen

Opening a thread in the inbox shows the chain, oldest first, newest at the bottom, the reply buttons under it:

```
Contract talks: DE Marcus Hale                              Needs you
Agent: Dana Pryce · 1 year left · $8.2M this year
──────────────────────────────────────────────────────────────────────
Dana Pryce · Week 6
Marcus has nine sacks in six games. We want 5 years at $34M a year
with $120M guaranteed.

You · Week 6
Offer: 4 years · $29.0M a year · 55% guaranteed

Dana Pryce · Week 6
That's well short. His price goes up after the season.

Marcus Hale · Week 7
I want to finish my career here. I also know what I'm worth.
──────────────────────────────────────────────────────────────────────
[ Make an offer ]  Let's talk after the season · We're not extending now
```

- Each entry shows its sender (the player's avatar and `PlayerLink`; the agent's name; "You"), the week and the words.
  An offer is one line (years, money a year, guaranteed share). Offer lines use the existing `money` format.
- The offer panel opens under the chain with today's sliders and cap preview.
- The player card's contract section shows his agent and opens his open thread (or starts one where `talksOpen`).
- Everything follows `docs/UI.md` (names link, words on a screen, the fog of war).

## 8. What else it touches

- **Moods:** the existing jolts carry most of it (promised, firm, ignored, paid on signing). New: `passedOver` (§5) and
  a small one for a refused rookie guarantee. Your club only, so league-wide morale checks barely move.
- **Stories:** the existing `deal` story gets its beats from threads (opened, shelved, signed, broken), so the head
  coach's letter and SNN read it as before.
- **Meetings:** nothing.
- **AI clubs:** nothing. They have no threads, and agents remember only you. Agents are assigned to every player so
  names show on cards and the race reads memory.
- **Save:** `SAVE_VERSION` 110 (written as 108; portraits took 108 and 109 first). The upgrade makes a league's agents and assigns every active player one (or none) from
  his own stream, so a save upgrades the same way every time; threads start empty. A deal ask already open in an old
  save stays in the head coach's letter until it is answered.

## Goals, non-goals, anti-goals

- **Goals:** contracts with your players read as conversations with people; decisions with a cost either way (pay now
  or wait, guarantee a rookie or not, take the player's number or keep the agent); agents you learn over seasons.
- **Non-goals:** threads in free agency; AI clubs' talks; staff contracts; asking a veteran to take a pay cut; agents'
  careers (retiring, joining, changing clients beyond a firing); an agent screen.
- **Anti-goals:** a thread past 8 messages; an inbox flooded with talks; a line that contradicts the facts (nine sacks
  when he has two); a number, label or score for an agent's memory or style on a screen; a market moved for AI clubs.

## Checks

- Unit tests: memory bounds, fade and bands; assignment fits the dials and is reproducible; caps (8 entries, three
  offers, three agent-started threads open); going direct at most once a season; every new line to the house rules
  (`letterRules.test.ts`), three lines a style per common bank.
- A season test (`threads.season.test.ts`): plays a season and an offseason with the scripted GM, and holds every
  thread to the caps, no sentence twice a league year, every thread ended by the next new league year.
- AI-only leagues play exactly as before: agents are drawn on their own streams and nothing in AI talks reads them.
  `npm run offseason` and `npm run trades` run as checks; `npm run morale` for the moved deal asks.
- Version: a minor feature, not an MVP item finished: bump the last number per `docs/VERSIONING.md`, with a changelog
  line. `docs/MVP.md`'s news item notes threads with agents and players as built, the head coach and the owner still to
  come.

## Left to the builder

- Exact weights, shares and draw rates marked tune; the word banks themselves.
- Whether an incoming entry's words are stored once and read by both the thread and its inbox message.
- The thread view's layout within `docs/UI.md`.
## Build order (agreed)

One pull request, built in two stages: (1) agents, memory, threads for extensions and the re-sign window, the screen
and the preview; (2) rookies, tags, options, holdouts, leaks and the player going direct. The checks run once, on the
whole.
