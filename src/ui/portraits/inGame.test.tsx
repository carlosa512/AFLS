import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLeague } from '../../engine/generate';
import { personalityRead } from '../../engine/personality';
import { RETIRED_KEEP, slimRetired } from '../../engine/roster';
import type { Coach, League, Player, Team } from '../../engine/types';
import { FREE_AGENT } from '../color';
import { PlayerAvatar } from '../components';
import { GmAvatar } from '../gm';
import { StaffAvatar } from '../staffAvatar';
import { coldGame, gearOf } from '../playerGear';
import { uniformFor } from '../uniform';
import { choicesOf, cutsOffered } from './choices';
import { features, portraitRolls } from './face';
import { GameFace, samePortrait, type FaceLook } from './GameFace';
import { gmFace, playerFace, staffFace } from './inGame';
import { staffGarment } from './staff';
import { watchNear } from './nearScreen';
import { Portrait } from './Portrait';

// Round 1 of the portraits in the game (docs/superpowers/plans/2026-12-17-portraits-in-game-round1.md).
const BLUE = { primary: '#1D4ED8', secondary: '#F8FAFC' };

describe('Sizes in one place (round 1)', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  it('sets a row, a tile and a card for a computer and a phone', () => {
    expect(css).toMatch(/:root \{\s*--face-row: 40px;\s*--face-tile: 64px;\s*--face-card: 160px;\s*\}/);
    expect(css).toMatch(/@media \(max-width: 640px\) \{\s*:root \{\s*--face-row: 36px;\s*--face-card: 112px;\s*\}/);
  });
  it('steps each size up a little on a wide screen (the owner: desktop has room to spare)', () => {
    expect(css).toMatch(
      /@media \(min-width: 1200px\) \{\s*:root \{\s*--face-row: 48px;\s*--face-tile: 80px;\s*--face-card: 192px;\s*\}/,
    );
  });
  it('sets a name and the line under it together beside the face, at any size', () => {
    const cell = /\.player-cell\.with-face \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(cell).toContain('padding-left: calc(var(--face-row) + 8px)');
    expect(cell).toContain('min-height: var(--face-row)');
    expect(cell).toContain('justify-content: center');
    expect(/\.player-cell\.with-face \.avatar \{([^}]*)\}/.exec(css)?.[1]).toContain('position: absolute');
  });
  it('starts a note under a roster name past the face, at any size', () => {
    for (const rule of ['.tag-pill.name-sub', '.name-sub-row'])
      expect(new RegExp(`${rule.replace(/\./g, '\\.')} \\{([^}]*)\\}`).exec(css)?.[1], rule).toContain(
        'calc(var(--face-row) + 8px)',
      );
    expect(css).not.toContain('0 0 38px');
  });
  it('sizes every picture from those three, and nothing else sizes a card', () => {
    for (const s of ['row', 'tile', 'card'])
      expect(css).toMatch(
        new RegExp(`\\.avatar\\.face-${s} \\{\\s*width: var\\(--face-${s}\\);\\s*height: var\\(--face-${s}\\);`),
      );
    expect(css).not.toMatch(/\.sheet-head \.avatar \{/);
  });
  it('lets the page size a portrait: its class, and no width or height of its own', () => {
    const root = /^<svg[^>]*>/.exec(
      renderToStaticMarkup(<Portrait identity="P1" role="pro" colors={BLUE} age={24} className="face-row" />),
    )![0];
    expect(root).toContain('class="avatar face-row"');
    expect(root).not.toMatch(/ (width|height)=/);
  });
});

describe('Drawn near the screen, and once (round 1)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const look = (n: number): FaceLook => ({ identity: 'P' + n, role: 'pro', colors: BLUE, age: 24, number: n });
  type Entry = { target: Element; isIntersecting: boolean };
  const io: FakeIO[] = [];
  class FakeIO {
    observed = new Set<Element>();
    cb: (entries: Entry[]) => void;
    options: IntersectionObserverInit;
    constructor(cb: (entries: Entry[]) => void, options: IntersectionObserverInit) {
      this.cb = cb;
      this.options = options;
      io.push(this);
    }
    observe(el: Element) {
      this.observed.add(el);
    }
    unobserve(el: Element) {
      this.observed.delete(el);
    }
    disconnect() {}
  }

  it('draws at once where nothing can watch the screen', () => {
    expect(renderToStaticMarkup(<GameFace size="row" look={() => look(1)} />)).toContain('data-outfit="pro"');
  });
  it("holds a row's place with an empty ring and builds nothing for it; a card draws at once", () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    let built = 0;
    const html = renderToStaticMarkup(
      <>
        {Array.from({ length: 300 }, (_, i) => (
          <GameFace key={i} size="row" look={() => (built++, look(i))} />
        ))}
        <GameFace size="card" look={() => look(0)} />
      </>,
    );
    expect(html.match(/<span class="avatar face-row" data-wait=""/g)).toHaveLength(300);
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toContain('class="avatar face-card"');
    expect(built).toBe(0);
  });
  it('watches every face with one observer, 300px ahead, and lets go once one is near', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    const a = {} as Element,
      b = {} as Element;
    let near = 0;
    watchNear(a, () => near++);
    const stopB = watchNear(b, () => near++);
    expect(io).toHaveLength(1);
    expect(io[0].options.rootMargin).toBe('300px 0px');
    io[0].cb([{ target: a, isIntersecting: true }]);
    expect(near).toBe(1);
    expect(io[0].observed.has(a)).toBe(false);
    stopB();
    expect(io[0].observed.size).toBe(0);
  });
  it('redraws only when the picture changes', () => {
    expect(samePortrait(look(1), look(1))).toBe(true);
    expect(samePortrait(look(1), { ...look(1), colors: { primary: '#B91C1C', secondary: '#FFFFFF' } })).toBe(false);
    expect(samePortrait(look(1), look(2))).toBe(false);
    expect(
      samePortrait(look(1), { ...look(1), gear: { sleeve: { length: 'full', color: 'black', side: 'both' } } }),
    ).toBe(false);
  });
});

