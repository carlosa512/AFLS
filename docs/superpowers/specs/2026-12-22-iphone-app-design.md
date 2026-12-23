# AFLS on an iPhone: a Home Screen app that feels like one

Agreed with the owner 2026-12-22, from mockups (three zoom levels; title, loading and matchup screens, upright and
sideways). Built for playing and testing on the owner's own iPhone; an App Store build may come later and reuses all of it.

## Goals

1. **Home Screen app.** Added from Safari it has its own icon, opens full screen, turns freely and opens with no signal.
2. **Sideways header.** One slim row on a phone held sideways (it took 105 of 390 pixels).
3. **Draft board.** Upright, a row is the name over "OL · Need · Tennessee", his grade, an eye button and Scout; the other
   columns show between them on a swipe (both ends were pinned and hid every column). The lineup starts folded on a phone
   either way up and the board sits higher. Every other table is checked for the same fault.
4. **Zoom.** 80%, 90%, 100%, 110% beside Theme. The whole page scales, not the letters alone. Upright and sideways are
   remembered apart; a phone starts at 100% upright and 90% sideways.
5. **Title screen** when the app opens: your stadium at night, Continue (team, week, record), New career, Load backup,
   Theme, Zoom, What's new. With no career, New career is the main button.
6. **Loading screen** over real waits (a week took about 3 seconds with a frozen page): your team's color, a spinning
   football, what is happening. A bar only when several weeks are simmed.
7. **Matchup screen** before your game: both teams' colors slide in with their records; about 1.5 seconds; a tap skips it.

## Rules

- No fake waiting: a loading screen leaves when the work is done. Tabs change at once, with no transition.
- With Reduce Motion on, nothing slides or spins.
- The title screen, loading screen and matchup screen are on every device. Zoom shows only where it works (touch).
- A career is never deleted by looking: from the title, the old one is kept until the new one starts.
- Same seed, same league: simming in steps gives exactly the league one long sim gives.
- No new dependency. No change to a number in the sim. The save's shape does not change.

## Not in this change

An App Store build, push notifications, a new layout for the game viewer, a change to the desktop layout.

## Approaches

- **App:** *Home Screen web app* (picked: free, no Mac, works today) or a native shell through TestFlight ($99 a year and
  a Mac build; the layout work carries over).
- **Zoom:** *the viewport's starting scale* (picked: the page lays out as if the phone were wider, so every breakpoint and
  measurement stays true, and it is what the mockup showed), CSS `zoom` (breakpoints and measured positions disagree with
  what is drawn), or a smaller root font (boxes and buttons in pixels stay big).
- **Offline:** *a small service worker listing the build's own files* (picked) or `vite-plugin-pwa` (a dependency for forty
  lines). The page is fetched fresh when there is signal, so a new version shows on the next open.
- **Loading:** *run the sim on the page, in steps, under a screen whose motion the browser runs by itself* (picked) or a
  worker (every sim call would have to cross a thread with a 10 MB league).

## My calls

- The title shows once a visit: a refresh and a link to a screen stay where they were.
- "Download backup" opens the iPhone's share menu inside the installed app, where a plain download has nowhere to go.
- The installed app keeps its own save, apart from Safari's: a career moves over once through a backup.
- The browser is asked to keep the save when space runs low (`navigator.storage.persist`).
- The final check is on the owner's phone: this container has no iPhone and no Safari.
