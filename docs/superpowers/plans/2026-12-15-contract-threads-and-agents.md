# Contract Threads and Agents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to
> implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Contract talks with your own players become email threads with named agents who remember you across clients,
the player speaking at key moments, all year (rookies, extensions, re-sign window, tags, options, holdouts), capped at
8 messages.

**Architecture:** Agents live in `League.agents` (made on their own seeded stream), each player points at one
(`Player.agentId`). A thread is its own record in `League.threads` (your club only) holding every message as sent; every
offer goes through today's `makeOffer`, so the `Negotiation` record stays the authority on patience. Each incoming
message is filed as an inbox message and folded under its thread. Agent memory notes only your own actions and leans
`demand()` for your team only, so AI talks and every tuned check are untouched.

**Tech Stack:** TypeScript, React, Vitest, the seeded `Rng`, `voice.ts` (`say`).

**Spec:** `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md` (read it with this plan).

## Global Constraints

- No `Math.random` in `src/engine/`. Every new draw is on its own named stream: `${seed}:agents`,
  `${seed}:agent:${playerId}`, `${seed}:thread:${season}:${clock}:${playerId}`, `${seed}:direct:${season}:${clock}`,
  `${seed}:fire:${playerId}:${season}`. No existing stream gains or loses a draw.
- `League` stays plain JSON. `SAVE_VERSION` 107 → 108 with a `toV108` step in `migrate.ts`.
- AI decisions untouched: `src/engine/offseason/__snapshots__/offseason.test.ts.snap` must not change. Agent moments
  are written only from your own actions (thread answers, `tagYours`, `releaseYours`, `exerciseYours`, your trades in
  `trade/offers.ts`, promises you made). With no moments, `demand()` returns exactly what it does today.
- A thread: at most 8 entries (`THREADS.maxEntries`), 3 of your offers (`THREADS.maxOffers`), 3 agent-started threads
  open at once (`THREADS.maxAgentOpen`). Replies come at once; agent initiatives come with the calendar steps.
- Letters: `docs/NEWS.md` "Words in a letter". New word files go in `LETTER_FILES` (`letterRules.ts`) with
  `quotes: true`. No line names a style, a standing, a memory, a screen of the game. American football English.
- Screens: `docs/UI.md` (names through `PlayerLink`, words on a screen, fog of war). Money through `money` in
  `ui/format`. Salaries are $K.
- Never shown: an agent's style, standing or moments as words like "pushy" or numbers.
- Before each commit: `npm run format`, `npm run typecheck`, the touched test files (`npx vitest run <file>`).
- Version 0.5.5 → 0.5.6 with a `src/ui/changelog.ts` entry (title ≤ 40 characters, text ≤ 200).

## Review Focus

1. **The player leaves while his thread is open** (traded, released, retired, your GM fired): the thread ends `closed`
   at once, files nothing more and stops needing you; no offer can be posted. Test in Task 6 and Task 7.
2. **An offer the rules refuse** (`offerProblem`: cap, roster, the extension window): nothing is posted, no patience is
   spent, the panel shows the reason. Test in Task 5.
3. **Two answers in one sitting** (the user clicks twice, or answers then sends an offer on an ended thread): the second
   is refused (`false`), the record unchanged. Test in Task 5.
4. **A save carried across the new league year mid-thread:** every open thread ends `closed` silently at the new year;
   nothing from last year needs you. Test in Task 6.
5. **A player whose agent changed mid-thread** (fired in a direct thread): the open thread keeps the agent it opened
   with; his next thread uses the new one (or none). Test in Task 15.

---

## Stage 1: agents, memory, extension and re-sign threads, the screen, the preview

### Task 1: Agents in the league

**Files:**

- Create: `src/engine/agents.ts`
- Modify: `src/engine/types.ts` (`Agent`, `AgentStyle`, `AgentMoment`, `AgentMomentKind`, `Player.agentId`,
  `League.agents`; move `Offer` here from `offseason/negotiation.ts`, which re-exports it)
