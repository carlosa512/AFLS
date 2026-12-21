import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { REAL_MEMBERS, REAL_RECORDS } from '../engine/data/history';
import { createLeague } from '../engine/generate';
import { activePlayers, retirePlayer, setTeam } from '../engine/roster';
import type { Coach, League, Player } from '../engine/types';
import { PlayerLink } from './components';
import { RealFace } from './hall';
import { GmLink } from './gm';
import { NavContext, type Nav } from './nav';
import { CoachCard, CoachLink } from './screens/Coaches';
import { GmCard } from './screens/GeneralManagers';
import { PlayerCard } from './screens/PlayerCard';
import { askForPlaque } from './screens/HallOfFame';
import { Stats } from './screens/Stats';

const nav = {
  openPlayer: () => {},
  openTeam: () => {},
  go: () => {},
  openStaff: () => {},
  compareIds: [],
} as unknown as Nav;
const render = (el: ReactElement) => renderToStaticMarkup(<NavContext.Provider value={nav}>{el}</NavContext.Provider>);

/** A retired starter whose last season is `last`. */
function retiree(l: League, last: number): Player {
  const p = activePlayers(l).find((x) => x.position === 'QB' && !Object.keys(x.stats).length)!;
  const teamId = p.teamId ?? 0;
  p.stats = {};
  p.statTeams = {};
  for (let s = last - 5; s <= last; s++) {
    p.stats[s] = { gp: 17, snaps: 1000, passYds: 4200, passTd: 30 };
    p.statTeams[s] = [teamId];
  }
  setTeam(l, p, null);
  retirePlayer(l, p);
  return p;
}

/** A league whose Class of 2035 is one quarterback, and another on the ballot with 20 votes. */
function withVote() {
  const l = createLeague({ seed: 'hall-tab' });
  const member = retiree(l, 2030);
  const waiting = retiree(l, 2030);
  const coach: Coach = Object.values(l.coaches).find((c) => c.role === 'headCoach')!;
  const gm = Object.values(l.gms).find((g) => g.id !== l.userGmId)!;
  l.hall = [
    {
      season: 2034,
      classOf: 2035,
      ballot: [
        { kind: 'player', id: member.id, votes: 45, year: 1 },
        { kind: 'player', id: waiting.id, votes: 20, year: 2 },
        { kind: 'coach', id: coach.id, votes: 41, year: 3 },
        { kind: 'gm', id: gm.id, votes: 40, year: 1 },
      ],
      elected: [
        { kind: 'player', id: member.id, votes: 45, year: 1 },
        { kind: 'coach', id: coach.id, votes: 41, year: 3 },
        { kind: 'gm', id: gm.id, votes: 40, year: 1 },
      ],
    },
  ];
  return { l, member, waiting, coach, gm };
}

describe('the Hall of Fame tab', () => {
  it('shows the earlier members a position at a time, quarterbacks first, each with his class', () => {
    const html = render(<Stats league={createLeague({ seed: 'hall-tab' })} tab="hall" />);
    expect(html).toContain('Earlier members');
    expect(html).not.toContain('Founding');
    expect(html).toContain('aria-label="Filter by position"');
    for (const m of REAL_MEMBERS) {
      if (m.position === 'QB') {
        expect(html).toContain(`id="plaque-${m.key}"`);
        expect(html).toContain(`Class of ${m.inducted}`);
      } else expect(html).not.toContain(`id="plaque-${m.key}"`);
    }
    expect(html).not.toContain('Stats appear once the first week is played.');
  });

  it("opens at a record holder's position when his record row asks for his plaque", () => {
    const corner = REAL_MEMBERS.find((m) => m.position === 'CB')!;
    askForPlaque(corner.key);
    const html = render(<Stats league={createLeague({ seed: 'hall-tab' })} tab="hall" />);
    // No effect runs on the server, so the request is still standing: clear it for the tests after this one.
    askForPlaque('');
    expect(html).toContain(`id="plaque-${corner.key}"`);
    expect(html).not.toContain(`id="plaque-${REAL_MEMBERS.find((m) => m.position === 'QB')!.key}"`);
  });

  it('shows no class and no ballot while every vote has had nobody to vote on', () => {
    const l = createLeague({ seed: 'hall-tab' });
    l.hall = [
      { season: 2026, classOf: 2027, ballot: [], elected: [] },
      { season: 2027, classOf: 2028, ballot: [], elected: [] },
    ];
    const html = render(<Stats league={l} tab="hall" />);
    expect(html).toContain('Earlier members');
    expect(html).not.toContain('Class of 2027');
    expect(html).not.toContain('The ballot');
    expect(html).not.toContain('aria-label="Class"');
  });

  it('shows the newest class and the ballot', () => {
    const { l, member, waiting } = withVote();
    const html = render(<Stats league={l} tab="hall" />);
    expect(html).toContain('Class of 2035');
    expect(html).toContain(member.lastName);
    expect(html).toContain('First ballot');
    expect(html).toContain('94%');
    expect(html).toContain(waiting.lastName);
    expect(html).toContain('42%');
  });

  it("puts the league's own Hall first and the earlier members after it", () => {
    const { l } = withVote();
    const html = render(<Stats league={l} tab="hall" />);
    const earlier = html.indexOf('Earlier members');
    expect(html.indexOf('Class of 2035')).toBeLessThan(earlier);
    expect(html.indexOf('Coaches and general managers')).toBeLessThan(earlier);
  });
});