describe('Who wears which face (round 1)', () => {
  const l = createLeague({ seed: 'faces' });
  const team = l.teams[l.userTeamId];
  const pro = Object.values(l.players).find((p) => p.teamId === team.id)!;
  const coach = Object.values(l.coaches).find((c) => c.teamId === team.id)!;
  const director = Object.values(l.staff).find((s) => s.role === 'director')!;
  const medic = Object.values(l.medics)[0];
  const gm = l.gms[l.userGmId];

  it('expands rolls for new people and keeps older faces editable with their original rolls', () => {
    for (const look of [
      playerFace(l, pro, team),
      staffFace(l, coach),
      staffFace(l, director),
      staffFace(l, medic),
      gmFace(l, gm),
    ])
      expect(look.portraitVersion).toBe(2);
    const saved = { ...pro, portraitVersion: 1 as const, look: { shape: 0, cut: 'crew' } };
    expect(playerFace(l, saved, team).portraitVersion).toBe(1);
    expect(playerFace(l, saved, team).face?.shape).toBe(0);
    for (const i of [0, 1, 2]) {
      const edit = { shape: 5 + i, eye: 6 + i, lipShape: i + 1 };
      expect(playerFace(l, { ...saved, look: edit }, team).face).toMatchObject(edit);
      expect(staffFace(l, { ...coach, portraitVersion: 1, look: edit }).face).toMatchObject(edit);
      expect(gmFace(l, { ...gm, look: edit }).face).toMatchObject(edit);
    }
  });
  it("dresses a pro in his club's uniform, numbered, with your scouts' read of him", () => {
    const f = playerFace(l, pro, team);
    expect(f).toMatchObject({
      identity: 'P' + pro.id,
      role: 'pro',
      number: pro.jersey,
      weight: pro.weightLb,
      height: pro.heightIn,
      age: pro.age,
    });
    expect(f.colors).toEqual({ primary: team.colors[0], secondary: team.colors[1] });
    expect(f.kit).toEqual(uniformFor(l, team).kit);
    expect(f.character).toBe(personalityRead(l, l.userTeamId, pro)?.name ?? null);
    expect(f.gear).toEqual(gearOf(pro, coldGame(l, team.id)));
  });
  it("puts a free agent and a retired player in the market's colors, and reads no trait of a retired one", () => {
    expect(playerFace(l, { ...pro, teamId: null }, null).colors).toEqual(FREE_AGENT);
    const slim = {
      ...Object.fromEntries(RETIRED_KEEP.map((k) => [k, pro[k]])),
      retired: true,
      teamId: null,
    } as unknown as Player;
    const f = playerFace(l, slim, null);
    expect(f.character).toBeNull();
    expect(f.colors).toEqual(FREE_AGENT);
  });
  it('gives a coach a headset in season and none in the offseason or on the market', () => {
    expect(staffFace({ ...l, phase: 'regular' }, coach).headset).toBe(true);
    expect(staffFace({ ...l, phase: 'draft' }, coach).headset).toBe(false);
    expect(staffFace({ ...l, phase: 'regular' }, { ...coach, teamId: null }).headset).toBe(false);
  });
  it('keeps a person one face whatever his chair: a director is staff:id, as the GM he may become', () => {
    expect(staffFace(l, director)).toMatchObject({ identity: `staff:${director.id}`, role: 'scout' });
    expect(staffFace(l, medic)).toMatchObject({ identity: `medics:${medic.id}`, role: 'medic' });
    expect(staffFace(l, coach)).toMatchObject({ identity: `coaches:${coach.id}`, role: 'coach' });
  });
  it('draws a coach who played with the face he had as a player', () => {
    const f = staffFace(l, { ...coach, playerId: pro.id });
    expect(f).toMatchObject({ identity: 'P' + pro.id, role: 'coach', weight: pro.weightLb, height: pro.heightIn });
    expect(f.face).toEqual({
      ...features('P' + pro.id, coach.age, pro.weightLb, false, false, portraitRolls(pro)),
      glasses: 0,
    });
  });
  it('never puts glasses on a coach who played: a player never wore them', () => {
    // the generator rolls glasses past 30 for anyone, and draws them on staff
    const specs = Object.values(l.players).find((p) => features('P' + p.id, 50, p.weightLb, false, false).glasses > 0)!;
    const html = renderToStaticMarkup(
      <Portrait {...staffFace(l, { ...coach, age: 50, playerId: specs.id })} size={160} />,
    );
    expect(html).toContain('data-outfit="coach"');
    expect(html).not.toContain('data-gear="glasses"');
  });
  it('dresses a GM as himself, in the market colors between jobs', () => {
    expect(gmFace(l, gm)).toMatchObject({ identity: gm.appearanceId, role: 'gm', woman: gm.woman === true });
    expect(gmFace(l, { ...gm, teamId: null }).colors).toEqual(FREE_AGENT);
  });
});

