import { beforeAll, describe, expect, it } from 'vitest';
import { revealThrough } from './collegeBoard';
import { adviceMoment } from './directorAdvice';
import { draftNoteMoment, draftNotesMail } from './draftNotes';
import { ourProjectedPicks } from './draftRead';
import { endGmAppointment } from './gm';
import { createLeague } from './generate';
import { deliverMail, mailSubject } from './inbox';
import { playWeek } from './league';
import { MIN_KNOWLEDGE } from './minKnowledge';
import { knowledge } from './scouting';
import { teamStaff } from './staff';
import { toggleWatch } from './watch';
import { sentencesOf } from './voice';
import { letterBreaks } from './letterRules';
import type { InboxMessage, League } from './types';

type Letter = Omit<InboxMessage, 'read'>;
const letterOf = (l: League) => draftNotesMail(l, new Set())[0] as Letter | undefined;
const rows = (m: Letter, title: string) => m.sections?.find((s) => s.title === title)?.rows ?? [];
/** Every word the letter says, in one string. */
const textOf = (m: Letter) =>
  [
    m.subject,
    m.body,
    ...(m.sections ?? []).flatMap((s) => [s.title, ...s.rows.flatMap((r) => [...r.cells, r.note ?? ''])]),
  ].join(' ');
/** The league at a week of the NFL season, the class's college weeks revealed through the week before it. */
function atWeek(l: League, week: number) {
  l.phase = 'regular';
  l.week = week;
  revealThrough(l, week - 1);
}
/** A league whose scouts know most of the class, so risers and fallers have somebody to be about. */
function scouted(seed: string): League {
  const l = createLeague({ seed });
  for (const id of l.draftClass) if (id % 3 !== 0) l.knowledge[id] = 0.7;
  return l;
}

