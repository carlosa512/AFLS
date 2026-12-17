# Portraits in the game, and the face editor

Full design, for the owner's approval (2026-12-17).

## Why

The Sunday Ink portraits (`src/ui/portraits/`) have been reviewed for twenty-five rounds in the studio, but the game still
draws players from behind (`PlayerAvatar`, `docs/AVATARS.md`) and staff and general managers as faceless figures
(`StaffAvatar`, `GmAvatar`). The owner wants the artwork in the game, big enough to enjoy and still useful on a phone. With
faces come two asks: the pencil on a player's card should edit his face itself ("pencil allow you to edit the players face
itself"), and the pencil on your general manager's card should let you dress and style your own GM. The studio already has
every control; the owner wants that editor "stripped down for just each character".

## Goals

- Every player, coach, scout, medic and general manager in the game wears his Sunday Ink portrait.
- Portraits larger than today's avatars, at sizes the owner picked from phone screenshots of the owner's own save.
- The player card's pencil edits name, number and face; your GM card's pencil edits name, face and outfit.
- Every other person's card has the pencil too (the owner: "the pencil edit option is on every in game person"): every
  coach, strength coach, scout, director, medic and general manager, retired coaches included. It edits face and outfit.
- An edit saves only what you changed. Everything else stays his own and keeps getting the renderer's fixes and the years.
- "Back to his own" undoes every edit to a face.

## Not in scope

- Renaming anyone but players and your own GM: a staff member's or another GM's name is written into letters and news,
  and only `editGmName` rewrites those today.
- Changing who someone is: a player's position, age, build, or a GM's sex. The editor changes looks only.
- New artwork. The editor offers only what the studio already draws.
- The back view anywhere: no second picture, no helmet, wristband, band, elbow pads or shoulder brace.

## Anti-goals

- A list on a phone where faces push the names out of view.
- A roster or free-agent list that stalls on a phone because of its portraits.
- An editor that can build a look the owner has ruled out (a woman's cut on a player, braids or locs on light skin).
- An edit that freezes the whole face, so later fixes never reach that player.
- A saved edit that changes meaning when the studio's lists change.

## Approaches (how an edit is saved)

1. **Save only the changes (picked by the owner).** The player keeps his generated face; the save holds only the parts you
   changed, as the studio's choices ("cut: fade", "facial hair: full"). Unchanged parts follow the generator, so they age
   and pick up fixes. The editor has to apply the owner's rules itself.
2. **Freeze the whole face.** The first edit stores the complete face. Simple, but fixes never reach an edited player
   again, and every change to the face's data needs a save upgrade.
3. **Shuffle only.** A button rerolls the face. Tiny and always valid, but you can't ask for a beard: not an editor.
   It could sit inside approach 1 as a button later.

## What the owner decided

- **Faces everywhere** replace the back view and the faceless figures.
- **Sizes**, from screenshots of the owner's save at phone width (`.check/phone-sizes-lists.png`, `.check/phone-sizes-cards.png`):

  | Where | Today | Phone (≤ 640 px) | Computer |
  | --- | --- | --- | --- |
  | List rows | 28–36 | 36 | 40 |
  | Staff and coach cards, tiles | 44–56 | 64 | 64 |
  | Player and GM cards | 96 phone / 128 | 112 | 160 |

  At 40 on a phone long names were cut; at 128 the card's name wrapped. Every size lives in one place so a later change
  is a one-line edit.
- **Gear:** the editor keeps only what the portrait draws, the sleeves and the undershirt.
- **The editor** offers every studio option that fits that person, like the studio cut down to one character.
- **Saving:** approach 1.

## Design

### 1. Faces in the game

- `PlayerAvatar` draws `Portrait` for a player: his outfit by the league's phase (`outfitFor`: college uniform in season,
  combine gear from the season's end through free agency, a suit on draft day, his club's uniform as a pro), school or
  club colors (`paletteFor`), his club's real uniform (`uniformFor`), his captain's patch, his number, weight, height and
  age, and the expression his team's read of him gives (`characterOf`; no read, his own).
