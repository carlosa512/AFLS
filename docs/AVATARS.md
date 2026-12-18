# Player and staff pictures

Every player, coach, scout, medic and general manager wears his own Sunday Ink portrait: a face, a build and the
clothes for his job and the day. The drawing lives in `src/ui/portraits/`; the game reads it through `GameFace` and
`inGame.ts`. Spec: `docs/superpowers/specs/2026-12-17-portraits-in-game-design.md` (round 1 is built; rounds 2 and 3,
the face editors for a player and for your GM, are not).

The pictures are decorative (`aria-hidden`): every place that shows one shows the person's name beside it. They never
read ratings, stars or OVR.

## 1. Why faces now

The old picture was a player seen from behind (his number, his build, his club's helmet) and a faceless figure for staff,
so there were no faces to generate and no likenesses for real-roster mods. The portraits are cartoons rolled from a
person's id, never a likeness of anyone, so that reason no longer holds, and a face says who someone is at a glance
in a way a number can't. A roster mod still brings its own pictures (section 5).

## 2. Where they live

- **The drawing:** `Portrait.tsx` (the whole picture), `face.tsx` (the face rolled from an identity: `features`),
  `look.ts` (what a player wears by the league's phase, `outfitFor`, his colors, `paletteFor`, and the expression),
  `kits.tsx` (jerseys, numbers, the captain's patch), `staff.tsx` and `sideline.tsx` (the staff's clothes), `office.tsx`
  (the GM's wardrobe and tailoring). Tested in `portrait.test.tsx`.
- **In the game:** `inGame.ts` (who wears which face: `playerFace`, `staffFace`, `gmFace`), `GameFace.tsx` (a size,
  drawn when it nears the screen), `nearScreen.ts` (the one watcher). Tested in `inGame.test.tsx`. Screens draw through
  `PlayerAvatar` and `PlayerLink` (`components.tsx`), `StaffAvatar` (`staffAvatar.tsx`) and `GmAvatar` (`gm.tsx`).
- **The studio:** `portrait-studio.html`, built by `node scripts/portrait-studio.mjs`, for reviewing faces outside the
  game. Its history, version by version, is `docs/PORTRAIT-STUDIO.md`.

## 3. Who wears which face

A face is rolled from an identity, so the same identity is the same face everywhere and nothing is saved.

- **A player:** `P` and his id.
- **A coach, strength coach, scout, director or medic:** his records and his id (`coaches:12`, `staff:7`,
  `medics:3`), since an id is only unique inside its records. A scout and a director wear the scout's clothes, a medic
  the medic's, a coach and a strength coach their own.
- **A coach who played** wears the face he had as a player (`P` and his player id), rolled as a player so the staff's
  own rolls (glasses, a straight cut) don't change it, at the height and weight he played at.
- **A general manager:** his `appearanceId`. A director promoted to GM keeps `staff:` and his id as it, so he keeps his
  face in the new chair, and when he is out of a job.
- **Women** are scouts, medics and general managers only (`docs/NAMES.md`): never a player, a coach or a strength coach.

## 4. What they wear

- **A player by the league's phase** (`outfitFor`): a pro in his club's uniform for this week's game (`uniformFor`:
  home and away, the special uniforms, the number's font and the sleeve stripes; section 6); a prospect in his school's
  colors through his college season, in combine wear from the season's end through free agency, and in his draft-day
  look while his class is on the board. A free agent wears the app's grey-green (`FREE_AGENT` in `color.ts`).
- **The number is sewn on his chest** (`NumberPatch` in `kits.tsx`): each digit is bent around a rounded chest and its sides
  shaded as they turn away (`chestWrap`, `CHEST`; the bend itself is `warpPath` in `wrap.ts`), with a stitched edge and a
  soft sheen down the middle (`NUMBER_TEXTURE`), so it never reads as a flat sticker. The combine shirt's number is printed
  and stays flat. Digits sit `NUMBER.pitch` apart; the tall font is drawn wider than at first (`NUMBER_WIDTH`).
- **His gear** (`gearOf`, section 7): the portrait shows his sleeve (full, three-quarter, half or padded:
  `DRAWN_SLEEVES` in `portraits/kits.tsx`) and his undershirt sleeve; the other pieces are picked and kept the same
  way and wait for the player editor (round 2).
- **A captain** wears the patch on his jersey, one star for each season in a row (`captainStreak`).
- **His expression** leans on your scouts' read of his personality (`personalityRead`, your team's view), never on
  the truth; a retired player and a player you have no read on take only their identity's.
- **A coach** wears his headset while he has a team and the season is on; in the offseason (the re-sign window, free
  agency, the draft and camp) and between jobs he takes it off.
- **Colors:** a person with a team wears its colors; anyone without one, the grey-green.

## 5. Sizes, and drawing them

Three sizes, set once in `styles.css` (`--face-row`, `--face-tile`, `--face-card`, and the classes `.avatar.face-row`,
`.face-tile` and `.face-card`). A screen names the size, never a number of pixels (`ui.test.ts` holds it).

| Size | Wide (1200px or more) | Computer | Phone (640px or less) | Used in |
| --- | --- | --- | --- | --- |
| row | 48px | 40px | 36px | lists and tables: `PlayerLink`'s `avatar` flag, `StaffAvatar` and `GmAvatar` by default, the top bar's GM |
| tile | 80px | 64px | 64px | a letter's people, SNN's quotes, contract talks, each person's box on the staff, medical and coaching screens, your GM career, a banner in a game (a row's size on a phone) |
| card | 192px | 160px | 112px | the player card, the coach, scout, medic and GM cards, SNN's story pictures |

A wide screen gets each size a step up, into the room a desktop has to spare at the sides (the owner, 2026-12-17). A
name with a line under it (a leader's team, `PlayerLink`'s `sub`) sits as two lines together beside the face, centred
on it, at every size (`.player-cell.with-face`); a note under a roster name starts past the face (`calc(var(--face-row)
+ 8px)`).

A banner in a game shows the one player who made the play between the team's block and the call, in a light ring
(`faceFor` in `moments.ts`, drawn by `MomentBanner`): the man who scored a touchdown (the passer when a deep throw,
20 air yards or more, carried at least half the way), the man who ran a kick or a takeaway back, the kicker on a field
goal or an extra point, the man who scored a two-point try, the defender who intercepted or recovered the ball, and on a
fourth down stopped (named under the call, "Stopped by") or a safety the defender who made the stop (the sacker, the tackler, the man who broke up the pass;
nobody when the pass was thrown away or just fell). He wears that game's uniform. A flag, an injury, or an old game
that kept no word of who made the play shows no face.

- **Drawn when it nears the screen.** A card draws at once. A row or a tile waits as an empty circle until it comes
  within 300px of the screen (`NEAR`), then draws once; one shared watcher looks after every waiting picture
  (`watchNear`). A drawn portrait draws again only when what it shows changes (`samePortrait`). Where the browser has no
  watcher (tests), it draws at once.
- **A mod's picture wins:** a player with `player.portrait` shows that image at the same size, loaded lazily.

## 6. Home and away

The league's rule: **the home team picks, and the visitors wear the other jersey**, so color never meets color. Home
teams wear their colors and the visitors wear **white**, lettered in their primary with the secondary as trim.

- **White at home on a hot day.** Open air (outdoors, or a retractable roof left open) at **85°F or hotter at
  kickoff**, the home team takes white and leaves the visitors the dark jerseys, as heat-belt clubs do. It reads the
  game's own weather (`gameWeather`), so it is a pure function of the game. Over 40 seasons that's about 2% of games:
  Miami about 2.2 home games a year, Tampa 1.6, Jacksonville 0.6, nearly all in September. Never under a dome.
- The kit follows **this week's game** (`wearsWhite`), regular season and playoffs alike. A bye, a team that's out, and
  the whole offseason are home colors. The title game is on a neutral site, so the designated home team is in colors.
- A game that's already been played shows the kit worn that day (the player of the game passes `game`).

### Special uniforms

> **Status.** Built: the designs in `src/engine/data/uniforms.ts` (`Team.uniforms`), the schedule's picks in
> `src/engine/season/uniforms.ts` (`Game.uniform`), what each club wears in `src/ui/uniform.ts` (`uniformFor`). Spec:
> `docs/superpowers/specs/2026-11-02-alternate-classic-uniforms-design.md`.

- **The sets:** a **color rush** for every club (one color head to toe, a wide white-edged sleeve band; whiteouts for
  Las Vegas, Pittsburgh, New Orleans, Carolina and Arizona, Houston and Atlanta in red, Chicago in orange), a
  **blackout** for Pittsburgh, Chicago, Las Vegas, New Orleans, Houston, Atlanta, Carolina and Arizona (black, trimmed
  in the club's color), and a **classic** for every club (three thin sleeve stripes, slab numbers). Our own designs;
  colors borrowed from each market's club. A mod's club is dressed from its colors.
- **When, as the NFL allows:** at most four special games a season, home team only, picked when the schedule is made
  and stamped on the game, so a flex never changes it. Up to two primetime home games in an alternate, Thursday first;
  one or two classics, division games first, never in back-to-back weeks; never week 18 or the playoffs.
- **The other side:** the visitors wear white, or their colors against a whiteout. A special beats the hot-day white.

## 7. Gear

> **Status.** Built: `gearOf` and the rates in `src/ui/playerGear.ts`. Tested in `src/ui/playerGear.test.ts`.

Each player's gear is picked once from his id and position, so it is his for a career. Nothing is saved and nothing
reads ratings.

- **Pieces:** sleeves (full, three-quarter, half, the forearm only, a shooter sleeve, the quarterback's padded
  sleeves), a short undershirt sleeve, biceps bands, elbow pads, a shoulder brace and the quarterback's play-call
  wristband (`WRISTBAND_QB`, `WRISTBAND_RIGHT`). Two pieces at most, and bands rarely go over a sleeve
  (`BANDS_OVER_SLEEVE`). Colors: black, white or the primary; bands also the secondary.
- **By position** (`GEAR_RATES`): skill players in light sleeves and bands (a sleeve on about 60% of receivers, 55% of
  corners, 45% of backs and safeties), 40% of quarterbacks in one, the trenches in elbow pads and now and then a
  sleeve, a shoulder brace on about one lineman or edge rusher in twenty, kickers and punters nearly bare. Linemen take
  most of their contact through the elbows
  ([WashU](https://source.washu.edu/2008/08/researchers-track-common-arm-injuries-among-nfl-players/)); skill players
  wear the lighter gear
  ([Dick's](https://www.dickssportinggoods.com/protips/sports-and-activities/football/choose-football-arm-protection));
  shoulder braces are worn mostly by offensive linemen after an injury
  ([study](https://pmc.ncbi.nlm.nih.gov/articles/PMC5140042/)).
- **Cold games** (`coldGame`): open air at 35°F or colder at kickoff (`COLD_KICKOFF_F`), snow, or heavy rain, and about
  85% of players pull on full sleeves in the color they'd pick anyway, half the tackles, never the offensive line
  ([SI](https://www.si.com/more-sports/2010/12/08/long-sleeves)).
- **Your pick** (the card's pencil, `src/ui/faceEditor.tsx`): name, number, face and sleeves in one editor. The face is
  the portrait studio's editor cut down to one player: its Shape, Face, Hair and Details tabs with the studio's labels
  (`LABELS` in `src/ui/portraits/choices.ts`, shared with the studio), then the studio's Sleeves (Bare arms, Undershirt,
  Compression), Arm and Color rows. It offers only what makes sense on a player: no glasses, no Grin, nothing the game
  decides (personality, uniform, captain's patch, build), and only the cuts his skin tone rolls (`cutsOffered`). Every
  dropdown opens on what his portrait shows, and only what you changed is saved (`Player.look`, `editPlayerLook`; his
  sleeves in `Player.gear`, `editPlayerGear`). Each draw applies the owner's rules again (`allowedEdit`), so a saved
  look never draws what a rule takes out. Reset gives him back his own face and gear.
- **Staff and general managers** (`StaffFaceEditor`, the form in `src/ui/staffEditor.tsx`): every coach, scout, medic
  and general manager card has the pencil, retired coaches included. The same four tabs, with what the staff wear:
  glasses and their frame color, studs for a man (none, his left, his right, both), any earrings for a woman, the
  women's cuts and no facial hair for a woman, and no eye black, nose strip or piercing. Under the tabs, Outfit: the tops
  his job's wardrobe holds (`wardrobeFor`) and, in a GM's suit, blazer or dress, its cloth, tie, necklace, lapel pin and
  pocket square (`tailorFor`). The headset and what hangs around the neck are the job's. Saved as `look` on the record
  (`StaffEdit`, `editPersonLook`), only what you changed; a director appointed GM keeps it. Your GM's pencil edits your
  name too; no other staff name can be changed, since letters and news carry it. A coach who played wears his player
  face with the player card's edits and expression, and the coach card's edits over it. He wears studs, as every man
  on the staff does: hoops or double studs he wore as a player, rolled or picked, become a stud in each ear.

## 8. Rookies

A first-year pro (drafted or signed, never a prospect: `isRookie`) gets a small red "R" on the line of his name
(`RookieMark`) in every list that shows his picture, and beside the name on his card. Never inside a sentence, and
never on the picture.

## 9. Not yet

- Hats for coaches and staff.
- Club traditions (a team that always wears white at home); special uniforms on the schedule screen and the game
  preview; choosing your club's special games.
- Validating mod-supplied colors (arrives with league import).