describe('the director draft letters', () => {
  let l: League;
  beforeAll(() => {
    l = scouted('draft-notes-1');
  });

  it("the kickoff letter names the director's starting ten", () => {
    const fresh = scouted('draft-notes-1');
    expect(draftNoteMoment(fresh)).toBe('kickoff');
    const m = letterOf(fresh)!;
    expect(m.id).toBe(`draftnotes:${fresh.college!.season}:kickoff`);
    expect(m.from).toContain('Director of scouting');
    expect(m.category).toBe('scouting');
    expect(m.actions).toEqual([{ kind: 'draft' }]);
    const starting = fresh.watch!.filter((e) => e.by === 'director').map((e) => e.playerId);
    expect(starting.length).toBeGreaterThan(3);
    const listed = rows(m, 'Your list');
    expect(listed.map((r) => r.playerId).sort()).toEqual([...starting].sort());
    for (const r of listed) {
      expect(r.watch).toEqual({ playerId: r.playerId });
      expect(r.note).toBeTruthy();
    }
    // where we pick comes first, and the first pick row carries our needs
    expect(m.sections![0].title).toBe('Where we pick');
    expect(m.sections![0].layout).toBe('report');
    expect(m.body).toMatch(/\d+(st|nd|rd|th)/);
  });

  it('letters file at weeks 1, 5, 10, 14 and 17 and never at 6 or 9', () => {
    const got: number[] = [];
    const trade = new Set<number>();
    for (let w = 1; w <= 18; w++) {
      atWeek(l, w);
      if (draftNoteMoment(l)) got.push(w);
      if (adviceMoment(l)) trade.add(w);
      expect(letterOf(l) !== undefined).toBe(!!draftNoteMoment(l));
    }
    expect(got).toEqual([1, 5, 10, 14, 17]);
    expect([...trade]).toEqual([6, 9]);
    expect(got.some((w) => trade.has(w))).toBe(false);
  });

  it('deliverMail files each one once, in the inbox', () => {
    const own = scouted('draft-notes-2');
    for (const w of [1, 5]) {
      atWeek(own, w);
      deliverMail(own);
      deliverMail(own);
    }
    const ids = own.inbox!.filter((m) => m.id.startsWith('draftnotes:')).map((m) => m.id);
    expect(ids).toEqual([`draftnotes:${own.college!.season}:kickoff`, `draftnotes:${own.college!.season}:w5`]);
    expect(mailSubject(own.inbox!.find((m) => m.id === ids[1])!)).toEqual({
      kind: 'draftNotes',
      season: own.season,
      moment: 'w5',
    });
  });

  it('the title letter files once the title game is revealed, and sums up the class', () => {
    const t = scouted('draft-notes-3');
    t.phase = 'playoffs';
    t.week = 19;
    revealThrough(t, 19);
    expect(draftNoteMoment(t)).toBeNull();
    revealThrough(t, 20);
    t.week = 21;
    expect(draftNoteMoment(t)).toBe('title');
    // Scene: the first quarterback of the class is Quarterback of the Year, and he is ours to find in the letter.
    const season = t.college!;
    const qb = t.draftClass.map((id) => t.players[id]).find((p) => p.position === 'QB')!;
    season.honors!.awards.qb = qb.id;
    const m = letterOf(t)!;
    expect(m.id).toBe(`draftnotes:${season.season}:title`);
    expect(
      rows(m, 'Honors in the class').some((r) => r.playerId === qb.id && r.cells.includes('Quarterback of the Year')),
    ).toBe(true);
    expect(m.sections!.map((s) => s.title)).toContain("The champions' prospects");
    expect(m.body).toMatch(/title/);
    // and once: a filed letter is not written again
    expect(draftNotesMail(t, new Set([m.id]))).toEqual([]);
    // the moves are counted from kickoff, so the class's season has risers and fallers to tell
    expect(rows(m, 'Risers').length + rows(m, 'Fallers').length).toBeGreaterThan(0);
  });

  it('a watched honoree is on the title letter once, not under his honor and again on your list', () => {
    const t = scouted('draft-notes-3');
    t.phase = 'playoffs';
    t.week = 21;
    revealThrough(t, 20);
    const qb = t.draftClass.map((id) => t.players[id]).find((p) => p.position === 'QB')!;
    t.college!.honors!.awards.qb = qb.id;
    toggleWatch(t, qb.id);
    const m = letterOf(t)!;
    expect(rows(m, 'Honors in the class').some((r) => r.playerId === qb.id)).toBe(true);
    const count = (m.sections ?? []).flatMap((s) => s.rows).filter((r) => r.playerId === qb.id).length;
    expect(count).toBe(1);
  });

  it('risers and fallers come only from prospects we know', () => {
    const t = scouted('draft-notes-4');
    for (const w of [10, 14, 17]) {
      atWeek(t, w);
      const m = letterOf(t)!;
      for (const title of ['Risers', 'Fallers'])
        for (const r of rows(m, title)) {
          expect(knowledge(t, t.userTeamId, t.players[r.playerId!])).toBeGreaterThanOrEqual(MIN_KNOWLEDGE);
          expect(['Real', 'Hype', 'Overdone']).toContain(r.cells.at(-1));
        }
    }
    // the same on the title letter, which has the most to tell
    t.phase = 'playoffs';
    t.week = 21;
    revealThrough(t, 20);
    const title = letterOf(t)!;
    expect(rows(title, 'Risers').length + rows(title, 'Fallers').length).toBeGreaterThan(0);
    for (const r of [...rows(title, 'Risers'), ...rows(title, 'Fallers')])
      expect(knowledge(t, t.userTeamId, t.players[r.playerId!])).toBeGreaterThanOrEqual(MIN_KNOWLEDGE);
  });

  it('worth a visit and big names are the players we barely know, each with a Scout button', () => {
    const k = createLeague({ seed: 'draft-notes-5' });
    const m = letterOf(k)!;
    const picks = ourProjectedPicks(k);
    expect(picks.length).toBeGreaterThan(0);
    for (const title of ['Worth a visit', "Big names we haven't seen"])
      for (const r of rows(m, title)) {
        expect(r.scout).toEqual({ playerId: r.playerId });
        expect(r.watch).toEqual({ playerId: r.playerId });
        expect(knowledge(k, k.userTeamId, k.players[r.playerId!])).toBeLessThan(MIN_KNOWLEDGE);
      }
    expect(rows(m, "Big names we haven't seen").length + rows(m, 'Worth a visit').length).toBeGreaterThan(0);
  });

  it('an honor outside the class is never mentioned', () => {
    const t = scouted('draft-notes-6');
    const honors = t.college!.honors!;
    t.phase = 'playoffs';
    t.week = 21;
    revealThrough(t, 20);
    for (const key of Object.keys(honors.awards) as (keyof typeof honors.awards)[]) honors.awards[key] = null;
    for (const a of honors.allAmerica) a.playerId = null;
    const none = letterOf(t)!;
    expect(textOf(none)).not.toMatch(/of the Year|All-America/);
    expect(none.sections!.map((s) => s.title)).not.toContain('Honors in the class');
    // one award gone outside while another is won in the class: only the one in the class is told
    const qb = t.draftClass.map((id) => t.players[id]).find((p) => p.position === 'QB')!;
    honors.awards.qb = qb.id;
    const some = letterOf(t)!;
    expect(textOf(some)).toContain('Quarterback of the Year');
    expect(textOf(some)).not.toContain('Player of the Year');
  });

  it('a section with nothing to say is left out', () => {
    const k = createLeague({ seed: 'draft-notes-7' });
    // Kickoff: nothing has moved yet, so no risers or fallers.
    const m = letterOf(k)!;
    const titles = m.sections!.map((s) => s.title);
    expect(titles).not.toContain('Risers');
    expect(titles).not.toContain('Fallers');
    // No pick of ours in the draft at all: no pick section, and the opening says so.
    for (const pk of k.draftPicks)
      if (pk.ownerId === k.userTeamId && !pk.comp) pk.ownerId = (k.userTeamId + 1) % k.teams.length;
    const bare = letterOf(k)!;
    expect(bare.sections!.map((s) => s.title)).not.toContain('Where we pick');
    expect(bare.body).toMatch(/no pick/);
    for (const s of [...m.sections!, ...bare.sections!]) expect(s.rows.length).toBeGreaterThan(0);
  });

  it('a quiet mid-season letter says so in its opening', () => {
    const q = createLeague({ seed: 'draft-notes-8' });
    // Nobody is known, so no risers or fallers; the list is empty, so nothing to move.
    q.watch = [];
    for (const id of q.draftClass) q.knowledge[id] = 0;
    atWeek(q, 5);
    const m = letterOf(q)!;
    expect(rows(m, 'Risers')).toEqual([]);
    expect(m.body).toMatch(/moved far|held still/);
  });

  it('no draft letter or alert while unemployed; the list is kept', () => {
    const u = scouted('draft-notes-9');
    const before = u.watch!.map((e) => e.playerId);
    endGmAppointment(u, u.gms[u.userGmId].id, 'dismissed');
    expect(draftNoteMoment(u)).toBeNull();
    expect(draftNotesMail(u, new Set())).toEqual([]);
    deliverMail(u);
    expect((u.inbox ?? []).some((m) => m.id.startsWith('draftnotes:'))).toBe(false);
    expect(u.watch!.map((e) => e.playerId)).toEqual(before);
  });

  it('every sentence it writes keeps the house rules and no sentence is said twice in one letter', () => {
    const t = scouted('draft-notes-10');
    t.phase = 'playoffs';
    t.week = 21;
    revealThrough(t, 20);
    const m = letterOf(t)!;
    const said = [m.body, ...m.sections!.flatMap((s) => s.rows.map((r) => r.note ?? ''))].flatMap(sentencesOf);
    expect(said.length).toBeGreaterThan(5);
    expect(new Set(said).size).toBe(said.length);
    for (const s of said) expect(letterBreaks(s)).toEqual([]);
  });

  it('a better department reads the same class the same way: nothing is stored on the league by writing', () => {
    const t = scouted('draft-notes-11');
    for (const s of teamStaff(t, t.userTeamId)) s.evaluation = 15;
    atWeek(t, 10);
    const before = JSON.stringify(t.college);
    const a = letterOf(t);
    const b = letterOf(t);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(t.college)).toBe(before);
  });

  it('a league played week by week files them at the right weeks and the weeks the trade letters keep stay theirs', () => {
    const p = scouted('draft-notes-12');
    for (let w = 1; w <= 10; w++) {
      deliverMail(p);
      playWeek(p);
    }
    deliverMail(p);
    const filed = (p.inbox ?? []).filter((m) => m.id.startsWith('draftnotes:')).map((m) => m.id.split(':')[2]);
    expect(filed).toEqual(['kickoff', 'w5', 'w10']);
    // the college season played on with the league: ten weeks played reveal ten weeks of the class
    expect(p.college!.revealed).toBe(10);
    const w10 = p.inbox!.find((m) => m.id.endsWith(':w10'))!;
    expect(w10.week).toBe(10);
  });
});
