import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { deliverMail, mailForOffer, offerMailId, threads } from '../engine/inbox';
import { applyInjury, NEED, sitAfterClear } from '../engine/injuries';
import { chooseCover, isAvailable, setTeam } from '../engine/roster';
import { createLeague } from '../engine/generate';
import { endGmAppointment } from '../engine/gm';
import { reputation } from '../engine/gmVoice';
import { playWeek, simToEndOfSeason } from '../engine/league';
import { beginOffseason, setLettingWalk } from '../engine/offseason';
import { expiringPlayers } from '../engine/offseason/ai';
import { answerEnquiry, openOffers } from '../engine/trade';
import { talksOf } from '../engine/trade/talks';
import { dealAdvice } from '../engine/trade/advice';
import type { AdviceRow, Game, InboxMessage, League, TradeOffer } from '../engine/types';
import { noteTone, OfferCard, showNote } from './offers';
import { nameIndex } from './moves';
import { aboutOf, clubOf, Folded, MessageBody, sender, SenderAvatar } from './screens/Inbox';
import { badgeOn, contrast } from './color';
import { requestMeeting } from '../engine/meetings';
import { activeRoster } from '../engine/roster';
import { adviceDraft, MailCards, MailSections, MatchupsCard, Person, weekBack, weeksMissed } from './mail';
import { answerBench, benchKickoff, dismissReminder, setJobs } from '../engine/benching';
import { moraleAdvance, moraleClock } from '../engine/morale';

// Fallbacks, tried in order until one has what a test needs: an opening league that commits as a settled one does
// files fewer swap offers to you (none of trades-0..9 had one with players both ways by week 9 once rentals for
// squeezed buyers closed between AI teams); a later one does.
const SEEDS = [
  'trades-0',
  'trades-1',
  'trades-2',
  'trades-3',
  'trades-4',
  'trades-5',
  'trades-6',
  'trades-7',
  'trades-8',
  'trades-9',
  'trades-10',
  'trades-11',
  'trades-12',
  'trades-13',
  'trades-14',
  'trades-15',
  // More worlds since 0.4.14 reshuffled the seasons: a player-for-player offer to you is rare in any one of them.
  'trades-16',
  'trades-17',
  'trades-18',
  'trades-19',
  'trades-20',
  'trades-21',
  'trades-22',
  'trades-23',
  // 2026-11-15: deal lengths by worth reshuffled the worlds again: none of trades-0..27 or 29..33 filed a player-for-player
  // offer by week 9; 28 and 34 do (week 8 and 3), and the test starts at 34.
  'trades-24',
  'trades-25',
  'trades-26',
  'trades-27',
  'trades-28',
  'trades-29',
  'trades-30',
  'trades-31',
  'trades-32',
  'trades-33',
  'trades-34',
  'trades-35',
  'trades-36',
  'trades-37',
  'trades-38',
  'trades-39',
  'trades-40',
  // 2026-11-15: the lineup lean and camp battles reshuffled the worlds again: none of trades-34..47 files one by week 9;
  // 48, 51..55, 57 and 62 do (week 7, 4, 5, 5, 3, 7, 4, 8), and the test starts at 54.
  'trades-41',
  'trades-42',
  'trades-43',
  'trades-44',
  'trades-45',
  'trades-46',
  'trades-47',
  'trades-48',
  'trades-49',
  'trades-50',
  'trades-51',
  'trades-52',
  'trades-53',
  'trades-54',
  'trades-55',
  'trades-56',
  'trades-57',
  'trades-58',
  'trades-59',
  'trades-60',
  'trades-61',
  'trades-62',
  'trades-63',
];

it('separates a dated staff recommendation from the briefing without repeating its text', () => {
  const league = createLeague({ seed: 'coach-note-ui' });
  const text = 'The early return is encouraging; we should consider keeping the change for another week.';
  const m: InboxMessage = {
    id: `matchup:${league.season}:1`,
    season: league.season,
    week: 1,
    phase: 'regular',
    from: 'Head coach',
    read: false,
    category: 'matchup',
    subject: 'Opposition report',
    body: `Regular opponent briefing.\n\n${text}`,
    actions: [],
    coachNoteKey: 'test-followup',
    coachNote: { coachId: -1, coachName: 'Former Staff Member', kind: 'followup', text },
  };
  const html = renderToStaticMarkup(<MessageBody league={league} m={m} index={nameIndex(league)} act={() => {}} />);
  expect(html).toContain('class="coach-note" aria-label="Coach follow-up"');
  expect(html).toContain('Following up');
  expect(html).toContain('Former Staff Member');
  expect(html.split(text)).toHaveLength(2);
  expect(html).toContain('Regular opponent briefing.');
});

/** A league with an enquiry on the desk, found by playing on. */
function withEnquiry(seed = SEEDS[0]): { league: League; enquiry: TradeOffer } {
  const league = createLeague({ seed });
  for (let w = 0; w < 9; w++) {
    const enquiry = openOffers(league).find((o) => o.kind === 'enquiry');
    if (enquiry) return { league, enquiry };
    playWeek(league);
  }
  if (SEEDS.indexOf(seed) + 1 >= SEEDS.length) throw new Error('no seed in SEEDS had an enquiry by week 9');
  return withEnquiry(SEEDS[SEEDS.indexOf(seed) + 1]);
}

const card = (league: League, offer: TradeOffer) =>
  renderToStaticMarkup(<OfferCard league={league} offer={offer} compact />);

