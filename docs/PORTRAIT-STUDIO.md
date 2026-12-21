# AFLS portrait studio

This is a reconstruction from the Sunday Ink screenshots. The v13 editor source and its standalone build were previously stored under ignored work/ and are unavailable in this checkout. Do not put unique source, presets, or decision notes there. Keep the editable files, tests, and this record under version control. A local commit still needs a remote or a separate download to survive replacement of a workspace.

## Long heads, locs and nine new face options

The Long head on men is about 2% shorter and 3.3% narrower than in v40. Two overlapping strands fill the centre of the locs. Both drawing changes apply when an existing save opens.

The game editor and Portrait Studio offer three more choices in each of these controls.

- **Eye shape** adds Heavy lid, Round almond and Downturned.
- **Head shape** adds Diamond, Broad oval and Angular jaw. Each uses the oval frame with its own cheeks, jaw corners and chin.
- **Lip shape** adds Full lower lip, Cupid’s bow and Thin upper lip alongside Classic. Width, fullness and expression still work independently.

New players and staff roll the new feature pool and store nothing for it: a missing `portraitVersion` is the current rolls, so the save doesn't grow. A save from before (v111) marks everyone in it `portraitVersion: 1`, which keeps the original feature rolls. Both versions accept the new editor choices. A retired player keeps his version, a former player who coaches draws from his player record, and a director who becomes a GM keeps the same version and identity.

## Shuffle in the face editor (0.5.13)

The game's face editor has a dropdown and a **Shuffle** button beside its tabs: the dropdown picks **Whole face** or only the open tab, and each press of Shuffle rolls a new face with the generator on the person's own skin tone (`src/ui/portraits/shuffle.ts`), then keeps it to what the dropdowns offer that person. Skin tone, expression, sleeves and outfit stay. **Undo** steps back through every change in the edit, Reset included. Spec: `docs/superpowers/specs/2026-12-19-face-editor-shuffle-design.md`.

## Softer arms (0.5.13)

The owner on the arms shaped by build: the variety is good, but the shading "reads like a juiced up body builder".
Every shading layer on a bare arm is now lighter, and the definition each player rolls is capped, so the crease under
the biceps is never drawn (`ARM_TONE` in `kits.tsx`). The arm's shape still follows his build and his own roll.

## The gold jacket

A Hall of Famer wears a plain gold jacket, no crest or breast pocket, with his team's tie (`hall.tsx`). In the studio,
**Hall of Fame** is a player's fifth stage, staff get a **Hall of Fame** switch, and the review page has a Hall of Fame
set. The game shows the jacket once the Hall of Fame knows who has been voted in. Spec:
`docs/superpowers/specs/2026-12-20-hall-of-fame-jacket-design.md`.

## v40 · No grin, an easy look, smaller heads on linemen and coaches

The owner reviewed the expressions again: "the open mouth grin still needed work", and asked for more looks so personalities read on the face.

- **No grin.** The grin was redrawn first (the teeth under the top lip, the corners closed, the mouth dark below), but the owner judged the grin "horrible" either way. No read rolls it now: a face that would have grinned smiles instead, so each group keeps its share of smiles (`expressionFor` in `look.ts`). The redrawn grin stays in the editor for a face set by hand.
- **Scowl and worried, tried and dropped.** A scowl (brows down and pinched) and a worried look (brows lifted at the inner ends) were drawn and read too cartoony (the owner). They are not in the game or the editor.
- **An easy look.** Heavy upper lids that close from the top, brows at rest and a shut mouth with the corners just lifted. Of the Coasters and Easygoing players who don't smile in place of a grin, two in five wear it and the rest keep their group's mix. No other read rolls it. It is "Easy" in the editor, after Grin.
- **Smaller heads on linemen and coaches.** The owner marked a 305 lb lineman and a head coach in his hoodie: "these heads are massive". A player's head no longer grows with his build: past a mid build it is drawn smaller, about 5% at 300 lb and never past 6% (`uniformFit` in `kits.tsx`), since his face is drawn wider already. A man on the staff had a head 8% larger than the same man's as a player; it is now about 2% larger (`Portrait.tsx`, `LONG_STAFF` with it). Lean players and women are unchanged.
- **Editor.** Compare expressions shows the six looks four to a row. The odds table gives each read its own row, since a Coaster and an Easygoing player now differ from their groups.
- **Review 20** is a new set, **Expressions** (`afls-portrait-review-v40`): 15 men, four of them coaches, and 5 women on staff, every look at least three times, across every skin.

## v39.3 · A lean player on the square head

The owner marked Elijah Hill in the game, a 226 lb quarterback: "the chin is way too chubby, looks like an OL or gigachad chin". He had rolled the square head, the fullest cheek and the second widest jaw. The cheek and jaw rolls ignored weight, so a lean player could stack all three and get a lineman's face. A man at or under 235 lb on the square head now never rolls the fullest cheek (it becomes the lean one) and never a jaw wider than the middle (`leanSquare` in `features`). Heavier men on the square head, and lean men on the other heads, are unchanged. About one lean man in six wears the square head, and a third of those had the fullest cheek.

## v39.2 · The rest of the v38 marks

The owner marked four more faces from v38.

- **R165575, "the eye mouth combo here reads very fem".** The Deep set eye has the longest flick at its outer corner. Under the heaviest liner it drew a wing, and with its heavy lower rim it read as eyeliner. A man's Deep set eye now takes no more than the middle liner (`eyeGeometry` in `eyes.ts`), the same cap v30 put on a man's most tilted eye. His narrowest mouth at full height read as a pout: a man's narrowest lips are now never fuller than 0.85 of the drawing (`mouthSize`). A woman's eyes and mouth are unchanged.
- **R401117, "massive head here with the small shoulders".** A man of the staff with the long head now has a head 3.6% smaller and shoulders 5% broader (`LONG_STAFF` in `Portrait.tsx`). Other staff are unchanged, and players are unchanged.
- **R287978, "eye tape reads a bit thin on the nose".** The strip across the nose thinned to half its width over the bridge. It now keeps about three quarters of it, so it reads as one strip.
- **W591175, marked bad with no note.** A light forehead line was drawn on everyone from 35 who had no deeper lines, women included, which broke v38's rule that a woman's lines come later. A woman now has no forehead line before 62. She also wore braids on the lightest skin: since v24 a woman with light skin kept braids, locs, a puff or a short natural one time in twelve, and it still read wrong. She never rolls them now, as a man with light skin never does (a saved look keeps its cut). W591175 now wears a lob.
- The Review 20 set and its marks are kept.

## v39.1 · The lanyard at the neck

The owner marked three scouts (W332776, R542030, R554605): the credential's cord cut into the neck or left a gap beside it. On a quarter zip and a blazer it hung from behind the neck, and it rose above the collar beside the neck, its end cut off over the background. On a blazer it ran up the sides of the neck to the jaw.

- **Tucked under the collar.** The cord now starts under the collar, as it always has on a polo. On a quarter zip it comes out from under the stand collar's lower edge. On a blazer it comes out from under the shirt's or the blouse's collar and runs down the shirt between the lapels (`TUCKED` in `staff.tsx`). The badge is drawn over the top.
- **A blouse's badge** hangs a little higher, so both cords reach it on the blouse rather than under the lapels.
- Nothing else is redrawn. Coaches, medics, the strength coach, GMs and scouts in a polo are drawn exactly as before. The Review 20 set and its marks are kept.

## v39 · Expressions

The owner marked 125 faces from v38: 118 good, 4 bad and 3 passed. Before the faces go in the game they asked to review which personality shows which face, and how the grin looks.

- **Which read shows which face.** A player's personality, or a coach's, puts him in one of five groups, and each group rolls its own expressions (`expressionFor` in `look.ts`). Stern reads (Hothead, Dirty Player, the Disciplinarian…) are calm, focused or wry, and never smile or grin. Reserved reads are mostly calm. Confident reads take any of the four evenly. Warm reads smile most and are never focused. Even-Keeled, Coaster and anyone without a read (scouts, medics, GMs) take any of the four evenly. A woman's focused mouth is drawn calm.
- **The grin.** Since v16 only the editor gave it. It was a wide white crescent on a face that didn't change with it, so it read as forced. It is now a slimmer band of teeth under a fuller lower lip, no wider than the smile, with the cheeks lifting the lines beside the mouth and narrowing the eyes a little. It rolls again on warmer reads: 13 in 100 for a warm read, 6 for a confident one, 5 for an even one, 2 for a reserved one, and never for a stern one.
- **Editor.** A new section, Compare expressions, shows the face in all five mouths, marked "his roll" on the one his read gives him. Under it a table lists every read, grouped, with how often each expression rolls. Clicking a read gives the face that read and its roll.
- **Review 20** is a new set, **Expressions** (`afls-portrait-review-v39`): 15 men, four of them coaches, and 5 women on staff, every expression at least three times and five grins, across every skin. Every card in every mode now names the read and the expression it rolled ("Easygoing → Grin", "No read → Calm", "Set by hand" when the mouth is chosen).
- **At game size.** The game draws faces 28 to 52 pixels wide. Below about 100 none of the expressions read, not even the grin: there the face, hair and build carry the person.

