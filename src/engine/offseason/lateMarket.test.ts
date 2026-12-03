import { describe, expect, it } from 'vitest';
import { buildContract, capHit } from '../finance/contract';
import { createLeague } from '../generate';
import { simToEndOfSeason } from '../league';
import { playerOvr } from '../positions';
import { Rng } from '../rng';
import type { League, Player } from '../types';
import {
  aiFreeAgencyDay,
  bankBuys,
  CLEARING_DAY,
  clearingFloor,
  fillReserve,
  fitOffer,
  fundedRoom,
  CAMP_CUSHION,
  inSeasonReserve,
  isYoungStar,
  spendable,
  YOUNG_PROVE_IT_YEARS,
  KEEP_MIN,
  depthOutlooks,
  lastCallTakes,
  needGain,
  swapGain,
  winNow,
} from './ai';
import { teamOutlook } from '../outlook';
import { capHit as hitOf } from '../finance/contract';
import { capSheet, releasePreview } from '../finance/cap';
import { leagueMarket, marketApy, minSalary, topMinimum } from '../finance/market';
import { setTeam } from '../roster';
import { squadReserve } from '../personnel/squads';
import { advanceOffseason, beginOffseason, FA_DAYS } from './index';
import { demand, freeAgents, OFFSEASON_ROSTER_MAX, offerValue } from './negotiation';
import { activeRoster } from '../roster';
import { releasePlayer } from '../finance/cap';

/** A league at free agency's last day, after one season. */
const lastDay = (() => {
  const l = createLeague({ seed: 'late-market' });
  simToEndOfSeason(l);
  beginOffseason(l);
  while (l.phase !== 'freeAgency') advanceOffseason(l, { autoUser: true });
  l.faDay = FA_DAYS;
  return JSON.stringify(l);
})();

