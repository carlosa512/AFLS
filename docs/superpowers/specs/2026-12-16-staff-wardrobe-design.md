# Staff wardrobe in the portraits

Short design, approved by the owner on 2026-12-16 ("Staff only").

## Why

Every GM in the portrait studio wears the same navy suit. Women wear a slightly smaller copy of the men's suit, so it looks
huge on them (Review 20 v35.3: W847327, W580430). The other staff have three tops between them. A league of 32 GMs and
hundreds of staff should not look like one outfit copied, and women should look dressed for themselves.

## Goals

- GMs dress in more than one way, and women get clothes cut for them.
- Accessories on some people, not everyone.
- The rest of the staff wear what the game already dresses them in (`src/ui/staffLook.ts`).
- Each person wears the same outfit every time (seeded by id), and the studio can switch it.

## Not in scope

- Players' gear (the owner: staff only).
- Changing what the game's screens draw today: the Sunday Ink portrait is not on a game screen yet.

## Anti-goals

- A man's suit shrunk to fit a woman.
- One accessory on everyone, or so many that every portrait is busy.

## Approaches

1. **Three rounds, each with its own Review 20 (picked).** GMs first, then the other staff, then hats. Each round is
   small enough to review, and the owner's bad marks (the women's suit) are fixed first.
2. All at once. One long build and one review. Slower to see, and a problem in the first part surfaces late.
3. Copy the game's wardrobe exactly, GMs included. The game gives GMs a blazer, quarter-zip, polo or jacket and no dress,
   which leaves out the owner's ask.

## The rounds

1. **GMs.**
   - Men: suits in four colors (navy, charcoal, grey, black); ties in team colors or plain; some with an open collar and
     no tie; some in a quarter-zip.
   - Women: a suit cut for her (narrower, softer shoulders, the jacket closed at the waist, a blouse under it); a dress with
     a blazer over it; a dress on its own; a quarter-zip.
   - Accessories on some people only: a necklace (chain, pendant or pearls), a lapel pin, a pocket square.
2. **The other staff**, matching the game's wardrobe: hoodie, tee and whistle (strength coach), lab coat, blazer, with the
   stethoscope and lanyard where they fit.
3. **Hats**: caps, visors and beanies. Last, because every haircut has to sit under them.

## Left to the builder

The shapes, the share of each outfit and accessory, the studio menu's names and which Review 20 faces show each piece.