## v38 · The strength coach, and the v37 marks

The owner marked 120 faces from v37: 108 good, 12 bad. They also confirmed that a whistle belongs to the strength and conditioning coach, not to the coordinators and position coaches, who wear a headset on game day. That is how the game already dresses them (`staffLook.ts`).

- **Strength coach.** A new job in the Role menu, for men. He wears a tee most often, or a hoodie or quarter zip, always with a whistle and never a headset. Coaches wear a quarter zip, a hoodie or a club polo with nothing around the neck, and the Headset switch is theirs alone. In the review, three coaches in four are caught on game day in the headset.
- **ET in a wig.** On a woman with one of the two deepest skins, the far side's shadow pooled into a dark socket around the eye. A woman's shadow is lighter now, lightest on those two skins (`ageMarks` in `face.tsx`). Men keep theirs.
- **Sith lord.** The years show later and fainter on a woman: forehead lines from 62 and faint, lighter bags under the eyes, a fainter crease from 50 and softer lines beside the mouth.
- **Massive heads.** All four were the long head (shape 0), drawn 7% taller and 2% wider than the rest. It is now 4.5% taller and 1% wider (`LONG_HEAD`).
- **A coach's moustache on a young player.** No one under 25 wears a moustache on its own. He grows stubble instead.
- **Numbers.** After a leading 1 the next digit was pulled in until it touched (12, 15, 19). The pair keeps a small gap.
- **Afro.** It was drawn as big lobes over a scalloped fringe, which read as loose curls. It is a rounder dome of small coils over a clean hairline.
- **Hair on the deepest skin.** Dark brown hair and beard turned muddy on it, so a man with the deepest skin has black hair. Locs and braids keep their brown tips.
- **Titan smile.** A wide, thin smile, stretched again by a heavy man's cheeks, read as a titan's grin. A smile no longer widens with weight, and the widest one keeps its lips.
- **Lanyard on a blazer.** The badge hung below the ring and the bare cord read as a stethoscope. On a blazer it hangs higher, and a little higher on a quarter zip.
- **Review 20** is a new set (`afls-portrait-review-v38`), ten men and ten women, every other face. The men are the long head, an afro, a sponge cut on the deepest skin, a 319 lb man smiling, a young face that once rolled a lone moustache, a number after a 1, two coaches in headsets, a strength coach in his tee and a scout in a blazer. The women are on staff: five on the two deepest skins, four past sixty, and a scout in her suit. The Faces menu keeps the earlier modes.

## v37 · The sideline wardrobe

The owner asked for the same pass on the rest of the staff. Coaches, scouts and medics now wear what the game dresses them in (`staffLook.ts`).

- **Coaches** wear a quarter zip, a hoodie, a club polo, or a tee with a whistle (the strength coach). A tee never wears a headset: the Headset switch is off and grayed out on a tee, and the head isn't straightened for one. A hoodie without a headset wears a whistle too.
- **Scouts** wear a club polo, a quarter zip or a blazer: the GM's open collar on a man, the fitted suit on a woman, with no tie, pin, pocket square or necklace. Every scout wears a credential on a lanyard.
- **Medics** wear scrubs, a lab coat over scrubs, a club polo or a quarter zip. A medic in a polo wears a credential, and in anything else a stethoscope.
- **Around the neck.** One thing at most, chosen by the job and the top, not by a roll (`staffGear` in `staff.tsx`). Off the polo it hangs from behind the neck. Coaches in a polo no longer wear the polo's lanyard.
- **Saved tops.** The wardrobes grew, so a coach, scout or medic with no saved top may now wear a different one than in v36. A saved top still wins when the person's wardrobe has it; anything else falls back to the person's own, as with a woman scout's suit after switching to a man.
- **Editor.** The Outfit menu lists the job's wardrobe for the person, and the note under it names what hangs around the neck: Lanyard, Stethoscope or Whistle.
- **Review 20** is a new set, **Sideline** (`afls-portrait-review-v37`): ten men and ten women covering every coach, scout and medic top, coaches with the headset on, a tee and three people in glasses. The Faces menu keeps the earlier modes, Front office among them.

## v36 · The GM wardrobe

The owner: not every GM wears a suit. Some women GMs should wear a dress, and the suit looked too big on W847327 and W580430.

- **Men** wear a suit and tie about half the time, an open collar (no tie, the shirt unbuttoned at the throat) a quarter of the time, and a quarter zip the rest. A suit comes in navy, charcoal, grey or black. A tie is the club stripe, the club's color, navy or burgundy.
- **Women** wear a suit cut for them (a fitted jacket with one button over a cream blouse), a dress with a blazer, a wrap dress, or a quarter zip. The jacket's shoulders end further in and slope more than a man's, and the cream outline follows the narrower cut (`softCoat` and `dressBody` in `office.tsx`). A suit adds burgundy. A dress is black, navy, burgundy, emerald or the club's color.
- **Details.** Some women wear a chain, a pendant or pearls where the neckline shows skin, in the same metal as their earrings. Some jackets have a lapel pin in the club's color and a pocket square. Each person keeps the same outfit and details every time (`staffGarment`, `tailoring`).
- **Editor.** A GM's panel has Outfit, Cloth, Tie (suit and tie only), Necklace (an outfit that shows skin), Lapel pin and Pocket square (a jacket only). A choice that matches the person's own roll is saved as unset. A saved choice the outfit can't wear, such as a burgundy suit after switching to a man, falls back to the person's own (`tailorFor`).
- **Review 20** is a new set, **Front office** (`afls-portrait-review-v36`): ten men and ten women GMs covering every outfit, every cloth's ends and every necklace. W847327 and W580430 are in it, in their new cut. The Faces menu keeps the earlier modes.

## v35.3 · A slim combine collar

The owner: the combine collar looked a bit too fat sitting on the shirt.

- **Band.** The ribbed band is 4.2 units deep (`COMBINE_BAND` in `kits.tsx`) and keeps that depth round to the shoulders (`combineEdge`). In v35.2 it was 6 at the center and up to 10 at the sides on a thin neck, and its ends stood out past the shoulder line. Now they stop at the shoulder seam, and the cream outline follows them there. The neck opening hasn't moved.
- **Detail.** One gold stripe runs through the middle of the band. The dotted stitch is gone, and the band's shadow is shorter and lighter. The shirt's neckline sits a little higher, so it stays under the slimmer band.
- **Review 20** is the v35.2 set, unchanged. Its marks are now saved under the set's own name (`afls-portrait-review-v35.2`), not the studio's version. Until now every v35 revision shared one key, so a browser that had opened the v35 set kept showing those faces.

## v35.2 · Crossover by default, a slimmer combine collar

The owner picked **B · Crossover** from the four cuts in v35.1 (R247212).

- **Default.** Pro and college jerseys with no cut of their own wear the crossover (`COLLAR_DEFAULT` in `kits.tsx`), in the game and in the studio. A, C and D stay in the Collar menu.
- **Shadow.** The crossover had two stacked shadows under its V and a third at the diagonal fold, which read as a dark bib. Its cast is now shorter and lighter, and the fold's shadow is softer. The other cuts keep theirs.
- **Combine.** The ribbed band is 6 units deep at the center, down from 10. Only its lower edge moved, so the neck opening is where it was; the stripe and stitching moved up inside it. v35.3 slims it again.
- **Review 20** is a new set (`afls-portrait-review-v35.2`). One player in six is in college and one at the combine, so the set shows the crossover on pro and college jerseys, the combine collar on two players, home and away captains, a special set and women on staff. Earlier sets keep their own keys.

## v35.1 · Collar choices and outfit fit

Open `?look=R247212#collars` to see the same number 17 in Buffalo and Michigan colours. Switch between **Neckline** and **Full portrait**. Select a portrait to try its cut and kit in the editor. The Collar menu also changes the cut directly. The choice carries between college and pro, through Undo, editable JSON and SVG export.