describe('The game draws faces (round 1)', () => {
  const l = createLeague({ seed: 'faces' });
  const team = l.teams[l.userTeamId];
  const pro = Object.values(l.players).find((p) => p.teamId === team.id)!;
  const director = Object.values(l.staff).find((s) => s.role === 'director')!;
  const gm = l.gms[l.userGmId];

  it("draws a player's portrait at the size the place names", () => {
    const html = renderToStaticMarkup(<PlayerAvatar player={pro} team={team} />);
    expect(html).toContain('data-outfit="pro"');
    expect(html).toContain('class="avatar face-row"');
  });
  it("shows a mod's picture instead, at the same size", () => {
    expect(
      renderToStaticMarkup(<PlayerAvatar player={{ ...pro, portrait: 'p.png' }} team={team} size="card" />),
    ).toMatch(/^<img class="avatar face-card"/);
  });
  it('draws coaches, scouts, medics and general managers as themselves', () => {
    expect(renderToStaticMarkup(<StaffAvatar person={director} size="tile" />)).toContain('data-outfit="scout"');
    expect(renderToStaticMarkup(<GmAvatar league={l} gm={gm} size="card" />)).toContain('data-outfit="gm"');
  });
});

describe('The game draws the edits (round 2)', () => {
  const l = createLeague({ seed: 'faces' });
  const team = l.teams[l.userTeamId];
  const pro = Object.values(l.players).find((p) => p.teamId === team.id)!;
  const coach = Object.values(l.coaches).find((c) => c.teamId === team.id)!;
  const own = (p: Player) => features('P' + p.id, p.age, p.weightLb, false, false, portraitRolls(p));

  it("draws a player's edits", () => {
    const edited = { ...pro, look: { beard: 1, mouth: 4 } };
    const f = playerFace(l, edited, team);
    expect(f.face?.beard).toBe(1);
    expect(f.mouth).toBe('smile');
    const draw = (p: Player) => renderToStaticMarkup(<Portrait {...playerFace(l, p, team)} size={160} />);
    expect(draw(edited)).not.toBe(draw(pro));
  });
  it('skips an edit the rules no longer allow', () => {
    const fair = Object.values(l.players).find((p) => !p.retired && choicesOf(own(p)).tone === 0)!;
    expect(playerFace(l, { ...fair, look: { cut: 'locs' } }, null).face?.cut).toBeUndefined();
  });
  it('draws nothing extra for a player with no look', () => {
    const f = playerFace(l, pro, team);
    expect(f.face).toBeUndefined();
    expect(f.mouth).toBeUndefined();
  });
  it('a retired player keeps his edits', () => {
    const gone = { ...pro, retired: true, teamId: null, look: { beard: 1 } } as Player;
    slimRetired(gone);
    expect(playerFace(l, gone, null).face?.beard).toBe(1);
  });
  it('a coach who played wears his edits, not his eye black', () => {
    const player = { ...pro, look: { beard: 1, detail: 2 } };
    const f = staffFace({ ...l, players: { ...l.players, [pro.id]: player } }, { ...coach, playerId: pro.id });
    expect(f.face?.beard).toBe(1);
    expect(f.face?.detail).toBe(
      features('P' + pro.id, coach.age, pro.weightLb, false, false, portraitRolls(pro)).detail,
    );
    expect(f.face?.glasses).toBe(0);
  });
});

