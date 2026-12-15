import { art, references, roll } from '../../../scripts/portrait-looks';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Portrait, type Role } from './Portrait';
import { cuts, womensCuts, features, tones, eyeGeometry, eyeSpacing, irises, rolledIris, greyStage } from './face';
import { expressionFor, outfitFor } from './look';
import { ORIGINS } from '../../engine/data/origins';
import { schoolColors } from './schools';
import type { Player } from '../../engine/types';

const colors = { primary: '#002244', secondary: '#C60C30' };
const draw = (role: Role, detail: number, woman = false) =>
  renderToStaticMarkup(
    <Portrait role={role} woman={woman} identity="same" age={35} colors={colors} size={36} face={{ detail }} />,
  );
describe('Sunday Ink portraits', () => {
  it('restricts eye black and nasal strips to padded uniforms, even with explicit overrides', () => {
    for (const detail of [2, 3]) {
      for (const role of ['coach', 'medic', 'scout', 'gm', 'draft', 'combine'] as const)
        for (const woman of [false, true]) expect(draw(role, detail, woman)).not.toContain('data-gear=');
      for (const role of ['pro', 'college'] as const) {
        expect(draw(role, detail)).toContain(detail === 2 ? 'data-gear="eye-black"' : 'data-gear="nose-strip"');
        expect(draw(role, detail, true)).not.toContain('data-gear=');
      }
    }
  });
  it('keeps glasses for staff and draws the softer marks on anyone', () => {
    const look = (role: Role, face: Record<string, number>) =>
      renderToStaticMarkup(<Portrait role={role} identity="same" age={45} colors={colors} size={36} face={face} />);
    for (const glasses of [1, 2, 3, 4]) {
      for (const role of ['pro', 'college'] as const)
        expect(look(role, { glasses })).not.toContain('data-gear="glasses"');
      for (const role of ['coach', 'scout', 'medic', 'gm'] as const)
        expect(look(role, { glasses })).toContain('data-gear="glasses"');
    }
    for (const role of ['pro', 'coach'] as const) {
      expect(look(role, { detail: 4 })).toContain('data-mark="scar"');
      expect(look(role, { detail: 5 })).toContain('data-mark="mole"');
    }
  });
  it('saves bald and receding heads for older men and rolls the high top rarely', () => {
    const share = (age: number, test: (cut: string) => boolean) => {
      const faces = Array.from({ length: 1500 }, (_, i) => features('age-' + i, age, 230));
      return faces.filter((f) => test(f.cut)).length / faces.length;
    };
    const thin = (cut: string) => cut === 'shaved' || cut === 'receding';
    expect(share(24, (c) => c === 'receding')).toBe(0);
    expect(share(24, thin)).toBeLessThan(0.04);
    expect(share(62, thin)).toBeGreaterThan(0.45);
    expect(share(24, (c) => c === 'flat')).toBeLessThan(0.02);
  });
  it('sews a captain patch onto the jersey only for captains', () => {
    const drawCaptain = (captain: number) =>
      renderToStaticMarkup(<Portrait {...art({ ...references[7], captain }, 'pro', 300)} />);
    expect(drawCaptain(0)).not.toContain('data-gear="captain"');
    expect(drawCaptain(3)).toContain('data-gear="captain"');
  });
  it('provides distinct hair silhouettes at thumbnail size', () => {
    for (const [woman, styles] of [
      [false, cuts],
      [true, womensCuts],
    ] as const) {
      const art = styles.map((cut) =>
        renderToStaticMarkup(
          <Portrait
            role={woman ? 'medic' : 'pro'}
            woman={woman}
            identity="art"
            age={33}
            colors={colors}
            size={36}
            face={{ cut }}
          />,
        ),
      );
      expect(new Set(art).size).toBe(styles.length);
      for (const svg of art) expect(svg).not.toMatch(/NaN|undefined/);
    }
  });
  it('uses the player hairstyle pools and preserves a cut through weight changes', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const face = features('player-' + i, 26, 180);
      if (tones.slice(0, 2).some((t) => t[0] === face.skin)) {
        expect(['waves', 'part', 'fade', 'buzz', 'quiff', 'shaved', 'taper', 'textured']).toContain(face.cut);
      }
      seen.add(face.cut);
      expect(features('player-' + i, 26, 350).cut).toBe(face.cut);
    }
    expect(seen.size).toBeGreaterThanOrEqual(14);
  });
  it('carries generated features and stature through to the editor', () => {
    const looks = Array.from({ length: 160 }, (_, i) => roll(references[0], false, 'R' + (600000 + i)));
    for (const key of ['height', 'weight', 'eye', 'nose', 'lips'] as const)
      expect(new Set(looks.map((a) => a[key])).size).toBeGreaterThanOrEqual(3);
    for (const look of looks) {
      const props = art(look, 'pro', 300);
      expect(props.face).toMatchObject({ eye: look.eye, nose: look.nose, lips: look.lips });
      expect(roll(look, true, 'R000042')).toMatchObject({ height: look.height, weight: look.weight });
    }
  });
  it('offers round staff, square players and the warm curl palette on fresh rolls', () => {
    const batch = (index: number) =>
      Array.from({ length: 200 }, (_, i) => roll(references[index], false, 'R' + (801000 + i)));
    const players = batch(0);
    const scouts = batch(4);
    expect(new Set(players.map((l) => l.shape))).toEqual(new Set([0, 1, 2, 3, 4]));
    expect(new Set(scouts.map((l) => l.shape))).toEqual(new Set([0, 1, 2, 3]));
    expect(scouts.some((l) => l.hair === 5)).toBe(true);
    for (const l of [...players, ...scouts]) expect(art(l, l.role, 200).face?.hairIndex).toBe(l.hair);
  });
  it('uses individually drawn locks and keeps exported paint references local to each portrait', () => {
    for (const cut of ['twists', 'locfade', 'locs', 'braids'] as const) {
      const svg = renderToStaticMarkup(<Portrait {...art({ ...references[7], cut }, 'scout', 320)} />);
      expect(svg).not.toContain('stroke-dasharray');
      const ids = new Set(Array.from(svg.matchAll(/id="([^"]+)"/g), (m) => m[1]));
      for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids.has(id)).toBe(true);
    }
  });
  it('clips each iris and keeps a bare neckline free of undershirt strokes', () => {
    const drawLook = (age: number, base = 0) =>
      renderToStaticMarkup(<Portrait {...art({ ...references[7], age, base }, 'pro', 520)} />);
    const image = drawLook(25);
    expect(image.match(/clip-path="url\(#[^"]+eye\)" data-iris/g)).toHaveLength(2);
    expect(image).not.toContain('data-gear="base"');
    expect(drawLook(25, 1)).toContain('data-gear="base"');
    expect(drawLook(34)).not.toContain('data-lines');
    expect(drawLook(35)).toContain('data-lines="light"');
    expect(drawLook(54)).not.toContain('data-lines="deep"');
    expect(drawLook(55)).toContain('data-lines="deep"');
  });
  it('keeps both lids over the iris, including wide spacing on shaved heads and women’s profiles', () => {
    for (const woman of [false, true])
      for (const cut of ['bob', 'shaved', 'braids', 'twists'] as const)
        for (const spacing of eyeSpacing)
          for (const eye of [0, 1, 2]) {
            const { distance, half, radius, lift, lower, irisY } = eyeGeometry({ woman, cut, spacing, eye });
            expect(lift).toBeLessThan(radius - irisY);
            expect(lower).toBeLessThan(radius + irisY);
            expect(irisY).toBeGreaterThan(-lift);
            expect(irisY).toBeLessThan(lower);
            expect(distance + half).toBeLessThan(22);
            expect(distance - half).toBeGreaterThan(6);
          }
  });
  it('uses the brown palette for automatic medium to dark looks and preserves manual iris choices', () => {
    for (const tone of [2, 3, 4, 5]) {
      for (let i = 0; i < 10; i++) expect([irises[0], irises[5]]).toContain(rolledIris(tone, i));
      expect(art({ ...references[0], tone, iris: 2 }, 'pro', 200).face?.iris).toBe(irises[2]);
    }
  });
  it('greys hair late and by chance: none before 50, salt and pepper first, some never', () => {
    const ids = Array.from({ length: 400 }, (_, i) => 'grey' + i);
    const share = (age: number, test: (stage: number) => boolean) =>
      ids.filter((id) => test(greyStage(id, age))).length / ids.length;
    expect(share(49, (s) => s > 0)).toBe(0);
    expect(share(55, (s) => s === 1)).toBeGreaterThan(0.2);
    expect(share(55, (s) => s >= 2)).toBe(0);
    expect(share(64, (s) => s >= 2)).toBeGreaterThan(0.2);
    expect(share(80, (s) => s === 0)).toBeGreaterThan(0.05);
    for (const id of ids) expect(greyStage(id, 70)).toBeGreaterThanOrEqual(greyStage(id, 60));
  });
  it('never rolls an open grin and lets personality influence expression', () => {
    const count = (label: string, mood: string) =>
      Array.from({ length: 2000 }, (_, i) => expressionFor('p' + i, label)).filter((m) => m === mood).length;
    for (const label of ['', 'Easygoing', 'Clutch', 'Loyal Lieutenant']) expect(count(label, 'grin')).toBe(0);
    expect(count('Hothead', 'focused')).toBeGreaterThan(count('Easygoing', 'focused'));
    expect(count('Disciplinarian', 'focused')).toBeGreaterThan(count('Player’s Coach', 'focused'));
  });
  it('provides every college with a home palette', () => {
    for (const o of ORIGINS) if (o.kind === 'college') expect(schoolColors(o.name), o.name).toBeDefined();
  });
  it('changes clothes with the draft calendar, including selected players until camp', () => {
    const p = { id: 1, scouting: {}, teamId: null } as Player;
    const league = { draftClass: [p.id] };
    expect(outfitFor({ ...league, phase: 'regular' }, p)).toBe('college');
    expect(outfitFor({ ...league, phase: 'freeAgency' }, p)).toBe('combine');
    const signed = { ...p, teamId: 1 };
    expect(outfitFor({ ...league, phase: 'draft' }, signed)).toBe('draft');
    expect(outfitFor({ draftClass: [], phase: 'regular' }, signed)).toBe('pro');
  });
});