- Modify: `src/engine/identity.ts` (`NameFor` gains `{ kind: 'agent' }`: `COACH_MIX`, the 'older' generation, a woman
  at `AGENT_WOMEN` = 0.07, the scouts' share)
- Modify: `src/engine/generate.ts` (`generateAgents(league)` after `generateCrews`, before `startDraftClass`;
  `SAVE_VERSION` 108)
- Modify: `src/engine/offseason/draft.ts` (`draftPlayer` calls `assignAgent` after `setTeam`)
- Modify: `src/engine/offseason/negotiation.ts` (`signPlayer` calls `assignAgent` when `agentId === undefined`)
- Modify: `src/engine/migrate.ts` (`toV108`: `generateAgents` for a league without `agents`)
- Test: `src/engine/agents.test.ts`, `src/engine/migrate.test.ts`

**Interfaces:**

- Produces:
  - `AGENTS = { count: 48, styles: { pushy: 0.3, steady: 0.45, friendly: 0.25 }, selfShare: 0.02, sizeTail: 1.6 }`
  - `generateAgents(league: League): void`: makes `league.agents` on `${seed}:agents` and calls `assignAgent` for every
    active player not in the draft class (`league.draftClass`)
  - `assignAgent(league: League, p: Player): void`: sets `p.agentId` on `${seed}:agent:${p.id}` (null at `selfShare`);
    weight = agent `size` × style fit; never re-assigns a defined `agentId`
  - `styleFit(style: AgentStyle, p: Personality): number`: pushy `0.5 + greed + (1 - patience)`, friendly
    `0.5 + 2 * loyalty`, steady `1.5`
  - `agentOf(league: League, p: Player): Agent | null | undefined` (null: represents himself; undefined: none yet)
  - `agentName(a: Agent): string`
  - `Agent.size`: drawn once, `1 / (rank + 1) ** (1 / sizeTail)`-shaped long tail so the top five hold about a third of
    key players (stars weight `size` by `size ** (1 + share * 20)` where share is his market as a share of the cap)

- [ ] **Step 1: Write the failing tests**

```ts
// agents.test.ts
it('makes 48 named agents with every style', () => {
  const l = createLeague({ seed: 'agents-1' });
  const all = Object.values(l.agents!);
  expect(all).toHaveLength(48);
  expect(new Set(all.map((a) => a.style))).toEqual(new Set(['pushy', 'steady', 'friendly']));
  expect(all.every((a) => a.firstName && a.lastName)).toBe(true);
});
it('gives every active player an agent or none, prospects none', () => {
  const l = createLeague({ seed: 'agents-1' });
  const prospects = new Set(l.draftClass);
  for (const p of Object.values(l.players))
    if (prospects.has(p.id)) expect(p.agentId).toBeUndefined();
    else if (!p.retired) expect(p.agentId === null || l.agents![p.agentId!] !== undefined).toBe(true);
});
it('is reproducible and leaves the world as it was', () => {
  const a = createLeague({ seed: 'agents-2' });
  const b = createLeague({ seed: 'agents-2' });
  expect(Object.values(a.players).map((p) => p.agentId)).toEqual(Object.values(b.players).map((p) => p.agentId));
  // the players, schedule and staffs are the ones the seed made before agents existed
  const strip = (l: League) => Object.values(l.players).map(({ agentId: _a, ...p }) => p);
  expect(strip(a)).toEqual(strip(b));
});
it('puts greedy, impatient players with pushy agents more often', () => {
  // pooled over three seeds: share of pushy agents among the top greed quintile > bottom quintile + 0.1
});
it('about 2% represent themselves', () => {
  // pooled over three seeds: share with agentId === null in [0.01, 0.035]
});
it('signs a drafted player with an agent at the pick', () => {
  // run the draft (beginOffseason → advance to draft → draftPlayer on a prospect): his agentId is defined
});
```

`migrate.test.ts`: a v107 save (`createLeague`, then `delete l.agents`, every `p.agentId` deleted, `version = 107`)
migrates to agents whose players' `agentId` equal a fresh `createLeague` of the same seed.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/engine/agents.test.ts src/engine/migrate.test.ts`. Expected: FAIL (`generateAgents` not defined).

- [ ] **Step 3: Implement the types, `identity` kind, `agents.ts`, the three hooks and `toV108`**

`Offer` moves to `types.ts` unchanged; `negotiation.ts` keeps `export type { Offer } from '../types'`. `RETIRED_KEEP`
stays as is, so a retired player loses `agentId`.

- [ ] **Step 4: Run them to see them pass, and the pinned AI snapshot unchanged**

Run: `npx vitest run src/engine/agents.test.ts src/engine/migrate.test.ts src/engine/offseason/offseason.test.ts src/engine/identity.test.ts`.
Expected: PASS, no snapshot written.

- [ ] **Step 5: Commit**: `git commit -m "Agents: named people with clients, version 108 save"`

### Task 2: What an agent remembers

**Files:**

- Create: `src/engine/agentMemory.ts`
- Modify: `src/engine/offseason/negotiation.ts` (`demand` reads `agentLean` for your team)
- Modify: `src/engine/offseason/index.ts` (`beginOffseason`'s new-year step calls `agentsNewYear`)
- Test: `src/engine/agentMemory.test.ts`

**Interfaces:**

- Consumes: `agentOf` (Task 1)
- Produces:
  - `AGENT_WEIGHTS: Record<AgentMomentKind, number>` = paidUp 0.15, fair 0.1, squeezed 0, promiseKept 0.15,
    lowball −0.1, brokeOff −0.15, tagged −0.15, cutSoon −0.15, tradedSoon −0.2, promiseBroken −0.3, wentAround −0.5
  - `HALF_LIFE: Record<AgentStyle, number>` = friendly 1, steady 2, pushy 3; `KEEP_SEASONS = 6`; `KEEP_MOMENTS = 12`
  - `AGENT_MARGIN = 0.04`
  - `noteAgent(league: League, p: Player, kind: AgentMomentKind): void`: nothing for a self-represented player or no
    agent; a `tagged` moment on a player tagged last season too gets `double: true`
  - `agentStanding(league: League, a: Agent): number` (−1…1, never stored)
  - `agentBand(s: number): StandingBand` (reuse `standingBand` from `gmMemory.ts`)
  - `agentLean(league: League, p: Player, teamId: number): { price: number; patience: -1 | 0 | 1 }`: neutral
    (`{ price: 1, patience: 0 }`) unless `teamId === league.userTeamId && employed(league)` and he has an agent;
    `price = 1 - AGENT_MARGIN * standing`; patience `standingStep(standing)`
  - `lastMoment(league: League, a: Agent, warm: boolean): AgentMoment | undefined` (the newest moment of that sign, for
    words)
  - `agentsNewYear(league: League): void`: prunes every agent's moments

- [ ] **Step 1: Write the failing tests**

```ts
it('a sour agent asks more of you and nobody else', () => {
  const p = yourStarter(l);
  const before = demand(l, p, l.userTeamId);
  const other = demand(l, p, 5);
  for (let i = 0; i < 3; i++) noteAgent(l, p, 'promiseBroken');
  const after = demand(l, p, l.userTeamId);
  expect(after.askApy).toBeGreaterThan(before.askApy);
  expect(after.askApy).toBeLessThanOrEqual(Math.round(before.askApy * 1.04) + 1);
  expect(after.patience).toBe(Math.max(1, before.patience - 1));
  expect(demand(l, p, 5)).toEqual(other);
});
it('with no moments demand is exactly today\'s', () => { /* every player of team 0: demand equals a copy computed with agentLean stubbed neutral */ });
it('fades by style: a pushy agent remembers longest', () => {
  // the same moment two seasons old: |standing| pushy > steady > friendly
});
it('keeps six seasons and twelve moments', () => { /* push 14 → 12; a moment 7 seasons old is pruned by agentsNewYear */ });
it('notes nothing for a self-represented player', () => { /* agentId null → withYou unchanged */ });
it('a second tag in a row counts double', () => { /* tagged last season then this season → double: true */ });
```

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/agentMemory.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `agentMemory.ts` and the lean in `demand`**

In `demand`, multiply `askApy` and `walkAway` by `lean.price` (with the existing `mood.price`) and add `lean.patience`
before the `Math.max(1, …)`. Nothing else in `negotiation.ts` changes here.
Free agency's race already judges your offers against `demand(league, p, yourTeam).walkAway`, so the lean reaches the
race there; `race.ts` doesn't change.

- [ ] **Step 4: Run them, the negotiation tests and the pinned snapshot**

Run: `npx vitest run src/engine/agentMemory.test.ts src/engine/offseason/offseason.test.ts src/engine/offseason/race.test.ts`.
Expected: PASS, no snapshot written.

- [ ] **Step 5: Commit**: `git commit -m "Agents remember how you treated their clients"`

### Task 3: Your actions an agent notes

**Files:**

- Create: `src/engine/yourMoves.ts`
- Modify: `src/engine/trade/offers.ts` (beside `noteMoment(... 'trade')` in the deal-closing function: `noteTradedSoon`)
- Modify: `src/engine/playerTalks.ts` (where a `deal` promise is settled kept or broken: `noteAgent` for your club)
- Modify: `src/ui/contracts.tsx` (release through `releaseYours`), `src/ui/mail.tsx` and `src/ui/screens/FrontOffice.tsx`
  (tag through `tagYours`, options through `exerciseYours`)
- Test: `src/engine/yourMoves.test.ts`

**Interfaces:**

- Consumes: `noteAgent` (Task 2)
- Produces:
  - `signedWithYouAt(league: League, p: Player): number | undefined`: the league year of his last signing with your
    team, from the transaction log (`resign`/`sign`, `playerId`, your team)
  - `releaseYours(league: League, p: Player, designate?: boolean): void`: notes `cutSoon` when `signedWithYouAt` is this
    league year or last, then `releasePlayer`
  - `tagYours(league: League, p: Player): void`: notes `tagged`, then `applyFranchiseTag` (Task 11 adds the thread)
  - `exerciseYours(league: League, p: Player, exercise: boolean): void`: `exerciseFifthYearOption` (Task 11 adds the thread)
  - `noteTradedSoon(league: League, playerIds: readonly number[]): void`: `tradedSoon` for each of your players in the
    deal signed with you this league year or last

- [ ] **Step 1: Write the failing tests**

```ts
it('cutting a player you just signed cools his agent', () => { /* signPlayer with your team, releaseYours → agent.withYou has cutSoon */ });
it('cutting a veteran signed three years ago notes nothing', () => {});
it('the AI cutting or tagging for your team notes nothing', () => {
  // releasePlayer / applyFranchiseTag called directly (the autoUser path) → withYou undefined
});
it('a deal promise kept or broken is noted on his agent', () => {
  // answerTalk promise on a deal ask, sign him before due → promiseKept; let due pass → promiseBroken
});
it('trading a player signed this league year notes tradedSoon', () => { /* acceptOffer on a built offer that sends him */ });
```

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/yourMoves.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `yourMoves.ts` and the hooks; point the UI's tag, release and option buttons at them**
- [ ] **Step 4: Run**: `npx vitest run src/engine/yourMoves.test.ts src/engine/playerTalks.test.ts src/engine/gmOffers.test.ts src/ui/ui.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Agents note what you do to their clients"`

### Task 4: The words

**Files:**

- Create: `src/engine/threadVoice.ts`
- Modify: `src/engine/letterRules.ts` (`LETTER_FILES` gains `{ file: 'src/engine/threadVoice.ts', quotes: true }`)
- Test: `src/engine/threadVoice.test.ts`

**Interfaces:**

- Consumes: `Line`, `say` (`voice.ts`), `agentOf`, `lastMoment` (Tasks 1–2), `personalityOf`/`trueCharacter`
- Produces:
  - `ThreadFacts` (everything a line may read): `{ first, last, pos, team, week, phase, kind, style: AgentStyle |
    'self', voice: 'proud' | 'loyal' | 'plain', stat?: { n: number; what: string }, ask: Offer, offer?: Offer,
    reason?: OfferReason, deadlineWeek?: number, memory?: { kind: AgentMomentKind; other: string } }`
  - `threadFacts(league: League, t: ContractThread, extra?: Partial<ThreadFacts>): ThreadFacts`
  - `headlineStat(league: League, p: Player): { n: number; what: string } | undefined`: this season's line by position
    (QB passing touchdowns, RB rushing yards, WR/TE receiving yards, EDGE/DT sacks, LB tackles, CB/S interceptions),
    only at or above a floor (QB 10 TDs, RB 500 yards, WR/TE 500 yards, EDGE/DT 5 sacks, LB 60 tackles, CB/S 3 picks;
    tune); none for OL, K, P
  - `agentLine(league: League, t: ContractThread, move: ThreadMove, f: ThreadFacts): string` (the agent's words, or the
    player's own when `t.agentId === null`)
  - `playerLine(league: League, t: ContractThread, move: ThreadMove, f: ThreadFacts): string`
  - `ridesAlong(agentText: string, playerText: string, f: ThreadFacts): string` ("Marcus asked me to pass this on." then
    his words)
  - `voiceOf(p: Player): 'proud' | 'loyal' | 'plain'` (Diva, Mercenary, Volatile → proud; Company Man, Consummate Pro,
    Born Leader, Ring Chaser → loyal; the rest plain)
  - No repeats: the recent list for `say` is every entry text by that sender in `league.threads` this league year.

Banks, at least three lines a style (pushy, steady, friendly, self) for each of: `open`, `counter` by reason (`close`,
`apart`, `short`, `years`), `insult`, `deal`, `broken`, `shelved`, `deadline`, `deadlinePassed`, `noAnswer`; the player
(by voice) for `ask`, `tense`, `signed`, `broken`, `shelved`, `declined`. A memory line leads an `open` only when the
band is cool, sour or warm. A number in a line comes from `ThreadFacts` (the stat, the offer, the ask), at most two a
sentence.

- [ ] **Step 1: Write the failing tests**

```ts
it('has three lines a style for every common move', () => {
  for (const style of ['pushy', 'steady', 'friendly', 'self'] as const)
    for (const move of COMMON_MOVES) expect(linesFor(style, move).length).toBeGreaterThanOrEqual(3);
});
it('never says a stat he does not have', () => {
  // a player with 2 sacks: no line for the open contains a number other than the ask's
});
it('a sour agent recalls the moment, a neutral one does not', () => {});
it('never repeats a sentence for one agent in a league year', () => {
  // ten opens for clients of one agent: all distinct until the bank runs out, then the plain fallback
});
it('names no style, standing or screen', () => {
  // every rendered line over a grid of facts: no /pushy|steady|friendly|standing|memory|screen/i
});
```

`letterRules.test.ts` picks the new file up through `LETTER_FILES`.

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/threadVoice.test.ts src/engine/letterRules.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write the banks and the functions**
- [ ] **Step 4: Run them and `npm run letters`; read the new lines in `.check/letters.txt`**. Expected: PASS, no breaks.
- [ ] **Step 5: Commit**: `git commit -m "Agents and players: the words of contract talks"`

### Task 5: The thread record and your offers

**Files:**

- Create: `src/engine/threads.ts`
- Modify: `src/engine/types.ts` (`ContractThread`, `ThreadEntry`, `ThreadKind`, `ThreadEnd`, `ThreadMove`,
  `League.threads`)
- Modify: `src/engine/offseason/negotiation.ts` (`OfferResponse.reason: OfferReason`; `makeOffer` sets it;
  a self-represented player's guarantee term weighs 0.5 instead of 0.25 in `makeOffer`'s value for your team only,
  through `talkValue`)
- Test: `src/engine/threads.test.ts`

**Interfaces:**

- Consumes: `makeOffer`, `demand`, `askOffer`, `offerValue` (negotiation), `noteAgent`, `agentLine`, `playerLine`,
  `threadFacts`, `ridesAlong`
- Produces:
  - `type OfferReason = 'signed' | 'market' | 'problem' | 'brokenAlready' | 'broken' | 'insult' | 'years' | 'close' | 'apart' | 'short'`
  - `talkValue(league: League, p: Player, offer: Offer, d: Demand): number`
  - `THREADS = { maxEntries: 8, maxOffers: 3, maxAgentOpen: 3, keepYears: 2, unanswered: 3 }`
  - `openThread(league: League, p: Player, kind: ThreadKind, by: 'agent' | 'player' | 'you'): ContractThread`
    (id `ct:${season}:${playerId}:${n}`, `agentId` from `agentOf`, `opened` = `moraleClock(league)`)
  - `threadOf(league: League, playerId: number): ContractThread | undefined` (his open thread)
  - `addEntry(league: League, t: ContractThread, e: Omit<ThreadEntry, 'at'>): void`: a player's entry rides inside the
    agent's previous or next entry when one more entry would leave no room for the close
  - `endThread(league: League, t: ContractThread, how: ThreadEnd): void`
  - `sendOffer(league: League, playerId: number, offer: Offer): { ok: boolean; reason: OfferReason; message: string }`:
    refuses (`ok: false`, nothing posted) when the thread has ended, he isn't yours, `offerProblem` answers or three
    offers are in; otherwise posts your entry, runs `makeOffer`, and posts the agent's answer by `reason`: `signed` →
    a `deal` entry and the player's `signed` line (notes `paidUp` when value ≥ the ask's value, `squeezed` when under
    walk-away × 1.03, else `fair`) and ends `signed`; `broken` → `broken` (notes `brokeOff`) and ends `broken`;
    `insult` → `insult` (notes `lowball` once a thread) and the player's `tense` line; a third short offer with
    patience left ends `shelved` in season and, in the re-sign window, sets the `Negotiation` broken for the phase and
    ends `broken`
  - `startTalks(league: League, playerId: number): ContractThread`: his open thread, or a new one `by: 'you'` (kind
    `resign` in the re-sign window, else `extension`)

- [ ] **Step 1: Write the failing tests**

```ts
it('an accepted offer signs him and closes the thread', () => {
  const p = expiringStarter(l); // re-sign window
  const t = startTalks(l, p.id);
  const r = sendOffer(l, p.id, askOffer(demand(l, p, l.userTeamId)));
  expect(r.ok).toBe(true);
  expect(t.end?.how).toBe('signed');
  expect(t.entries.map((e) => e.from)).toEqual(['you', 'agent', 'player']);
});
it('never holds more than 8 entries or 3 offers', () => {
  // a patient agent, three short offers: entries ≤ 8, offers === 3, the fourth sendOffer → ok false
});
it('an offer the rules refuse posts nothing and spends no patience', () => {
  // offer above cap room: ok false, reason 'problem', entries unchanged, negotiation patience unchanged
});
it('answers on an ended thread are refused', () => { /* sendOffer after signed → ok false, entries unchanged */ });
it('a third short offer in the re-sign window counts as talks broken off', () => {
  // contractDecision(l, p.id) === 'broken' and openContracts no longer lists him
});
it('a lowball is remembered once a thread', () => { /* two insults → one lowball moment */ });
it('a player traded mid-thread cannot be offered', () => { /* setTeam elsewhere → sendOffer ok false */ });
```

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/threads.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the types, `threads.ts` and the `makeOffer` reason**
- [ ] **Step 4: Run**: `npx vitest run src/engine/threads.test.ts src/engine/contractMail.test.ts src/engine/offseason/race.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Contract threads: the record and your offers"`

### Task 6: Agents write first, and threads age

**Files:**

- Create: `src/engine/threadStep.ts`
- Modify: `src/engine/morale.ts` (`moraleStep` calls `threadStep(league, ctx, clock, week, newYear)` after `disputeStep`)
- Modify: `src/engine/coachWeek.ts` (your club's `deal` asks file no row: the thread carries them)
- Test: `src/engine/threadStep.test.ts`, `src/engine/coachWeek.test.ts`

**Interfaces:**

- Consumes: `openThread`, `addEntry`, `endThread`, `threadOf` (Task 5); `agentLine`, `playerLine` (Task 4);
  `askTier` (`contractMail.ts`), `resignCall`, `extensionBlocker`, `waitFor`
- Produces:
  - `RAISE: Record<AgentStyle | 'self', { camp: number; season: number }>` = pushy { camp 0.6, season 0.1 }, steady
    { camp 0, season 0.12 (weeks 4–10 only) }, friendly { camp 0, season 0.03 }, self { camp 0.2, season 0.05 } (tune)
  - `DEADLINE = { inSeason: 4 }`: a pushy agent (and a self-represented player whose patience dial is under 0.4) sets
    week 1 when opened at camp, `opened + 4` steps in season
  - `threadStep(league, ctx, clock, week, newYear): void`, your club only (`employed`), in order:
    1. new league year: every open thread ends `closed` silently; threads ended `keepYears` league years ago are pruned
    2. a thread whose player isn't yours any more (or retired, or you're unemployed) ends `closed` silently
    3. a deadline reached: the agent's `deadlinePassed` entry, ends `shelved`
    4. your turn left `THREADS.unanswered` steps: an agent-started thread gets `noAnswer`, ends `shelved`; a player's
       ask the talk step marked ignored ends `closed` with his `declined` line
    5. your player's open `deal` ask with no thread: a thread `by: 'player'`, kind `extension`, his `ask` entry
    6. camp and the season: each eligible player (key or role tier, `extensionBlocker` null, final year or a rookie
       after three seasons, `resignCall` not `walk`, no thread with him this league year) draws on
       `${seed}:thread:${season}:${clock}:${playerId}` at his agent's `RAISE`; an `open` entry with the ask, a deadline
       by style; at most `maxAgentOpen` agent-started threads open
    7. the re-sign window's step: your expiring key-tier players whose agent is pushy, steady or self get an `open`,
       best market first, up to the cap
  - `agentOpen(league: League): number` (agent-started threads open)

- [ ] **Step 1: Write the failing tests**

```ts
it('a deal ask becomes his thread, not a row in the coach\'s letter', () => {});
it('never more than three agent-started threads open', () => { /* play a season: max over steps ≤ 3 */ });
it('a pushy agent\'s deadline shelves the thread', () => {});
it('an unanswered agent thread shelves after three steps; an unanswered ask closes on the talk clock', () => {
  // and the player's mood took today's ignored jolt, as before
});
it('a traded player\'s thread ends at the next step and needs nothing', () => {});
it('the new league year ends every open thread', () => {});
it('no thread for a player the staff would let walk', () => {});
it('AI-only play is untouched', () => {
  // two leagues, same seed: one with threadStep stubbed out; every team's results and every player's ratings equal
});
```

`coachWeek.test.ts`: your club's deal ask files no coach row (update the existing expectation that asserted one).

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/threadStep.test.ts src/engine/coachWeek.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `threadStep.ts` and the two hooks**
- [ ] **Step 4: Run**: `npx vitest run src/engine/threadStep.test.ts src/engine/coachWeek.test.ts src/engine/coachWeek.season.test.ts src/engine/playerTalks.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Contract threads: agents write first, and threads age"`

### Task 7: Your other answers

**Files:**

- Modify: `src/engine/threads.ts`
- Modify: `src/engine/playerTalks.ts` (export `firmJolt(league: League, p: Player, clock: number): void`, extracted
  from `applyReply`'s firm branch, which then calls it)
- Test: `src/engine/threads.test.ts`

**Interfaces:**

- Produces:
  - `type ThreadAnswer = 'offer' | 'later' | 'notNow' | 'promise' | 'reassure' | 'firm' | 'tag' | 'letWalk'`
  - `threadAnswers(league: League, t: ContractThread): ThreadAnswer[]`: none when ended, not yours or not your turn;
    `offer` while under three offers and talks aren't broken; `later` and `notNow` in camp and the season; `promise`,
    `reassure`, `firm` on a player's open deal ask (`promise` only where `canPromise`); `tag` (when `tagBlocker` is
    null) and `letWalk` in the re-sign window
  - `answerThread(league: League, threadId: string, a: Exclude<ThreadAnswer, 'offer'>): boolean`: posts your entry and
    the reply; `later` → ends `shelved`; `notNow` → `firmJolt`, ends `declined`; `promise`/`reassure`/`firm` →
    `answerTalk`, ends `closed` (`declined` for firm) with the player's line; `tag` → `tagYours`, ends `closed`;
    `letWalk` → `setLettingWalk(league, playerId, true)` (`offseason/index.ts`), ends `declined`. `false` and nothing changed when `a` isn't in
    `threadAnswers`.
  - `yourTurn(t: ContractThread): boolean`

- [ ] **Step 1: Write the failing tests**

```ts
it('offers only the answers that fit the moment', () => {
  // in season on an agent thread: ['offer', 'later', 'notNow']; on a deal ask: adds promise, reassure, firm;
  // re-sign window: ['offer', 'tag', 'letWalk'] (tag only when allowed); ended: []
});
it('a promise goes through the existing talk and closes the thread', () => { /* t.promise.kind === 'deal' */ });
it('an answer not offered changes nothing', () => {});
it('letting him walk answers the re-sign gate', () => { /* openContracts excludes him */ });
```

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/threads.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run**: `npx vitest run src/engine/threads.test.ts src/engine/playerTalks.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Contract threads: your answers"`

### Task 8: Threads in the inbox

**Files:**

- Create: `src/engine/threadMail.ts`
- Modify: `src/engine/inbox.ts` (`deliverMail` files `threadMail(league, have)` in every phase while employed;
  `MailSubject` gains `{ kind: 'thread'; season: number; threadId: string; playerId: number; entry: number }` parsed
  from `ct:` ids; `threadKey` folds a thread's messages under `threadId`; `needsYou` is true for the newest filed entry
  of a thread where `yourTurn` and `threadAnswers` is not empty; `threadLabel` for kind `thread` is
  `{ from: <the newest sender>, subject: 'Contract talks: <POS> <Name>' }`)
- Modify: `src/engine/contractMail.ts` (the letter's Negotiate and Sign at ask go through `startTalks`/`sendOffer`)
- Test: `src/engine/threadMail.test.ts`

**Interfaces:**

- Produces: `threadMailId(t: ContractThread, i: number): string` = `${t.id}:${i}`;
  `threadMail(league: League, have: Set<string>): Draft[]`: one message per agent or player entry not yet filed
  (category `contracts`, `from` the agent's name or the player's, `subject` as `threadLabel`, `body` the entry text,
  `actions` `[{ kind: 'player', playerId }]`)

- [ ] **Step 1: Write the failing tests**

```ts
it('files each incoming entry once, folded under one thread', () => {
  // open + two counters → three messages, threads(inbox) has one thread of three; deliverMail twice files nothing new
});
it('needs you only on your turn', () => { /* after your offer is answered: true; after signed: false */ });
it('files nothing while you are unemployed', () => {});
```

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/engine/threadMail.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run**: `npx vitest run src/engine/threadMail.test.ts src/engine/inbox.test.ts src/engine/mailFiled.test.ts src/engine/contractMail.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Contract threads in the inbox"`

### Task 9: The thread screen

**Files:**

- Create: `src/ui/thread.tsx` (`ThreadView`, `ThreadDialog`)
- Modify: `src/ui/negotiation.tsx` (extract the sliders, facts and cap strip into `OfferPanel`; `NegotiationDialog`
  keeps it for free agents; `TalkContractButton` opens `ThreadDialog` for your own players)
- Modify: `src/ui/screens/Inbox.tsx` (a `thread` kind opens `ThreadView` in place of `Folded`; the Negotiate context
  opens `ThreadDialog` for your players)
- Modify: `src/ui/screens/FrontOffice.tsx` (Re-sign's talks open `ThreadDialog`), `src/ui/mail.tsx` (Negotiate and Sign
  at ask), `src/ui/screens/PlayerCard.tsx` (the contract section's line "Agent: Dana Pryce" or "Represents himself")
- Test: `src/ui/thread.test.tsx`, `src/ui/ui.test.ts`

**Interfaces:**

- Consumes: `threadOf`, `startTalks`, `sendOffer`, `answerThread`, `threadAnswers`, `agentOf`, `agentName`
- Produces:
  - `OfferPanel({ league, player, offer, onChange }: { league: League; player: Player; offer: Offer; onChange: (o: Offer) => void })`
  - `ThreadView({ league, playerId }: { league: League; playerId: number })`: the header (position and name through
    `PlayerLink`, "Agent: …" or "Represents himself", years left and this year's cap hit), the entries oldest first
    (sender, week label from `weekLabel`, the words; an offer as one line "4 years · $29.0M a year · 55% guaranteed"),
    the answers as buttons (`Make an offer` primary; `Let's talk after the season`, `We're not extending now`, `We'll
    take care of you`, `Tag`, `Let walk` as the house's secondary buttons), `OfferPanel` opening under the chain with a
    Send button disabled with `offerProblem`'s reason
  - `ThreadDialog({ league, playerId, onClose })`

- [ ] **Step 1: Write the failing tests**

```ts
it('shows the chain oldest first with each sender', () => {
  const html = renderToStaticMarkup(<ThreadView league={l} playerId={p.id} />);
  expect(html.indexOf(agentName(a))).toBeLessThan(html.indexOf('You'));
  expect(html).toContain('a year');
});
it('shows only the answers that fit', () => { /* ended thread: no buttons */ });
it('never shows a style or standing', () => { /* no /pushy|steady|friendly|standing/i in the markup */ });
```

`ui.test.ts`'s screen contract covers the new screen code (names link, no `player.ratings`).

- [ ] **Step 2: Run to see them fail**: `npx vitest run src/ui/thread.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement; run `npm run copy` and read the new lines in `.check/copy.txt`**
- [ ] **Step 4: Run**: `npx vitest run src/ui/thread.test.tsx src/ui/ui.test.ts src/ui/race.test.tsx src/ui/talkContract.test.tsx` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Contract threads: the screen"`

### Task 10: The preview and the season test

**Files:**

- Create: `scripts/threads.ts`, `src/engine/threads.season.test.ts`, `src/engine/threadsGm.ts` (the scripted GM, shared
  by both)
- Modify: `package.json` (`"threads": "tsx scripts/threads.ts"`), `CLAUDE.md` (the command's line, beside
  `coach-letters`)

**Interfaces:**

- Produces: `scriptedGm(league: League, habit: 'fair' | 'lowball' | 'stall' | 'ignore'): void`: answers every thread on
  your turn (`fair`: the ask × 0.97, then the ask; `lowball`: 0.7 of market, 0.85, 0.95; `stall`: `later`; `ignore`:
  nothing), habits taken in turn by thread
- `npm run threads [-- seed] [--seasons n]`: plays the seasons (weeks through `playWeek`, offseasons through
  `advanceOffseason` after the GM answers), writes `.check/threads.md`: `letterBreaks` over every entry first, then each
  thread as its chain with its end

- [ ] **Step 1: Write the season test**

```ts
it('a season and an offseason of threads keep to the rules', () => {
  // play with scriptedGm: every thread ≤ 8 entries and ≤ 3 offers; agent-started open ≤ 3 at every step;
  // no sentence twice for one sender in a league year; every thread ended by the next new league year;
  // every incoming entry filed once
});
```

- [ ] **Step 2: Run it to see it fail, then implement `threadsGm.ts` and the script**
- [ ] **Step 3: Run**: `npx vitest run src/engine/threads.season.test.ts` and `npm run threads -- threads1 --seasons 2`;
      read `.check/threads.md` start to finish. Expected: PASS, no breaks at the top, lines that fit their facts.
- [ ] **Step 4: Commit**: `git commit -m "Contract threads: the preview and the season test"`

## Stage 2: tags, options, holdouts, rookies, leaks, the player going direct

### Task 11: Tags and options in the thread

**Files:**

- Modify: `src/engine/yourMoves.ts`, `src/engine/threads.ts`, `src/engine/threadStep.ts`, `src/engine/threadVoice.ts`
- Test: `src/engine/threads.test.ts`

**Interfaces:**

- Produces: `tagYours` opens (or continues) his thread with kind `tag` and the agent's `tag` entry (a reaction by
  style); the thread stays open for a long deal until camp's step (`TAG_TALKS_UNTIL = 7` on the league year's clock),
  then the agent's `shelved` line and he plays on the tag. `exerciseYours` files a kind `option` thread with the
  agent's `option` entry (no answers; ends `closed` as filed).
- Banks: `tag` and `option` (exercised, declined), three a style.

- [ ] **Step 1: Tests**: a tag files the agent's reaction and keeps talks open until camp; a deal signed before camp
      replaces the tag (existing `signPlayer` path); an option files one entry needing nothing.
- [ ] **Step 2: Fail, implement, pass**: `npx vitest run src/engine/threads.test.ts`
- [ ] **Step 3: Commit**: `git commit -m "Contract threads: tags and options"`

### Task 12: Holdouts told in the thread

**Files:**

- Modify: `src/engine/disputeMail.ts` (your club's disputes with cause `deal` file no head coach letter), `src/engine/threadStep.ts`
  (a deal dispute's start, leak and end become the agent's `holdout`, `leak`, `closing` entries in a kind `holdout`
  thread), `src/engine/threads.ts` (`threadAnswers` on a holdout thread: `negotiate` → `offer`, plus `promise`, `firm`,
  `shop` routed to `answerDispute`), `src/engine/threadVoice.ts` (banks)
- Test: `src/engine/threads.test.ts`, `src/engine/disputeMail.test.ts`

**Interfaces:** `ThreadAnswer` gains `'shop'`; `answerThread` routes `promise`/`firm`/`shop` on a holdout thread to
`answerDispute(league, playerId, choice)`.

- [ ] **Step 1: Tests**: a deal hold-in at your club files in the thread and not as a head coach letter; a trade
      request still files the head coach's letter; each dispute answer works from the thread.
- [ ] **Step 2: Fail, implement, pass**: `npx vitest run src/engine/threads.test.ts src/engine/disputeMail.test.ts src/engine/disputes.test.ts`
- [ ] **Step 3: Commit**: `git commit -m "Contract threads: holdouts"`

### Task 13: Rookies

**Files:**

- Modify: `src/engine/generate.ts` (`rookieContract(overall, draftSeason, cap, round, extraYear = false)`: with
  `extraYear` a Day 2 pick's second-year base is guaranteed too)
- Modify: `src/engine/threadStep.ts` (draft day, your picks: a first-rounder's `welcome` thread, agent entry plus the
  rookie's note, no answers, ends `closed` as filed, outside every cap; a round 2–3 pick with a pushy or steady agent
  draws `ROOKIE_ASK = 0.15` (tune, about one a draft) on his own stream for a `guarantee` thread)
- Modify: `src/engine/threads.ts` (`ThreadAnswer` gains `'guarantee' | 'noGuarantee'`; yes rebuilds his contract with
  `extraYear`; no, or unanswered by camp: `addJolt(p, 'refused', -0.5, clock)` and, with a pushy agent, a hold-in
  dispute with cause `deal` that ends at the first regular-season step)
- Modify: `src/engine/types.ts` (`MoraleJolt` gains `'refused'`), `src/engine/threadVoice.ts` (banks `welcome`,
  `guarantee`, the rookie's note by voice)
- Test: `src/engine/threads.test.ts`

- [ ] **Step 1: Tests**: the draft never waits (every pick signed at the pick); the first-rounder's thread needs
      nothing; yes guarantees year two (`guaranteedBase` up by that year's base); no dips his mood and a pushy agent's
      client holds in through camp, back for week 1; an unanswered ask counts as no at camp; `rookieContract` without
      the flag is unchanged (the existing rookie tests).
- [ ] **Step 2: Fail, implement, pass**: `npx vitest run src/engine/threads.test.ts src/engine/offseason/offseason.test.ts`
- [ ] **Step 3: Commit**: `git commit -m "Contract threads: rookies"`

### Task 14: A pushy agent's leak

**Files:**

- Modify: `src/engine/threadStep.ts` (after an `insult` or a `deadlinePassed` in a pushy agent's thread, once a thread:
  a public `Rumor` the way a dispute's leak adds one, and the agent's `leak` entry), `src/engine/threadVoice.ts`
- Test: `src/engine/threadStep.test.ts`

- [ ] **Step 1: Tests**: a pushy agent's passed deadline adds one rumor about the player; a steady agent's adds none;
      the next weekly edition can carry it (`editionMail` candidates include it).
- [ ] **Step 2: Fail, implement, pass**: `npx vitest run src/engine/threadStep.test.ts src/engine/snnWeek.test.ts`
- [ ] **Step 3: Commit**: `git commit -m "Contract threads: a pushy agent leaks"`

### Task 15: The player goes around his agent

**Files:**

- Modify: `src/engine/threadStep.ts` (the draw), `src/engine/threads.ts` (answers), `src/engine/agents.ts` (`fireAgent`),
  `src/engine/types.ts` (`League.directSeason?: number`; `MoraleJolt` gains `'passedOver'`), `src/engine/threadVoice.ts`
- Test: `src/engine/threads.test.ts`

**Interfaces:**

- `DIRECT = { chance: 0.25, loyalty: 0.6 }` (tune toward one every two seasons for your club): a thread with an agent,
  two offers short or broken, the player's loyalty ≥ `DIRECT.loyalty` and his mood Okay or better, his agent pushy or
  his greed ≥ 0.6; at most one a season (`League.directSeason`); draw on `${seed}:direct:${season}:${clock}`
- His number: `demand` recomputed with greed 0 (`ownNumber(league, p): Offer`, the ask's years and guarantees at that
  money)
- `ThreadAnswer` gains `'takeHis' | 'stayAgent'`: `takeHis` signs at his number (disabled by `offerProblem`, not one of
  your three offers), notes `wentAround`, then `fireAgent` on `${seed}:fire:${playerId}:${season}` (chance 0.7 with a
  pushy agent, 0.35 otherwise), and a `fired` entry from the player when he does; `stayAgent` → `addJolt(p,
  'passedOver', firm-sized, clock)` and the thread goes on with the agent
- `fireAgent(league: League, p: Player, rng: Rng): void`: a new agent by `assignAgent`'s weights excluding the old one,
  or none at `AGENTS.selfShare × 5`

- [ ] **Step 1: Tests**: at most one direct email a season; his number is under the agent's ask; taking it signs him
      and cools the agent by `wentAround`; staying dips his mood; a fired agent's open thread keeps its `agentId` and
      the next thread uses the new agent (Review Focus 5); a self-represented player never goes direct.
- [ ] **Step 2: Fail, implement, pass**: `npx vitest run src/engine/threads.test.ts`
- [ ] **Step 3: Commit**: `git commit -m "Contract threads: the player goes around his agent"`

### Task 16: Stories, docs, version, checks

**Files:**

- Modify: `src/engine/threads.ts` and `threadStep.ts` (the `deal` story's beats through `beat`: opened, shelved,
  signed, broken), `docs/NEWS.md` (a "Contract threads" section; the "Not yet" line names the head coach and the owner
  as still to come), `docs/MVP.md` (the news item notes threads with agents and players as built),
  `package.json` (0.5.6), `src/ui/changelog.ts` (title "Agents with long memories", a line in a player's words),
  `src/engine/threads.season.test.ts` (stage 2 moves in the scripted season)
- Test: the touched files, then the checks below

- [ ] **Step 1: Extend the season test to tags, holdouts, rookies, leaks and a direct email; run it**
- [ ] **Step 2: Read**: `npm run threads -- threads1 --seasons 3`, `npm run letters`, `npm run copy`;
      `npm run screens -- --mail ct:` for the thread view at width 1280 and a phone.
- [ ] **Step 3: The checks the change moves, one at a time** (Local runs steer, CI verifies): `npm run morale`,
      `npm run offseason -- 6`, `npm run trades`. Each must pass with no range moved. Write each result down.
- [ ] **Step 4: `npm run format`, `npm run typecheck`, commit**: `git commit -m "Contract threads: stories, docs, version 0.5.6"`
