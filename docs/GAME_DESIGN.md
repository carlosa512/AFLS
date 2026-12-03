# AFLS — game design & roadmap

## Vision

A deep, modern American football management sim: the management game Madden's franchise mode
never became. Like Football Manager, it is "a world, not a game": the league runs on its own and
stories emerge from interlocking systems rather than scripts.

**Pillars**

1. **Simulation you can trust.** Every snap is resolved from individual matchups. League-wide
   stats land inside real NFL ranges (`npm run sim`).
2. **Front-office depth.** The salary cap, the draft and player development are the game.
3. **Readable, calm UI.** One obvious next action, numbers that explain themselves, works on a
   phone.
4. **Open data.** Real NFL markets and divisions with original nicknames and fictional players;
   everything is JSON so the community can mod in real rosters. A new league starts with the real
   league's pecking order: each franchise's 2015–2024 regular-season win share (nflverse results)
   tilts its opening roster, so Kansas City opens strong and Cleveland weak. Its team ratings follow
   those records at about 0.7, so a surprise is still possible. A mod that leaves the records out
   starts at random.

## How the match engine works

Each play is a discrete event, resolved through named **contests**: pass protection vs. edge and
interior rush, run blocking vs. holding the point and run fits, short and deep routes vs. short and
deep coverage, breaking tackles vs. open-field tackling, and so on. Each contest is a weighted blend
of ratings defined in one registry (`src/engine/attributes.ts`), so every rating that counts toward
a player's overall has a real job on the field. `npm run audit` proves it: it raises one attribute at
a time, replays the same games and writes the measured effects to `docs/ATTRIBUTES.md`.

- **Pass:** offensive line pass-block vs. pass rush → pressure, sack, scramble or throwaway.
  Target chosen by depth and receiver quality; receiver route/speed vs. the covering defender's
  coverage/speed gives *separation*. QB accuracy for that depth + separation + hands + pressure
  → completion / interception. Yards after catch: receiver elusiveness vs. tackler.
- **Run:** run-block vs. run-stop (adjusted for the defensive call) plus rusher skill sets the
  line battle; break-away chances at the second and third levels.
- **Special teams, penalties, clock:** kickoffs (2025 touchback rules), punts with pinning,
  field goals by distance and kicker, false starts/holding/DPI, two-minute warning, timeouts,
  kneel-downs, 2025 overtime rules.
- **Coaching AI:** run/pass by down, distance, score and time; fourth-down aggressiveness;
  tempo; two-point chart. Each team's play-caller shades run/pass and its head coach fourth downs
  (their style, see "How coaching works").
- **End-of-game scripts:** victory formation (kneel math knows the two-minute warning and whether
  the defense will really use its timeouts), a clock-killing fourth-down snap, two-minute drill
  (no runs in the last 40 seconds when trailing, scrambles to the sideline), spikes when out of
  timeouts, kick-now field goals, "play for the winning kick" (bleed the clock, last timeout, kick
  at the gun), onside kicks only when kicking deep can't work. `npm run endings` audits them.

Calibration (10 seasons): all 23 stats inside NFL ranges: points 21.6, plays 64, YPA 7.1,
completion 64.2%, YPC 4.1, sacks 2.4, INT 0.75, 3rd-down 40%, FG 86.3% on 1.9 attempts, home win
55%. Better-rated team wins ~68%.

## How scouting works: what you know vs. what is true

The engine always plays the true ratings. Every screen shows **what your front office believes**:

