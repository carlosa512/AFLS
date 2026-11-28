# Who Fights Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fights start where the NFL's do (after a sack, a late hit on a catch, a late hit on a run), quarterbacks never
fight, the man who started a fight is suspended and the man who hit back is fined, and the discipline check judges who
fights.

**Architecture:** `match/ejection.ts` holds the knobs and a reader (`startedFight`); `match/gameSim.ts` hangs a fight
off the sack's unsportsmanlike foul and the tackle branch's unnecessary-roughness foul, draws only on `ejectRng`, and
records `with`/`started` on each fight ejection. `conduct.ts` rules on them; SNN gets fined-fight lines;
`scripts/conduct.ts` judges the mix. Tuning is the last task.

**Tech Stack:** TypeScript, Vitest, tsx scripts.

**Spec:** `docs/superpowers/specs/2026-11-28-who-fights-design.md` (read it first: the NFL table, the bands and the
tuning stop rule are there).

## Global Constraints

- A fight draws only on the game's `ejectRng` (`${seed}:eject`). With `EJECT.on` false, every game's play text is
  identical to today's. No foul's rate, yards or enforcement changes.
- A quarterback never starts a fight and is never the other man.
- The man who hits back is flagged `unsportsmanlike` with outcome `'offset'` (tallied, nothing enforced), as today.
- `League` stays plain JSON. `SAVE_VERSION` 104 → 105 with a nothing-to-change note in `migrate.ts`.
- An ejection entry with `why: 'fight'` and neither `started` nor `with` (an old game) reads as started, alone.
- Bands are the owner's: never move one to get green. Bands for the new lines are in the spec's "The check" table.
- Words follow `docs/NEWS.md` "Words in a letter" (no semicolon, no colon or dash inside a sentence, a game never a
  fixture, a team never a club). Screen text follows `docs/UI.md` "Words on a screen".
- Version: `package.json` 0.5.0 → 0.5.1, with a `src/ui/changelog.ts` entry (title ≤ 40 characters, text ≤ 200).
- One CPU-heavy command at a time. Never run `npm run check`.
- Commit messages end with the session's attribution lines.

## Review Focus

1. A late hit on a quarterback carrier (a scramble, a designed run, a sack's tackle) must never make him the other man:
   a blocker steps in. Pinned in Task 1 ("a quarterback is never ejected for fighting").
2. Two fights queued in the same stoppage keep their own pairs (`with` names the right man). Pinned in Task 1.
3. An old save's fight ejection (no `started`, no `with`) is still ruled a suspension and counted as a one-man fight.
   Pinned in Task 2 (the existing ladder test) and Task 1 (`startedFight`).
4. A fined fight story never says suspended, sit out or miss a game, and four fined fights in a row print four
   different ledes. Pinned in Task 3.
5. The man who hits back when the other man is already out (hurt or ejected) is never ejected twice, and the starter's
   `with` still names him. Pinned in Task 1.

---

### Task 1: Fights across the field (engine)

**Files:**
- Modify: `src/engine/match/ejection.ts`
- Modify: `src/engine/match/gameSim.ts` (`ejectPending` ~1085, `ejectStoppage` ~1464, `eject` ~1511, `fight` ~1523,
  the tackle branch and the sack trigger in `personalFouls` ~5141–5167)
- Modify: `src/engine/types.ts` (`GameResult.ejections` ~2413)
- Modify: `src/engine/generate.ts` (`SAVE_VERSION`), `src/engine/migrate.ts` (v105 note after the v104 one)
- Test: `src/engine/match/ejection.engine.test.ts`, `src/engine/conduct.test.ts` (the migration test)

**Interfaces:**
- Produces, in `match/ejection.ts`:
  - `export type Ejection = NonNullable<GameResult['ejections']>[number]`
  - `EJECT` gains `lateHit: { catch: number; run: number }`, `carrier: number` (share of run fights where the carrier
    is the other man), `lean: Partial<Record<Position, number>>` (absent = 1). Starting values: `lateHit` 0.017 each
    (an eighth of `fight`), `carrier` 0.5, `lean` `{ LB: 0.3 }`, `fightBack` 0.5. Task 5 tunes them.
  - `export const fightLean = (p: Player): number` → `EJECT.lean[p.position] ?? 1`
  - `export function startedFight(e: Pick<Ejection, 'why' | 'started' | 'with'>): boolean` → `e.why === 'fight' &&
    (e.started === true || e.with === undefined)`
- Produces, in `types.ts`: each `GameResult.ejections` entry gains `with?: number` (the other man of the fight) and
  `started?: true` (he threw the first punch).
- Produces, in `gameSim.ts` (private): `eject(p, why, fight?: { with: number; started?: true })`;
  `fight(starter: Player, odds: number, other: () => Player)`; `fightOpponent(result: PlayResult, trigger: 'sack' |
  'catch' | 'run'): Player`.

- [ ] **Step 1: Write the failing tests** in `ejection.engine.test.ts`

Update the `afterEach` reset to copy the nested objects too: `Object.assign(EJECT, start, { flagrant: {...},
lateHit: {...start.lateHit}, lean: {...start.lean} })`. Update the existing test "a fight is the sack's
after-the-whistle foul…" to bound ejections by unsportsmanlike plus unnecessary-roughness flags rolled (flags, declined
and offset), and set `EJECT.lateHit = { catch: 0, run: 0 }` in it so its sack-only scene holds. Add:

```ts
const fightsIn = (rs: GameResult[]) =>
  rs.flatMap((r) => (r.ejections ?? []).filter((e) => e.why === 'fight').map((e) => ({ e, r })));
const pos = (id: number) => league.players[id].position;

it('a sack fight puts the rusher against a blocker charged with it, never the quarterback', () => {
  Object.assign(EJECT, { fight: 1e6, fightBack: 1e6, lateHit: { catch: 0, run: 0 } });
  const fs = fightsIn(play());
  expect(fs.length).toBeGreaterThan(2);
  for (const { e, r } of fs) {
    expect(pos(e.playerId)).not.toBe('QB');
    expect(e.with).toBeDefined();
    const other = r.ejections!.find((x) => x.playerId === e.with);
    if (e.started && other) expect(other.teamId).not.toBe(e.teamId);
  }
});

it('a late hit after a catch puts the tackler against the receiver', () => {
  Object.assign(EJECT, { fight: 0, fightBack: 1e6, lateHit: { catch: 1e6, run: 0 } });
  const fs = fightsIn(play()).filter(({ e }) => !e.started);
  expect(fs.length).toBeGreaterThan(0);
  for (const { e } of fs) expect(['WR', 'TE', 'RB']).toContain(pos(e.playerId));
});

it('a late hit after a run puts the tackler against the carrier or a blocker', () => {
  Object.assign(EJECT, { fight: 0, fightBack: 1e6, lateHit: { catch: 0, run: 1e6 }, carrier: 0.5 });
  const hitBack = fightsIn(play()).filter(({ e }) => !e.started).map(({ e }) => pos(e.playerId));
  expect(hitBack).toContain('RB');
  expect(hitBack.some((p) => p === 'OL' || p === 'TE')).toBe(true);
  expect(hitBack).not.toContain('QB');
});

it('a quarterback is never ejected for fighting', () => {
  Object.assign(EJECT, { fight: 1e6, fightBack: 1e6, lateHit: { catch: 1e6, run: 1e6 } });
  for (const { e } of fightsIn(play())) expect(pos(e.playerId)).not.toBe('QB');
});

it('every fight records its other man and who started it', () => {
  Object.assign(EJECT, { fight: 1e6, fightBack: 0.5, lateHit: { catch: 1e6, run: 1e6 } });
  for (const { e, r } of fightsIn(play())) {
    expect(e.with).toBeDefined();
    if (!e.started) expect(r.ejections!.find((x) => x.playerId === e.with)?.started).toBe(true);
  }
});

it('two fights in one stoppage keep their own pairs', () => {
  const sim = open();
  const [a, b] = [sim.lineups[1].dt[0], sim.lineups[0].ol[0]];
  const [c, d] = [sim.lineups[1].cb[0], sim.lineups[0].wrs[0]];
  sim.eject(a, 'fight', { with: b.id, started: true });
  sim.eject(b, 'fight', { with: a.id });
  sim.eject(c, 'fight', { with: d.id, started: true });
  sim.eject(d, 'fight', { with: c.id });
  sim.ejectStoppage();
  const byId = new Map(sim.result().ejections!.map((e) => [e.playerId, e]));
  expect(byId.get(b.id)).toMatchObject({ with: a.id });
  expect(byId.get(d.id)).toMatchObject({ with: c.id });
  expect(byId.get(a.id)).toMatchObject({ with: b.id, started: true });
});

it('a man already out is not ejected again, and the starter still names him', () => {
  const sim = open();
  const [a, b] = [sim.lineups[1].dt[0], sim.lineups[0].ol[0]];
  sim.out.add(b.id);
  sim.eject(a, 'fight', { with: b.id, started: true });
  sim.eject(b, 'fight', { with: a.id });
  sim.ejectStoppage();
  expect(sim.result().ejections).toEqual([expect.objectContaining({ playerId: a.id, with: b.id, started: true })]);
});

it('reads an old fight with no pair as started', () => {
  expect(startedFight({ why: 'fight' })).toBe(true);
  expect(startedFight({ why: 'fight', with: 7 })).toBe(false);
  expect(startedFight({ why: 'fight', with: 7, started: true })).toBe(true);
  expect(startedFight({ why: 'flagrant' })).toBe(false);
});
```