describe('the mark', () => {
  it("puts a gold HOF tag after a member's name, and none after anyone else's", () => {
    const { l, member, waiting } = withVote();
    const link = render(<PlayerLink league={l} player={member} />);
    expect(link).toContain('tag-pill hall');
    expect(link).toContain('Hall of Fame, Class of 2035');
    expect(render(<PlayerLink league={l} player={waiting} />)).not.toContain('HOF');
  });

  it("opens a member's honors row with the gold pill", () => {
    const { l, member } = withVote();
    const html = render(<PlayerCard league={l} player={member} onClose={() => {}} />);
    const row = html.slice(html.indexOf('aria-label="Honors"'));
    expect(row).toMatch(/^aria-label="Honors"><span class="tag-pill hall"[^>]*>Hall of Fame 2035</);
  });

  it('marks a coach and a general manager in the Hall, link and card', () => {
    const { l, coach, gm } = withVote();
    expect(render(<CoachLink league={l} c={coach} />)).toContain('tag-pill hall');
    expect(render(<CoachCard league={l} coach={coach} onClose={() => {}} />)).toContain('Hall of Fame 2035');
    expect(render(<GmLink league={l} gm={gm} />)).toContain('tag-pill hall');
    expect(render(<GmCard league={l} gm={gm} onClose={() => {}} />)).toContain('Hall of Fame 2035');
  });
});

describe("the silhouettes (the owner's artwork)", () => {
  const count = (html: string, s: string) => html.split(s).length - 1;

  it('draws every earlier member as the gold silhouette, never a face or a number tile', () => {
    const html = render(<Stats league={createLeague({ seed: 'hall-tab' })} tab="hall" />);
    const quarterbacks = REAL_MEMBERS.filter((m) => m.position === 'QB').length;
    expect(count(html, 'data-history="player"')).toBe(quarterbacks);
    expect(html).toContain('#C6984E');
    expect(html).not.toContain('chip-jersey');
  });

  it("draws a real holder in his team's colors, gold when he is in the real Hall, plain where the league has no team", () => {
    const l = createLeague({ seed: 'hall-tab' });
    const member = REAL_MEMBERS[0];
    expect(render(<RealFace league={l} holder={member.key} cities={member.cities} />)).toContain('#C6984E');
    const ne = l.teams.find((t) => t.city === 'New England')!;
    const brady = render(<RealFace league={l} holder="qb12ne" cities={['New England']} />);
    expect(brady).toContain(ne.colors[0]);
    expect(brady).not.toContain('#C6984E');
    const oakland = render(<RealFace league={l} holder="cb37oak" cities={['Oakland']} />);
    expect(oakland).toContain('#A2B1BD');
  });

  it('puts the silhouette on every real row of the record book, the number beside his cities', () => {
    const html = render(<Stats league={createLeague({ seed: 'hall-tab' })} tab="records" />);
    expect(count(html, 'class="real-mark"')).toBeGreaterThan(0);
    expect(count(html, 'data-history="player"')).toBe(count(html, 'class="real-mark"'));
    expect(html).not.toContain('chip-jersey');
    expect(html).toContain(`No. ${REAL_RECORDS[0].jersey} · ${REAL_RECORDS[0].cities.join(', ')}`);
  });
});