describe('The game draws staff edits (round 3)', () => {
  const l = createLeague({ seed: 'faces' });
  const team = l.teams[l.userTeamId];
  const pro = Object.values(l.players).find((p) => p.teamId === team.id)!;
  const coach = Object.values(l.coaches).find((c) => c.teamId === team.id && c.playerId === undefined)!;
  const scout = Object.values(l.staff).find((s) => s.role !== 'director' && !s.woman)!;
  const gm = Object.values(l.gms).find((g) => !g.woman)!;
  const scoutOwn = features(`staff:${scout.id}`, scout.age, 225, false, true, portraitRolls(scout));
  const otherCut = (f: ReturnType<typeof features>) =>
    cutsOffered(choicesOf(f).tone, f.woman).find((c) => c !== f.cut)!;

  it("draws a scout's face, glasses and expression", () => {
    const cut = otherCut(scoutOwn);
    const f = staffFace(l, { ...scout, look: { cut, specs: 2, mouth: 4 } });
    expect(f.face?.cut).toBe(cut);
    expect(f.face?.glasses).toBe(2);
    expect(f.mouth).toBe('smile');
  });
  it('draws his own top for one his job has not', () => {
    const own = staffGarment('scout', `staff:${scout.id}`, undefined, false);
    const html = renderToStaticMarkup(
      <Portrait {...staffFace(l, { ...scout, look: { garment: 'suit' } })} size={160} />,
    );
    expect(html).toContain(`data-garment="${own}"`);
  });
  it("draws a GM's outfit and tailoring", () => {
    const f = gmFace(l, { ...gm, look: { garment: 'suit', cloth: 2, tie: 3 } });
    expect(f.garment).toBe('suit');
    expect(f.tailoring).toEqual({ cloth: 2, tie: 3 });
  });
  it('never draws facial hair on a woman GM, nor hoops on a man of the staff', () => {
    expect(gmFace(l, { ...gm, woman: true, look: { beard: 2 } }).face?.beard).toBeUndefined();
    expect(staffFace(l, { ...scout, look: { earring: 3 } }).face?.earring).toBeUndefined();
  });
  it('rolls nothing more for a staff member with no look', () => {
    const f = staffFace(l, scout);
    expect(f.face).toBeUndefined();
    expect(f.garment).toBeUndefined();
    expect(gmFace(l, gm).face).toBeUndefined();
  });
  it("lays a coach's edit over his player face, and leaves the player card as it was", () => {
    const played = features('P' + pro.id, coach.age, pro.weightLb, false, false, portraitRolls(pro));
    const cut = otherCut(played);
    const player = { ...pro, look: { beard: 1, mouth: 6 } };
    const league = { ...l, players: { ...l.players, [pro.id]: player } };
    const f = staffFace(league, { ...coach, playerId: pro.id, look: { cut } });
    expect(f.face?.beard).toBe(1);
    expect(f.face?.cut).toBe(cut);
    expect(f.face?.glasses).toBe(0);
    expect(f.mouth).toBe('easy');
    expect(playerFace(league, player, team).face?.cut).toBeUndefined();
    expect(staffFace(league, { ...coach, playerId: pro.id, look: { specs: 1 } }).face?.glasses).toBe(1);
  });
  it('a coach who played wears studs: hoops or double studs, rolled or picked, become a stud in each ear', () => {
    const rolledAt = (p: Player) => features('P' + p.id, coach.age, p.weightLb, false, false).earring;
    const players = Object.values(l.players).filter((p) => !p.retired);
    const asCoach = (p: Player, look?: Player['look']) =>
      staffFace({ ...l, players: { ...l.players, [p.id]: { ...p, look } } }, { ...coach, playerId: p.id }).face
        ?.earring;
    for (const n of [3, 5]) expect(asCoach(players.find((p) => rolledAt(p) === n)!), `rolled ${n}`).toBe(2);
    const bare = players.find((p) => rolledAt(p) === 0)!;
    for (const n of [3, 5]) expect(asCoach(bare, { earring: n }), `picked ${n}`).toBe(2);
    expect(asCoach(bare, { earring: 1 })).toBe(1);
  });
});

