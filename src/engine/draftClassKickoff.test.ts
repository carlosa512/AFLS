import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { simToEndOfSeason } from './league';
import { advanceOffseason, beginOffseason } from './offseason';
import { DRAFT_CLASS_SIZE, draftYear, startDraftClass } from './offseason/draft';
import { owedCompCount } from './offseason/comp';
import { inCollege } from './roster';
import { isProspect, SCOUT_POINTS_PER_YEAR, scoutPlayer } from './scouting';

describe('the class arrives at kickoff', () => {
  it('a new league has its class at week 1', () => {
    const l = createLeague({ seed: 'class-kick-1' });
    expect(l.draftClass.length).toBe(DRAFT_CLASS_SIZE);
    for (const id of l.draftClass) expect(isProspect(l.players[id])).toBe(true);
    expect(draftYear(l)).toBe(l.season + 1);
    expect(inCollege(l, l.players[l.draftClass[0]])).toBe(true);
    expect(
      inCollege(
        l,
        l.players[
          Object.keys(l.players)
            .map(Number)
            .find((i) => !l.draftClass.includes(i))!
        ],
      ),
    ).toBe(false);
  });

  it('draftYear is the season in the offseason', () => {
    const l = createLeague({ seed: 'class-kick-1' });
    l.phase = 'draft';
    expect(draftYear(l)).toBe(l.season);
  });

  it('kickoff creates the next class and the new league year creates none', () => {
    const l = createLeague({ seed: 'class-kick-2' });
    const first = [...l.draftClass];
    simToEndOfSeason(l);
    beginOffseason(l);
    expect(l.draftClass).toEqual(first);
    let guard = 0;
    while (l.phase !== 'regular' && guard++ < 20) advanceOffseason(l, { autoUser: true });
    expect(l.phase).toBe('regular');
    expect(l.draftClass.length).toBe(DRAFT_CLASS_SIZE + owedCompCount(l));
    expect(l.draftClass.some((id) => first.includes(id))).toBe(false);
  }, 120_000);

  it('class size counts the frozen comp tally at kickoff', () => {
    const l = createLeague({ seed: 'class-kick-3' });
    const base = { season: l.season, teamId: 0, playerId: 1, round: 5 as const, apy: 1000, to: 1 };
    l.compOwed = [base, base, base];
    expect(owedCompCount(l)).toBe(3);
    startDraftClass(l);
    expect(l.draftClass.length).toBe(DRAFT_CLASS_SIZE + 3);
  });

  it('the same seed makes the same class', () => {
    const a = createLeague({ seed: 'class-kick-4' });
    const b = createLeague({ seed: 'class-kick-4' });
    expect(a.draftClass).toEqual(b.draftClass);
    for (const id of a.draftClass) {
      expect(a.players[id].ratings).toEqual(b.players[id].ratings);
      expect(a.players[id].potential).toBe(b.players[id].potential);
    }
  });

  it('visits reset at kickoff, not at the new league year', () => {
    const l = createLeague({ seed: 'class-kick-5' });
    for (const id of l.draftClass.slice(0, 5)) scoutPlayer(l, id);
    expect(l.scoutPoints).toBe(SCOUT_POINTS_PER_YEAR - 5);
    simToEndOfSeason(l);
    beginOffseason(l);
    expect(l.scoutPoints).toBe(SCOUT_POINTS_PER_YEAR - 5);
    let guard = 0;
    while (l.phase !== 'regular' && guard++ < 20) advanceOffseason(l, { autoUser: true });
    expect(l.scoutPoints).toBe(SCOUT_POINTS_PER_YEAR);
  }, 120_000);
});
