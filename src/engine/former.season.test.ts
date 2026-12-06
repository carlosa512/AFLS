/**
 * Four seasons and their offseasons with the mail filed as the game files it, then the director's "where are they now"
 * letters and notes read together (spec `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`, "Checks"): at
 * most one note a step and `NOTES.perYear` a league year, none in the letter's step, three to six rows a letter once
 * your GM has history, nothing covered twice, every sentence to the house rules and none twice in a league year. And
 * the league plays the same with mail filed or never filed: a letter reads the league and moves nothing. Slow (eight
 * seasons of sims), so it lives apart from the fast tests. Your GM moves to another team before the third season.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { employed } from './employment';
import { endGmAppointment } from './gm';
import { LETTER, NOTES } from './formerMail';
import { keyPeople, type KeyPerson } from './formerPeople';
import { createLeague } from './generate';
import { deliverMail } from './inbox';
import { acceptGmOffer, beginGmSearch, pendingGmOffers } from './leadership';
import { playWeek } from './league';
import { letterBreaks } from './letterRules';
import { advanceOffseason, beginOffseason } from './offseason';
import type { InboxMessage, League } from './types';
import { sentencesOf } from './voice';

const SEED = 'former-season';
const SEASONS = 4;

/** A breath for the runner between steps: a worker that plays seasons without one cannot report in. */
const tick = () => new Promise((done) => setTimeout(done, 0));
const dupes = (xs: string[]) => {
  const n = new Map<string, number>();
  for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n].filter(([, c]) => c > 1).map(([s, c]) => `${c}x ${s}`);
};

/** Every former letter and note filed, kept as it was filed (a full inbox evicts old mail). */
let filed: InboxMessage[];
let first: number;
/** The team your GM ran first, before he moved, and his key people at the end. */
let old: number;
let keyAtEnd: KeyPerson[];
const scoresBy: Record<'mail' | 'quiet', string[]> = { mail: [], quiet: [] };

async function play(mail: boolean): Promise<League> {
  const l = createLeague({ seed: SEED });
  first = l.season;
  const seen = new Set<string>();
  const file = () => {
    deliverMail(l);
    for (const m of l.inbox ?? [])
      if (m.id.startsWith('former:') && !seen.has(m.id)) {
        seen.add(m.id);
        filed.push(structuredClone(m));
      }
  };
  if (mail) file();
  let moved = false;
  for (let i = 0; i < 200 && l.season < first + SEASONS; i++) {
    // Your GM takes another team's job at the start of the third league year, so the letters follow him there.
    if (!moved && l.phase === 'resign' && l.season === first + 2) {
      moved = true;
      old = l.userTeamId;
      const target = (old + 5) % l.teams.length;
      endGmAppointment(l, l.userGmId, 'dismissed');
      endGmAppointment(l, l.teams[target].gmId!, 'dismissed');
      beginGmSearch(l);
      l.leadership.search!.offers = [{ teamId: target, through: l.season + 3, expiresRound: 2 }];
      acceptGmOffer(l, target);
      if (mail) file();
      continue;
    }
    if (l.phase === 'complete') {
      scoresBy[mail ? 'mail' : 'quiet'].push(
        l.games
          .filter((g) => g.season === l.season && g.result)
          .map((g) => `${g.week}:${g.homeId}-${g.awayId}:${g.result!.homeScore}-${g.result!.awayScore}`)
          .sort()
          .join(','),
      );
    }
    if (l.phase === 'resign' && pendingGmOffers(l)) {
      const offers = l.leadership.search!.offers;
      acceptGmOffer(l, (offers.find((o) => o.teamId === l.userTeamId) ?? offers[0]).teamId);
    } else if (l.phase === 'regular' || l.phase === 'playoffs') playWeek(l);
    else if (l.phase === 'complete') beginOffseason(l);
    else advanceOffseason(l, { autoUser: true });
    if (!employed(l) && !pendingGmOffers(l)) break;
    if (mail) file();
    await tick();
  }
  if (mail) keyAtEnd = keyPeople(l);
  return l;
}

const letters = () => filed.filter((m) => /^former:\d+$/.test(m.id));
const notes = () => filed.filter((m) => m.id.includes(':n:'));
const stepOf = (m: InboxMessage) => `${m.season}:${m.phase}:${m.week}`;

beforeAll(async () => {
  filed = [];
  await play(true);
  await play(false);
}, 3_600_000);

describe('where are they now, over four seasons', () => {
  it('files at most one note a step and the yearly cap, none in the letter step', () => {
    expect(dupes(notes().map(stepOf))).toEqual([]);
    const perYear = new Map<number, number>();
    for (const m of notes()) perYear.set(m.season, (perYear.get(m.season) ?? 0) + 1);
    for (const n of perYear.values()) expect(n).toBeLessThanOrEqual(NOTES.perYear);
    const letterSteps = new Set(letters().map(stepOf));
    expect(notes().filter((m) => letterSteps.has(stepOf(m)))).toEqual([]);
  });

  it('writes one letter a season at most, with three to six rows once your GM has history', () => {
    expect(dupes(letters().map((m) => m.id))).toEqual([]);
    for (const m of letters()) {
      const rows = m.sections![0].rows.length;
      expect(rows).toBeLessThanOrEqual(LETTER.max);
      if (m.season >= first + 2) expect(rows, m.id).toBeGreaterThanOrEqual(LETTER.min);
    }
  });

  it('covers nothing twice', () => {
    expect(dupes(filed.flatMap((m) => (m.covered ?? []).filter((k) => !k.includes(':n:'))))).toEqual([]);
  });

  it('keeps to the house rules, no sentence twice in a league year', () => {
    const texts = filed.flatMap((m) => [m.body, ...(m.sections ?? []).flatMap((s) => s.rows.map((r) => r.note ?? ''))]);
    expect(texts.flatMap((t) => letterBreaks(t).map((b) => `${b}: ${t}`))).toEqual([]);
    for (let s = first; s < first + SEASONS; s++) {
      const year = filed.filter((m) => m.season === s);
      const said = year.flatMap((m) => [
        ...sentencesOf(m.body),
        ...(m.sections ?? []).flatMap((x) => x.rows.flatMap((r) => sentencesOf(r.note))),
      ]);
      expect(dupes(said), `season ${s}`).toEqual([]);
    }
  });

  it('moves nothing: the games are the same with mail filed or never filed', () => {
    expect(scoresBy.mail.length).toBeGreaterThan(0);
    expect(scoresBy.mail).toEqual(scoresBy.quiet);
  });

  it('follows your GM to his new job: the players he left behind stay his key people', () => {
    expect(keyAtEnd.some((k) => k.teamId === old)).toBe(true);
  });

  it('has something to say', () => {
    expect(filed.length).toBeGreaterThan(0);
  });
});