- **Your own players** are known exactly (their potential is still your coaches' best guess).
- **Everyone else** is a range that narrows with film: rookies are fuzzy, six-year veterans are
  well known. Athleticism shows on film more easily than technique; the mental game hides longest.
- **Draft prospects** are mostly guesswork. Each league year you get 30 **scouting visits**; each one
  removes about a third of the remaining uncertainty on one player. Your grade sits next to the
  league **consensus**, so a gap is either a sleeper or a bust you avoid.
- **The class has a season.** The next draft class is made when the league kicks off and plays its final college
  season while yours plays the NFL's (`college.ts`): schools, a player's line game by game, the playoff, the honors.
  A prospect's consensus rises and falls on what he does and on hype, and your scouts say whether a move is real or
  hype. You keep a **watch list** of prospects and pros (`watch.ts`) and your director writes about the class at the
  moments that matter. Draft day is today's class: draft-day ratings and growth room are unchanged.
- **Who reads him matters.** Every team has a scouting department: a Director of scouting, college
  scouts (prospects) and pro scouts (everyone in the league), each rated 1–20 on **Evaluation**
  (today) and **Projection** (ceiling), scouts with a position-group focus. A specialist reads his
  group best (+3), an off-focus scout poorly (−3), and the Director covers any group nobody
  specialises in (−1). That read scales both how wrong and how wide a range is (six points of read
  halve both), so ranges stay honest. Part of the error belongs to the reader, so a new scout brings
  his own opinions.
- Errors are seeded per team and player: a report never changes on refresh, and as knowledge grows
  the same error shrinks toward the truth. Nothing per team is stored except your scouting.

**Staff are a budget decision.** They're paid from a staff budget (about 3% of the cap), separate
from the salary cap, on 1–3 year deals. Hiring and dismissing happen in the re-sign window and free
agency; dismissing someone under contract costs half a year's salary. Expiring staff re-sign
automatically unless you let them go. Staff rise into their 30s and decline from their mid-50s;
part of the unhired market leaves football each year, and nobody sits unhired past three league years, so
the league's average department stays put and a save never fills up with old candidates.

**AI teams act on their own reads.** Draft boards blend the consensus with each team's scouts,
trusting them as far as they're precise (so no team drafts worse than the consensus, but each
disagrees with it in its own places); teams look hardest at prospects near their own early picks.
Free agency, re-signings, cuts and trades use each team's read of other teams' players. In trades
that misread is half-trusted and capped (±0.35 overall), so shopping a player to 31 teams finds the
one that likes him most, but not a fantasy price.

On top of that: **0–4 stars** in half steps (vs. every player at the position, or vs. your starters)
with a shaded ceiling band, a plain-language **scout's report**, **combine** measurables generated
from true physicals plus noise (evidence, not truth), a **development chart** from yearly ratings
snapshots, tap-to-explain rating tooltips, and a side-by-side **compare** view.

## How players develop and age

Development runs once a year, at the start of the league year, on each player's own random stream
(so tuning it never reshuffles drafts or schedules). `npm run careers` checks the results against
the real-world ranges in the research doc.

- **Growth (to 24 at most positions):** each year a player closes part of the gap to his hidden ceiling. Prospects
  come in near their ready-to-play selves, so a good young player can win a job early, as in the NFL. Growth ends at 24;
  the front seven and safeties grow to 25, and edge rushers to 26 at a slower pace, each held to its position's peak age
  from the NFL's delta-method aging curves (`docs/research/league-age.md`). Three things move the pace: his **work
  ethic**, which spans about ×0.4 to ×1.6, **reps**, and his **coaches** (see below). Reps are the share of last
  season's games he played. At 21 practice carries most of the growth; by 24 games do. A starter grows about 20% faster
  than average, and a player who never sees the field about 35% slower. Growth lands where it can still happen: physical
  tools are done first, and late gains are technique and the mental game.
- **Aging:** one table per position (`aging.ts`) decides when each family of ratings starts to slip:
  - **Physical tools** go first.
  - **Technique** holds through the prime.
  - **The mental game** keeps sharpening for three more years (a passer's reads longest).

  How it plays out by position:
  - **Backs** peak around 24 and fall hard from 28.
  - **Receivers, corners and the front seven** start fading at 29–30.
  - **Linemen and tight ends** turn at 30 and fade slower than receivers.
  - **Quarterbacks** lose their legs from about 29, while their arm, accuracy and reads hold to about 35: QB play is
    flat from 23 to 33 in the NFL, a long plateau rather than a late peak.
  - **Kickers and punters** last to the mid-30s, a few to 40.

  The same table also drives contract asks, contract lengths, trade values and the AI's re-sign,
  tag and contract-length age limits, so a 30-year-old back looks old to everyone and a 33-year-old
  quarterback doesn't.
- **Cliffs:** an NFL career is a plateau that can end in a sudden drop, often after an injury. From 28 each year carries a
  small chance of losing several points of body and technique at once, rising from 29 (from his own turn for a
  quarterback, a kicker or a punter, whose bodies only fall then); a severe injury that season makes it likelier, a fragile body too. Before 28 only a severe injury
  brings one. The players still playing at 34 are the few who aged well, as in the NFL. Front offices price the average
  cliff into what they expect a veteran to become; screens never show it.
- **Retirement** follows the body. Under contract, the chance climbs a year at a time from his position's prime (sooner
  for linemen, tight ends and punters) and jumps after a fall from his best beyond the ordinary fade: a cliff ends most
  careers within a year or two, normal aging doesn't. Unsigned veterans and washed-up players walk away sooner.