Add `ol`, `cb`, `wrs` to the `Lineup` interface in the test and `eject`'s third parameter to `Inside.eject`.
The late-hit tests need enough fights: if one finds none on the 24 games, widen `games` to the first 48 regular-season
games rather than raising odds past 1e6. The play text's shared fight line stays as it is (two fighters in one
stoppage share a line): only one fight can start on a play.
In `conduct.test.ts`, change the migration test to `'a v104 save migrates to 105'` (`l.version = 104`,
`expect(SAVE_VERSION).toBeGreaterThanOrEqual(105)`).

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/engine/match/ejection.engine.test.ts src/engine/conduct.test.ts`
Expected: FAIL (no `lateHit`, `startedFight`, `with`; QB fights present; migration at 104).

- [ ] **Step 3: Implement**

- `ejection.ts`: the type, knobs, `fightLean` and `startedFight` above; rewrite its header comment to name the three
  triggers and the spec.
- `types.ts`: the two optional fields, each with a one-line comment.
- `gameSim.ts`:
  - `ejectPending` entries and `eject()` carry `with`/`started`; `ejectStoppage` copies them onto the recorded entry
    only when set (no `undefined` keys in the save).
  - `fight(starter, odds, other)`: return unless `EJECT.on` and the starter isn't a QB; one `ejectRng.chance(odds ×
    hotHead(starter) × fightLean(starter))`; only then call `other()` (so no extra draw when no fight starts); eject the
    starter with `{ with: other.id, started: true }`; if the other man isn't out, isn't a QB, and
    `ejectRng.chance(EJECT.fightBack × hotHead(other))`, eject him with `{ with: starter.id }` and
    `flag(this.offense, 'unsportsmanlike', other, 'offset')`.
  - `fightOpponent(result, trigger)`: `'catch'` → the play's `'rec'` stats entry (a QB or none → a blocker); `'run'` →
    the `'rushAtt'` entry when it isn't a QB, chosen when `ejectRng.chance(EJECT.carrier)`, else a blocker; a QB
    carrier, a sack's tackle or no carrier → the `'sacksAllowed'` entry when there is one, else a blocker; `'sack'` →
    the `'sacksAllowed'` entry, else the offensive lineman in the lineup with the lowest `temperamentOf` (no draw). A
    blocker is `ejectRng.pick` from the offense lineup's `ol` and `tes`.
  - Sack trigger: `this.fight(result.rusher, EJECT.fight, () => this.fightOpponent(result, 'sack'))`.
  - Tackle branch: after pushing an `unnecessaryRoughness` foul, `this.fight(by, EJECT.lateHit[t], () =>
    this.fightOpponent(result, t))` with `t = result.complete ? 'catch' : 'run'`. Face mask and horse collar start none.
  - Update the comment on `fight` to say what it now does.
- `generate.ts`: `SAVE_VERSION = 105`. `migrate.ts`: `// v105: who fights (GameResult.ejections[].with, .started).
  Optional: an old fight reads as started, alone.` and `if (league.version < 105) league.version = 105;`.

- [ ] **Step 4: Run the tests to see them pass, and typecheck**

Run: `npx vitest run src/engine/match/ejection.engine.test.ts src/engine/conduct.test.ts && npm run typecheck`
Expected: PASS, no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/engine/match/ejection.ts src/engine/match/gameSim.ts src/engine/types.ts src/engine/generate.ts src/engine/migrate.ts src/engine/match/ejection.engine.test.ts src/engine/conduct.test.ts
git commit -m "Fights after sacks, catches and runs; quarterbacks out of them; each fight records its pair"
```