describe('the offer card', () => {
  it('says how an answered enquiry ended and links to the reply', () => {
    let found: { league: League; enquiry: TradeOffer; bid: TradeOffer } | undefined;
    for (const seed of SEEDS) {
      const { league, enquiry } = withEnquiry(seed);
      const { offer: bid } = answerEnquiry(league, enquiry.id, 'offer');
      if (bid) {
        found = { league, enquiry, bid };
        break;
      }
    }
    expect(found, 'a bid in one of the seeds').toBeDefined();
    const { league, enquiry, bid } = found!;
    expect(card(league, enquiry)).toContain(enquiry.outcome!.replace(/'/g, '&#x27;'));
    expect(card(league, enquiry)).toMatch(/see their offer/i);
    // The reply itself is open, so it has no link back.
    expect(card(league, bid)).not.toMatch(/see their offer/i);
    // The button opens the bid's message, filed in the enquiry's thread.
    expect(offerMailId(league, bid)).toBe(`offer:${bid.season}:${bid.id}:${enquiry.id}`);
  });

  it('reads a bid that could not be made as answered, never as turned down', () => {
    const { league, enquiry } = withEnquiry();
    // Talks are off with this team this moment, so no bid can be filed.
    talksOf(league.market!, enquiry.teamId).offUntil = league.market!.moment;
    const { offer } = answerEnquiry(league, enquiry.id, 'offer');
    expect(offer).toBeNull();
    const html = card(league, enquiry);
    expect(html).toMatch(/couldn(&#x27;|')t make the numbers work/);
    expect(html).not.toMatch(/declined|turned it down/i);
  });

  it('words a closed offer from an old save that never kept an outcome', () => {
    const { league, enquiry } = withEnquiry();
    answerEnquiry(league, enquiry.id, 'notForSale');
    delete enquiry.outcome;
    const html = card(league, enquiry);
    expect(html).toMatch(/you turned it down/i);
    expect(html).not.toMatch(/see their offer/i);
  });

  it('shows a folded offer conversation as a conversation, not a list of players', () => {
    let html = '';
    for (const seed of SEEDS) {
      const { league, enquiry } = withEnquiry(seed);
      deliverMail(league);
      const { offer: bid } = answerEnquiry(league, enquiry.id, 'offer');
      if (!bid) continue;
      deliverMail(league);
      const thread = threads(league.inbox!).find((t) => t.messages.some((m) => m.id === offerMailId(league, enquiry)))!;
      expect(thread.messages.length).toBeGreaterThanOrEqual(2);
      html = renderToStaticMarkup(
        <Folded league={league} t={thread} needs={new Set()} index={nameIndex(league)} act={() => {}} />,
      );
      expect(html).not.toContain('A conversation with the');
      expect(html).toContain('Open');
      break;
    }
    expect(html, 'a conversation in one of the seeds').not.toBe('');
    expect(html).not.toMatch(/age \d/);
    expect(html).not.toContain('class="pos"');
    expect(html).not.toMatch(/letters in one/);
  });

  it('opens the thread with the offer it was sent to expanded', () => {
    let html = '';
    for (const seed of SEEDS) {
      const { league, enquiry } = withEnquiry(seed);
      deliverMail(league);
      const { offer: bid } = answerEnquiry(league, enquiry.id, 'offer');
      if (!bid) continue;
      deliverMail(league);
      const target = mailForOffer(league, bid)?.id ?? offerMailId(league, bid);
      const thread = threads(league.inbox!).find((t) => t.messages.some((m) => m.id === target))!;
      expect(thread.messages.length).toBeGreaterThanOrEqual(2);
      html = renderToStaticMarkup(
        <Folded
          league={league}
          t={thread}
          needs={new Set()}
          index={nameIndex(league)}
          act={() => {}}
          focusId={target}
        />,
      );
      break;
    }
    expect(html, 'a conversation in one of the seeds').not.toBe('');
    // Only the bid is open, and it shows its buttons.
    expect(html.match(/aria-expanded="true"/g)?.length).toBe(1);
    expect(html).toContain('Accept');
  });
});

/** A league with a filed offer message, found by playing on; `want` picks the offer. */
// Yields to the test worker each week: a search through several seeds' seasons in one stretch starves its reports (an
// RPC timeout on CI).
async function withFiledOffer(
  want: (o: TradeOffer, league: League) => boolean,
  seed = SEEDS[0],
): Promise<{ league: League; offer: TradeOffer }> {
  const league = createLeague({ seed });
  for (let w = 0; w < 9; w++) {
    await new Promise((r) => setTimeout(r, 0));
    deliverMail(league);
    const offer = openOffers(league).find((o) => want(o, league) && mailForOffer(league, o));
    if (offer) return { league, offer };
    playWeek(league);
  }
  if (SEEDS.indexOf(seed) + 1 >= SEEDS.length) throw new Error('no seed in SEEDS had a matching filed offer by week 9');
  return await withFiledOffer(want, SEEDS[SEEDS.indexOf(seed) + 1]);
}

describe('staff notes on an offer', () => {
  it('link every player they name', async () => {
    const { league, offer } = await withFiledOffer(
      (o, l) => o.kind !== 'enquiry' && dealAdvice(l, o.sides).some((a) => a.who === 'coach'),
    );
    const named = dealAdvice(league, offer.sides).flatMap((a) =>
      offer.sides
        .flatMap((s) => s.players)
        .map((id) => league.players[id])
        .filter(Boolean)
        .filter((p) => a.line.includes(`${p.firstName} ${p.lastName}`)),
    );
    expect(named.length, 'a note naming a player').toBeGreaterThan(0);
    const html = renderToStaticMarkup(<OfferCard league={league} offer={offer} />);
    const list = html.slice(html.indexOf('staff-strip'));
    expect(list).toContain(`>${named[0].firstName} ${named[0].lastName}</button>`);
  });
});

describe('the note under an offer', () => {
  it('is neutral when an accept only asks for something more, red only for a real refusal', () => {
    expect(noteTone({ ok: true })).toBe('good');
    expect(noteTone({ ok: false })).toBe('bad');
    expect(noteTone({ ok: false, release: [] })).toBe('note');
    expect(noteTone({ ok: false, exam: true })).toBe('note');
  });

  it('is not repeated when the card already shows the same line as the outcome', () => {
    const offer = { outcome: 'You turned it down.' } as TradeOffer;
    expect(showNote('You turned it down.', offer)).toBe(false);
    expect(showNote('Something else.', offer)).toBe(true);
    expect(showNote(null, offer)).toBe(false);
    expect(showNote('', offer)).toBe(false);
    expect(showNote('Anything.', { ...offer, outcome: undefined })).toBe(true);
  });
});

describe('offer mail', () => {
  it('still reads after the offer is pruned from the market', async () => {
    const { league, offer } = await withFiledOffer(() => true);
    const message = mailForOffer(league, offer)!;
    league.market!.offers = league.market!.offers.filter((o) => o.id !== offer.id);
    let html = '';
    expect(() => {
      html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    }).not.toThrow();
    expect(html).toMatch(/no longer on file/i);
  });

  it('links every player on both sides of the offer', async () => {
    // A player-for-player offer is rare: start where one is filed (a long search times out on CI).
    const { league, offer } = await withFiledOffer(
      (o) => o.sides[0].players.length > 0 && o.sides[1].players.length > 0,
      'trades-54',
    );
    const message = mailForOffer(league, offer)!;
    const about = aboutOf(league, message);
    for (const id of [...offer.sides[0].players, ...offer.sides[1].players]) {
      expect(about, `player ${id}`).toContainEqual({ kind: 'player', id });
    }
    // Once the offer is gone there is nothing to read the players from, and it still answers.
    league.market!.offers = league.market!.offers.filter((o) => o.id !== offer.id);
    expect(() => aboutOf(league, message)).not.toThrow();
  });
});

describe('flex mail', () => {
  it('shows the opponent card, with the team name as a button', () => {
    const league = createLeague({ seed: 'flex-mail' });
    const user = league.userTeamId;
    const g = league.games.find((x) => x.season === league.season && (x.homeId === user || x.awayId === user))!;
    g.flexed = { day: 'sun', et: 13 };
    g.kickoff = { day: 'mon', et: 20 };
    deliverMail(league);
    const message = league.inbox!.find((m) => m.id.startsWith(`flex:${g.season}:${g.id}:`))!;
    expect(message, 'a flex message').toBeDefined();
    const opp = league.teams[g.homeId === user ? g.awayId : g.homeId];
    const html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html).toMatch(new RegExp(`<button[^>]*>[^<]*${opp.name}[^<]*</button>`));
  });

  it('shows nothing for a game that is no longer in the league', () => {
    const league = createLeague({ seed: 'flex-mail' });
    const message = { id: `flex:${league.season}:99999:sun13`, actions: [] } as unknown as Parameters<
      typeof MailCards
    >[0]['message'];
    expect(renderToStaticMarkup(<MailCards league={league} message={message} />)).toBe('');
  });
});

describe('cleared mail', () => {
  it('counts the weeks a player missed, not the weeks since he was hurt', () => {
    // Hurt in week 2's game, out for week 3, back for week 4: one week out.
    expect(weeksMissed({ season: 2026, week: 2 }, { season: 2026, week: 4 })).toBe(1);
    expect(weeksMissed({ season: 2026, week: 1 }, { season: 2026, week: 3 })).toBe(1);
    // Cleared in time for the next game.
    expect(weeksMissed({ season: 2026, week: 5 }, { season: 2026, week: 6 })).toBe(0);
  });

  it('finds the week he was back from the box scores, so a multi-week sim does not stretch it', () => {
    const game = (week: number, dressed: number[]) =>
      ({
        season: 2026,
        week,
        result: { playerTeams: Object.fromEntries(dressed.map((id) => [id, 0])) },
      }) as unknown as Game;
    const games = [game(5, [7]), game(6, []), game(7, [7]), game(8, [7]), game(9, [])];
    // Hurt in week 5, dressed again in week 7: the letter filed in week 17 after a sim still says week 7.
    expect(weekBack(games, 7, { season: 2026, week: 5 }, { season: 2026, week: 17 })).toBe(7);
    expect(weeksMissed({ season: 2026, week: 5 }, { season: 2026, week: 7 })).toBe(1);
    // Not played since he was cleared: the letter's own week.
    expect(weekBack(games, 9, { season: 2026, week: 5 }, { season: 2026, week: 9 })).toBe(9);
    // Dressed in the letter's own week: that week.
    expect(weekBack(games, 7, { season: 2026, week: 7 }, { season: 2026, week: 8 })).toBe(8);
  });

  it('gives no count for an offseason injury or one that ran into the next season', () => {
    expect(weeksMissed({ season: 2026, week: 0 }, { season: 2026, week: 3 })).toBeNull();
    expect(weeksMissed({ season: 2025, week: 17 }, { season: 2026, week: 2 })).toBeNull();
  });
});

describe('the opposition report', () => {
  it('shows at most two focused contests with clear reasoning and linked unit leaders', () => {
    const league = createLeague({ seed: 'inbox' });
    deliverMail(league);
    const report = league.inbox!.find((m) => m.category === 'matchup')!;
    const html = renderToStaticMarkup(<MailCards league={league} message={report} />);
    const count = html.match(/class="mail-focus"/g)!.length;
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBeLessThanOrEqual(2);
    // A plain heading, a plain tag and one sentence: no percentiles, no "scouted edge".
    // Our unit first, named in full, whichever side of the ball it plays.
    expect(html).toMatch(/<b>Our [a-z ]+ vs their [a-z ]+<\/b>/);
    expect(html).not.toMatch(/<b>Their /);
    expect(html).toMatch(/Edge: us|Edge: them|Even|Split/);
    expect(html).not.toMatch(/scouted edge|\(\d+(st|nd|rd|th)\) vs/i);
    expect(html).toContain('Players to watch');
    expect(html).toContain('Who they&#x27;re missing');
    expect(html).not.toContain('mail-matchup-score');
  });
  it('reads each matchup in one line and does not invent early-season statistics', () => {
    const league = createLeague({ seed: 'inbox' });
    deliverMail(league);
    const report = league.inbox!.find((m) => m.category === 'matchup')!;
    const html = renderToStaticMarkup(<MailCards league={league} message={report} />);
    expect(html).not.toContain('Higher unit percentiles');
    expect(html).not.toContain('Not enough games yet');
    expect(html).not.toContain('percentile');
    expect(html).toMatch(/class="mail-focus-why">[^<]+\.<\/p>/);
    expect(html).not.toContain('class="duel');
    expect(html).not.toMatch(/NaN|Infinity|71th/);
  });
  it('draws one two-ended bar a matchup, ours on the left, and tags a split', () => {
    // Every man a 10, five weeks of level box scores: then our line graded far ahead of their rush, and sacked a lot.
    const l = createLeague({ seed: 'duel-card' });
    l.userTeamId = 0;
    l.week = 6;
    l.games = [];
    for (const p of Object.values(l.players)) {
      l.knowledge[p.id] = 1;
      const top = p.teamId === 0 && p.position === 'OL';
      const low = p.teamId === 1 && ['DT', 'EDGE'].includes(p.position);
      for (const k of Object.keys(p.ratings)) p.ratings[k as keyof typeof p.ratings] = top ? 20 : low ? 1 : 10;
    }
    const side = (sacked: number) => ({
      ...({ firstDowns: 20, plays: 65, totalYds: 310, passYds: 210, rushYds: 100, passAtt: 30, passCmp: 20 } as const),
      ...({ rushAtt: 25, turnovers: 0, penalties: 3, penaltyYds: 20, thirdDownAtt: 12, thirdDownConv: 5 } as const),
      ...({ fourthDownAtt: 0, fourthDownConv: 0, redZoneAtt: 3, redZoneTd: 2, top: 1800 } as const),
      sacked,
    });
    const game = (homeId: number, awayId: number, week: number): Game => ({
      id: l.nextGameId++,
      season: l.season,
      homeId,
      awayId,
      week,
      result: {
        homeScore: 24,
        awayScore: 10,
        overtime: false,
        quarters: { home: [7, 7, 7, 3], away: [0, 7, 0, 3] },
        home: side(homeId === 0 ? 7 : 1),
        away: side(homeId === 1 ? 5 : 1),
        playerStats: {},
        playerTeams: {},
      },
    });
    for (let w = 1; w <= 5; w++) {
      l.games.push(game(0, 4, w), game(1, 5, w), game(2, 3, w));
      for (let t = 6; t < 32; t += 2) l.games.push(game(t, t + 1, w));
    }
    const html = renderToStaticMarkup(<MatchupsCard league={l} opp={l.teams[1]} />);
    expect(html.match(/class="duel"/g)!.length).toBe(html.match(/class="mail-focus"/g)!.length);
    expect(html).not.toContain('rank-bar');
    expect(html).toContain('tag-pill tag-split');
    expect(html).toContain('>Split<');
    // Ours is the left side, and the stats favour them: their end of the bar is the red one.
    expect(html).toMatch(/duel-side is-ours"><div class="duel-cap"><b>Our offensive line<\/b>/);
    expect(html).toMatch(/duel-side is-theirs">.*?duel-fill is-bad/s);
    expect(html).toContain('allows a sack on');
    expect(html).toContain('gets a sack on');
  });
});

describe('current briefings without a task badge', () => {
  it('keeps the deadline card live until trading closes', () => {
    const league = createLeague({ seed: 'deadline-briefing' });
    league.week = 10; // deadline day: the league office's only deadline notice
    deliverMail(league);
    const message = league.inbox!.find((m) => m.id.startsWith('deadline:'))!;
    expect(message).toBeDefined();
    const live = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(live).not.toContain('The trade deadline has passed');
    expect(live).toContain('mail-card');
    league.phase = 'complete';
    const closed = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(closed).toContain('Trade deadline has passed');
  });
});

describe('rookie checkpoint table', () => {
  it('renders the saved rows with sortable headers after game history is gone', () => {
    const league = createLeague({ seed: 'rookie-table' });
    const p = Object.values(league.players).find((p) => p.teamId === league.userTeamId)!;
    const message = {
      id: `rookies:${league.season}:mid`,
      season: league.season,
      phase: 'regular' as const,
      week: 9,
      from: 'Director',
      category: 'scouting' as const,
      subject: 'Eight games in',
      body: 'Our class so far.',
      read: false,
      actions: [],
      rookieReport: {
        teamId: league.userTeamId,
        games: 8,
        rows: [
          {
            playerId: p.id,
            name: `${p.firstName} ${p.lastName}`,
            position: p.position,
            round: 2,
            pick: 40,
            snaps: 400,
            production: '22 catches · 310 yards',
            context: 'Workload rose after a recorded injury.',
            contributed: true,
          },
        ],
      },
    };
    league.games = [];
    const html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html).toContain('<table');
    expect(html).toContain('Snaps');
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('400');
    expect(html).toContain('310 yards');
    expect(html).toContain('Workload rose');
    expect(html).toContain('No. 40');
  });
  it('keeps old narrative-only checkpoint letters readable without inventing a table', () => {
    const league = createLeague({ seed: 'old-rookie-table' });
    deliverMail(league);
    const message = { ...league.inbox![0], id: `rookies:${league.season}:mid` };
    expect(renderToStaticMarkup(<MailCards league={league} message={message} />)).toBe('');
  });
});

describe('medical letters distinguish history from current health', () => {
  it('does not call a player healthy merely because the original diagnosis is over', () => {
    const league = createLeague({ seed: 'medical-report-status' });
    const p = Object.values(league.players).find((p) => p.teamId === league.userTeamId)!;
    applyInjury(league, p, {
      type: 'hamstring',
      severity: 'moderate',
      weeksRemaining: 4,
      estimate: [3, 5],
      season: league.season,
      week: league.week,
      where: 'game',
    });
    deliverMail(league);
    const message = league.inbox!.find((m) => m.id === `medical:${league.season}:${league.week}:${p.id}:hamstring`)!;
    p.injury!.week++;
    let html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html).toContain('Past report');
    expect(html).toContain('now being treated');
    expect(html).not.toContain('>Healthy<');
    delete p.injury;
    html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html).toContain('has since recovered');
  });
});

describe('news evidence and medical names', () => {
  it('shows one chosen evidence table, reserving previous-year values for comparisons', () => {
    const league = createLeague({ seed: 'news-table' });
    deliverMail(league);
    const message = {
      ...league.inbox![0],
      id: `press:${league.season}:10:division:0`,
      leagueReport: {
        division: 'Liberty East',
        table: 'division' as 'division' | 'team' | 'yearOverYear',
        teamId: 0,
        season: league.season,
        standings: [{ teamId: 0, name: 'Buffalo Blizzard', w: 6, l: 4, t: 0, gap: 0, streak: 'W1' }],
        stats: [
          { label: 'points per game', current: '26.6', previous: '15.6', currentRank: '2nd', previousRank: '30th' },
        ],
      },
    };
    const html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html.match(/<table/g)).toHaveLength(1);
    expect(html).toContain('6–4');
    expect(html).not.toContain('26.6');
    message.leagueReport.table = 'team';
    const current = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(current).toContain('26.6');
    expect(current).not.toContain('15.6');
    message.leagueReport.table = 'yearOverYear';
    const comparison = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(comparison).toContain('26.6');
    expect(comparison).toContain('15.6');
    expect(html).toMatch(/<button[^>]*class="linklike[^>]*>[\s\S]*?Blizzard/);
  });
  it('links available corners and the out-of-position cover option to player cards', () => {
    const league = createLeague({ seed: 'medical-news-preview' });
    const corners = Object.values(league.players).filter((p) => p.teamId === league.userTeamId && p.position === 'CB');
    for (const p of corners.slice(2))
      applyInjury(league, p, {
        type: 'hamstring',
        severity: 'moderate',
        weeksRemaining: 5,
        estimate: [4, 6],
        season: league.season,
        week: league.week,
        where: 'game',
      });
    deliverMail(league);
    const note = league.inbox!.find(
      (m) => m.id === `medical:${league.season}:${league.week}:${corners[2].id}:hamstring`,
    )!;
    const cover = chooseCover(league, league.teams[league.userTeamId], 'CB', NEED)!;
    expect(cover).toBeDefined();
    const html = renderToStaticMarkup(<MailCards league={league} message={note} />);
    expect(html).toContain('Available at CB');
    expect(html).toContain('out of position');
    expect(html).toContain(`(${cover.position}, out of position)`);
    for (const p of [corners[0], corners[1], cover])
      expect(html).toMatch(
        new RegExp(`<button[^>]*class="linklike[^>]*><span>${p.firstName} ${p.lastName}</span></button>`),
      );
  });
});

describe('article paragraph layout', () => {
  it('renders paragraphs separately and keeps named people clickable in each', () => {
    const league = createLeague({ seed: 'article-paragraphs' });
    deliverMail(league);
    const p = Object.values(league.players).find((p) => p.teamId === league.userTeamId)!;
    const name = `${p.firstName} ${p.lastName}`;
    const message = {
      ...league.inbox![0],
      id: `press:${league.season}:10:division:0`,
      body: `${name} opened the scoring.\n\n${name} finished with two touchdowns.`,
      actions: [{ kind: 'player' as const, playerId: p.id }],
    };
    const [thread] = threads([message]);
    const html = renderToStaticMarkup(
      <Folded
        league={league}
        t={thread}
        needs={new Set()}
        index={nameIndex(league)}
        act={() => {}}
        focusId={message.id}
      />,
    );
    expect(html.match(/class="inbox-body"/g)).toHaveLength(2);
    expect(html.match(new RegExp(`<button[^>]*class="linklike"[^>]*>${name}</button>`, 'g'))).toHaveLength(2);
  });
});

describe('SNN deal evidence', () => {
  it('lists each return and links the named player and clubs', () => {
    const league = createLeague({ seed: 'snn-deal-table' });
    deliverMail(league);
    const p = Object.values(league.players).find((p) => p.teamId === 1)!;
    const name = `${p.firstName} ${p.lastName}`;
    const message = {
      ...league.inbox![0],
      id: `press:${league.season}:7:trade:test`,
      tradeReport: {
        exchanges: [
          { teamId: 2, receives: `${p.position} ${name}` },
          { teamId: 1, receives: '2028 first-round pick' },
        ],
        rumors: [],
      },
    };
    const html = renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html).toContain('Receives');
    expect(html).toContain('2028 first-round pick');
    expect(html).toMatch(new RegExp(`<button[^>]*class="linklike"[^>]*>${name}</button>`));
  });
});

describe('mail from another club', () => {
  const l = createLeague({ seed: 'club-colours' });
  const other = (l.userTeamId + 7) % 32;
  const msg = (fromTeamId?: number): InboxMessage => ({
    id: 'x',
    season: l.season,
    phase: 'regular',
    week: 3,
    from: fromTeamId === undefined ? 'Maureen Rose, Director of scouting' : 'Somewhere front office',
    category: 'trades',
    subject: 's',
    body: 'b',
    read: false,
    actions: [],
    fromTeamId,
  });
  it('shows mail from another club in its colours with its abbreviation', () => {
    expect(clubOf(l, msg(other))?.id).toBe(other);
    const html = renderToStaticMarkup(<SenderAvatar league={l} m={msg(other)} initials="SF" />);
    expect(html).toContain(`>${l.teams[other].abbrev}<`);
    expect(html.toLowerCase()).toContain(`background:${badgeOn(l.teams[other].colors[0]).bg.toLowerCase()}`);
  });
  it('keeps our own staff, and our own club, in the category colours', () => {
    expect(clubOf(l, msg())).toBeNull();
    expect(clubOf(l, msg(l.userTeamId))).toBeNull();
    const html = renderToStaticMarkup(<SenderAvatar league={l} m={msg()} initials="MR" />);
    expect(html).toContain('>MR<');
    expect(html).toContain('cat-trades');
  });
  it('keeps every club’s initials readable', () => {
    for (const t of l.teams) {
      const { bg, ink } = badgeOn(t.colors[0]);
      expect(contrast(bg, ink)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('the head coach’s rundown', () => {
  it('lists our key players and prospects as links', () => {
    const league = createLeague({ seed: 'onboarding-card' });
    deliverMail(league);
    const m = league.inbox!.find((x) => x.id.startsWith('rundown:'))!;
    const html = renderToStaticMarkup(<MailCards league={league} message={m} />);
    for (const id of [...m.rundown!.offense, ...m.rundown!.defense, ...m.rundown!.prospects])
      expect(html).toContain(league.players[id].lastName);
    expect(html).toContain('Prospects to watch');
  });
});

describe('SNN’s offseason front-office digest', () => {
  it('shows the changes grouped, with clubs and GMs linked', () => {
    const l = createLeague({ seed: 'digest-card' });
    const [a, b] = [1, 2].map((i) => (l.userTeamId + i) % 32);
    const gm = l.gms[l.teams[a].gmId!];
    const message: InboxMessage = {
      id: `leadership-phase:${l.season}:resign:1-2`,
      season: l.season,
      phase: 'resign',
      week: 0,
      from: 'SNN league desk',
      category: 'league',
      subject: 'Front-office carousel: 1 GM out, 1 on the hot seat',
      body: 'b',
      read: false,
      actions: [],
      carousel: [
        { group: 'out', teamId: a, gmId: gm.id, name: `${gm.firstName} ${gm.lastName}`, line: 'let go after 3–14' },
        { group: 'hotSeat', teamId: b, name: 'Pat Doe', line: 'prove-it season' },
      ],
    };
    const html = renderToStaticMarkup(<MailCards league={l} message={message} />);
    expect(html).toContain('Out');
    expect(html).toContain('Hot seat');
    expect(html).not.toContain('Hired');
    expect(html).toContain('let go after 3–14');
    expect(html).toContain(l.teams[a].name);
    expect(html).toContain(gm.lastName);
  });
});

describe('a GM in the mail', () => {
  const base = (l: League, extra: Partial<InboxMessage>): InboxMessage => ({
    id: `gm-note:${l.season}`,
    season: l.season,
    phase: 'regular',
    week: 3,
    from: 'SNN league desk',
    category: 'league',
    subject: 's',
    body: 'b',
    read: false,
    actions: [],
    ...extra,
  });
  it('shows a GM’s name as a link with his line under it', () => {
    const l = createLeague({ seed: 'gm-note' });
    const gm = l.gms[l.teams[(l.userTeamId + 1) % 32].gmId!];
    const html = renderToStaticMarkup(
      <MailCards league={l} message={base(l, { gmNotes: [{ gmId: gm.id, line: 'He likes a straight swap.' }] })} />,
    );
    expect(html).toContain(gm.lastName);
    expect(html).toContain('linklike');
    expect(html).toContain('He likes a straight swap.');
    expect(html).toContain('GM, ');
  });
  it('carries the fragment on the digest’s hired row and the notes', () => {
    const l = createLeague({ seed: 'digest-card' });
    const a = (l.userTeamId + 1) % 32;
    const gm = l.gms[l.teams[a].gmId!];
    const line = `new GM, ${reputation(l, gm, 'fragment')}`;
    const html = renderToStaticMarkup(
      <MailCards
        league={l}
        message={base(l, {
          id: `leadership-phase:${l.season}:resign:1-2`,
          phase: 'resign',
          week: 0,
          subject: 'Front-office carousel: 1 hired',
          carousel: [{ group: 'hired', teamId: a, gmId: gm.id, name: 'x', line }],
          gmNotes: [{ gmId: gm.id, line: reputation(l, gm, 'fragment') }],
        })}
      />,
    );
    expect(html).toContain(line.replace(/'/g, '&#x27;'));
  });
});

describe('outlet badges', () => {
  it.each([
    ['SNN league desk', 'SNN'],
    ['SNN — Sports News Network', 'SNN'],
    ['The Arena Gazette', 'GAZ'],
    ['League office', 'LO'],
    ['The owner', 'OWN'],
    ['SNN', 'SNN'],
    ['Front office', 'FO'],
    ['Coaching staff', 'CS'],
    ['Scouting department', 'SCT'],
    ['Director of scouting', 'DIR'],
    ['Medical staff', 'MED'],
    ['Your players', 'PLY'],
  ])('draws %s as %s', (from, badge) => expect(sender(from).initials).toBe(badge));
  it('keeps people’s initials', () => expect(sender('Nick Holland, Director of scouting').initials).toBe('NH'));
});

describe('the director’s advice card', () => {
  const l = createLeague({ seed: 'advice-card' });
  const theirs = Object.values(l.players).find((p) => p.teamId !== null && p.teamId !== l.userTeamId)!;
  const ours = Object.values(l.players).filter((p) => p.teamId === l.userTeamId);
  const buy = {
    kind: 'buy' as const,
    playerId: theirs.id,
    teamId: theirs.teamId,
    name: `${theirs.firstName} ${theirs.lastName}`,
    position: theirs.position,
    why: 'A starter at our weakest spot.',
    price: 'likely a 4th',
  };
  const sell = {
    kind: 'sell' as const,
    playerId: ours[0].id,
    teamId: l.userTeamId,
    name: `${ours[0].firstName} ${ours[0].lastName}`,
    position: ours[0].position,
    why: 'Two clubs have asked about him.',
    price: 'likely a 6th',
    partnerId: theirs.teamId!,
  };
  const message = (rows: AdviceRow[]): InboxMessage => ({
    id: `advice:${l.season}:w6`,
    season: l.season,
    phase: 'regular',
    week: 6,
    from: 'Scouting department',
    category: 'trades',
    subject: 's',
    body: 'b',
    read: false,
    actions: [],
    advice: { lean: 'targeted', rows },
  });
  it('shows each pick with its reason, ballpark and button', () => {
    const html = renderToStaticMarkup(<MailCards league={l} message={message([buy, sell])} />);
    expect(html).toContain(theirs.lastName);
    expect(html).toContain('A starter at our weakest spot.');
    expect(html).toContain('likely a 4th');
    expect(html).toContain('Trade for');
    expect(html).toContain('Trade away');
    expect(html.match(/Open talks/g)).toHaveLength(2);
  });
  it('drops the button, not the row, once a player has moved on', () => {
    const moved = { ...buy, teamId: (theirs.teamId! + 1) % 32 };
    const html = renderToStaticMarkup(<MailCards league={l} message={message([moved])} />);
    expect(html).toContain(theirs.lastName);
    expect(html).not.toContain('Open talks');
    expect(adviceDraft(l, moved)).toBeNull();
  });
  it('drops the talks button once the trade window has closed', () => {
    const closed = createLeague({ seed: 'advice-card' });
    closed.phase = 'complete';
    expect(adviceDraft(closed, buy)).toBeNull();
  });
  it('loads the trade table with the pick', () => {
    expect(adviceDraft(l, buy)).toEqual({
      partnerId: theirs.teamId,
      mine: { players: [], picks: [] },
      theirs: { players: [theirs.id], picks: [] },
    });
    expect(adviceDraft(l, sell)).toEqual({
      partnerId: theirs.teamId,
      mine: { players: [ours[0].id], picks: [] },
      theirs: { players: [], picks: [] },
    });
  });
});

describe('the Gazette’s numbers card', () => {
  it('sets its table headings in the display font, like every other card heading', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.gazette-table h4 \{[^}]*font-family: var\(--font-display\)/);
    // The only serif in the interface is the one painted on the field (`--font-field`).
    expect(css).not.toMatch(/font-family:[^;]*(Georgia|Times New Roman)/);
  });
  it('shows each table with links, values and our row marked', () => {
    const l = createLeague({ seed: 'gazette-card' });
    const qb = Object.values(l.players).find((p) => p.position === 'QB' && p.teamId !== null)!;
    const other = (l.userTeamId + 1) % 32;
    const message: InboxMessage = {
      id: `gazette:${l.season}:w4`,
      season: l.season,
      phase: 'regular',
      week: 4,
      from: 'The Arena Gazette',
      category: 'league',
      subject: 's',
      body: 'b',
      read: false,
      actions: [],
      gazette: {
        edition: 'w4',
        tables: [
          {
            title: 'Offense: EPA per play',
            unit: 'epa',
            rows: [
              { teamId: other, name: l.teams[other].name, value: 0.214, rank: 1 },
              { teamId: l.userTeamId, name: l.teams[l.userTeamId].name, value: -0.05, rank: 20 },
            ],
          },
          {
            title: 'Quarterbacks: EPA per dropback',
            unit: 'perDropback',
            players: true,
            rows: [
              { teamId: qb.teamId!, playerId: qb.id, name: `${qb.firstName} ${qb.lastName}`, value: 0.31, rank: 1 },
            ],
          },
        ],
      },
    };
    const html = renderToStaticMarkup(<MailCards league={l} message={message} />);
    expect(html).toContain('Offense: EPA per play');
    expect(html).toContain('0.21');
    expect(html).toContain('−0.05');
    expect(html).toContain('is-user');
    expect(html).toContain(qb.lastName);
    expect(html).toContain('Quarterbacks: EPA per dropback');
    // Between jobs, no club is ours.
    endGmAppointment(l, l.userGmId, 'dismissed');
    expect(renderToStaticMarkup(<MailCards league={l} message={message} />)).not.toContain('is-user');
  });
});

describe('a letter with sections', () => {
  it('draws each section with its rows, names linked and notes beneath', () => {
    const league = createLeague({ seed: 'sections' });
    const [a, b] = Object.values(league.players).filter((p) => p.teamId === league.userTeamId);
    const m: InboxMessage = {
      id: 'locker:2028:camp',
      season: league.season,
      phase: 'preseason',
      week: 0,
      from: 'Coach, Head coach',
      category: 'staff',
      subject: 'The room',
      body: 'Quiet room.',
      read: true,
      actions: [],
      sections: [
        {
          title: 'Mentoring',
          columns: ['Player', 'How it is going'],
          rows: [{ playerId: a.id, cells: [`${a.firstName} ${a.lastName}`, 'learning well'], note: 'A good fit.' }],
        },
        {
          title: 'Friction',
          lead: 'One to watch.',
          rows: [{ playerId: b.id, cells: [`${b.firstName} ${b.lastName}`] }],
        },
      ],
    };
    const html = renderToStaticMarkup(<MessageBody league={league} m={m} index={nameIndex(league)} act={() => {}} />);
    expect(html).toContain('Mentoring');
    expect(html).toContain('Friction');
    expect(html).toContain('One to watch.');
    expect(html).toContain('A good fit.');
    expect(html).toContain('learning well');
    // Each row's name is a player link (a button that opens his card), not plain text.
    expect(html).toMatch(new RegExp(`class="linklike"[^>]*><span>${a.position} ${a.firstName} ${a.lastName}`));
    expect(html).toMatch(new RegExp(`class="linklike"[^>]*><span>${b.position} ${b.firstName} ${b.lastName}`));
  });
});

describe('the contracts letter', () => {
  let base = '';
  const resign = (): League => {
    if (!base) {
      const l = createLeague({ seed: 'contract-ui' });
      simToEndOfSeason(l);
      deliverMail(l);
      beginOffseason(l);
      deliverMail(l);
      base = JSON.stringify(l);
    }
    return JSON.parse(base);
  };
  const letter = (l: League) => l.inbox!.find((m) => m.id.startsWith('expiring:'))!;
  const html = (l: League) =>
    renderToStaticMarkup(
      <MessageBody league={l} m={letter(l)} index={nameIndex(l)} act={() => {}} onNegotiate={() => {}} />,
    );

  it('offers sign, tag, let walk and negotiate on an undecided row', () => {
    const l = resign();
    const out = html(l);
    expect(out).toContain('Sign at ask');
    expect(out).toContain('Let walk');
    expect(out).toContain('Negotiate');
    expect(out).toMatch(/Tag \$/);
  });

  it('shows what happened once a row is decided', () => {
    const l = resign();
    const [p] = expiringPlayers(l, l.userTeamId);
    setLettingWalk(l, p.id, true);
    expect(html(l)).toContain('Letting him walk');
    expect(html(l)).toContain('Keep talking');
  });

  it("disables Sign at ask with the reason when it won't fit", () => {
    const l = resign();
    // Spend the cap: a huge dead-money charge this season leaves no room.
    l.teams[l.userTeamId].deadMoney.push({ season: l.season, amount: 400000, playerId: -1, note: 'test' });
    const out = html(l);
    expect(out).toMatch(
      /disabled=""[^>]*title="[^"]+"[^>]*>Sign at ask|title="[^"]+"[^>]*disabled=""[^>]*>Sign at ask/,
    );
  });
});

describe('the staff contracts letter', () => {
  it('offers Let go beside Extend, with a call on each, while the window is open', () => {
    const l = createLeague({ seed: 'staff-letgo' });
    simToEndOfSeason(l);
    deliverMail(l);
    beginOffseason(l);
    deliverMail(l);
    const m = l.inbox!.find((x) => x.id.startsWith(`staff:${l.season}:deals`));
    if (!m) return;
    const out = renderToStaticMarkup(<MessageBody league={l} m={m} index={nameIndex(l)} act={() => {}} />);
    expect(out).toContain('Let go');
    expect(out).toMatch(
      /Worth the raise|Keep him|Fair price|budget|better for the money|better on the market|steep raise|owner/,
    );
  });

  it('asks before letting the head coach go', () => {
    const l = createLeague({ seed: 'staff-letgo' });
    const c = Object.values(l.coaches).find((x) => x.teamId === l.userTeamId && x.role === 'headCoach')!;
    const out = renderToStaticMarkup(
      <Person
        confirming
        row={{
          key: 'c',
          kind: 'coach',
          id: c.id,
          person: c,
          name: `${c.firstName} ${c.lastName}`,
          title: 'Head coach',
          age: c.age,
          ratings: [],
          salary: 1000,
          ask: 1000,
          letGo: { go: () => {}, confirm: "You'll need a new head coach before camp." },
        }}
      />,
    );
    expect(out).toContain(`Let ${c.firstName} ${c.lastName} go?`);
    expect(out).toContain('need a new head coach before camp.');
  });

  it("disables Let go with the reason when he can't be let go", () => {
    const l = createLeague({ seed: 'staff-letgo' });
    const c = Object.values(l.coaches).find((x) => x.teamId === l.userTeamId && x.role === 'headCoach')!;
    const out = renderToStaticMarkup(
      <Person
        row={{
          key: 'c',
          kind: 'coach',
          id: c.id,
          person: c,
          name: 'X',
          title: 'Head coach',
          age: c.age,
          ratings: [],
          salary: 1000,
          ask: 1000,
          letGo: { go: () => {}, problem: 'The owner wants him kept.' },
        }}
      />,
    );
    expect(out).toMatch(
      /disabled=""[^>]*title="The owner wants him kept."|title="The owner wants him kept."[^>]*disabled=""/,
    );
  });
});

describe('the all-clear for a concussion his first test cleared', () => {
  it('offers to sit him this week, then to play him after all, until the week is played', () => {
    const league = createLeague({ seed: 'inbox-quick-clear' });
    deliverMail(league);
    const p = Object.values(league.players).find((x) => x.teamId === league.userTeamId && x.position === 'WR')!;
    const week = league.week;
    applyInjury(league, p, {
      type: 'concussion',
      severity: 'minor',
      weeksRemaining: 1,
      estimate: [0, 1],
      season: league.season,
      week,
      where: 'game',
      protocol: { clear: 1, symptoms: 0, setbacks: 0 },
    });
    playWeek(league);
    deliverMail(league);
    const message = league.inbox!.find((m) => m.id === `cleared:${league.season}:${week}:${p.id}:concussion`)!;
    const html = () => renderToStaticMarkup(<MailCards league={league} message={message} />);
    expect(html()).toContain('Sit him this week');
    sitAfterClear(league, p, true);
    expect(html()).toContain('Play him after all');
    playWeek(league);
    expect(html()).not.toMatch(/Sit him this week|Play him after all/);
  });

  it('a man you sat stays out with his new club, and leaves your letter', () => {
    const league = createLeague({ seed: 'inbox-quick-clear' });
    deliverMail(league);
    const p = Object.values(league.players).find((x) => x.teamId === league.userTeamId && x.position === 'WR')!;
    const week = league.week;
    applyInjury(league, p, {
      type: 'concussion',
      severity: 'minor',
      weeksRemaining: 1,
      estimate: [0, 1],
      season: league.season,
      week,
      where: 'game',
      protocol: { clear: 1, symptoms: 0, setbacks: 0 },
    });
    playWeek(league);
    deliverMail(league);
    const message = league.inbox!.find((m) => m.id === `cleared:${league.season}:${week}:${p.id}:concussion`)!;
    sitAfterClear(league, p, true);
    setTeam(league, p, (league.userTeamId + 1) % league.teams.length);
    expect(isAvailable(p)).toBe(false);
    expect(renderToStaticMarkup(<MailCards league={league} message={message} />)).not.toMatch(
      /Sit him this week|Play him after all/,
    );
  });
});

describe('the head coach’s weekly letter on screen', () => {
  /** A step with a man asking, a room turned and a request waiting: the three kinds of row in one letter. */
  function weekLetter() {
    const l = createLeague({ seed: 'coach-letter-ui' });
    const p = activeRoster(l, l.userTeamId)[0];
    p.morale = { level: -4, talk: { club: l.userTeamId, ask: { cause: 'snaps', at: l.moraleAt! } } };
    const s = requestMeeting(l, 'DL')!;
    deliverMail(l);
    const m = l.inbox!.find((x) => x.id.startsWith('coach:'))!;
    return { l, p, s, m };
  }
  const show = (l: League, m: InboxMessage) =>
    renderToStaticMarkup(
      <>
        <MailCards league={l} message={m} />
        <MailSections league={l} sections={m.sections ?? []} />
      </>,
    );

  it('gives every person row a face and a linked name', () => {
    const { l, p, m } = weekLetter();
    const html = show(l, m);
    const rows = m.sections!.flatMap((s) => s.rows);
    // Written as a letter: a paragraph a matter, or one line for a man still waiting.
    expect(html.match(/class="coach-letter-(item|wait)"/g)).toHaveLength(rows.length);
    const faced = rows.filter((r) => r.playerId !== undefined || r.coachId !== undefined);
    expect(faced.length).toBeGreaterThan(0);
    expect(html.match(/class="coach-letter-face"/g)).toHaveLength(faced.length);
    // His name opens his card: a link, with his position.
    expect(html).toMatch(new RegExp(`class="linklike"><span>[^<]*${p.lastName}`));
  });

  it('shows a man’s answers in his row, and no card for the coach’s meeting', () => {
    const { l, m } = weekLetter();
    const html = show(l, m);
    expect(html).toContain('Reassure him');
    expect(html).not.toContain('Go ahead');
    expect(html).not.toContain('You went ahead');
  });

  it('renders no rating anywhere in the letter', () => {
    const { l, m } = weekLetter();
    const html = show(l, m);
    // Overall and potential never print; a ratings table or a "Pot"/"Ovr" label would be a leak.
    expect(html).not.toMatch(/\bOvr\b|\bPot\b|\bOVR\b|potential|rating/i);
    // The screen contract (ui.test.ts) bars the truth in source: the new code reads none of it.
    const src = readFileSync('src/ui/mail.tsx', 'utf8') + readFileSync('src/ui/meetings.tsx', 'utf8');
    expect(src).not.toMatch(/\b(p|player)\.ratings\b|\bplayerOvr\b|\.potential\b/);
  });
});

describe('the benching rows on screen', () => {
  /** The club's QB1 sat for the QB2: his ask is filed in the week's letter. */
  function benchLetter() {
    const l = createLeague({ seed: 'bench-letter-ui' });
    const team = l.teams[l.userTeamId];
    setJobs(l);
    team.autoDepth = false;
    const q = team.depthChart.QB.map((id) => l.players[id]);
    team.depthChart.QB = [q[1].id, q[0].id, ...team.depthChart.QB.slice(2)];
    benchKickoff(l);
    moraleAdvance(l, moraleClock(l, true));
    l.week++;
    deliverMail(l);
    const m = l.inbox!.find((x) => x.id.startsWith('coach:'))!;
    return { l, q, m };
  }
  const show = (l: League, m: InboxMessage) =>
    renderToStaticMarkup(<MailSections league={l} sections={m.sections ?? []} />);

  it('shows his four answers with the other man named on the last, and his face and quote', () => {
    const { l, q, m } = benchLetter();
    const html = show(l, m);
    for (const label of ['You&#x27;re back in next week', 'It was just this week', 'Earn it back'])
      expect(html).toContain(label);
    expect(html).toContain(`It&#x27;s ${q[1].lastName}&#x27;s job now`);
    expect(html).not.toContain('Reassure him');
    expect(html).toMatch(/class="coach-letter-face"/);
  });

  it('after your answer the row says what you told him, and the buttons are gone', () => {
    const { l, q, m } = benchLetter();
    answerBench(l, q[0].id, 'earn');
    const html = show(l, m);
    expect(html).toContain('You told him to earn it back.');
    expect(html).not.toContain('Your answer');
  });

  it('the reminder has Put him back and Leave it, and says what became of it afterwards', () => {
    const l = createLeague({ seed: 'bench-restore-ui' });
    const team = l.teams[l.userTeamId];
    setJobs(l);
    team.autoDepth = false;
    const q = team.depthChart.QB.map((id) => l.players[id]);
    q[0].injury = {
      type: 'hamstring',
      severity: 'moderate',
      weeksRemaining: 1,
      estimate: [1, 2],
      season: l.season,
      week: l.week,
      where: 'game',
    };
    team.depthChart.QB = [q[1].id, q[2].id, q[0].id];
    benchKickoff(l);
    delete q[0].injury;
    moraleAdvance(l, moraleClock(l, true));
    l.week++;
    deliverMail(l);
    const m = l.inbox!.find((x) => x.id.startsWith('coach:'))!;
    const html = show(l, m);
    expect(html).toContain('Put him back');
    expect(html).toContain('Leave it');
    dismissReminder(l, q[0].id);
    const after = show(l, m);
    expect(after).not.toContain('Put him back</button>');
    expect(after).toContain('You left him where he is.');
  });
});

describe("the director's letter on former people", () => {
  it('gives a coach row his face and a name that opens his card, retired or not', () => {
    const l = createLeague({ seed: 'former-ui' });
    const [a, b] = Object.values(l.coaches).slice(0, 2);
    delete l.coaches[b.id];
    l.retiredCoaches[b.id] = b;
    const row = (id: number) => ({ coachId: id, cells: ['', 'Retired', 'Retired'], note: 'Note.' });
    const html = renderToStaticMarkup(
      <MailSections
        league={l}
        sections={[{ title: 'Your former people', layout: 'report', rows: [row(a.id), row(b.id)] }]}
      />,
    );
    expect(html.match(/class="mail-face"/g)).toHaveLength(2);
    for (const c of [a, b]) expect(html).toContain(`>${c.firstName} ${c.lastName}</button>`);
  });
});
