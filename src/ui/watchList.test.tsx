import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { revealCollegeWeek, settleConsensus } from '../engine/collegeBoard';
import { createLeague } from '../engine/generate';
import { finishDraft } from '../engine/offseason/draft';
import { setTeam } from '../engine/roster';
import { canWatch, isWatched, toggleWatch } from '../engine/watch';
import type { League, MailSection, Player } from '../engine/types';
import { MailSections } from './mail';
import { NavContext, type Nav } from './nav';
import { Draft } from './screens/Draft';
import { PlayerCard } from './screens/PlayerCard';
import { WatchList } from './screens/WatchList';

const nav = {
  openPlayer: () => {},
  openTeam: () => {},
  go: () => {},
  openStaff: () => {},
  compareIds: [],
} as unknown as Nav;
const render = (el: ReactElement) => renderToStaticMarkup(<NavContext.Provider value={nav}>{el}</NavContext.Provider>);
const card = (l: League, p: Player) => render(<PlayerCard league={l} player={p} onClose={() => {}} />);

/** One card section by its heading: whether it is open and what it holds. */
function section(html: string, title: string): { open: boolean; body: string } | null {
  const at = html.indexOf(`<h3>${title.replace('&', '&amp;')}</h3>`);
  if (at < 0) return null;
  const start = html.lastIndexOf('<details', at);
  const end = html.indexOf('</details>', at);
  return { open: /^<details[^>]*\bopen=""/.test(html.slice(start)), body: html.slice(at, end) };
}

/** A league in the college season with the first weeks revealed. */
function inSeason(seed: string, week = 5): League {
  const l = createLeague({ seed });
  for (let w = 1; w <= week; w++) revealCollegeWeek(l, w);
  return l;
}
const prospect = (l: League, i = 0) => l.players[l.draftClass[i]];

/** The class drafted: his season kept, he is a rookie on a team, the phase as asked. */
function drafted(seed: string, phase: League['phase']): { l: League; p: Player } {
  const l = createLeague({ seed });
  const p = prospect(l, 3);
  for (let w = 1; w <= 20; w++) revealCollegeWeek(l, w);
  settleConsensus(l, 'draft');
  const team = l.teams.find((t) => t.id !== l.userTeamId)!;
  p.draft = { season: l.season, round: 2, pick: 40, teamId: team.id };
  setTeam(l, p, team.id);
  finishDraft(l);
  l.phase = phase;
  return { l, p };
}

describe('the college season on a card', () => {
  it('shows College for a prospect at week 5, and not for a second-year player', () => {
    const l = inSeason('screens-card');
    const html = card(l, prospect(l));
    const college = section(html, 'College')!;
    expect(college, 'a College section').toBeTruthy();
    expect(college.open).toBe(true);
    expect(college.body).toMatch(/\d+-\d+/);
    // The combine is in the spring, so his drills wait.
    expect(section(html, 'Draft & combine')!.body).toContain('The combine is in the spring.');
    const second = Object.values(l.players).find((p) => p.teamId !== null && p.experience === 1 && !p.retired)!;
    expect(section(card(l, second), 'College')).toBeNull();
  });

  it('shows the combine once free agency has opened', () => {
    const l = inSeason('screens-card-fa');
    l.phase = 'freeAgency';
    expect(section(card(l, prospect(l)), 'Draft & combine')!.body).not.toContain('The combine is in the spring.');
  });

  it('keeps College open for a rookie through cut-down day and folds it at his first kickoff', () => {
    for (const phase of ['draft', 'preseason'] as const) {
      const { l, p } = drafted('screens-rookie', phase);
      const html = card(l, p);
      expect(section(html, 'College')!.open, phase).toBe(true);
      expect(section(html, 'Draft & combine')!.open, phase).toBe(true);
    }
    const { l, p } = drafted('screens-rookie', 'regular');
    const html = card(l, p);
    const college = section(html, 'College')!;
    expect(college.open).toBe(false);
    expect(college.body).toMatch(/\d+-\d+/);
    expect(section(html, 'Draft & combine')!.open).toBe(false);
  });

  it('gives a retired player’s Draft section his college line', () => {
    const { l, p } = drafted('screens-retired', 'regular');
    p.retired = true;
    const html = card(l, p);
    expect(section(html, 'Draft')!.body).toMatch(/\d+-\d+/);
  });
});

