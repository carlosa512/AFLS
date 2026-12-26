import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createLeague } from '../engine/generate';
import { recordBefore } from './gameRead';
import { enter, showsTitle } from './entered';
import { Matchup } from './screens/Matchup';
import { TitleScreen, whereYouAre } from './screens/TitleScreen';
import { recordText } from '../engine/words';

const league = createLeague({ seed: 'door', userTeamId: 9 });
const none = () => {};

describe('the title screen', () => {
  const html = (l: typeof league | null) =>
    renderToStaticMarkup(<TitleScreen league={l} onContinue={none} onNew={none} />);

  it('leads with Continue, and says which career it is', () => {
    const page = html(league);
    expect(whereYouAre(league)).toBe('Indianapolis Racers · Week 1 · 0–0');
    expect(page).toContain(whereYouAre(league));
    expect(page).toMatch(/class="ts-go"/);
    for (const part of ['New career', 'Load backup', 'Theme', 'What&#x27;s new', 'v0.']) expect(page).toContain(part);
    expect(page).not.toContain('ts-first');
  });

  it('leads with New career when there is none', () => {
    const page = html(null);
    expect(page).not.toContain('Continue');
    expect(page).toMatch(/class="ts-btn ts-first">New career/);
  });

  it('names the week of the offseason by its step, and a GM out of work as one', () => {
    expect(whereYouAre({ ...league, phase: 'draft' })).toMatch(/^Indianapolis Racers · .*[Dd]raft.* · /);
    const gms = { ...league.gms, [league.userGmId]: { ...league.gms[league.userGmId], teamId: null } };
    expect(whereYouAre({ ...league, gms })).toBe('Between GM jobs · Week 1');
  });
});

describe('when the title screen shows', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stands at the front door only, once a visit, even with storage blocked', () => {
    expect(showsTitle('#/roster')).toBe(false);
    for (const front of ['', '#', '#/']) expect(showsTitle(front)).toBe(true);
    vi.stubGlobal('sessionStorage', { getItem: () => '1' });
    expect(showsTitle('')).toBe(false);
    vi.stubGlobal('sessionStorage', undefined);
    enter();
    expect(showsTitle('')).toBe(false);
  });
});

describe('the matchup before your game', () => {
  const game = league.games.find((g) => g.week === 1 && [g.homeId, g.awayId].includes(9))!;

  it('has both teams, the visitors first, their records and the week', () => {
    const page = renderToStaticMarkup(<Matchup league={league} game={game} onDone={none} />);
    const [away, home] = [league.teams[game.awayId], league.teams[game.homeId]];
    expect(page.indexOf(away.name)).toBeGreaterThan(-1);
    expect(page.indexOf(home.name)).toBeGreaterThan(page.indexOf(away.name));
    expect(page).toContain(recordText(recordBefore(league, home.id, game)));
    expect(page).toContain('Week 1');
  });

  it('names the round in the playoffs', () => {
    const page = renderToStaticMarkup(<Matchup league={league} game={{ ...game, playoffRound: 'WC' }} onDone={none} />);
    expect(page).toContain('Wild Card');
  });
});