describe('the late market: a club offers what it can fit', () => {
  const offer = { years: 4, apy: 9_000, bonusPct: 0.3, gtdPct: 0.5, voidYears: 1 };

  it('turns a deal it can’t fit into one year at the room it has', () => {
    expect(fitOffer(offer, 5_200.7, 1_100)).toEqual({ years: 1, apy: 5_200, bonusPct: 0, gtdPct: 0.5, voidYears: 0 });
  });

  it('never offers more than the market deal, nor below the minimum', () => {
    expect(fitOffer(offer, 20_000, 1_100)!.apy).toBe(9_000);
    expect(fitOffer(offer, 900, 1_100)).toBeNull();
  });

  it('signs a wanted free agent on the room left when it beats his walk-away, and not when it doesn’t', () => {
    // The best young free agent left; every AI club but one with no room, and that one with room under his market
    // price (so no market-priced deal fits) but clear of what he'll walk away from, or (in a copy) short of it.
    // What a one-year deal must pay at a club to clear his walk-away there (his valuation is linear in the pay).
    const floorPay = (l: League, p: Player, teamId: number) => {
      const unit = offerValue(l, p, teamId, { years: 1, apy: 1_000, bonusPct: 0, gtdPct: 0.5, voidYears: 0 }) / 1_000;
      return demand(l, p, teamId).walkAway / unit;
    };
    // A club where room clear of his floor is still under his market price: the case this test needs.
    const testable = (l: League, p: Player, teamId: number) =>
      floorPay(l, p, teamId) * 1.03 <= demand(l, p, teamId).market * 0.84;
    // The best young free agent left that some club can test (his walk-away sits near the cut-off at every club, so
    // which one it is depends on the world a season of play leaves).
    const pick = (l: League) =>
      freeAgents(l)
        // A veteran past 28: his fitted deal is the one-year prove-it deal (a young man's runs two, `fitOffer`).
        .filter((p) => !p.injury && p.age >= 29 && p.age <= 31)
        .sort((a, b) => playerOvr(b) - playerOvr(a) || a.id - b.id)
        .find((p) => l.teams.some((t) => t.id !== l.userTeamId && testable(l, p, t.id)))!;
    const setUp = (clubId: number, room: (floor: number, market: number) => number, day = FA_DAYS) => {
      const l: League = JSON.parse(lastDay);
      const p = pick(l);
      l.faDay = day; // after the pick: his walk-away eases with the day
      // He's the only one left on the market, so the club's room is his (a club spends it on the best it wants first).
      for (const q of freeAgents(l)) if (q.id !== p.id) q.retired = true;
      for (const t of l.teams) {
        if (t.id === l.userTeamId) continue;
        const d = demand(l, p, t.id);
        // Far enough under for the rest that no single cut could cover a deal.
        const want = t.id === clubId ? room(floorPay(l, p, t.id), d.market) : -100_000;
        // A signing gets back the minimum his open spot held (2026-11-18), so the room set here is less that minimum.
        const back = fillReserve(l, t.id) > 0 ? topMinimum(l.caps[l.season]) : 0;
        t.deadMoney.push({
          season: l.season,
          amount: Math.round(spendable(l, t.id) - (want - back)),
          playerId: -1,
          note: 'test',
        });
      }
      aiFreeAgencyDay(l, new Rng('late'));
      return l.players[p.id];
    };
    const l: League = JSON.parse(lastDay);
    let signed = false;
    for (const t of l.teams) {
      if (t.id === l.userTeamId) continue;
      // Room clear of his floor at this club but under his market price; a club where no such room exists can't test it.
      if (!testable(l, pick(l), t.id)) continue;
      const got = setUp(t.id, (floor) => floor * 1.03);
      if (got.teamId !== t.id) continue;
      // 2026-11-15: the lineup lean and camp battles: a club with a contract it could cut makes room for a market deal
      // (here a two-year one at $27M of cap against $23.5M of room), which is the cut-for-room path and not this one.
      // The scene is a club that signed him on the room it had.
      if (capHit(got.contract!, l.season) > floorPay(l, pick(l), t.id) * 1.03 + 1) continue;
      signed = true;
      expect(got.contract!.length).toBe(1);
      // Room short of his walk-away before day 3: never a deal below it.
      const short = setUp(t.id, (floor) => floor * 0.8, CLEARING_DAY - 1);
      if (short.teamId !== null) {
        const l2: League = JSON.parse(lastDay);
        expect(capHit(short.contract!, l2.season)).toBeGreaterThanOrEqual(0.9 * demand(l2, pick(l2), t.id).walkAway);
      }
      // From day 3 the market has shown its hand: the best offer made for him, at least half his walk-away, signs him.
      const cleared = setUp(t.id, (floor) => floor * 0.7, CLEARING_DAY);
      expect(cleared.teamId).toBe(t.id);
      // Far under half, still nothing.
      expect(setUp(t.id, (floor) => floor * 0.3, CLEARING_DAY).teamId).toBeNull();
      break;
    }
    expect(signed).toBe(true);
  }, 120_000);
});

describe('the late market runs past day 5', () => {
  /** The draft step from free agency's end: what was left, and the league after. */
  const draftStep = (autoUser: boolean) => {
    const l: League = JSON.parse(lastDay);
    advanceOffseason(l, { autoUser }); // free agency's last day closes: the draft opens
    expect(l.phase).toBe('draft');
    // Eight good starters on AI clubs, cut once free agency has closed: what the late passes have to place.
    const cut = Object.values(l.players)
      .filter((p) => p.teamId !== null && p.teamId !== l.userTeamId && p.contract && !p.injury && p.age <= 29)
      .filter((p) => playerOvr(p) >= 12.5 && playerOvr(p) <= 14)
      .slice(0, 8);
    for (const p of cut) releasePlayer(l, p);
    const starters = (x: League) =>
      freeAgents(x)
        .filter((p) => playerOvr(p) >= 12 && p.age <= 31)
        .map((p) => p.id);
    const left = starters(l);
    const before = activeRoster(l, l.userTeamId).map((p) => p.id);
    advanceOffseason(l, { autoUser });
    return { l, left, after: starters(l), before };
  };

  it('signs most of the starter-quality free agents left after day 5 by the time camp opens', () => {
    const { left, after } = draftStep(true);
    expect(left.length).toBeGreaterThan(5);
    expect(after.length).toBeLessThanOrEqual(0.6 * left.length);
  }, 120_000);

  it('never takes a club past the 90', () => {
    const { l } = draftStep(true);
    for (const t of l.teams) expect(activeRoster(l, t.id).length).toBeLessThanOrEqual(OFFSEASON_ROSTER_MAX);
  }, 120_000);

  it('signs nobody for a club whose front office you run', () => {
    const { l, before } = draftStep(false);
    const drafted = new Set(l.draftClass ?? []);
    const added = activeRoster(l, l.userTeamId).filter(
      (p) => !before.includes(p.id) && !(p.draft && p.draft.season === l.season),
    );
    expect(added.map((p) => p.id).filter((id) => !drafted.has(id))).toEqual([]);
  }, 120_000);
});