describe('the watch list', () => {
  it('toggling watch on a card adds him to the Watch list tab, and the remove button takes him off', () => {
    const l = inSeason('screens-watch');
    const p = prospect(l, 7);
    const before = card(l, p);
    expect(before).toMatch(/Watch<\/button>/);
    expect(render(<WatchList league={l} />)).not.toContain(`${p.firstName} ${p.lastName}`);
    expect(toggleWatch(l, p.id)).toBe(true);
    expect(card(l, p)).toMatch(/Watching<\/button>/);
    const tab = render(<WatchList league={l} />);
    expect(tab).toContain(`${p.firstName} ${p.lastName}`);
    expect(tab).toContain(`aria-label="Take ${p.firstName} ${p.lastName} off your watch list"`);
    // The button's click is this toggle.
    expect(toggleWatch(l, p.id)).toBe(false);
    expect(isWatched(l, p.id)).toBe(false);
    expect(render(<WatchList league={l} />)).not.toContain(`${p.firstName} ${p.lastName}`);
  });

  it('marks the director’s picks and lists pros apart from prospects', () => {
    const l = inSeason('screens-watch-2');
    const pro = Object.values(l.players).find((p) => p.teamId !== null && p.teamId !== l.userTeamId && !p.retired)!;
    (l.watch ??= []).push({ playerId: l.draftClass[0], added: { season: l.season, week: l.week }, by: 'director' });
    toggleWatch(l, pro.id);
    const tab = render(<WatchList league={l} />);
    expect(tab).toContain('Prospects');
    expect(tab).toContain('Pros');
    expect(tab).toContain('The director&#x27;s pick');
    expect(tab).toContain(`${pro.firstName} ${pro.lastName}`);
  });

  it('offers no toggle where it would be refused: your own player, a retired one', () => {
    const l = inSeason('screens-watch-3');
    const mine = Object.values(l.players).find((p) => p.teamId === l.userTeamId && !p.retired)!;
    expect(canWatch(l, mine)).toBe(false);
    expect(card(l, mine)).not.toMatch(/Watch(ing)?<\/button>/);
    const gone = Object.values(l.players).find((p) => p.teamId !== null && p.teamId !== l.userTeamId)!;
    expect(canWatch(l, gone)).toBe(true);
    gone.retired = true;
    expect(canWatch(l, gone)).toBe(false);
  });

  it('a letter’s row draws its Scout and Watch buttons', () => {
    const l = inSeason('screens-mail');
    const p = prospect(l, 2);
    const sections: MailSection[] = [
      {
        title: 'Risers',
        layout: 'report',
        rows: [
          {
            playerId: p.id,
            cells: [`${p.firstName} ${p.lastName}`, 'Boise State', p.position, 'Real'],
            note: 'A note.',
            scout: { playerId: p.id },
            watch: { playerId: p.id },
          },
          { cells: ['No buttons', 'Row'] },
        ],
      },
    ];
    const html = render(<MailSections league={l} sections={sections} />);
    expect(html).toContain('>Scout<');
    expect(html).toMatch(/Watch<\/button>/);
    expect(html.match(/>Scout</g)).toHaveLength(1);
  });
});

describe('the draft board in season', () => {
  it('shows moves in season and hides the drills until the combine', () => {
    const l = inSeason('screens-board');
    const html = render(<Draft league={l} />);
    expect(html).toContain('Move');
    expect(html).not.toContain('Since kickoff');
    expect(html).toMatch(/Watch<\/button>/);
    expect(html).not.toContain('Combine drill to show');
    expect(html).toContain(`${l.college!.draftYear} draft class`);
    l.phase = 'freeAgency';
    expect(render(<Draft league={l} />)).toContain('Combine drill to show');
  });
});