describe('The gold jacket in the game (the Hall)', () => {
  const l = createLeague({ seed: 'faces-hall' });
  const player = Object.values(l.players).find((p) => p.teamId !== null)!;
  const playedFor = l.teams[(player.teamId! + 1) % l.teams.length];
  const coach: Coach = { ...Object.values(l.coaches).find((c) => c.role === 'headCoach')!, teamId: null };
  const ledTeam = l.teams[(coach.id % (l.teams.length - 1)) + 1];
  const gm = Object.values(l.gms).find((g) => g.id !== l.userGmId)!;
  const ranTeam = l.teams[(gm.id % (l.teams.length - 2)) + 2];
  const retired = { ...player, retired: true, teamId: null, statTeams: { 2020: [playedFor.id], 2021: [playedFor.id] } };
  const at = (season: number, phase: League['phase']): League => ({
    ...l,
    season,
    phase,
    players: { ...l.players, [player.id]: retired },
    retiredCoaches: {
      ...l.retiredCoaches,
      [coach.id]: { ...coach, career: [{ season: 2020, teamId: ledTeam.id, role: 'headCoach' }] },
    },
    gms: { ...l.gms, [gm.id]: { ...gm, teamId: null, career: [{ season: 2020, teamId: ranTeam.id }] } },
    hall: [
      {
        season: 2029,
        classOf: 2030,
        ballot: [],
        elected: [
          { kind: 'player', id: player.id, votes: 48, year: 1 },
          { kind: 'coach', id: coach.id, votes: 45, year: 1 },
          { kind: 'gm', id: gm.id, votes: 44, year: 1 },
        ],
      },
    ],
  });
  const colors = (t: Team) => ({ primary: t.colors[0], secondary: t.colors[1] });

  it('dresses an elected player in it, in the colors of the team he played the most seasons for', () => {
    const f = playerFace(at(2030, 'regular'), retired, null);
    expect(f.role).toBe('hall');
    expect(f.colors).toEqual(colors(playedFor));
  });
  // The owner: the gold starts the day he is voted in, the week of the final, not at the ceremony before the next season.
  it('puts it on the day the class is voted in, and not a day before', () => {
    const f = playerFace(at(2029, 'playoffs'), retired, null);
    expect(f.role).toBe('hall');
    expect(f.colors).toEqual(colors(playedFor));
    const before = playerFace({ ...at(2029, 'playoffs'), hall: [] }, retired, null);
    expect(before.role).toBe('pro');
    expect(before.colors).toEqual(FREE_AGENT);
  });
  it('dresses an elected head coach and general manager in it, in the team each led', () => {
    const league = at(2029, 'playoffs');
    expect(staffFace(league, league.retiredCoaches[coach.id])).toMatchObject({ hall: true, colors: colors(ledTeam) });
    expect(gmFace(league, league.gms[gm.id])).toMatchObject({ hall: true, colors: colors(ranTeam) });
    const early = { ...at(2029, 'playoffs'), hall: [] };
    expect(staffFace(early, early.retiredCoaches[coach.id]).hall).toBeUndefined();
    expect(gmFace(early, early.gms[gm.id]).hall).toBeUndefined();
  });
  it('dresses a retired coach in it when he went in as a player', () => {
    const played: Coach = { ...coach, id: coach.id + 1000, playerId: player.id };
    const league = at(2030, 'regular');
    expect(staffFace(league, played)).toMatchObject({ hall: true, colors: colors(playedFor) });
    expect(staffFace(league, { ...played, teamId: 0 }).hall).toBeUndefined();
  });
  it('draws the jacket where the game draws him', () => {
    const svg = renderToStaticMarkup(
      <GameFace size="card" look={() => playerFace(at(2030, 'regular'), retired, null)} />,
    );
    expect(svg).toContain('data-hall');
  });
});