describe('spending discipline', () => {
  const offer = { years: 4, apy: 9_000, bonusPct: 0.3, gtdPct: 0.5, voidYears: 1 };

  it('a fitted offer to a 26-year-old runs the young prove-it years; to a 31-year-old one', () => {
    expect(fitOffer(offer, 5_200.7, 1_100, 26)).toEqual({
      years: YOUNG_PROVE_IT_YEARS,
      apy: 5_200,
      bonusPct: 0,
      gtdPct: 0.5,
      voidYears: 0,
    });
    expect(fitOffer(offer, 5_200.7, 1_100, 31)!.years).toBe(1);
  });

  it('a bank club passes on a 30-year-old marginal upgrade but signs a 25-year-old', () => {
    expect(bankBuys(30, 1.2, 1)).toBe(false);
    expect(bankBuys(25, 1.2, 1)).toBe(true);
    expect(bankBuys(30, 2.5, 1)).toBe(true); // a big upgrade, whatever his age
  });
});

describe('the market clears', () => {
  it('clearingFloor: best fitted at least half → that; below half → his walk-away; never under the minimum', () => {
    expect(clearingFloor(10_000, 6_000, 1_000)).toBe(6_000);
    expect(clearingFloor(10_000, 4_000, 1_000)).toBe(10_000);
    expect(clearingFloor(10_000, null, 1_000)).toBe(10_000);
    expect(clearingFloor(1_500, 800, 1_000)).toBe(1_000);
  });

  /** Camp opens: a young star nobody had room for, every AI club with no room at all but one with none past its reserves. */
  const lastCall = () => {
    const l: League = JSON.parse(lastDay);
    l.phase = 'preseason';
    const market = leagueMarket(l);
    const star = Object.values(l.players)
      // Not a quarterback: his price (a world's best young passer asks over 60M) is more than the books of a club with no
      // room carry even stretched, which is a different scene (the star nobody could afford) from the one tested here.
      .filter(
        (p) =>
          p.teamId !== null &&
          p.teamId !== l.userTeamId &&
          p.contract &&
          !p.injury &&
          p.age <= 26 &&
          p.position !== 'QB',
      )
      .sort((a, b) => marketApy(market, b) - marketApy(market, a))[0];
    setTeam(l, star, null);
    star.contract = null;
    for (const q of freeAgents(l)) if (q.id !== star.id) q.retired = true;
    return { l, star };
  };

  it('on the last call a young star signs with a needy club, the minimum its open spot held paying him', () => {
    const { l, star } = lastCall();
    // The needy club: of those with a minimum man to cut, the one whose best man at his spot is the weakest (the
    // first club with a cut held a quarterback he would not displace once the league's young stopped growing alike; 2026-11-14).
    const best = (t: (typeof l.teams)[number]) =>
      Math.max(
        0,
        ...activeRoster(l, t.id)
          .filter((p) => p.position === star.position)
          .map((p) => playerOvr(p)),
      );
    const club = l.teams
      .filter((t) => t.id !== l.userTeamId && fundedRoom(l, t, star.position).cut && fillReserve(l, t.id) > 0)
      .sort((x, y) => best(x) - best(y) || x.id - y.id)[0];
    for (const t of l.teams) {
      if (t.id === l.userTeamId) continue;
      const want = t.id === club.id ? 0 : -100_000;
      t.deadMoney.push({ season: l.season, amount: Math.round(spendable(l, t.id) - want), playerId: -1, note: 'test' });
    }
    const cut = fundedRoom(l, club, star.position).cut!;
    const dead = capSheet(l, club.id, l.season).dead;
    aiFreeAgencyDay(l, new Rng('funded'), { rosterMax: OFFSEASON_ROSTER_MAX, lastCall: true });
    expect(l.players[star.id].teamId).toBe(club.id);
    // A prove-it deal (`fitOffer`: two years for a man 28 or younger, the owner, Nov 8; one for a veteran) when his price
    // fits the club's books but not this year's room; when its books can't carry his price either, the market that
    // passed him by keeps his years at a lower price (`priceToBooks`, 2026-11-18). Which one depends on the world's
    // books (0.5.2: the head coach holding your meetings reshuffled it from the first to the second); both are designed.
    const signed = l.players[star.id].contract!;
    const proveIt = signed.length === (l.players[star.id].age <= 28 ? YOUNG_PROVE_IT_YEARS : 1);
    const pricedToBooks = signed.length > 1 && signed.years[0].base < marketApy(leagueMarket(l), l.players[star.id]);
    expect(proveIt || pricedToBooks).toBe(true);
    // An open spot's minimum comes back with him (2026-11-18): nobody is cut to make room the club already has. A full
    // club swaps its weakest minimum man for him (the next test).
    expect(l.players[cut.id].teamId).toBe(club.id);
    expect(capSheet(l, club.id, l.season).dead).toBe(dead);
  }, 120_000);

  it('in camp a full club swaps its weakest minimum man for a young star, its roster the same size', () => {
    const { l, star } = lastCall();
    const sizes = new Map(l.teams.map((t) => [t.id, activeRoster(l, t.id).length]));
    // Every club full: only a swap can place him.
    aiFreeAgencyDay(l, new Rng('camp'), { rosterMax: 0, lastCall: true });
    const club = l.players[star.id].teamId;
    expect(club).not.toBeNull();
    expect(activeRoster(l, club!).length).toBe(sizes.get(club!));
  }, 120_000);

  it('no club fills its 53rd spot on the last call with a man its staff would put on reserve', () => {
    const { l, star } = lastCall();
    // Best case a week, worst ten: the middle (5.5) puts him on injured reserve, off the 53, the day he signs.
    star.injury = {
      type: 'acl',
      severity: 'severe',
      weeksRemaining: 1,
      estimate: [1, 10],
      season: l.season - 1,
      week: 2,
      where: 'game',
    };
    aiFreeAgencyDay(l, new Rng('camp'), { rosterMax: 0, lastCall: true });
    expect(l.players[star.id].teamId).toBeNull();
    // Nearer healthy, he's worth the spot: the swap still places him.
    star.injury.estimate = [1, 3];
    aiFreeAgencyDay(l, new Rng('camp'), { rosterMax: 0, lastCall: true });
    expect(l.players[star.id].teamId).not.toBeNull();
  }, 120_000);

  it('a swap judges him against the room without the man he replaces: a full QB room still takes a young passer', () => {
    const l: League = JSON.parse(lastDay);
    l.phase = 'preseason';
    const market = leagueMarket(l);
    // The best young quarterback on an AI club, cut: every club's QB room is full, so only a swap can place him.
    const qb = Object.values(l.players)
      .filter((p) => p.position === 'QB' && p.teamId !== null && p.teamId !== l.userTeamId && p.contract && p.age <= 28)
      .filter((p) => !p.injury && marketApy(market, p) >= 0.05 * l.caps[l.season])
      // The weakest priced as elite: a backup's game at a starter's price (the case a full room passed on).
      .sort((a, b) => marketApy(market, a) - marketApy(market, b))[0];
    setTeam(l, qb, null);
    qb.contract = null;
    for (const q of freeAgents(l)) if (q.id !== qb.id) q.retired = true;
    aiFreeAgencyDay(l, new Rng('qb-swap'), { rosterMax: 0, lastCall: true });
    expect(l.players[qb.id].teamId).not.toBeNull();
  }, 120_000);

  it('with no minimum man at his spot, a swap cuts one at a spot it can spare, never below its keep-minimum', () => {
    const { l } = lastCall();
    let seen = 0;
    for (const t of l.teams) {
      for (const pos of ['QB', 'WR', 'OL', 'CB', 'EDGE', 'TE', 'S'] as const) {
        const atSpot = activeRoster(l, t.id).some((p) => p.position === pos && p.contract?.kind === 'minimum');
        const { cut } = fundedRoom(l, t, pos);
        if (atSpot || !cut) continue;
        seen++;
        expect(cut.contract!.kind).toBe('minimum');
        const left = activeRoster(l, t.id).filter((p) => p.position === cut.position).length - 1;
        expect(left).toBeGreaterThanOrEqual(KEEP_MIN[cut.position]);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('swapGain: a backup passer is judged against the room without the minimum man he replaces', () => {
    const { l } = lastCall();
    // 2026-11-16: final review fixes (owner: aim for the average): the minimum deals a new league hands out were refit, and
    // no club's backup passer is on one any more, so none had a minimum quarterback to cut. Each club's lowest rated
    // quarterback behind another goes on a one-year minimum deal (no bonus, so his release leaves no dead money): the
    // scene the test is about, and `seen` asserts it was found.
    const min = minSalary(0, l.caps[l.season]);
    for (const t of l.teams) {
      const qbs = activeRoster(l, t.id)
        .filter((p) => p.position === 'QB')
        .sort((a, b) => playerOvr(a) - playerOvr(b));
      if (qbs.length >= 2)
        qbs[0].contract = buildContract(
          { years: 1, total: min, signingBonus: 0, guaranteedBase: 0, voidYears: 0, escalator: 0 },
          l.season,
          'minimum',
          min,
        );
    }
    let seen = 0;
    for (const t of l.teams) {
      const { cut } = fundedRoom(l, t, 'QB');
      if (!cut || cut.position !== 'QB') continue;
      const depth = depthOutlooks(l, t);
      const wn = winNow(l, t);
      // A passer a point better than the man he'd replace: no gain to a full room, a real one in a swap.
      const ahead = teamOutlook(l, t.id, cut, wn) + 1;
      const fake = { ...cut, id: -1 };
      if (needGain(depth, fake, ahead) > 0) continue;
      seen++;
      expect(swapGain(l, t, depth, fake, ahead, cut)).toBeGreaterThan(0);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('on the last call a free agent takes any deal at his minimum or above (the floor is the pay, not its knocks)', () => {
    const offer = { years: 1, apy: 2_000, bonusPct: 0, gtdPct: 0, voidYears: 0 };
    expect(lastCallTakes(offer, 2_000)).toBe(true);
    expect(lastCallTakes(offer, 2_001)).toBe(false);
  });

  it('never cuts a man promised a deal or one the personnel rules lock', () => {
    const { l } = lastCall();
    // Every AI club: the first ten held no minimum WR to cut once the market and exits reshuffled the world (2026-11-16).
    for (const t of l.teams.filter((x) => x.id !== l.userTeamId)) {
      const first = fundedRoom(l, t, 'WR').cut;
      if (!first) continue;
      first.morale = { ...(first.morale ?? ({} as never)), talk: { club: t.id, promise: { kind: 'deal', made: 0 } } };
      expect(fundedRoom(l, t, 'WR').cut?.id).not.toBe(first.id);
    }
  });

  it('never cuts a young star on a minimum deal: waived after the last pass, he would sit unsigned at kickoff', () => {
    const { l } = lastCall();
    const market = leagueMarket(l);
    let checked = 0;
    // Every AI club: the first ten held no minimum WR to cut once the market and exits reshuffled the world (2026-11-16).
    for (const t of l.teams.filter((x) => x.id !== l.userTeamId)) {
      const first = fundedRoom(l, t, 'WR').cut;
      if (!first) continue;
      // A late-round steal: 26, rated like a star, still on his minimum deal.
      first.age = 26;
      for (const k of Object.keys(first.ratings) as (keyof typeof first.ratings)[]) first.ratings[k] = 18;
      expect(isYoungStar(l, first, marketApy(market, first))).toBe(true);
      expect(fundedRoom(l, t, 'WR').cut?.id).not.toBe(first.id);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('a man cut in a swap joins the castoffs: unsigned by the end of camp, he may leave football', () => {
    const { l, star } = lastCall();
    l.personnel = { ...(l.personnel ?? ({} as never)), enabled: true };
    aiFreeAgencyDay(l, new Rng('camp'), { rosterMax: 0, lastCall: true });
    const club = l.players[star.id].teamId!;
    const cut = l.transactions.filter((t) => t.kind === 'release' && t.teamIds.includes(club)).at(-1);
    expect(cut).toBeDefined();
    const released = l.personnel!.futures?.released ?? [];
    expect(released.some((id) => cut!.text.includes(`${l.players[id].firstName} ${l.players[id].lastName}`))).toBe(
      true,
    );
  }, 120_000);

  it('no funding from a cut that would leave dead money', () => {
    const { l } = lastCall();
    for (const t of l.teams)
      for (const pos of ['QB', 'WR', 'OL', 'CB', 'EDGE'] as const) {
        const { cut } = fundedRoom(l, t, pos);
        if (!cut) continue;
        expect(cut.contract!.kind).toBe('minimum');
        expect(releasePreview(l, cut).thisYear + releasePreview(l, cut).nextYear).toBe(0);
      }
  });

  it('only the stars-only pass breaks a whole reserve, and it looks only at young stars', () => {
    const { l } = lastCall();
    for (const t of l.teams.slice(0, 8)) {
      const half = fundedRoom(l, t, 'WR');
      const all = fundedRoom(l, t, 'WR', 1);
      expect(all.room - half.room).toBeCloseTo((1 - CAMP_CUSHION.share) * inSeasonReserve(l, t.id));
    }
    // A pass for young stars only: a veteran a normal last call would place is left alone.
    const market = leagueMarket(l);
    const old = Object.values(l.players)
      .filter((p) => p.teamId !== null && p.teamId !== l.userTeamId && p.age >= 31 && p.contract && !p.injury)
      .sort((x, y) => marketApy(market, y) - marketApy(market, x))[0];
    setTeam(l, old, null);
    old.contract = null;
    const normal: League = JSON.parse(JSON.stringify(l));
    aiFreeAgencyDay(normal, new Rng('stars'), { rosterMax: 0, lastCall: true });
    expect(normal.players[old.id].teamId).not.toBeNull();
    aiFreeAgencyDay(l, new Rng('stars'), { rosterMax: 0, lastCall: true, starsOnly: true });
    expect(l.players[old.id].teamId).toBeNull();
  }, 120_000);

  it('funding draws at most camp’s share of the in-season reserve (`CAMP_CUSHION`)', () => {
    const { l } = lastCall();
    for (const t of l.teams.slice(0, 8)) {
      const f = fundedRoom(l, t, 'WR');
      const cutPay = f.cut ? hitOf(f.cut.contract!, l.season) : 0;
      // A young star comes before the squad's money: its reserve is his too (`squadReserve`).
      expect(f.room).toBeCloseTo(
        spendable(l, t.id) + squadReserve(l, t.id) + CAMP_CUSHION.share * inSeasonReserve(l, t.id) + cutPay,
      );
      expect(f.cut === null || hitOf(f.cut.contract!, l.season) <= minSalary(30, l.caps[l.season])).toBe(true);
    }
  });

  it('never cuts or signs for your club on the last call', () => {
    const { l } = lastCall();
    const mine = activeRoster(l, l.userTeamId).map((p) => p.id);
    aiFreeAgencyDay(l, new Rng('funded'), { rosterMax: OFFSEASON_ROSTER_MAX, lastCall: true });
    expect(activeRoster(l, l.userTeamId).map((p) => p.id)).toEqual(mine);
  }, 120_000);
});