- **A new league starts settled:** its young players have as much growth still ahead of them as a league that has
  run for years gives its young, so a new save holds its level instead of rising for three seasons and sliding back.
- **Measured against the NFL:** `npm run careers` reads 20-season leagues the NFL's way (starters by snaps, their ages by
  position, what happens to a starter the next season; `scripts/league-age-core.ts`). The old end and the exits are
  judged; how many young players start and how often a starter keeps his job also turn on what front offices choose, and
  stay a known issue for that project.

**Hidden traits** (1–20 each, generated per player, never shown as numbers):

| Trait | What it does |
|---|---|
| Work ethic | How much of his ceiling he reaches, and how gently he declines |
| Durability (body clock) | Starts his decline up to about a year and a half early or late, sets how steep it is, and when he retires |
| Temperament | Linemen only: a hothead jumps early and grabs (false starts, offside, holding), a calm one rarely draws a flag |
| Injury resistance | How often his body breaks; it fades past his physical prime, slower for a durable body (`docs/INJURIES.md`) |
| Natural fitness | How much condition a game costs and how fast it comes back, how fast he heals, and how much a severe injury takes for good |
| Versatility | How big a knock he takes lined up out of position, and a little of how fast he learns a new one (`docs/TRAINING.md` §4.8) |
| Leadership | How much the room follows him: it does its job once mentoring lands (`docs/superpowers/specs/2026-10-28-personality-relationships-design.md`) |
| Poise | How he holds up when it counts: a shaky player picks up Sees Ghosts, Bails Early or the yips more readily, a poised one Ice-Water Veins, and sheds the bad ones faster |
| Controversy | How readily he says it out loud: it does its job once feuds land |
| Sportsmanship | How clean he plays: a dirty player draws the late hits (roughing the passer, unnecessary roughness, face masks); temperament keeps the pre-snap flags and the taunting after the whistle |

Other traits from the research (consistency, big-game play, adaptability) wait for the
systems they would drive, such as per-game form and schemes. "No engine hook, no trait" applies to
them too.

**Scouts describe makeup in words.** Once a team knows a player well enough (knowledge 0.5, so
about a year of film for a veteran, or a visit or two for a prospect), its scouts label what
stands out:
- Work ethic: Model pro, Driven, Coasts, Needs a push.
- Durability: Built to last, Wears down early.
- Temperament: Hothead, Even-keeled.

**Every player has a personality**, FM-style: one name read off his character (Consummate Pro, Clutch, Mercenary,
Ring Chaser, Company Man, Dirty Player, Jittery, Coaster and so on, about 18 in all), with one sentence on what stands
out ("Outworks everyone and keeps his cool."). It's your scouts' read, so it can be wrong, and it's dashed while it's
early word. On the player card it takes the place of the work ethic and temperament tags.

**Mentoring and the locker room.** A veteran (27, or five years in the league) can mentor up to two players aged
21–24 on his club. Over a season together on the 53 the young player's work ethic, temper and poise move toward the
mentor's own, good or bad, at most a point a year each; a leader who starts pulls hardest, and a Born Leader who
coasts is the most dangerous mentor in the building. Your position coaches pair your players unless you take it on.
Each club names three captains at camp. The Locker Room tab shows your leaders and your mentoring pairs, in your
coaches' words.