- **A · Classic V** brings the stripe to a continuous point.
- **B · Crossover** sits a little higher and folds one end over the other.
- **C · Flat front** has a higher opening, a short straight front and narrow piping.
- **D · Insert V** keeps the v35 centre panel. It was the default until v35.2.

Open `?look=R247212#roles` or `?look=S1#roles` to compare the four player stages with coach, scout, medic and GM. Each staff role with a choice of clothing has an Outfit menu. The comparison shows both sideline tops and lets a medic switch between scrubs and a polo.

The neck and clothing share a body transform. The cream outline sits behind the hair, and the skin shading is clipped to the neck. Draft and GM suits share the fitted shirt. The combine shirt meets the player neck at its ribbed edge. The polo, quarter zip and scrubs each use one neckline. The v35 review IDs and browser marks are retained for this pass.

## v35 · Jersey V, straight hair and facial hair comparisons

Open `#facial-hair` to compare the seven facial hair options and four new cuts on the current man. Selecting a portrait changes only that setting and opens Hair. The studio still opens on S1. **Review 20** starts with 20 new IDs covering all four cuts and all seven facial hair settings. Feedback is saved under `afls-portrait-review-v35`. Earlier review sets keep their own keys.

- **Jerseys.** The narrower V has a short insert at the centre front. The trim, stitching and shirt opening follow the same curve from the neck to the chest. The ends still track the two-stage turn at the base of the neck.
- **Facial hair.** Jaw height, eyes, mouth, ears and collar placement come from the clean face. Full beards and long goatees add a separate outline. Compare S1 with a chin strap, a full beard and a clean shave.
- **Hair.** The crew cut, brushed back style, side-swept fringe and centre part have distinct outlines, shadows and highlights. Each is selectable in the editor and can appear on generated players.
- **Details.** Choose single, paired or double studs, with three shapes and three sizes. The size control also fits nose studs. Older looks default to small round studs. The retired nose ring loads as no piercing. A brow bar keeps its existing ID. Face details and jewelry are in the Details tab, with glasses still in Face.

## v34: collar, necks, head size and details

The owner on v33.1 (R356008 at 315 lb and 6′6″, R185016 and R001946 light): the collar did not read as a jersey collar and clipped or sat off the pads, thin necks looked skinny, and the heavy tall man's head was massive. The faces were good; add details some players wear (eye black, earrings, nose and brow piercings), not overboard, with earrings fine on staff.

