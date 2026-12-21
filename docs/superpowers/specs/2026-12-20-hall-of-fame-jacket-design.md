# The gold jacket

Short design, 2026-12-20. Settled with the owner in conversation. The Hall of Fame spec
(`2026-12-19-retirement-and-hall-of-fame-design.md`, on its own branch) left the jacket out as "a later piece for the
portrait studio". This is that piece.

## Why

A Hall of Famer should look honored at a glance, without the gold banner the owner turned down for his card. Today a
retired player has no team and wears a plain grey jersey, which says nothing about who he was.

## Decisions made with the owner

- **Where he wears it: everywhere, once he is enshrined.** Every picture of him wears it: his card, lists, mail, the
  edition. It replaces the grey jersey.
- **Based on the suits the game already draws.** A prospect wears a suit on draft day, so the jacket is that suit recut
  in gold.
- **Draw it now and switch it on when the Hall lands** (approach 1 below). The Hall is being built in another session.

## What gets built now

- **The jacket**: a mustard-gold jacket (`#C4983A`), a white shirt and a tie striped in his team's two colors (the
  draft-day suit's club tie). The circle behind him is the Hall's gold (`HALL.field`, the earlier members' silhouette's
  circle), not his team's colors (the owner, after the Hall shipped).
- **Its shading** (the owner picked option E from a mockup): the navy suits' near-black shadows turned muddy on gold
  and "read like weird coloring". The gold jacket's folds and shadows mix toward a warm brown (`#7B5414`) and its
  lapels and highlights toward a pale gold (`#F6DE93`), lighter than the navy suits' (lapel 0.08, shoulder fold 0.22,
  under the lapel 0.15, collar highlight 0.25, lapel line 0.35, a woman's seam 0.2). The navy suits don't change.
- **Plain**: no crest and no breast pocket. The owner dropped the crest's football in the mockup, then the crest and
  the pocket after the first build. The gold and his team's tie say enough.
- **His own build**: the jacket follows his build the way the suits already do. A lineman's is broader.
- **Coaches and general managers** wear the same jacket over their own faces: a man in the suit's cut, a woman in the
  blazer's cut over a white blouse (the cream one blended into the gold and read like a robe). They wear no headset,
  whistle, lanyard or jewelry with it.
- **The Portrait Studio** gets "Hall of Fame" after "Draft day" and "Player" in its stage row and role menu, so the
  same person can be compared at college, the combine, draft day, in uniform and in the Hall.
- **The saved-drawings check** (`scripts/portrait-looks.test.ts`) gets a few Hall portraits, so a later change to the
  drawing is caught.

Nothing in the game shows it yet. The portrait can draw the Hall look, but nothing in the game asks for it until the
Hall knows who is enshrined.

## Later, with the Hall (a line for the Hall plan)

- From the ceremony on (the Hall plan puts it at cut-down day), an enshrined player's picture is the Hall look, in the
  colors of the team he played the most seasons for (a tie goes to the later team). A coach or general manager wears
  the colors of the team he led the most seasons. Elected but not yet enshrined, he keeps the grey jersey.
- The founding members keep their jersey tiles: they have no face to dress.

Built with the Hall (0.5.14): `jacket` in `ui/portraits/inGame.ts` dresses a member from the day he is voted in (the
owner, in place of the ceremony on cut-down day, which SNN still tells), his
tie in `hallTeam`'s colors and the circle behind him gold, a retired coach who went in as a player too. The earlier members (no longer "founding") and
the record book's real holders took the owner's silhouette (`HistoryAvatar`) in place of the jersey tiles: gold for a
member, else his team's colors.

## Non-goals

- No change to play, to the save or to any screen's layout.
- No banner, glow or gold ring added to the portrait.
- Nothing from the real Hall or the NFL: no crest, logo or wording.

## Anti-goals (it fails even if it works)

- A jacket that reads yellow, cartoonish or like a costume rather than tailored gold cloth.
- A Hall of Famer you can't tell apart from another one at row size. The team colors in the tie carry that.

## Approaches considered

1. **Draw it now and switch it on when the Hall arrives** (chosen). The look is settled in a small change the owner
   can review on its own. The cost is that nobody wears it in a real game until the Hall ships.
2. **Make it a step of the Hall build.** It would show in a real game from day one, but the Hall's pull request is
   already large, and the look would wait behind everything else.
3. **Build it after the Hall merges.** This is the cleanest, but nothing happens until then.

## The mockup round (2026-12-20)

A throwaway mockup came first. The owner marked the jacket's shoulders as too dark, the woman's jacket as off and the
crest's football as one thing too many, and picked option E of two warm-shadow versions. The same round softened the
arms shaped by build on the Shuffle branch (`ARM_TONE`, "Middle 2"). A double chin the owner circled was the mockup's
own bug: every portrait on its page shared one set of SVG ids and borrowed the first face's paint. The game gives each
face its own.

After the first build (2026-12-21) the owner dropped the shield crest and the breast pocket from the gold jacket
entirely. Every other jacket keeps its pocket.

## How the owner judges it

Screenshots from the Portrait Studio: the same person across the five stages, and a row of builds and skin tones in
the jacket, with a coach and a woman general manager. The owner marks what is off, and the drawing is fixed in rounds,
as with the earlier portrait reviews.

## Left to the builder

- How the code names the look (a fifth player outfit, and a Hall garment for staff, is the expected shape).
- Which few portraits join the saved-drawings list.
- The version: no bump (my call). A player sees nothing new until the Hall switches the jacket on, so the Hall's
  changelog entry names it then.