**Relationships.** Players remember. A player builds rapport with a coach over two good seasons under him and sours on
one who benched, cut or traded him; he feels at home at a club he walked away from after starting there, and holds a
grudge for three seasons against one that cut or traded him. Men four seasons or more in a position room together
can become friends; two in a room can fall out (likelier between the outspoken and the short-fused, rarer with
leaders in the room, three times as likely after one took the other's job or got paid over him). These lean on habits
(fix marbles from a coach he trusts, temper marbles from a feud) and, a little, on contracts (a grudge costs 5% more,
home or a friend a few percent less; a Mercenary ignores both). The outspoken speak out on SNN after a benching, a
trade, a release or a snub. You see it in your coaches' words: on the Locker Room tab, in one line on the card, in
the mail and in recaps (a revenge game, a clutch one) when the box score backs it.

**Coaching trees.** A coach is linked to a man he worked under only after three seasons on his staff (or three as a
position coach under his side's coordinator), stricter than the press's one season so trees stay rare. A head coach
has a tree once two of his men have become head coaches; a disciple who produces two of his own starts a branch. Each
tree runs hot, steady, withering or faded on its head coaches' results (`docs/research/coaching-trees.md`). A new
league starts with three or four founding trees, some from retired legends. The carousel reads them: a new head coach
keeps and hires his own people more often, head-coach searches favour a hot tree's disciples and pass over a
withering one's, and a new coordinator often runs his mentor's scheme. The coach card shows his tree in words, and
SNN covers a tree being born, a mentor meeting his disciple for the first time, and a root retiring.

The projection scout judges makeup and body; the evaluator sees the flags. Reads carry the same
seeded, reader-owned error as ratings, are never exact for another club's player, and are marked
"early word" (dashed tags) while they're still loose. The player card adds a career outlook ("His
physical tools should start to fade after about 29; his technique should hold up through about
30"), timed to when his ratings actually drop. It also flags young players of yours who sit and
need reps.

AI front offices weigh the work ethic they read: a grinder they've sat down with gets more of his
ceiling on their draft board, re-sign and cut lists, and trade value.

## How coaching works

Every team has 12 coaching chairs: a **head coach**, an **offensive** and a **defensive coordinator**,
a **strength & conditioning (S&C) coach**, a **special teams coordinator** and seven **position
coaches** (quarterbacks, running backs, receivers and tight ends, offensive line, defensive line,
linebackers, secondary). The special teams coordinator is the kickers' and punters' position coach,
and the one coach whose quality shows on game day: his kick units draw fewer flags and win a little
field position on returns and in coverage.

Each coach has two public 1–20 ratings, and both feed player development (`src/engine/coaching.ts`):

| Rating | What it does |
|---|---|
| Youth development | Players under 26 close the gap to their ceiling faster |
| Veteran care | Players past their prime lose it more slowly. The S&C coach keeps bodies going (physical tools); everyone else keeps technique and the mental game |

Who counts for a player:
- **Growth:** his position coach 45%, his side's coordinator 20%, the head coach 20%, the S&C coach 15%.
- **Physical decline:** the S&C coach 40%, his position coach 35%, the head coach 25%.
- **Technique and mental decline:** his position coach 50%, his coordinator 25%, the head coach 25%.

A point of youth development across the whole staff is worth as much growth as a point of work
ethic (6.5%); one coach's point counts for his share (a position coach's point is about 2.9% for his
room, the head coach's 1.3%). A point of veteran care across the staff slows decline by 2.5–3%. The
combined effect is capped at ±30% growth and ±20% decline: past that, more rating buys nothing. An
empty chair counts as a weak coach (6). A typical staff (every rating 10.5) changes nothing, so
league-wide development is calibrated as before; the market and the AI's hiring goals keep the
average staff typical. `npm run careers` checks the size: the same draft class under a strong staff
(every coach 13) is about 0.2 OVR better at 26 and 0.5 better at 32 than under a weak one (every
coach 8), roughly 60% of what work ethic does; in a league, the same young players' years replayed
with a typical staff and with their own show about +0.1 OVR a year under the best staffs against
the worst.

Development runs once a year with the coaches a player finished the season with, so a hire takes
effect at the next league year's development. Free agents have no coaches: their year is neutral.
A new career inherits the club's full staff, graded on New Game beside its roster (scripts and tests keep a
typical one, `inheritStaff` in `createLeague`): the first development pass comes before the first
re-sign window, so an empty chair there would cost a year you couldn't prevent. The first decisions
are the deals that run out after one season.

**Play-calling style** belongs to the coach and moves with him: the offensive coordinator leans to
the pass or the run (±6 points of pass rate), and the head coach is more or less aggressive on
fourth down (go-for-it odds ×0.6 to ×1.4 on the judgment calls); an empty chair calls a
league-average game. Style changes the mix, never the execution, and only in ordinary situations:
the last two minutes of the first half, the last five of the game, overtime and any clock-driven
tempo belong to the end-of-game scripts, the same for every coach. In a season a run-first offense passes about 54% of the time and a pass-first one about
59%; an aggressive head coach goes for it about 1.2 times a game and a conservative one 0.9.

**Hiring is like the scouting staff, with its own budget** (about 9.5% of the cap, $28.6M at the
opening cap, scaled by the owner: see "Owners" below). Asks scale with quality: a typical head
coach costs about $7.5M, a coordinator or S&C coach $2.6M, a position coach $1.1M. Deals run 1–3
years (head coaches up to 5); dismissing a coach costs half of what's left on his deal, at most a
year's salary. Moves happen in the re-sign window and free agency; a hire can replace the coach in
his chair in one move (his salary comes back, less severance, and the forecast counts it). Expiring
coaches re-sign automatically unless you let them go. A coach off a winning staff asks more (about a fifth
more after 13–4, a fifth less after 4–13): winners get raises and offers. Coaches keep
improving into their 50s and decline from their mid-50s; head coaches and coordinators retire from
their mid-60s, assistants a few years earlier.

**AI staffs** aim at a seeded quality goal per team (centred, so the league stays typical); win-now
front offices spend more on the head coach and coordinators, rebuilders on the teachers, and big-spending
owners aim higher. An AI team hires the coach nearest its goal, not the best available, and budgets pull
the ambitious short, so every front office aims higher for a role while the league's coaches in it run
under typical (lower while they run over). New candidates are steered the same way, Youth and Veterans
each on its own, so the men are there to hire. The league's growth under coaching holds at about ×1.00
over a long save. Coaches nobody hires
by camp partly drift out of football for the season (a fifth of them), and more at the new league year
(two in five); three league years unhired and a coach is out of the game for good (one who ran a chair stays
on file for his record). An AI team never
re-hires a coach it has just let go; head coach and coordinator moves around the league show in the
news. `npm run offseason` reports the coaching economy, the carousel and young players' growth under
the best and worst staffs.

**The coaching carousel** follows the NFL's (2015–2025: 7.0 new head coaches a year, range 5–10; about
12.5 new offensive and 11 new defensive coordinators; position coaches assumed 25–35%). When the
re-sign window closes:

- **The hot seat:** after a losing season an AI owner may fire his head coach (an 8–9 year sometimes,
  a 4–13 one usually; a first-year coach only after a disaster; 9–8 and up never). Each owner has his
  own streak, rolled per save: patient ones fire half as often, quick-trigger ones half again as often.
  Firing a coach with years left means paying two, so an owner who can't afford a real replacement keeps
  him. A head coach who survives a bad year often loses a coordinator for it instead.
- **Promotions:** a head coach or coordinator chair can go to a man one rung below, a coordinator for
  head coach and a position coach for his side's coordinator: from the team's own staff, the market or
  another team's staff, and as in the NFL (since 2020 for coordinator jobs) no team can block a
  promotion, the user's included. A winning staff gets raided most. The chair he leaves opens in turn,
  which is the carousel. Proven men in the chair (about a third of new head coaches are retreads) and
  insiders get a little preference; outsiders who never held a chair have more to prove.
- **A new head coach brings his own people:** he keeps a coordinator about one time in five (more if
  the man fits his vision) and half the teachers; whoever stays and is out of contract re-signs.
- **Vision:** every head coach wants something from his coordinators. A new one brings his own: an
  aggressive one a pass-first offense, a conservative one a run-first one, a former play-caller his own
  offense, and a defense of his own (a front and coverage, which reads as pressure or coverage). One who
  stays keeps his system: a coordinator he hires runs what the last one ran. AI teams hire coordinators
  who fit, so a new head coach changes how a team plays. Tastes come from the same mix coordinators do and
  defenses are matched by name, so fit decides who goes where without thinning out any kind of offense or
  defense. The Coaches screen shows each head coach's vision and how coordinators fit.