- `StaffAvatar` draws `Portrait` for coaches (headset in season, as `isOffseasonPhase` says), strength coaches, scouts and
  directors (the scout's wardrobe), and medics, in the team's colors or the market's.
- A **coach who played** (`Coach.playerId`) wears his player face, edits included, under the coach's wardrobe.
- `GmAvatar` draws `Portrait` with the `gm` role and the GM's tailoring.
- **Who a face belongs to** (the generator's identity): a player, retired or not, is `'P' + id`; a coach who played is his
  player's `'P' + playerId`; other staff are `${family}:${id}` as in the preview; a GM is his `appearanceId`, and a woman GM
  is one whose `GeneralManager.woman` is set. Age and weight feed the generator as today.
- A player's own sleeves are the game's (`gearOf`: by position and id, sleeves pulled on in a cold game), as the back view
  wore them, unless the pencil set them (`Player.gear`). The portrait draws full, three-quarter, half and padded sleeves
  and the undershirt; a forearm, shooter or padded-elbow sleeve draws as a bare arm.
- A roster mod's `player.portrait` still replaces the drawing.
- A free agent and a retired player wear the market's colors, as today.
- The preview built for the owner's screenshots (kept outside the repo) shows the wiring: `InkPlayer`, `InkStaff`, `InkGm`.

### 2. Sizes

- Three named sizes, row, tile and card, each with a phone and a computer value from the table, set in one place (custom
  properties in `src/styles.css`, beside the existing phone rule for `.sheet-head .avatar`). Every call site names a size
  instead of a number of pixels.
- Today's sizes map to them by what the place is: a name in a list or a sentence is a row; a staff or coach card, a mail
  card or a tile is a tile; a card's header is a card. The GM page's 88 px "Your appointment" picture becomes a tile.
- The board's rule that drops avatars on narrow screens (`.board-rank + .player-link .avatar`) stays.
- The card header keeps the name beside the portrait on a phone at 112.

### 3. Speed

Measured in Node: one portrait takes about 2.4 ms to draw and adds about 31 KB of markup. A 53-player roster is fine; a
list of a few hundred free agents is not. **Budget:** a 100-row list opens without a visible stall on a mid-range phone,
and the page stays scrollable. How (caching each portrait's drawing by its inputs, drawing rows only when on screen, or
images for small sizes) is the builder's call, as long as a portrait looks the same however it is drawn.

### 4. The face editor

**Where.** The pencil on any player's card (as today: any team, prospects, free agents, retired) and the pencil on your
own GM's card (as today: only yours).

**How it looks.** The card's portrait stays in the header and changes as you choose, as the gear does today (`gearDraft`).
Under it, the form:

```
Name     [First] [Last]           Number [10]        (GM: name only)
Face     Head shape ▾  Head width ▾  Cheeks ▾  Chin length ▾  Chin width ▾  Skin tone ▾
Hair     Cut ▾  Color ▾  Greying ▾  Facial hair ▾  Moustache ▾
Eyes     Color ▾  Shape ▾  Tilt ▾  Spacing ▾  Brows ▾  Brow height ▾  Expression ▾
Nose and mouth   Nose width ▾  Nose bridge ▾  Lip width ▾  Lip fullness ▾
Extras   Eye black ▾  Earrings ▾  Stud ▾  Size ▾  Piercing ▾  Metal ▾  Glasses ▾  Frame ▾
Sleeves  Sleeves ▾  Arm ▾  Color ▾                    (players)
Outfit   Outfit ▾  Cloth ▾  Tie ▾  Necklace ▾  Lapel pin ▾  Pocket square ▾   (your GM)
                                   [Back to his own]   [Cancel]  [Save]
```

The parts and their names are the studio's (`scripts/portrait-studio.tsx`, the lists in `scripts/portrait-looks.ts`).
Each dropdown opens on his current choice: the saved one if that part was edited, else what the generator gives him
today. On a phone the sections stack in one column.

**Expression** starts with "His own", which stores nothing: his face then follows his team's read, as everywhere else.
The read is your scouts' (`characterOf`), already shown on his card, so the dropdown gives nothing away. Picking a mouth
stores it and keeps it whatever the read becomes.

**What each person is offered.** Only what the generator could give that kind of person:

- A player: no glasses; eye black, piercings and the players' earrings; sleeves and undershirt.
- Your GM: glasses and frames; earrings as staff wear them (a man a stud); no eye black or piercing; the outfit menus the
  studio's GM wardrobe offers for a man or a woman (`office.ts`).
- A woman: the women's cuts, no facial hair.
- The owner's rules hold: a cut a skin tone never rolls is not offered for that tone (`cutsFor`). Choosing a skin tone
  that rules out the current cut puts his own cut back if it fits, else the first that fits.
- Tendencies of the generator are not rules: a lean player may still be given the square head with full cheeks, a young
  player the full moustache.
- Not offered: personality (it is the scouts' read), the jersey and the uniform (the game dresses him), the combine
  number, the headset.

**Sleeves.** Three rows, as the studio's: Sleeves (none, undershirt, a sleeve), Length (full, three-quarter, half,
padded), Arm, Color. "Arm" names his arms ("His left", "His right", "Both"). A saved `side` keeps its meaning, his own arm
(the engine's `Gear` already counts it so), and the front-facing portrait draws his left arm on the viewer's right. A
saved length the portrait can't draw shows as no sleeve and stays saved until you change the sleeve rows. The rows for
helmet, wristband, band, elbow pads and shoulder brace go away; what a save already holds for them stays in the save
and is never read.

**A roster mod's picture.** The face, extras and sleeve sections are hidden while `player.portrait` is set; name and
number still edit.

**Staff and general managers** (round 3, the owner widened it). The same tabs, with what the generator gives the staff:
glasses and their frame color; a man on the staff wears studs only (none, his left, his right, both), a woman any
earrings; no eye black, nose strip or piercing; a woman the women's cuts and no facial hair. Instead of sleeves, an
Outfit tab: the tops his job's wardrobe holds (`wardrobeFor`, the studio's names), and for a GM in a suit, a blazer or a
dress the cloth, tie, necklace, lapel pin and pocket square the studio offers that outfit (`tailorFor`). Not offered:
the headset (the season decides it) and anything on a lanyard, a stethoscope or a whistle (the job decides it). A coach
who played wears his player face; the coach card's pencil edits the coach, laid over it, and leaves the player card as
it was. Your GM's card edits name and face; every other staff and GM card edits face and outfit.

**Back to his own** ("Back to her own" for a woman) clears every face and sleeve edit in the draft; Save writes it. Cancel leaves the save untouched.
Name and number keep today's checks (`identityProblem`).

### 5. Saving

- `Player.look?: FaceEdit`, and `look?: StaffEdit` on `Coach`, `Staff`, `Medic` and `GeneralManager` (a `FaceEdit` plus
  the outfit: `garment`, `cloth`, `tie`, `necklace`, `pin`, `pocket`). A director appointed GM brings his look. A
  `FaceEdit` holds the studio's choices, small numbers and cut names, never the face's internal measures (`jaw` 21.95,
  `width`). Only choices that differ from his own are stored; an empty edit is no edit (`look` removed).
- One function turns a `FaceEdit` into `Portrait`'s props (its `face` override, `mouth`, `garment`, `tailoring`), so the
  game, the studio and the round-trip test share it. Sleeves stay apart, in `gear`.
- The rules are kept when drawing too: a saved choice the person can no longer have (a list entry retired, a rule added
  later) is skipped and his own is drawn. A choice inside the rules is always drawn as saved, whatever his age.
- Sleeves stay in `Player.gear` (its `undershirt` and `sleeve`), as today.
- The studio's lists become append-only: a label may change, an entry may be retired without renumbering (as
  `piercingIds` already does for the brow bar), but never reordered, so a saved choice keeps its meaning.
- `SAVE_VERSION` 107 → 108 with an upgrade step in `migrate.ts` (nothing to convert: the field is new).
- A retired player keeps his `look` (`RETIRED_KEEP` gains it, beside `portrait` and `gear`).
- Unchanged parts follow the generator: greying by age unless greying was chosen, and every renderer fix.

### 6. Code shape

- The two-way conversion between a face and the studio's choices (`roll`'s mapping and the face part of `art` in
  `scripts/portrait-looks.ts`) and the option lists move into `src/ui/portraits/`, and the studio imports them from there:
  one source for the studio and the game.