- **Collar.** Each end of the band rises toward the shoulder line and rounds off with its piping wrapped round it (`BAND_END` in `kits.tsx`). A pointed end low under a wedge of yoke read as a bib pasted on.
- **Necks.** A light build loses less neck (`uniformFit`), and no player's neck half-width falls below `NECK_FLOOR`, so a thin neck no longer narrows the collar into a deep skin V.
- **Head size.** A heavy build's head grows about half as much as before (`uniformFit`'s `head`). A long head with the longest chin is trimmed by `LONG_LONG` on players; no archive face has that pair.
- **Eye black** (players only, `detail` 2, `tape`): grease stripes, a cross painted in the same grease (the long arm down the cheek, as [Kenny Vaccaro wore it](https://www.distractify.com/p/why-do-football-players-wear-eye-black)), or one strip across the nose. The face's own shadow and the nose's highlight fall across the black (`EYE_BLACK`, `BLACK`), so it wraps the face. The owner: the strip read flat, the first cross too thin and too clean.
- **Earrings** (`earring`, `metal`): about one player in seven, a few staff men (studs only) and about half the women. A stud sits on the lobe where it shows past the cheek and a hoop hangs straight down from the lobe's lowest visible point (`lobeSpot`, `hoopPath`). Hair that covers the ears hides them (`earsHidden`), and the editor greys the choice out. The owner: some floated off the ear.
- **Piercings** (`piercing`, players only, about one in twenty): a nose stud on the nostril's wing, a ring through it and round its rim (`NOSE_JEWEL`), or a brow bar whose beads sit just clear of each brow shape (`BROW_BAR`).
- **Review 20** is a new set (`afls-portrait-review-v34`) showing each eye black, earrings and a piercing on players, light and heavy builds, and women on staff with and without earrings.

## v33.1: necks in steps

The owner on v33: the neck was "way too childlike/slope cartoony" next to the originals' rigid, defined neck in steps, and read as a tree trunk. In the originals the neck drops straight from under the jaw and the collar meets it. Ours flared out from the jaw because every collar opened wider than the neck, and the flare filled the gap.

- **Players.** The neck runs straight down to the collar, then turns out in two short steps that sit under the band (`playerNeckPath`, `NECK_TURN`). The band's inner corner moves in to the side of the neck (`collarEdges`), so the collar meets the neck on every face and build.
- **Staff.** The polo, scrubs and coach's jacket each open at the side of the neck. Collars sit 6 units lower (`STAFF_NECK`) and heads 4 higher (`STAFF_RISE`), so a short straight neck shows above the collar. Staff necks are wider, about as wide as the originals' at the jaw. The neck's shadow is one diagonal plane, like a player's, and not a V down the throat.
- **Unchanged.** The GM's suit and the draft-day and combine collars already met a straight neck. Review 20 and its browser key (`afls-portrait-review-v33`) are unchanged, so marks made on v33 carry over.

## v33 · Portrait proportions and archive comparisons

The editor opens on S1. The seven samples cover a player with locs, a freckled lineman, the original coach, a scout, a medic, a GM with glasses and a player with curls. **Compare archive portraits** shows the 11 originals on the left beside the current drawings on the right. Select a pair to edit the drawing or toggle the original at full size.

- **Faces.** The eye line anchors the head. Long faces have more room across the cheekbones and neck and a more gradual jaw taper. The long goatee and full beard extend below the chin. The eyelids, brow and iris use the archive as a guide, with a single reflection in each eye.
- **Hair and equipment.** The hairline follows the temples. The coach's band follows the cut and the cups move with ear position. The microphone boom runs from the earcup pivot into the housing. Upper arms curve in at the jersey edge with a lighter highlight under the sleeve.
- **Review 20.** Open `?view=review` for eight players and twelve staff across 20 clubs. Switch between **Full portrait** and **Face close-up** without changing the set. The opening IDs also work as editor links, such as `?look=R389961`. Marks are saved under `afls-portrait-review-v33`. **Save marks** exports the marked looks, tags and notes.

Rebuild the standalone file with `node scripts/portrait-studio.mjs` and run the portrait tests with `npm test -- src/ui/portraits`.

## v32: an anime nose and brow, lighter heavy builds, whole samples

The owner on v31: five Review 20 faces marked bad and eight meh, all women. Big players read as the Hulk at large heights and weights. The coach sample's moustache was tiny. Two faces (R376063, R985024) read generic and cartoony beside the anime look most faces have. The samples should all meet the standard.

- **Nose.** Measured against the originals, the underside's ink was a fat crescent that sagged at the tip: a cartoon nose. It is now a gull wing, heavier under each nostril and thin where it rises at the middle, on all three nose lengths. The shadow under the tip rises with it. A test holds the middle above the nostrils.
- **Brows.** A man's arched, level and straight brows read as a pencil line. They now grow upward from their lower edge, about a fifth heavier. His highest brows sit a little lower, nearer the eye.
- **Lids.** A man's lightest lid lines and shortest wings, the Open eye's above all, left the eye round and plain. They now have a floor on both, toward the originals' winged lid.
- **Heavy builds.** Past the middle of the build range, arms, pads and shoulders grow more slowly and the head grows a little, so a 360 lb player has a big frame and not a bodybuilder's (`uniformFit`). Builds up to about 280 lb are unchanged.
- **The v31 marks:**
  - W695017, "mouth?": full lips set firm read as a pout on a woman. Her focused mouth is drawn calm. Her brow keeps the focused angle.
  - R985024: a heavy man's mouth is slightly wider (up to 7% at the heaviest, 3% more on a round face). A man's lips are a little deeper.
  - W126226, "ET looking": a woman's deep forehead lines, the lines under her eyes and the lines from nose to mouth are fainter.
  - W696837, head size: the puff is a full round of coils on the crown, not a small cloud.
  - R376063: the textured top sits lower. On longer heads it stood as a tall block.
- **Shoulders** (after v32 first shipped). The owner: the shoulder pads and arms looked wrong, "like their shoulders/traps are paper thin". Measured against the originals, our sleeve cap was a flat plank about 28 units deep with a tight outer corner, and the arm hung under it. The originals' cap is about 34 units deep. The cap now domes over the shoulder, rounds down at the outside and has a hem about 4 units lower that wraps the top of the arm. The arm is a little wider at the top. The undershirt cuff and the creases at the armhole move down with the hem. The review set and its browser key are unchanged.
- **Samples.** A sample, a saved look or a review face now loads whole. A merge kept the previous face's moustache or uniform, which is how the coach got his trimmed one. The coach (S3) has the original's full grey moustache, and the trimmed moustache is redrawn larger. The scout (S4) has the almond eye. The GM (S6) wears a side part: the waves sat on his head as a flat block.
- **Review 20** starts with 20 new IDs:
  - Players: home and away captains (R903601, R171612), 332 lb (R272815), 311 lb at 6'6" (R433553), a trimmed moustache (R918583), a long nose under a thin brow (R230689), the open eye (R736154) and a round face at 289 lb (R330254).
  - Staff men: a coach (R430823) and an older medic (R674447).
  - Women: a puff (W386218), an older GM (W225216), glasses (W755667) and seven more across ages.

  The browser key is `afls-portrait-review-v32`.

## v32, second pass: real proportions, a gray cap, uniform variety

The owner before reviewing the v32 20: three player faces (R001125, R637558, R446019) had eyes too large or set too far apart, which reads anime, and R001125's head was an eggplant, "a Hey Arnold character" beside the realism the rest has. Very old hair (R968657 at 84) was too white. Then: "these all still do not read as real people." Jerseys still showed small gaps, and uniforms should vary a little, as the game's staff outfits do.

Every change below was measured on the owner's originals, normalized by eye span or face width.

- **Eyes closer.** A man's gap between the eyes was 1.78 eye widths against the originals' 1.46. His eyes now come in by `EYES_IN` (1.4 units), to about 1.48. Women's spacing already matched.
- **A compact, broader face.** The v30 change to longer heads (`HEAD_LENGTH` 1.07) went the wrong way. It compared frame size, not proportion. In the originals the nose sits 0.21 of the face's width below the eye line, the mouth 0.35 and the chin 0.63. Ours were 0.28, 0.44 and 0.75. `HEAD_LENGTH` is now 0.95. A man's face is 4% wider (`FACE_WIDE`), and the whole head is 4% larger (`HEAD_SIZE`), so it keeps its size on the shoulders. The neck and collar still meet the chin (`drop` in `Portrait.tsx`). Measured now: nose 0.225, mouth 0.373, chin 0.655.
- **The jaw narrows to the chin.** The originals' men narrow from the cheekbone down. Ours held their width to the mouth, which made a box or an eggplant. The jaw's angle sits higher (`JAW_RISE`) and the cheek comes in a little (`CHEEK_IN`).
- **The nose tip** no longer drops (v28's `NOSE_STRETCH`). On the compact face it already sits halfway from the eyes to the mouth.
- **Gray stops at mid gray.** Gray hair is a steel gray (`#8A8E96`) at its last stage and never lighter. Salt and pepper on dark hair is a darker steel. Eye whites are a warm off-white that takes a little of the skin.
- **Gaps.** A test filled the background with magenta on 32 portraits and looked for any pocket the fill reached inside a jersey, collar or face. It found none. The only pockets are slivers of background between the arm and the edge of the badge, one pixel where an ear meets the head, and natural ones (between locs and the neck, inside the coach's microphone boom).
- **Uniform variety.** Generated players wear what the game gives them on their arms for a position on a 53-man roster (`ownGear` in `playerGear.ts`, through `armsFor`): linemen rarely wear sleeves, receivers often do. Only what shows above the elbow is drawn, a sleeve or an undershirt's cuff. The editor's generated faces also get their own number and collar layer, keeping the set the editor shows. Staff pick a top from their job's wardrobe, like the game's staff (`staffGarment` in `staff.tsx`): a coach mostly in his jacket and now and then a polo, a scout mostly in a polo and now and then a jacket, a medic in scrubs or a polo. Each top keeps the collar it was fitted with. The samples keep the tops they were drawn in (`Look.garment`).
- **Review 20.** The IDs and the browser key (`afls-portrait-review-v32`) are unchanged, so marks already made still load. Faces and clothes have changed.

## v31: narrower wide heads and firmer eyes

The owner on five v30 editor rolls: two heads too wide (R433435, R447829), one far too large and boxy, "a skin sheet over a massive skull" (R719531), eyes too large and cartoonish (R934022), and eyes too tilted for the face (R194399). Overall, men's eyes still read a little soft.

- **Wide heads.** A wide skull, a heavy build and full cheeks stacked past the widest original's face. A man's head now gives back most of its width past 0.985 at the crown, and past 32 units down the sides (`settledWidth` in `face.tsx`, which Portrait applies to every man). Weight widens the skull less, since the cheeks and jaw already widen with it. A full cheek stops 1.4 units past the cheekbone, so it no longer bulges under a tapered face. The four wide rolls lose 2.5 to 5% of their width; narrow and medium heads are unchanged.
- **Large eyes.** A man's large eye no longer opens wide as well (R934022 was both).
- **Tilt.** A man's steepest tilt is gentler (2.15° from 2.7°), and under a low angled or peaked brow his eye stays nearly level. The heaviest liner no longer lands on a tilted eye (R194399 had all three).
- **Firmer eyes.** Beside the originals, men's eyes were too round and too light. A man's upper lid now sits a little lower over the iris, his lid line is a tenth heavier, and the crease and the iris's ring are darker. Women's eyes are unchanged.
- **Review 20** starts with 20 new IDs:
  - Players: home and away captains (R290691, R749697), a wide head at 333 lb (R872395), a tapered face with full cheeks (R376063), a steep tilt under an angled brow (R255909), almond eyes at 303 lb (R985024), the closer eyes (R027442) and a light build (R700332).
  - Staff men: a coach and an older medic.
  - Women: a GM in glasses (W114599), curtain bangs (W999058), older women and eight more staff.

  The browser key is `afls-portrait-review-v31`.

## v30: longer heads, tapered jaws, closer eyes and two new women's cuts

The owner on v29: eight editor rolls had boxy heads with flat, wide chins, the heads looked like they ran longer in the originals, and some faces could have slightly closer-set eyes for flavor. Eight Review 20 faces were marked bad, each with its own note.

- **Longer heads.** Measured against the originals, eye to chin was about a tenth too short and the crown sat low. Portrait now stretches the head 7% from the eye line (`HEAD_LENGTH` in `face.tsx`). The eyes, brows, glasses, lips and the brow scar keep their own shape inside it (`UNSTRETCH`), so only the skull, jaw and hair grow. The crown and chin now land within a unit or two of the originals'.
- **No box.** A man's widest jaws and chins give back part of their width past R465553's (`taperPast` in `jawProfile`). The lower cheek bulges less, and long and square jaws turn in a little earlier. Weight widens the jaw after that taper, so a 290 lb player keeps his full jaw.
- **Closer eyes.** A fourth spacing, Closer, about a unit tighter than Close. One close-set pair in three gets it, about one face in nine, and every other face keeps its spacing. It is last in `eyeSpacing`, so saved looks keep theirs, and the editor lists it first.
- **The v29 marks:**
  - R122567: the head read large on a light build. A player's head is a little smaller, more so on a light build (`uniformFit`).
  - W940402 and W705106: a full cheek over a narrow jaw dropped to a point. A woman's jaw corner now stays within 10.5 units of her cheekbone, as on every woman marked good, and her chin keeps some width.
  - R126098: the Relaxed eye is a little smaller and flatter below. Overall eye size still matches the originals, so no other eye changed.
  - W618207: the widest nose is narrower on a woman.
  - R092704: the brow scar is a player's mark. Two staff faces in three lose it (`keepsScar`).
  - W129121, "ET with a wig": past 50, two women in three with long straight hair or curtain bangs wear it shorter: a long bob, a bob, a pixie or a wavy bob.
- **Two new women's cuts.** Curtain bangs is shoulder length, with bangs parted in the middle that swoop down toward the brows. Short natural is close coils with a coiled hairline. They come from a roll of their own, one woman in six, so no other face changes its cut. Short natural is rare on light skin, like the puff.
- **Review 20** starts with 20 new IDs:
  - Players: home and away captains (R613848, R746076), the closer eyes (R507809), heavy and light builds, a square jaw at 325 lb (R292599), a round face and the Relaxed eyes.
  - Staff men: a coach and an older GM.
  - Women: curtain bangs (W466872), short natural (W922830), a GM in glasses (W142808), older women and the closer eyes.

  The browser key is `afls-portrait-review-v30`.

## v29: numbers cropped again, game uniforms, the v28 handoff finished

The owner on v28's numbers: still going for realism, they were made too large, and the circle should cut through them. This finishes the pass v28's chat started and couldn't commit.

- **Numbers.** Smaller and narrower (`NUMBER`, `NUMBER_WIDTH` in `kits.tsx`): two digits now fit between the arm seams in every font, and the circle crops their foot again. Between 60 and 85% of a digit shows at every height and weight, enough to tell a 9 from an 8. A tall player's number sits a little lower, with the camera.
- **Game uniforms.** The Uniform picker has Home, Away, Color rush, Blackout and Classic, drawn from the club's own sets in the game (`dressedIn` in `src/ui/uniform.ts`, which `uniformFor` now uses too). Classic is always slab digits. A club with no blackout set wears its color rush.
- **GM collar.** The head sits higher in the suit and the collar's points lower, so a short neck shows above the shirt. A woman's collar stands open a little wider.
- **Hair.** The pixie is close at the sides, with a wisp before the ear and a fringe swept off a side part. The fringe is soft, pointed bangs that stop above the brows and the glasses. On a woman, waves are a short wavy bob off a side part. The old close crop read as an older man. Same roll, so no other face changes.
- **Eyes to mouth.** A player's eyes sit 1.2 units higher and his nose tip 0.8 lower (`EYE_RAISE`, `NOSE_STRETCH` in `face.tsx`), closer to the originals' spacing. The shadow down the far side follows the eye socket up. Chins are unchanged from v28.
- **Review 20** starts with 20 new IDs: home and away captains (R816829, R122567), a Buffalo classic (R766814, #88), a Jacksonville color rush (R759388), a Chicago blackout (R608238), numbers 96 and 98, two staff men, and ten women in ten different cuts, the silver pixie (W045837) and the fringe (W618207) among them. The browser key is `afls-portrait-review-v29`.

## v28 — Shorter chins and the next 20

The two v27 exports covered the same 20 faces, with 10 marked good and 10 marked bad. The editor keeps the ten flagged looks under **Revisited** and the eight examples from the screenshots under **Favorites**. The files in `docs/portrait-review/v27/` hold the inputs for both groups and the ten marked good, including the original age and build. Open, for example, `?look=W332776` or `?look=R934435` to check them.

- The longest female chin on a non-round head ends at 108.37 instead of 114, with a shallower shadow below. The cheek flows into a rounded chin. Male chins changed less, and square and round jaws turn in slightly earlier. Short, medium and long are still distinct.
- The lower eyelid follows the eye opening. Deep-set eyes on women open a little more. The glasses bridge and temples follow the rims. The bob, lob and long hair have separate front and back shapes with a shared outer rim.
- Cheek highlights and shadows follow eye spacing, cheek fullness and the jaw. The jersey casts shadows from the actual collar and sleeve edges. Check both home and away captains in the new set, R773273 and R623283.
- **Review 20** starts with the same 20 new IDs for everyone, alternating 10 men and 10 women. They cover eight players, a coach, a male scout and ten women on staff. The set deliberately exercises the flagged combinations. **New 20** generates another set. The review uses the mixed hash in `portraitPick` so staff selection no longer excludes all captains from the player slots.
- The v28 browser key is `afls-portrait-review-v28`. **Save marks** exports the complete settings with each mark. Use the saved settings when comparing versions because the role and wardrobe draws changed. To make a standalone file that opens in review, run `node scripts/portrait-studio.mjs review.html --review`. The default build still opens in the editor.

## v27: face structure from the originals, v26 finished

The owner: the originals had better variety in facial structure. Faces were measured against the eleven originals, with each face's width read against its length from eye to chin.

- **Cheeks.** The originals ran 10 to 17% wider at the cheekbone, except the lean faces, which already matched. The cheekbone's width (`bone` in `jawProfile`) now follows the Cheeks setting:
  - Lean keeps the old width.
  - Natural is about a unit wider on each side.
  - Full is about two units wider, and carries its width down to the jaw's corner.
  - A round or square woman takes only part of the widening, so she doesn't read as a melon.
- **Head shapes.** A long head is a little narrower. A round one is wider and a little shorter. Neither changes chin length, which drew complaints from v15 on.
- **Shadows meet their shapes** (the pass v26 named):
  - The light on the cheekbone, the side shadows and the white rim move with the cheekbone's width.
  - The ears move out with it too.
  - The shadow under the lower lip hangs from the lip and is as wide as the mouth. At a fixed spot it floated under thin or raised lips.
- R802396 is set to Natural cheeks, as the original editor's screenshot shows.
- Faces are still about 10% smaller in the frame than in the originals. That is the v25 zoom-out for tall players, kept on purpose.
- Review 20 starts a fresh set, 10 men and 10 women. The women are unchanged apart from the cheeks; mark what reads wrong.

## v26 checkpoint for review

Built on f9f91318, including Claude's v23 through v25. Open Portrait checks for the five New England players from the v25 screenshots. The inputs are frozen in docs/portrait-review. R746353 uses the height and weight from its v25 roll because the screenshot ends above those values.

- Six eyelid contours now have separate upper and lower curves. The brow, catchlight and iris stay aligned through the sizing and spacing controls.
- Cheekbone lighting follows cheek fullness. The long and square jaws have different corners. The high bridge casts a shorter shadow.
- The captain's crest sits on the player's left shoulder, clear of the neckline and sleeve. Sleeve seams, number outlines and collar trim have been redrawn.
- Art review is open. The next pass focuses on shadows meeting the shapes that cast them. Review 20 keeps v25 feedback separate.

## v25: from the owner's v24 Review 40 marks

The v24 marks: 24 good, 16 bad, 12 passed. Bad for eyes 6, head shape 3, hair 2, beard 2 and other 2, plus one each for chin and expression.

- **Fade.** The sides of the cut leaned in under a wider top, so it sat on the skull like a cap. It now follows the skull's own curve, about one unit out.
- **Height.** The camera stands further back (`STATURE`): a 6'8" player had grown past the top of the ring. Now 6'10" is about full size, 6'2" a little smaller and 5'6" clearly smaller. The burst cut is a little flatter, because its curls stood a head taller than any other cut.
- **Head size.** A light build's narrow shoulders made his head look large, so his head shrinks a little with them. A man on the staff has a slightly smaller head over the collar. A short player is no longer made stockier: his arms read squished.
- **Eyes.** The extremes of size, openness and liner had stacked into tiny or saucer eyes, so those ranges are narrower. The open shape is a rounder almond, and it never takes the largest size: large blue open eyes read as anime.
- **Moustaches.**
  - A moustache on its own is half as common; the other half grow stubble.
  - It comes in three looks: full, trimmed (a short level band over the lip), and trimmed over stubble.
  - A player under 30 never wears the full one, which read as a seventies cop.
  - The studio sets the look under Facial hair.
- **Chin strap.** It takes a little off the chin, and a staff face no longer adds length on top of the longest chin. A long chin traced by a strap read sour.
- **Women.**
  - No brow scar unless it is set by hand.
  - Braids, locs and a puff are rare on light skin.
  - A round face at the broadest setting is narrower: it read as a melon.
  - The thinnest lips are a little fuller.
- Review 20 starts a fresh set: 10 men and 10 women on one page.

## v24: from the owner's notes on v23

The owner: "Eyes are looking much better here." These are the notes that followed.

- **Weight.** A heavy man's features looked squeezed into the middle of a square face, because only his jaw widened. His whole head now fills out a little (`faceWidth`), the cheeks fill before the jaw (`jawProfile`), and his pads rise less into the jaw (`uniformFit`).
- **Height.** The camera sits at the same height for everyone (`STATURE` in `Portrait.tsx`): a short man stands smaller and lower in the frame and a tall one fills it. His head does not grow on its own, which read as a cartoon.
- **Greying.** Each step is a clean colour of its own (`greys`): dark steel (lighter on blond or red hair), then silver, then white. Brown blended toward grey read washed out. Grey hair takes cool highlights, and its brows go grey from the silver step.
- **Staff necks.** Under scrubs, a polo or a jacket the neck is shorter and fuller, and height no longer stretches it.
- **Eye variety.** Each face also rolls how big its eyes are, how wide they open and how heavy the liner is, and all six shapes are equally likely. Darker skins now roll from five browns (two before), and light skins can roll a clear blue. A man's eyes can turn down a little further.
- Review 40 starts a fresh set (30 men, 10 women).

## v23: from the owner's v22 Review 40 marks

The v22 marks: 23 good, 17 bad, 5 passed. Bad for eyes 6 (four noted "too soft" or "curved"), hair 5, head shape 2, chin or jaw 2, and one each for the neck and the mouth. All 17 were men; the set had no women.

- **Eyes, redrawn from the originals.** The owner: still "too cartoony", "not anime enough", "less dynamic". Measured against the originals at full size, each eye now has the same build:
  - The opening arches higher on top than it dips below.
  - `eyes.ts` builds the lash line from each opening, so it is no longer a hand-drawn dome. It is heaviest over the outer third, thins over the iris and runs to a fine point at the bridge. It carries on past the outer corner in a wedge about two units long.
  - The lower lid is a line about half as heavy. It fades out before the inner corner, so the eye is never closed in a full outline.
  - Each of the six shapes keeps its own weights and tail (`ink`).
  - The iris is one flat colour in a fine dark rim, with a pupil about half its width, light pooling low on the far side and one clean catchlight. The navy ring, the glints and the grey band on the white are gone.
  - A woman's lash line is lighter, and her own flick replaces the tail.
  - A man's eyes tilt up at most 2°.
- **Men's brows.** They sit about 0.6 lower, the Arched, Angled and Peaked brows are flatter (`flatten`), and they stand further off the skin (`browColor`). Sandy and copper brows on light skin used to disappear.
- **Hair by skin.** On the two darkest tones, a side part, quiff, swept waves or a textured fringe read as a wig. `cutsFor` keeps those `straight` cuts off tones 4 and 5, which now roll the textured cuts. The textured crop's fringe is shorter and choppier, because the long pointed one hanging to the brows read emo. Saved looks keep their cut.
- **Heads.** A lean build narrowed only the jaw, which left a broad skull over a thin chin, a light bulb. `leanJaw` now halves the narrowing. A man's narrowest jaw setting is wider, a round man's jaw is fuller and lower, and a heavy man's jaw widens with his neck. The bald dome is lower and slimmer. The short chin and the round head no longer stack into a short jaw over a long neck.
- **Mouth.** The focused mouth is level. It was an arch with a pointed bow, which read as a pout.
- **Review 40.** The default set is **30 men, 10 women**. Women are on staff (scout, medic, GM), five to a page, and their ids start with W, so **New face** in a woman's slot gives another woman. The other three sets are unchanged.

## v22 handoff

Open **Review numbered portraits → Portrait checks** for [C1](portrait-review/C1.json), the freckled player, and [C2](portrait-review/C2.json), the bearded GM. Both are editable recreations. The close-ups showed no IDs or measurements. Open either directly with `?look=C1` or `?look=C2`.

- Compare the long head with all three chin lengths. In `face.tsx`, the jaw turns earlier on a long face and rounds into the underside. The shorter shadow keeps the chin from jutting out. Keep the cheek width on lean profiles.
- Check C2 with and without the beard. The GM shirt curves around the neck to a higher knot. `staffFit` sets the opening relative to the chin and shares the neck width with the shirt in `kits.tsx`. Check light and heavy builds for a gap where the collar meets the neck.
- **Same face / Builds** shows four height and weight pairs on players and GMs. The endpoints are 5′9″ at 180 lb and 6′6″ at 325 lb. The buttons change only the measurements. Compare neck width, shoulder span and upper arms while keeping the face and uniform fixed. The weight and height rows below still vary one measurement at a time.
- The separate comparison opens with v21 on the left and v22 on the right. Select **Neck** for the collar detail or **Builds** for the four combinations. Art review remains open.

## v21 handoff

**Review numbered portraits → Portrait checks** opens the three latest New England 87 cases. Each JSON holds the inputs reproduced with `roll(references[0], false, id)` in v20 (`d971708b`). The first player's height and weight came from that roll because the screenshot cuts them off. The face and uniform settings stay fixed when comparing builds.

| Saved input | What to compare |
| --- | --- |
| [R146987](portrait-review/R146987.json) | Tapered head, lean cheeks, long narrow chin. Look for width below the ears and a short flat base to the chin. |
| [R060495](portrait-review/R060495.json) | Wide oval head and wide eye spacing on a 323 lb build. Check the hair silhouette, neck and room below each sleeve. |
| [R367913](portrait-review/R367913.json) | Wide round head with a full beard. Check the deep-set lids and the gap between beard and collar. |

- `jawProfile` in `face.tsx` controls the cheekbone and two lower widths separately. Judge the jaw with the beard off too. The tapered haircut has its own highlight inside the hairline.
- `eyes.ts` holds six lid contours. The iris stays centered in the opening during spacing changes. Check both the Buffalo players and the two Buffalo scouts at full size and as thumbnails.
- `kits.tsx` draws one continuous shoulder line and a shorter undershirt cuff. The neck flares into the collar in the jersey's coordinate system. Check the stitched hem, the inside edge of each arm and the collar against Buffalo 17, Cleveland 81 and Indianapolis 53.
- The separate v21 comparison opens on the three cases with v20 on the left. **Originals** switches the left side to the supplied screenshots. Use **Face**, **Eyes** or **Pads** and the arrow keys to check the drawings. Art review remains open.

## v20 handoff

Open **Review numbered portraits → Portrait checks**. The first six buttons load the New England 87 examples from the proportion review. The inputs were reconstructed by rolling the six IDs against the first reference in v19 (`329ff106`) with height and weight unlocked. The settings and automatic expressions are preserved. To compare a drawing in v19, load the same file through **Details → Load look**. In v20 you can also open `?look=R861704` or substitute another saved ID.

| Saved input | Height and weight | What to compare |
| --- | --- | --- |
| [R861704](portrait-review/R861704.json) | 6′3″ · 204 lb | Round head, fuller lips and short smile |
| [R309074](portrait-review/R309074.json) | 5′11″ · 181 lb | Wide head, narrow chin, lip clearance below the moustache |
| [R090263](portrait-review/R090263.json) | 6′7″ · 195 lb | Tall, lean build, flat brows and pad span |
| [R201305](portrait-review/R201305.json) | 6′6″ · 213 lb | Short square jaw and the lifted corner of the wry mouth |
| [R767902](portrait-review/R767902.json) | 6′8″ · 323 lb | Heavy build, wide jaw, clearance over the collar |
| [R197467](portrait-review/R197467.json) | 6′3″ · 201 lb | Narrow chin, goatee and smile |

- Five of the six hit the same head width limit in v19. The shared male head now varies width by shape with a smaller weight adjustment. Cheeks and jaw corners carry more of the difference between round and square. The smile, wry mouth and brow adjustments follow the face across roles. The v19 iris and lid paths, trait selection and saved controls remain in place.
- `uniformFit` in `src/ui/portraits/kits.tsx` controls framing for pro and college players. The pad changes width less than the upper arm. Check the raised yoke above the cap, the turn of the stripes, and the shadow on the arm under the stitched hem. Compare bare arms with undershirts, compression sleeves and white away jerseys.
- The separate v20 comparison file pairs matching v19 and v20 inputs. Use **Your six** and the arrow keys, then **Face** or **Pads** to inspect a crop. **Builds** holds the face selections steady across four builds. **Buffalo** and **League** show additional players. **Save look** downloads the selected settings for the studio. Review marks remain separate by version.

## v19 handoff

The v18 feedback was about eye quality and how alike generated players looked. Use `43409340` as the previous build. The eleven original screenshots are still the art references. The five saved cases below still use their original settings, with middle values for the four new controls.

- **Eyes.** `src/ui/portraits/eyes.ts` defines six openings, lid edges and creases. The first three choices keep their existing indices. Hooded, Deep set and Relaxed have separate contours. Check the clear space around the iris, the highlight on the viewer's left in each eye and the lower lid at thumbnail and editor sizes. Buffalo 17, Cleveland 81 and S3 now use Narrow in their gallery presets. The saved cases have no per-ID drawing rules.
- **Faces.** Shape adds Head width and Brow height. Face adds Nose bridge and Lip fullness. These are independent of chin width, brow shape, nose width and lip width. Try changing one at a time. The jaw, cheeks, brow shapes, pad width and shoulder slope have a wider range. Height and weight both contribute to shoulder fit.
- **Generation.** The portrait generator mixes the hash before choosing trait indices. This reduces long runs of similar features on consecutive IDs. For a reproducible check, roll Buffalo 17 at age 29 with build unlocked for R639700 through R639723. Then give each player a fade, Ink hair, Medium skin, brown eyes, no beard or marks and a calm expression. Check the differences that remain. The v19 generator can assign different features to a bare ID. Load the saved JSON to preserve previous selections. Review 40 retains separate marks for each version.
- **Review files.** The separate v19 download includes an offline comparison. Originals shows each version's preset beside the reference. Saved looks compares both renderers with matching inputs. Players and Faces only switch between generated sets. Open a player, save the look, then use **Details → Load look** in the editor. The art review remains open.

## v18 handoff

Open **Review numbered portraits → Portrait checks** or append `?look=R889656` to the studio URL. These five editable looks reconstruct the reported examples using the v17 generator and the settings visible in the screenshots. For a direct comparison, load the same JSON through **Details → Load look** in v17 (`095f94cf`) and v18. Review 40 keeps marks separate for each version. The art is still open for review.

| Saved input | What to compare |
| --- | --- |
| [R889656](portrait-review/R889656.json) | Buffalo 17, age 29, 6′8″ and 269 lb. Switch from player to medic, GM, coach and scout. Look at the exposed neck, collar, eye spacing, short coils and chin strap. |
| [R873131](portrait-review/R873131.json) | Cornrows with curved scalp partings, close eye spacing and light stubble. |
| [R124461](portrait-review/R124461.json) | Full beard on a short chin. Check the space below the lip and the contour under the jaw. |
| [R202660](portrait-review/R202660.json) | Chin strap on a fuller cheek. Check the sideburn taper at the ear and the edge under the chin. |
| [R110942](portrait-review/R110942.json) | Long braids on a longer chin. Look for overlapping plaits at the part and separate lengths behind both ears. |

The four New England examples start from number 87. Keep these inputs fixed when changing the generator. Every case uses the shared drawing code.

- Staff collars follow the jaw and beard. The neck tapers behind the jaw and meets each garment at its opening. Check short and long chins at different heights and weights.
- Eye spacing now has a lower bound based on eye width for both profiles. Chin straps trace the jaw. Full and short beards leave more room around the lips, and the stubble is lighter.
- Cornrows and long braids have separate crowns. Keep Cleveland 81 as the reference for long locs. **New face** keeps 42% of initial braid, cornrow, twist and loc selections and draws the remainder from other styles. Saved cuts keep their colours and styles. Changing skin tone in the editor preserves the chosen cut.

## v17 portrait review

This pass builds on Claude’s v16 commit `419b4af7`. Use the numbered gallery to compare the shared renderer with the original screenshots. **Show original** displays the saved crop. **Show v17**, changing an option, or Undo returns to the editable drawing. Saving an SVG requires the editable drawing. The owner has not approved the art yet.

- Compare Buffalo 17 for the fade, beard planes and bare arms, Buffalo 25 for the cropped goatee, Miami 6 for the side part and Indianapolis 53 for the curls and stubble. The face controls apply to every identity. The preset heights and weights are visual estimates where the screenshot omitted the measurements.
- Check both Buffalo scouts for the new Mahogany swatch, the eyelid overlap, and how the shorter and longer jaw meet the neck. The shared eye clips include the pupil and catchlight. A new roll can now give a woman a round head or a player a square head.
- Check Cleveland 81 at different ages, heights and weights and as staff. The long locs retain the v15 traced crown. Their tails continue under the lower staff collars. Short twists and short locs use individual drawn outlines and light shapes. Cornrows and long braids have curved partings and tapered roots.
- The number flag, arm shading and shoulder slope changed together with the jersey fit. Height makes a modest change to framing and neck exposure. Weight makes a stronger change to pad width, arm size and posture.
- Review 40 uses the displayed version as part of its storage key. Older marks stay in their original version. Export marks before changing devices. For another review, check generated faces alongside the gallery at both thumbnail size and full size. Keep expression and draft wardrobe changes separate from the base art review.

### Earlier work

### The originals are the target (v14)

The owner's original renders are now in the repo: [originals](portrait-review/originals/) holds each one cropped to the circle, and [originals/screens](portrait-review/originals/screens/) the full screenshots (controls and the same-person role row). The editor's header shows its version (`VERSION` in `scripts/portrait-studio.tsx`; bump it with every build handed over). For a look with an original, **Show original** beside Copy look swaps the big preview for the original at the same size and position, so a version is judged against the target directly. The owner, at v14: the originals still look better, and the reconstruction is getting closer.

Gaps seen at v14, original against current, biggest first: eyes (the originals' are larger almonds with a bold upper lid, visible whites and a full iris; v14's read small and squinted), locs (rope strands with a parting falling past the ears, not a cap with a straight fringe), and the jersey number and pads (bigger, cropped lower, pads reaching the ring).

Correction: the club colours match. The "muted" originals were a colour-profile artefact (the screenshots carry a Display P3 profile); converted to sRGB they match the game's colours. The originals in the repo are saved in sRGB.

### v15: measured against the originals

Every change below was measured on the originals (eye line, chin, outline half-widths by height) and checked by overlaying each version on them. Hair tops, eyes and chins now sit within about a unit of the originals.

- **Framing.** A player's eyes sit near 67 of 200 and the chin near 115, as in the originals. The head is one size for every build: weight widens the face a little (`0.014` a step of fullness) and the body more, so a heavy player is not a giant head on a small body nor a Hulk.
- **Head and jaw.** Fitted to the originals' outlines: widest at the cheekbones (y 85), a smooth taper and a rounded chin about half the jaw's width. The tall parted and wavy cuts are pressed toward the hairline (`HAIR_FLAT`). A staff jaw is three units longer than a player's (it was five; S3 now measures 127.5 against its original's 128).
- **Eyes.** A larger almond (about 13.5 by 5) with a heavy upper lid and a flick, a full lower line, a big iris with a limbal ring, and a seeded tilt (`eyeTilts`, Eye tilt in the editor) so faces differ.
- **Beards.** Every beard reaches the jaw however long the chin; the goatee stays on the chin. Before, a fixed goatee floated above a long jaw and read as a second chin.
- **Locs.** Traced from the original Cleveland 81 (R068061) into layers (`locsTrace.ts`): silhouette, lit facets, dark seams and sheen, each from the hair colour, so they recolour and grey. Strands that lie over the head are drawn in front of it, the tails behind, with hair behind the head so no inner edge shows, and rounded tips.
- **Greying.** None before 50, then by chance: salt and pepper first, grey and white later, and about one in seven never greys (`greyStage`). The editor's Greying control overrides it.
- **Arms and neck.** Faceted shading on the arms as in the originals; the neck widens less with weight.

### v16: from the owner's first Review 40 marks

The first set of marks (21 bad, 21 good, 5 passed) and the screenshots that followed drove this build.

- **Chins.** From the eyes to the chin the originals run 44 to 50 units on a player. A short chin, a beard lift and a round head had stacked to about 39, a face with no chin; the steps are now `CHIN_STEP` −2, 0, +1.5, a full beard is trimmed 1.5 shorter (its bulk hangs below the jaw) and a round head 1.
- **Beards.** Each beard is the face below its own edge, clipped to the jaw, so it follows whatever chin it is on, and meets the hair at the sideburn. Full and short beards run in under the moustache with no skin between; stubble covers the upper lip. A chin strap is the jaw's own outline drawn thick. Edges are bristles, not a cut line; a full beard has bulk and its own outline, with the jaw line hidden under it. A beard darkens only as far as it needs to stand off the skin (blond and copper read as a pale patch), toward a warm black for brown hair. Chin beard became **Short beard**.
- **Men read as men.** A round man keeps a jaw (it made a soft oval), a man's eye turns up at most 3.5° and his lid stops short of a flick (a steep tilt with a wing read as eyeliner), and his lips are less red.
- **Fades.** Short cuts fade: below a height set per cut (`FADES`) the cut's own sides become stubble that thins toward the ears, following each cut's hairline. New cuts: **Coil top fade**, **Short locs fade**, **Burst fade** and **Textured crop**. Short twists are now twisted locks falling like a mop.
- **Cornrows and braids.** Plaited rows run from the hairline back over the skull, narrowing as they turn away, with the scalp in the partings; long braids use the same rows on top.
- **Who has which cut.** Bald and receding heads are for older men (past 40 a man is more and more likely to be thinning, about half by 60); a young player is almost never thinning and only now and then shaves his head. The high top is rolled rarely.
- **Captain patch.** A small crest sewn onto the chest in the jersey's colours, turned and shaded with it, an embroidered C and a star for each year; a veteran captain's C is gold.
- **Also.** No automatic open grin (it is the editor's), brows that show on every skin tone, a warmer espresso, softer stubble and freckles, a brow scar and a mole, and glasses for staff only in four frame styles and four colours.
- **Review sheets.** Faces rendered with one `renderToStaticMarkup` call each share React's `useId`, so every face's clips point at the first face's; render a sheet as one tree.

### Review 40

The editor's header has **Review 40**: forty rolled faces (Players, Staff or Mixed), twenty a page. Mark each **Good** or **Bad** (with what is off: colours, head shape, eyes, hair, chin, beard, body, expression, or a note), or swap it for a **New face** (an unmarked face is logged as a pass). Marks stay in the browser; **Save marks** downloads them as JSON with every look in full, so a set can be loaded back by id and the rolls tuned toward the Good ones. A face opens in the editor when tapped. Open it directly with `portrait-studio.html?view=review`. Each build starts a fresh set under its own storage key, so an older build's marks are kept.

### Reproduce the review

Open `portrait-studio.html`. Under **Details → Load look**, choose the files in [portrait-review](portrait-review/). The four earlier examples below use the visible IDs and the New England 87 starting settings. Loading a file applies the current renderer to its saved parameters. To reproduce the old generated colours, use the old generator at `ddbfcfe5`. The eleven original targets are in the originals folder. The five v18 cases are listed above.

| Case | What to inspect |
| --- | --- |
| [R259002](portrait-review/R259002.json) | Long braids. The front looks like a straight row of ribbed cylinders. Follow the scalp with distinct roots, curved partings, staggered locks and tapered ends. |
| [R725537](portrait-review/R725537.json) | Chin strap on a tapered, long-chin face. The dark patch under the mouth reads as an extended goatee. Keep the strap thin and trace the actual jaw. |
| [R714804](portrait-review/R714804.json) | Shaved head with wide eyes and beard. Check eye margins, cheek width, neck exposure and head size relative to pads. |
| [R951018](portrait-review/R951018.json) | Additional generated case for the short twists problem. Avoid identical dangling rolls and repeating tire-tread patterns. This ID was selected for testing, not supplied by the user. |
| R709314, R894404, R852162, R609748 | Use the numbered gallery for women. Check the gaze both large and small. Lashes must not make the pupils appear to converge or the eyes bulge. |

### Earlier review notes

- The **original** Cleveland 81 (R068061) had better strand separation behind the ears. Preserve that and improve the centre part. The **original** Indianapolis 53 (R846544) had clustered high curls, a light nasal strip and fine stubble. Current gallery reconstructions are comparison cases, not source images.
- Check gaze on both profiles. Keep the upper lid overlapping the iris, restrained whites, natural pupil alignment and enough temple space. Compare all three eye shapes at each spacing.
- Check narrow and wide chins with each beard, including long chins. Inspect the under-jaw shadow separately from facial hair. Avoid a dark floating band, blunt neck cuts or a chin that touches the collar.
- Generate a large varied batch in addition to the numbered cases. Review short and light players, tall and heavy players and opposite extremes. Keep the head proportionate to the body, shoulders distinct and arms hanging naturally. Check thumbnail and full sizes before claiming a visual fix.

## Direction from review

- Keep the strong cartoon illustration. Use a dark navy circular edge, a broad diagonal stripe in the club's second color, a warm keyline around the outside of the person, tapered inks, angular cheek shadows, hair highlights, and small halftone fades. Avoid outlines separating the hair from the forehead. Match the cream studio, tabbed controls and role comparison.
- The same person stays recognizable through role, club, age and clothing changes. Restore variety in cuts, facial hair, cheeks, chin length and width, eye spacing, brows and details. Add age lines in stages at 35 and 55.
- Eye black and nose tape belong to padded football uniforms only. Never roll either for staff. Do not let switching roles carry player equipment over. Staff examples include a headset and microphone, polo and credential, scrubs and stethoscope, suit and lapel pin.
- Expression should reflect a player's or coach's known personality without giving everyone the same mouth. Open-mouth grins should be unusual. Avoid revealing hidden data.
- Build varies subtly. Emphasize shoulder width, neck muscle, traps and arm definition with a small change in cheeks. At 350 lb the player should still read as an athlete. Try slightly larger icons in lists when integrating.
- Prospects wear school colors and generic numerals in season, compression gear with a small number in the offseason, and a suit and tie on draft day. Switch to a club jersey after the draft.
- Keep development separate from the running game. No full game build or PR requested at this stage.

## Player update pass

- Arms should hang beside the torso. The sleeve shadow belongs close to the stitched hem. Give the armpit room, carry the arm down from the pad, and taper the chest toward the cropped number. Keep the base layer absent when None is selected.
- Weight changes arm thickness, pad slope and width, neck, and cheek fullness. Height affects head size and neck exposure against the collar. The proportions are an interpretation of the review images. Compare Buffalo R554561 with bare arms, Cleveland R068061 with one compression sleeve and New England R465553 with an undershirt. Check the same player at 175 through 350 lb, then 5′6″ through 6′9″. Use the Details sliders for intermediate sizes. The build lock applies to new faces.
- Keep iris and highlight inside the eye opening, with light falling from the same side on both eyes. Locs use staggered strands with broken highlights, distinct from interwoven braids. Do not use dash patterns to draw hair. Preserve the number crop and age checks when changing scale.
- The generated grid rolls fresh identities in the current uniform. A named reference is an editable example, not a special rendering path. Preserve the shared renderer. Pick any comparison to edit it, then Undo to return.

## Visible reference IDs

| Look | Details from screenshots |
| --- | --- |
| R465553 | New England 87, age 29, cropped curls, heavy brows, close eyes, long face, short chin, white undershirt |
| S3 | San Francisco coach, 62, receding gray hair, mustache, long lean face, level brows, headset |
| R709314 | Miami medic, 28, side-swept brown bob, oval, full cheeks, long chin, arched brows |
| R894404 | Denver scout, 41, brown bun, tapered face, full cheeks, level brows |
| R852162 / R609748 | Buffalo scouts, 34 and 41, natural curls, round and oval faces, wide eyes, arched brows |
| R802396 | Miami 6, 25, side part, long lean face, arched brows, club compression on right |
| R068061 | Cleveland 81, 26, long locs, goatee, wide chin, white right sleeve |
| R846544 | Indianapolis 53, 31, high curls, stubble, nasal strip, bare arms |
| R015816 | Buffalo 25, 29, short waves, freckles, goatee, white compression sleeves |
| R554561 | Buffalo 17, 29, close fade, full beard, bare arms |
| #1265 | Indianapolis 53, long braids and black sleeves |
| #925 | Green and white 83, high flat top, white collar, dark undershirt |

IDs identify the supplied examples. They are not a recovery of the old random generator. Originals and control screenshots are stored together under docs/portrait-review/originals.


## Handoff for another developer

The backup branch is `backup/portrait-studio` on `carlosa512/AFLS`. Fetch and check out that branch before starting work. Keep changes confined to this branch. Do not merge or open a PR until asked.

Open `portrait-studio.html` directly in a browser. To regenerate just this page from the repository root, run `npm ci` if dependencies are absent, then `node scripts/portrait-studio.mjs`. No game build needed. Run `npx vitest run src/ui/portraits` and `npm run typecheck`. Commit source and the rebuilt standalone HTML together. Push the branch and compare the local commit with `git ls-remote origin refs/heads/backup/portrait-studio`. Give the user a separate downloadable copy, too.

- `scripts/portrait-studio.tsx` holds the controls. `scripts/portrait-looks.ts` holds the named looks. Use the numbered portraits or open the editor with `?look=R554561`. Details offers JSON save/load. Save SVG exports a drawing.
- `src/ui/portraits` contains the renderer, wardrobe, generator and tests. These changes are isolated. The running AFLS avatar components have not been replaced. Personality and draft helpers are experiments. Prioritize the base illustration and generated variety first.
- Generated players use the shorter straight and wavy cuts for the Fair, Light, and Tan swatches. Textured cuts, long braids and locs are in the other player pools. Preserve the female scout references with natural curls. Give women softer features. No player eye paint on staff.
- Art review remains open. The initial reconstruction was rejected. Do not treat early screenshots of this reconstruction as the target. Compare the original screenshots in the chat at full resolution, especially the eyes, mouth, hair, arms under the pads, jersey fold shadows and oversized half-cropped numbers. The eleven image targets are saved under docs/portrait-review/originals.