- **Teachers first:** hiring a head coach or coordinator, a GM keeps a typical teacher's pay aside for
  every open position-coach chair; the big names can't starve the rooms (promotions already skim the best
  teachers), and each role's new candidates are drawn toward a typical coach for that role.
- **You** can promote one of your own coaches into the open chair above his (Promote, in the window).
  Other teams can hire your assistants away for a promotion; the chair opens for you to fill.

**Former players** go into coaching: about one veteran in twenty who retires after four or more seasons,
more often a sharp, hard-working one, nearly always coaching the room he played in (a few cross to
another room on their side). His playing years count like a career coach's years on the sidelines, so he
starts level with a coach his age (better with a sharp football mind) and some work their way up. Their card switches between the coaching and playing careers, and the player
card links to the coach. Coaches who leave football keep their careers on file
(`league.retiredCoaches`) for records and a future hall of fame.

**Owners** spend what their markets earn: each owner's budgets (scouting, coaching, medical) follow
his market's real revenue (Forbes, 2024 season) on a square-root scale, centred on the average owner,
yours included: the biggest market spends about a third more, the leanest about a tenth less. The
coaching budget is the owner's comfort zone, not a league rule (the NFL caps players' pay, never
coaches'): he'll go past it, for a head coach or a coordinator only, when the team is going somewhere
(more after a playoff season), his market can carry it, or a new head coach is worth it after a losing
year, never two years running. AI teams weigh going over (it has to buy a clearly better man); for
you, a move past the budget asks the owner, who approves or blocks it and says why.

## How the front office works

Contracts are **year-by-year ledgers**, not a salary number: base salary and guarantees per league
year, signing bonuses prorated over at most five years, optional void years. Every cap
consequence falls out of a few formulas (see `src/engine/finance/contract.ts` and the research doc
`docs/research/`):

- **Cap:** cap hits, the offseason top-51 rule, carryover, 6–10% yearly growth with rare revenue
  shocks, a five-year projection with void-year money shown as future dead money.
- **Moves:** releases with dead money (pre-June 1 accelerates, post-June 1 splits; two
  designations a year), restructures (base → bonus), extensions that keep old proration.
- **Market:** pay follows a player's rank at his position as a share of the cap (top QB ≈ 21%,
  elite non-QBs 13–16%); slotted rookie scale; franchise tags and fifth-year options priced off
  the market with the real formula's lag.
- **Negotiation:** ask = market + agent greed, a hidden walk-away, offers judged on money,
  guarantees, term, a contender's pitch and loyalty; lowballs cost patience, insults double;
  demands never inflate on a counter.
- **Offseason calendar:** re-sign window → five days of free agency → draft → training camp.
  AI GMs (ten archetypes: Cap Magician, All-In, Draft and Develop, Can-Kicker, Hard-Liner, Pick Hoarder,
  Balanced, Market Mover, Core Keeper, Slow Mover; each also picks up and drops hidden habits over his career) re-sign, tag, bid, draft and cut by numeric traits; rich teams overpay. Each GM keeps books three
  league years ahead (committed money, the draft class, the 53 at the minimum, a cushion for the season and the
  keepers he means to pay next spring, best first): every deal, restructure, extension and tag must fit every year it
  reaches, a deal is never cut short to fit, and a better player is kept ahead of the keepers below him.
  `npm run offseason` checks that talent, rosters and caps stay stable, ten seasons out.