- The back-view code (`playerLook.ts`, `helmet.ts`, the back-view parts of `playerGear.ts` and `components.tsx`) goes once
  nothing reads it; `avatar.test.tsx` follows.
- `docs/AVATARS.md` is rewritten for the portraits (its "Why a back view" no longer holds: the generated faces are
  cartoons, not likenesses, and a roster mod's picture still wins).

### 7. Order of work

1. **Faces in the game, the sizes and the speed budget.** No save change. The owner reviews phone and computer screenshots
   of the save before the next round.
2. **The player editor and the save field.**
3. **Every staff and GM card's editor and outfit** (save v109).

Each round ships on the branch with a PATCH bump and a changelog line (`docs/VERSIONING.md`; not an MVP item).

### 8. Checks

UI only: `npm run typecheck`, the touched tests (`src/ui/portraits`, `src/ui/ui.test.ts`, `avatar.test.tsx`, `gm.test.tsx`,
the migration test), `npm run format`, and `npm run copy` for the editor's words, read against `docs/UI.md`'s "Words on a
screen". No sims.

## Left to the builder

- How the speed budget is met, and how the sizes are wired (CSS custom properties or classes).
- Which tier each call site gets where the rule above leaves a doubt.
- The editor's exact layout inside the card and its labels' wording, within the studio's names and `docs/UI.md`.
- Test shapes: at least a round trip (a face to its choices and back draws the same portrait), "only changes are stored",
  the owner's cut rules in the editor, and a coach who played keeping his face.

## Calls I made (for the owner to check)

- Any player can be edited, as the pencil allows today; so can every coach, scout, medic and general manager (the owner,
  round 3). Names stay editable only for players and your GM.
- The editor changes looks only: not a GM's sex, nor a player's build or age.
- Generator tendencies (the lean player's square head, the young player's moustache) are not enforced in the editor; the
  owner's rules (cuts by skin tone, women's cuts, no facial hair on a woman) are.
- Expression starts on "His own" and follows the scouts' read until you pick one.
- A former player who coaches keeps his player face and its edits.
- Sleeve lengths offered are the four the portrait draws; older saved lengths draw as no sleeve.
- A roster mod's picture hides the face sections of the editor.
- The 88 px picture on the GM page becomes a tile (64).
- Three rounds, with the owner's screenshot review after the first.