### Task 2: The league's ruling (starter suspended, the man who hit back fined)

**Files:**
- Modify: `src/engine/conduct.ts` (`reviewWeek` ~139–148 and its doc comment)
- Modify: `docs/superpowers/specs/2026-11-23-discipline-design.md` ("The league's review", the ejection line: point to
  the new spec)
- Test: `src/engine/conduct.test.ts`

**Interfaces:**
- Consumes: `startedFight` and `Ejection` from Task 1.

- [ ] **Step 1: Write the failing tests** in `conduct.test.ts`, "the league's review"

Extend the `eject` helper with an optional pair: `eject(p, why, pair?: { with: number; started?: true })`, spreading it
into the entry.

```ts
it('the man who started a fight is suspended a game, the man who hit back is fined, and both feel it', () => {
  const l = createLeague({ seed: 'cd-fight-pair' });
  const [a, b] = rostered(l);
  l.phase = 'regular';
  l.week = 5;
  for (const p of [a, b]) p.morale = { level: 0 };
  reviewWeek(l, [result({ ejections: [
    { playerId: a.id, teamId: a.teamId!, quarter: 3, clock: 200, why: 'fight', with: b.id, started: true },
    { playerId: b.id, teamId: b.teamId!, quarter: 3, clock: 200, why: 'fight', with: a.id },
  ] })]);
  expect(a.suspension).toMatchObject({ games: 1, by: 'league' });
  expect(a.discipline!.entries.at(-1)!.outcome).toBe('suspended');
  expect(a.morale!.jolts?.map((j) => j.kind)).toContain('suspended');
  expect(b.suspension).toBeUndefined();
  expect(b.discipline!.entries.at(-1)!.outcome).toBe('leagueFine');
  expect(b.morale!.jolts?.map((j) => j.kind)).toContain('fined');
});

it('a man fined for hitting back is suspended for a second ejection in the league year', () => {
  const l = createLeague({ seed: 'cd-fight-again' });
  const [a, b] = rostered(l);
  l.phase = 'regular';
  l.week = 5;
  reviewWeek(l, [eject(b, 'fight', { with: a.id })]);
  expect(b.suspension).toBeUndefined();
  l.week = 8;
  reviewWeek(l, [eject(b, 'flagrant')]);
  expect(b.suspension).toMatchObject({ games: 1, by: 'league' });
});
```

Keep the existing ladder test as is: `eject(p, 'fight')` with no pair is the old-save case and must still be a
suspension every time.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/engine/conduct.test.ts -t "league's review"`
Expected: the first new test FAILS (the man who hit back is suspended today).

- [ ] **Step 3: Implement** in `reviewWeek`: the ruling is `'suspend'` when `startedFight(e) || again`, else
  `'fine'`. Rewrite its doc comment: a flagrant hit or a second unsportsmanlike is a fine the first time; starting a
  fight is a suspension; hitting back is a fine; a second ejection in the league year is a suspension. Update the
  discipline spec's review line to match and link `2026-11-28-who-fights-design.md`.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/engine/conduct.test.ts && npx vitest run src/engine/conductMail.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/conduct.ts src/engine/conduct.test.ts docs/superpowers/specs/2026-11-23-discipline-design.md
git commit -m "League review: the man who starts a fight is suspended, the man who hits back is fined"
```

### Task 3: Words for a fined fight (SNN and the league office)

**Files:**
- Modify: `src/engine/snnConductVoice.ts` (`FIGHT` bank ~271–330)
- Test: `src/engine/snnConduct.test.ts`, `src/engine/conductMail.test.ts` (or the test that holds `conductVoice.ts`'s
  fight lines)