- **Trades** (`docs/TRADES.md`): Jimmy Johnson vs Fitzgerald-Spielberger pick charts blended by GM
  style, future picks discounted and projected from team strength. Players are valued by what they'd
  add to the buyer's depth chart over the seasons it holds them, plus their contract against the
  market (a bargain only in the role he'd play), weighed by the club's cap room. One evaluator judges
  every deal:
  - the AI wants a small win and stays cap-compliant;
  - sellers hold out for most of a player's market value;
  - each first-round pick past the second costs more, and a star only goes for a centrepiece;
  - each GM waits his own few weeks (never shown) before dealing a new signing.

  Trades run through deadline day, after week 9. An AI market works the NFL's calendar:
  - when the league year opens, through free agency and camp, after each week's games, and busiest
    on deadline day;
  - each front office has a stance (contend, bubble, retool, rebuild), needs and a trade block, and
    watches other teams' players before it calls;
  - deals are picks for a player, swaps, a late pick riding back, cap dumps when the league year
    opens, next year's pick for this year's, tag and trade, and late picks for players a team would
    otherwise cut (cap casualties, the cut to 53);
  - a seller can keep paying part of a player's salary in season, and a buyer extends a player with a
    year left on arrival when he's willing (which the buyer prices in);
  - every player in a deal passes the buyer's doctor first: a failure calls it off, concerns reopen
    the price, and a hurt player can be cleared to rehab in the offseason;
  - sellers ask what the league would pay, more when several teams are asking, and each GM has a most
    he'll pay (an All-In GM the most); a non-contender takes less for an expiring veteran as the
    deadline nears;
  - every deal goes in a history with its reason, and rumors follow what front offices are really
    doing;
  - AI teams bring you offers (bids for your players, pitches for theirs, cap dumps, enquiries) that
    you accept, decline or counter, with your staff's word on each; you mark players Untouchable or
    put them on the block, shop a player to every team that needs him, or ask a GM his price. Each GM
    hears only a few proposals from you a week, and remembers how you deal.

  `npm run trades` checks prices, volume and mix against the NFL's, offers to you, physicals and
  speed. Its main control is no cheese: no exploit works and no AI deal loses in its own eyes; a
  deal that's just bad business is shown with what explains it.

## Roadmap

**✅ Foundation (done)** — 32 teams in the real NFL markets (original nicknames), 53-man rosters, 1–20 ratings, contracts
under a $301.2M cap, NFL-formula schedule, play-by-play engine, standings + tiebreakers,
14-team playoffs, box scores, animated replay viewer, league leaders, depth chart editing, autosave.

**✅ Front office & cap MVP (done)** — year-by-year contracts, dead money, restructures, void
years, cap projections; re-sign window, franchise tag, fifth-year options, extensions; free agency
with negotiation; 7-round draft (260 prospects, scouting grades, AI boards, rookie scale); training
camp cutdowns; trades with AI valuation and pick charts; AI-to-AI deadline trades; drag-to-reorder
depth chart and player avatar slots; realistic end-of-game clock management.

**✅ Attributes & scouting foundation (done)** — attribute registry and contest layer (every rating
the overall counts moves play, `npm run audit`), true vs. perceived ratings with seeded per-team
error, scouting visits, consensus vs. your board in the draft, 0–4 stars with ceiling bands, scout
reports, combine, development history, compare view, position-first ratings with tooltips. The
phased plan behind it is `docs/research/attributes-development-scouting-roadmap.md`.

**✅ Scouting staff & AI perception (done)** — scouting departments with ratings, contracts, a staff
budget, ageing and a market; reads that depend on who's reading; AI teams drafting, signing, cutting
and trading on their own reads; the Staff screen. `npm run offseason` now also reports draft quality
and the staff economy.

**✅ Development v2 & hidden traits (done)** — position aging curves from one table (physical tools
first, the mental game last; QB legs vs arm), per-player body clocks, growth from reps and work
ethic, position-aware retirement, temperament on the line's penalties, makeup read in words by your
scouts, career outlook, "needs reps", AI boards that weigh work ethic, `npm run careers`.

**✅ Coaching staff (done)** — head coach, coordinators, S&C and seven position coaches with youth
development and veteran care ratings that drive growth and aging; a coaching budget, contracts, a
market and an ageing cycle; AI hiring by front-office style and head coaches fired after bad
seasons; play-calling style (pass lean, fourth-down aggression) carried by the coach into games; the
Coaches screen. Then the carousel at NFL turnover rates (promotions, poaching, new head coaches'
staffs, vision and fit), former players going into coaching, retired coaches' careers kept, and
owners with market budgets, patience and a soft coaching budget.

**✅ Injuries & medical staff (done)** — in-game and practice injuries from snaps and collisions,
scaled by hidden injury resistance (fading with age, buffered by a durable body), energy late in
games, condition carried week to week (natural fitness), history and playing hurt. Twenty-seven injury
types with layoffs, a doctor's estimate and permanent scars for the severe ones. Treatments where an
injury allows them (pain injections, protective gear that costs him on the field, fast-tracks that
risk it going again), which a player can turn down. A concussion protocol: a weekly marble draw
instead of a set layoff, longer and likelier with each concussion on his file, and a career that a
long file can end. Injured reserve (4
weeks, 8 return designations) with AI and optional automatic management. Injury-forced retirements. A
medical staff (doctor, physios, sports scientist) whose physiotherapy shortens layoffs on the spec's
curve and whose sports science prevents strains and restores condition. An injury-risk read in words
from your medical staff or scouts plus public injury reports. The Medical tab, the roster's Fitness
column, the player card's Health section, injuries in box scores. Details and sources:
`docs/INJURIES.md`.

**✅ Officiating crews (MVP, done)** — seventeen crews with hidden Flag Volume, Holding and Coverage
tendencies that multiply the engine's penalty rolls for both teams, centred so the league stays at
baseline and nudged each offseason; a weekly rotation, penalties logged by kind, the crew on the
next-game card, an Officials tab ranking every crew, and each game's penalties against the crew's
average in the box score. Spec and later phases: `docs/OFFICIALS.md`.

**✅ Training, morale and holdouts (done)** — position moves taught over an offseason program, camp and practice
weeks, development released week by week, mentoring (`docs/TRAINING.md`); every player's mood, players speaking up,
promises, hold-ins, holdouts and trade requests, the locker room's voices, team meetings, chemistry and belief in the
staff (`docs/MVP.md`, "Morale and holdouts").

**Done: 0.5, the offseason comes alive** (`docs/MVP.md`)
- ✅ The free-agency race (0.4.55): every team bids at once, raises and steps aside; players choose over five days;
  your offers stand beside theirs, and an agent warns you before you lose a player.
- ✅ Compensatory picks (0.4.57): a team gets picks for the free agents it loses.
- ✅ Suspensions (0.5.0): ejections, the league's weekly review and suspensions, trouble off the field with your call
  on it, the good side, and players in their own words.

**Then: Front office depth**
- **Bug, its own PR:** an AI front office can kick off a season over the cap with a short roster.
  `npm run offseason -- 6` on the penalties branch (b02412e) had Atlanta $1.2M over the cap with 42
  players in 2030; the check already warns about short rosters as a known issue. Look at how the AI
  trims payroll and fills the 53 before kickoff (`offseason/ai.ts`, `finance/cap.ts`).
- **Attribute scaling, its own PR:** aged leagues score 1.2–1.6 points a team-game more than fresh
  ones and sack and pick the quarterback less, enough to leave `npm run careers` red on points, sacks
  #5 and (at the floor) interceptions #5. Likely cause: starter Awareness rises about a point over
  sixteen seasons and feeds the QB's pocket presence and decision making far more than any defender's
  contest. Review how each attribute ages and what it feeds, now that penalties, special teams and
  schemes read them too. Numbers: `docs/PENALTIES.md`, "Checks when Phase 3a landed".
- An optional weekly practice plan on the CBA's padded budget (`docs/TRAINING.md`).
- Per-game form (consistency, big games); training camp injuries and the PUP list.
- RFA/ERFA tenders, LTBE/NLTBE incentives, conditional picks.
- Trade-down offers during the draft (offers to you landed with the trade market's Phase 2).

**Then: Game day**
- Your game plan: run/pass balance, aggressiveness, coverage shell, blitz rate.
- Rotations by fatigue (energy already drains per snap and drives injury risk), weather, a live
  play-by-play viewer.

**Later**
- Awards: player of the week and month, season awards (MVP, rookie and position honours), all-league
  teams and a hall of fame. Weekly and monthly awards need each week's stats saved as it's played
  (season totals and the last season's box scores are all that's kept today).
- Player morale, media and owner goals; a coaching hall of fame (coaching trees and personality are built),
  tempo and two-point tendencies.
- Modding: league import/export, an in-game editor, real-roster mods.
- Desktop packaging (Tauri) → itch.io prototype → Steam Early Access.

## Tech choices

- TypeScript + React, built with Vite. The engine is plain TypeScript with no browser
  dependencies, so it can move to a Web Worker, a desktop wrapper (Tauri) or a server unchanged.
- Saves are a single JSON document in IndexedDB. SQLite (via the desktop wrapper) becomes worth
  it once multi-decade careers make saves large.