**Interfaces:**
- Consumes: the `Sheet.fined` flag already on SNN's sheet (`fined: x.outcome === 'leagueFine'`), `L(text, reads,
  when)`, `lost`, `won`, `RULED`.

- [ ] **Step 1: Write the failing tests**

In `snnConduct.test.ts`, beside "prints four different ledes for four first-time fight ejections":

```ts
it('tells a fined fight without a word of a suspension, four ways', () => {
  const said: string[] = [];
  const ledes: string[] = [];
  const g = l.games.find((x) => x.season === l.season && x.week === WEEK && x.result)!;
  for (let k = 0; k < 4; k++) {
    const p = teamPlayers(l, k % 2 ? g.homeId : g.awayId).filter((x) => !x.retired)[30 + k];
    g.result!.ejections = [{ playerId: p.id, teamId: p.teamId!, quarter: 1 + k, clock: 100, why: 'fight', with: 1 }];
    p.discipline = { entries: [{ season: l.season, week: step(WEEK), teamId: p.teamId!, kind: 'ejected',
      outcome: 'leagueFine', public: true }] };
    const c = all().find((x) => x.conduct?.playerId === p.id)!;
    const s = writeStory(l, c, { editionId: `snn:${l.season}:w${WEEK + k}`, said }, {});
    const text = s.paragraphs.join(' ');
    expect(text).not.toMatch(/suspen|sit out|miss |will be without/i);
    expect(ruleBreaks(l, s), text).toEqual([]);
    ledes.push(s.paragraphs[0].replace(/[A-Z][a-z]+ [A-Z][a-z]+/g, 'X'));
  }
  expect(new Set(ledes).size).toBe(4);
});
```

For the league office's letter, add a test (in the file that tests `conductVoice.ts`'s lines) that a fined fight
ejection's letter says "fined … for fighting" and never "suspended". If one already covers it, note that in the commit
and skip.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/engine/snnConduct.test.ts -t "fined fight"`
Expected: FAIL (today's `FIGHT` lines say "suspended").

- [ ] **Step 3: Implement**

Every `FIGHT` line that names a suspension, a game missed or "will be without" gains `!s.fined` in its `when`
(combined with its existing `lost`/`won`/star condition). Lines built only from `RULED[n](s)` are already fine-aware
and stay open to both. Add at least eight fined-fight lines (`when` includes `s.fined`): two plain, two in a loss, two in
a win, one for a star with no result, one for a second ejection this season. Each says he was ejected for fighting,
where and when, and that the league fined him; no semicolon, no colon or dash inside a sentence, one angle, it stops on
a fact (`docs/NEWS.md`, `storyRules.ts`).

- [ ] **Step 4: Run the tests and read the words**

Run: `npx vitest run src/engine/snnConduct.test.ts src/engine/letterRules.test.ts src/engine/conductMail.test.ts`
Expected: PASS.
Run: `npm run letters` and read the new lines in `.check/letters.txt` (none listed at the top as a break).

- [ ] **Step 5: Commit**

```bash
git add src/engine/snnConductVoice.ts src/engine/snnConduct.test.ts src/engine/conductMail.test.ts
git commit -m "SNN tells a fined fight as a fine"
```

### Task 4: The check judges who fights

**Files:**
- Modify: `scripts/conduct.ts` (`Tally`, `playLeague`'s tally init and `scanGames`, the judged lines ~266–300, the
  header comment)
- Modify: `docs/research/discipline.md` (new section "Who fights" before "Targets for AFLS"; five new rows in the
  targets table)
- Modify: `CLAUDE.md` (the `npm run conduct` bullet)

**Interfaces:**
- Consumes: `startedFight`, `Ejection` (Task 1).
- `Tally` gains `fighters: Record<string, number>` (fight ejections by position), `fightEvents: number` (one per
  `startedFight` entry), `fightPairs: number` (events whose `with` man also has an entry in that game),
  `qbFights: number`.

- [ ] **Step 1: Add the tallies** in `scanGames` (read the position from `league.players[e.playerId]` as the game is
  scanned) and their zeros in the tally init.

- [ ] **Step 2: Add the judged lines**, with `check(label, value, usual, digits, normal)` and the spec's bands:

| Label | Value | usual | normal |
|---|---|---|---|
| `Quarterbacks ejected for fighting a league season` | `qbFights / seasons` | [0, 0] | [0, 0] |
| `Receivers and secondary share of fighters (n=…)` | (WR+TE+CB+S) / all fighters | [0.45, 0.75] | [0.30, 0.85] |
| `Linemen share of fighters (n=…)` | (OL+DT+EDGE) / all fighters | [0.20, 0.50] | [0.10, 0.60] |
| `Backs and linebackers share of fighters (n=…)` | (RB+LB) / all fighters | [0, 0.20] | [0, 0.30] |
| `Both men out, share of fights (n=…)` | `fightPairs / fightEvents` | [0.45, 0.75] | [0.30, 0.85] |

Print, unjudged: fighters by position, and starters by position. Add the five lines to the header comment.

- [ ] **Step 3: Run the fast probe to see the lines print**

Run: `npm run conduct -- --leagues 2 --seasons 4`
Expected: the five new lines print with a mark each (values are tuned in Task 5; red here is expected).

- [ ] **Step 4: Write the research section and CLAUDE.md**

`discipline.md`: the spec's "What the NFL does" table, areas, pairs and source (Quirky Research, rows labelled
"Fighting", 2016–2025), and the five target rows. `CLAUDE.md`: the `npm run conduct` bullet judges who fights too
(quarterbacks never, the areas, both men out).

- [ ] **Step 5: Typecheck, format, commit**

Run: `npm run typecheck && npm run format`
```bash
git add scripts/conduct.ts docs/research/discipline.md CLAUDE.md
git commit -m "Conduct check judges who fights: no quarterbacks, the NFL's areas, both men out"
```

### Task 5: Tune, confirm, version

**Files:**
- Modify: `src/engine/match/ejection.ts` (knob values only)
- Modify: `CLAUDE.md` ("List the lines near their edge" note), `package.json`, `src/ui/changelog.ts`
- Modify: any seeded test the change moves (find the scene, don't pin a new seed)

- [ ] **Step 1: Tune on the fast probe** (`npm run conduct -- --leagues 2 --seasons 4`, about one at a time)

Knobs: `lateHit.catch`, `lateHit.run`, `lean`, `carrier`, `fightBack`; `fight` if needed. Aim: the five new lines,
ejections a league season [10, 20], fight share [0.45, 0.70], flagrant [1, 6] and league suspensions a season [3, 10]
inside their usual bands. Stop when they all are, or after six steps; record each step's values in the commit message.
If league suspensions a season leaves [3, 10], stop and report the number to the owner (do not move the band).

- [ ] **Step 2: Confirm on the full check**

Run: `npm run conduct`
Expected: no ✗; report any ⚠ line with its value.

- [ ] **Step 3: Run the checks this change can move, one at a time**

Run, each after the last finishes: `npm run quotes -- --check` (most printed line must stay ≤ 3), `npm run sim -- 10`
(penalty rows and parity hold), `npm run morale` (meetings a club a season stays under 6).
Expected: none fails. If one does, read why before touching a knob; report it if it isn't this change.

- [ ] **Step 4: Run the whole test suite once and fix moved tests**

Run: `npm test`
Expected: PASS. A test that pinned a seeded scene and moved: make it find its scene (search the world, assert it
exists) as `CLAUDE.md` asks.

- [ ] **Step 5: Version, changelog, notes**

`package.json` → `0.5.1`. `changelog.ts`, newest first:
`{ version: '0.5.1', date: '2026-11-28', title: 'Fights where they happen', text: 'Fights break out where they do on
Sundays, between corners and receivers or in the trenches, and quarterbacks stay out of them. Whoever starts one is
suspended and whoever hits back is fined.' }`.
`CLAUDE.md` "List the lines near their edge": add the conduct lines' new values (ejections a league season, league
suspensions a season, the new shares) from Step 2.

Run: `npx vitest run src/ui/changelog.test.ts && npm run typecheck && npm run format`
Expected: PASS.

- [ ] **Step 6: Commit and push**

```bash
git add -A src/engine/match/ejection.ts package.json src/ui/changelog.ts CLAUDE.md src/engine
git commit -m "Who fights: tuned to the NFL's mix; 0.5.1"
git push -u origin claude/modest-tesla-uizcax
```
