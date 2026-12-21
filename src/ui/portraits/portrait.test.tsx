import {
  armsFor,
  art,
  collarCases,
  collarExample,
  eyeCases,
  contourCases,
  fitCases,
  references,
  reviewCases,
  strongCases,
  revisitCases,
  roll,
  samples,
  characters,
  coachReads,
  drawnMouth,
  mouths,
  playerReads,
} from '../../../scripts/portrait-looks';
import { EXPRESSIONS, REVIEW_MODE, reviewIds, reviewLook, expressionLine } from '../../../scripts/portrait-review';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Portrait, statureScale, type Role } from './Portrait';
import {
  cuts,
  straightCuts,
  fullBeardBottom,
  piercingFor,
  faceWidth,
  jawBottom,
  jawProfile,
  womensCuts,
  features,
  tones,
  eyeGeometry,
  eyeSpacing,
  irises,
  rolledIris,
  greyStage,
  FACE_WIDE,
  greyed,
  greys,
  hairColors,
  cutsFor,
  HEAD_SIZE,
  profileHeight,
  keepsScar,
  settledWidth,
  sideWidth,
  TAPES,
  EAR_JEWEL,
  ageMarks,
  LONG_HEAD,
  mouthSize,
} from './face';
import { brows, eyeShapes } from './eyes';
import { coat, COLLAR_DEFAULT, COMBINE_BAND, collarCuts, NECK_FLOOR, NUMBER, NUMBER_WIDTH, uniformFit } from './kits';
import { STAFF_NECK, staffFit, staffGarment, staffGear, type Garment } from './staff';
import { dressBody, softCoat, tailorFor, tailoring, type Tailoring } from './office';
import { expressionFor, expressionOdds, moodLabels, moodOf, outfitFor, type Mouth } from './look';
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
  it('fits the band and mic to the ears and keeps the boom seated in both joints', () => {
    const coach = references.find((a) => a.id === 'S3')!;
    const render = (breadth: number, headset = true) =>
      renderToStaticMarkup(<Portrait {...art({ ...coach, breadth, headset }, 'coach', 300)} />);
    const scales = [0, 1, 2].map((breadth) => {
      const svg = render(breadth);
      const band = svg.split('data-layer="headset"')[1];
      const mic = band.split('data-layer="microphone"')[1];
      expect(mic).toMatch(/cx="140" cy="82"/);
      expect(mic).toMatch(/d="M140 82C[^"]+L116 99.5"/);
      expect(mic).toContain('rotate(-13 116 99.5)');
      return Number(band.match(/scale\(([.0-9]+) 1/)?.[1]);
    });
    expect(scales[0]).toBeLessThan(scales[1]);
    expect(scales[1]).toBeLessThan(scales[2]);
    expect(render(1, false)).not.toContain('data-layer="microphone"');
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
  it('keeps the five v25 player examples editable with their original settings', () => {
    expect(eyeCases.map((a) => a.id)).toEqual(['R402443', 'R241839', 'R186587', 'R941422', 'R746353']);
    for (const look of eyeCases) {
      // The closer pair (v30) comes only out of a close one, as on R402443.
      // A look saved before v34 wears no eye black style, jewelry or metal of its own.
      const { tape, earring, piercing, metal, stud, studSize, lipShape, ...rolled } = roll(
        references[0],
        false,
        look.id,
        1,
      );
      expect(lipShape).toBe(0);
      expect([tape, earring, piercing, metal, stud, studSize].every((v) => typeof v === 'number')).toBe(true);
      expect(look).toEqual({ ...rolled, spacing: rolled.spacing === 3 ? 0 : rolled.spacing });
      expect(art(look, 'pro', 360).face).toMatchObject({ eye: look.eye, shape: look.shape });
    }
  });
  it('opens with twenty faces on the expressions set, each card saying its read and expression (v39, v40)', () => {
    expect(REVIEW_MODE).toBe(EXPRESSIONS);
    const looks = reviewIds.map((id) => reviewLook(id, REVIEW_MODE));
    expect(looks).toHaveLength(20);
    expect(new Set(reviewIds).size).toBe(20);
    expect(looks.every((a, i) => a.woman === (i % 4 === 3))).toBe(true);
    const drawn = looks.map(drawnMouth);
    // Every look a face can roll at least three times, the grin never (v40).
    for (const m of ['calm', 'focused', 'wry', 'smile', 'easy'] as Mouth[])
      expect(drawn.filter((x) => x === m).length, m).toBeGreaterThanOrEqual(3);
    expect(drawn).not.toContain('grin');
    // Each reads as the game would: a player's personality, a coach's character, none on other staff.
    for (const l of looks) {
      const list = l.role === 'coach' || l.role === 'strength' ? coachReads : l.woman ? ['Unscouted'] : playerReads;
      expect(list, l.id).toContain(l.character);
    }
    expect(looks.filter((l) => l.role === 'coach' || l.role === 'strength').length).toBeGreaterThanOrEqual(3);
    expect(expressionLine(looks[0])).toBe('Born Leader → Smile');
    expect(expressionLine(looks[3])).toBe('No read → Smile');
    expect(expressionLine({ ...looks[0], mouth: 5 })).toBe('Set by hand → Grin');
    expect(strongCases).toHaveLength(8);
    expect(revisitCases).toHaveLength(10);
    for (const a of [...strongCases, ...revisitCases]) expect(reviewIds).not.toContain(a.id);
  });
  // The v36 front office set: the review set is now the sideline's (v37).
  const OFFICE_IDS = [
    'R492760',
    'W847327',
    'R292579',
    'W580430',
    'R207676',
    'W350218',
    'R160162',
    'W419283',
    'R784858',
    'W183919',
    'R579869',
    'W437327',
    'R476922',
    'W864444',
    'R152243',
    'W450959',
    'R120567',
    'W160162',
    'R176000',
    'W476922',
  ];
  it('shows every GM outfit in the front office review set', () => {
    const looks = OFFICE_IDS.map((id) => reviewLook(id, 4));
    expect(looks.every((l) => l.role === 'gm')).toBe(true);
    expect(looks.filter((l) => l.woman)).toHaveLength(10);
    const worn = new Set(looks.map((l) => staffGarment('gm', l.id, l.garment, l.woman)));
    expect(worn).toEqual(new Set(['suit', 'opencollar', 'jacket', 'pantsuit', 'blazerdress', 'dress']));
    // Every necklace, and the owner's two bad marks from v35.3 in their new cut.
    const necklaces = new Set(
      looks
        .filter((l) => l.woman)
        .map((l) => tailoring(l.id, true, staffGarment('gm', l.id, l.garment, true)).necklace),
    );
    expect(necklaces).toEqual(new Set([0, 1, 2, 3]));
    for (const id of ['W847327', 'W580430']) expect(OFFICE_IDS).toContain(id);
  });
  it('puts each of the owner’s v37 marks back in front of them in the review set (v38)', () => {
    // The v38 set, ten men and ten women every other face (the review now opens on v39's).
    const V38_IDS = [
      ...['R100493', 'W101139', 'R101003', 'W101547', 'R105015', 'W100799', 'R100459', 'W100646', 'R104216'],
      ...['W100765', 'R100527', 'W100901', 'R100442', 'W100425', 'R100051', 'W100663', 'R102108', 'W100204'],
      ...['R185238', 'W102210'],
    ];
    const looks = V38_IDS.map((id) => reviewLook(id, 3));
    expect(looks.every((a, i) => a.woman === (i % 2 === 1))).toBe(true);
    for (const woman of [true, false]) expect(looks.some((a) => a.woman === woman && a.specs)).toBe(true);
    const faces = looks.map((l) => ({
      l,
      f: features(l.id, l.age, l.weight, l.woman, !['pro', 'college', 'combine'].includes(l.role)),
    }));
    const tone = (f: { skin: string }) => tones.findIndex((t) => t[0] === f.skin);
    const players = faces.filter(({ l }) => l.role === 'pro' || l.role === 'college');
    expect(players.filter(({ f }) => f.shape === 0).length).toBeGreaterThanOrEqual(2);
    expect(players.some(({ f }) => f.cut === 'fro')).toBe(true);
    expect(players.some(({ f }) => f.cut === 'sponge' && tone(f) === 5 && f.beard > 0)).toBe(true);
    expect(players.some(({ l }) => l.weight >= 300 && ['smile', 'grin'].includes(drawnMouth(l)))).toBe(true);
    expect(players.some(({ l }) => l.number >= 10 && l.number <= 19)).toBe(true);
    expect(looks.filter((l) => l.role === 'coach' && l.headset)).toHaveLength(2);
    expect(looks.some((l) => l.role === 'strength')).toBe(true);
    expect(
      looks.some((l) => l.role === 'scout' && !l.woman && staffGarment('scout', l.id, l.garment) === 'opencollar'),
    ).toBe(true);
    const women = faces.filter(({ l }) => l.woman);
    expect(women).toHaveLength(10);
    expect(women.filter(({ f }) => tone(f) >= 4 && tone(f) <= 5).length).toBeGreaterThanOrEqual(5);
    expect(women.filter(({ l }) => l.age >= 60).length).toBeGreaterThanOrEqual(4);
    expect(
      women.some(({ l }) => l.role === 'scout' && staffGarment('scout', l.id, l.garment, true) === 'pantsuit'),
    ).toBe(true);
  });
  it('rolls the strength coach and a coach mostly in his headset, never on a woman (v38)', () => {
    const ids = Array.from({ length: 400 }, (_, i) => 'R' + (200000 + i));
    const sideline = ids.map((id) => reviewLook(id, 5));
    expect(sideline.some((l) => l.role === 'strength')).toBe(true);
    const coaches = sideline.filter((l) => l.role === 'coach');
    expect(coaches.filter((l) => l.headset).length / coaches.length).toBeGreaterThan(0.6);
    const staff = Array.from({ length: 400 }, (_, i) => reviewLook('R' + (300000 + i), 1));
    expect(staff.some((l) => l.role === 'strength')).toBe(true);
    expect(staff.some((l) => (l.role === 'strength' || l.role === 'coach') && l.woman)).toBe(false);
  });
  it('keeps three distinct chin lengths within the shorter jaw on each female head shape', () => {
    for (const a of revisitCases.filter((a) => a.woman)) {
      for (let shape = 0; shape < 5; shape++) {
        const heights = [0, 1, 2].map((chin) => {
          const { face } = art({ ...a, shape, chin }, a.role, 300);
          return jawBottom({ ...features(a.id, a.age, a.weight, true), ...face }, true);
        });
        expect(heights[0]).toBeLessThan(heights[1]);
        expect(heights[1]).toBeLessThan(heights[2]);
        expect(heights[2]).toBeLessThan(109);
      }
    }
  });
  it('casts both sleeve shadows and the collar shadow from the sewn edges', () => {
    const svg = renderToStaticMarkup(<Portrait {...art(references[7], 'pro', 300)} />);
    const shadows = [...svg.matchAll(/data-shadow="sleeve"><path d="([^"]+)"/g)];
    expect(shadows).toHaveLength(2);
    for (const [, edge] of shadows) expect(svg).toContain('d="' + edge + '" stroke=');
    const binding = svg.split('data-layer="collar">')[1].split('</g>')[0];
    const edges = [...binding.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
    expect(edges[2]).toBeTruthy();
    expect(edges.slice(0, 2)).toEqual([edges[2], edges[2]]);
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
        expect(['waves', 'part', 'fade', 'buzz', 'quiff', 'shaved', 'taper', 'textured', ...straightCuts]).toContain(
          face.cut,
        );
      }
      seen.add(face.cut);
      expect(features('player-' + i, 26, 350).cut).toBe(face.cut);
    }
    expect(seen.size).toBeGreaterThanOrEqual(18);
    for (const cut of straightCuts) expect(seen.has(cut)).toBe(true);
  });
  it('keeps all four lip shapes distinct across expressions and draws every contour with finite coordinates', () => {
    for (const role of ['pro', 'coach', 'scout'] as const) {
      for (const shape of [5, 6, 7]) {
        const look = {
          ...samples[0],
          role,
          shape,
          eye: shape + 1,
          woman: role === 'scout',
          beard: 0,
          specs: role === 'pro' ? 0 : 1,
        };
        for (const mouth of [1, 2, 3, 4, 5, 6]) {
          const drawings = [0, 1, 2, 3].map((lipShape) => {
            const svg = renderToStaticMarkup(<Portrait {...art({ ...look, mouth, lipShape }, role, 200)} />);
            expect(svg).not.toMatch(/NaN|Infinity|undefined/);
            return svg;
          });
          expect(new Set(drawings).size).toBe(4);
        }
      }
    }
  });
  it('carries generated features and stature through to the editor', () => {
    const looks = Array.from({ length: 160 }, (_, i) => roll(references[0], false, 'R' + (600000 + i)));
    expect(new Set(looks.map((a) => a.lipShape))).toEqual(new Set([0, 1, 2, 3]));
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
    expect(new Set(players.map((l) => l.shape))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(new Set(scouts.map((l) => l.shape))).toEqual(new Set([0, 1, 2, 3, 5, 6, 7]));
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
  it('keeps swept straight cuts off the two darkest skins and draws the lids like the originals', () => {
    for (const tone of [4, 5])
      for (const cut of ['waves', 'part', 'quiff', 'textured'] as const) expect(cutsFor(tone)).not.toContain(cut);
    for (let i = 0; i < 600; i++) {
      const f = features('R' + (310000 + i), 27, 240);
      if ([4, 5].includes(tones.findIndex((t) => t[0] === f.skin)))
        expect(['waves', 'part', 'quiff', 'textured']).not.toContain(f.cut);
    }
    // The originals' lash line runs out past the outer corner in a tail of
    // about two units, and the lower lid fades out before the inner corner.
    const xs = (path: string) =>
      path
        .match(/-?\d*\.?\d+/g)!
        .map(Number)
        .filter((_, i) => i % 2 === 0);
    for (const woman of [false, true])
      for (const eye of eyeShapes.keys()) {
        const e = eyeGeometry({ eye, spacing: eyeSpacing[1], woman, cut: 'buzz' });
        expect(Math.min(...xs(e.lid))).toBeGreaterThanOrEqual(-e.half - 2.1);
        if (!woman) expect(Math.min(...xs(e.lid))).toBeLessThanOrEqual(-e.half - 1.5);
        expect(Math.max(...xs(e.lash))).toBeLessThanOrEqual(e.half - 1.5);
      }
  });
  it('keeps both lids over the iris, including wide spacing on shaved heads and women’s profiles', () => {
    for (const woman of [false, true])
      for (const cut of ['bob', 'shaved', 'braids', 'twists'] as const)
        for (const spacing of eyeSpacing)
          for (const eye of eyeShapes.keys()) {
            const { distance, half, radius, lift, lower, irisY } = eyeGeometry({ woman, cut, spacing, eye });
            // Retain visible overlap even on the most open lid.
            expect(lift).toBeLessThan(radius - irisY - 0.7);
            expect(half).toBeLessThan(2.45 * radius);
            expect(lower).toBeLessThan(radius + irisY);
            expect(irisY).toBeGreaterThan(-lift);
            expect(irisY).toBeLessThan(lower);
            expect(distance + half).toBeLessThan(22);
            // The bridge spans about one eye across the four spacing presets.
            expect((distance - half) / half).toBeGreaterThan(0.9);
            expect((distance - half) / half).toBeLessThan(1.4);
          }
  });
  it('keeps the spacings distinct without moving a pupil inside its socket', () => {
    for (const woman of [false, true])
      for (const eye of eyeShapes.keys()) {
        const sockets = eyeSpacing.map((spacing) => eyeGeometry({ eye, spacing, woman, cut: woman ? 'bob' : 'burst' }));
        expect(sockets[0].distance).toBeGreaterThan(sockets[0].half * 2);
        expect(sockets[0].distance).toBeLessThan(sockets[1].distance);
        expect(sockets[1].distance).toBeLessThan(sockets[2].distance);
        // The rare closer pair sits inside the close one, still a socket apart.
        expect(sockets[3].distance).toBeLessThan(sockets[0].distance);
        expect(sockets[3].distance).toBeGreaterThan(1.9 * sockets[3].half);
        expect(new Set(sockets.map((x) => x.aperture)).size).toBe(1);
        expect(new Set(sockets.map((x) => x.irisY)).size).toBe(1);
      }
  });
  it('draws a different lid, opening and crease for each shape, with the glint inside the eye', () => {
    const eyes = eyeShapes.map((_, eye) => eyeGeometry({ eye, spacing: eyeSpacing[1], woman: false, cut: 'buzz' }));
    for (const key of ['aperture', 'lid', 'lash', 'fold'] as const)
      expect(new Set(eyes.map((e) => e[key])).size).toBe(eyeShapes.length);
    for (const e of eyes) expect(e.lift).toBeGreaterThan(0.92 + 0.52);
  });
  it('keeps facial proportions, gaze and brow selection when a generated look changes roles', () => {
    const looks = Array.from({ length: 240 }, (_, i) => roll(references[10], false, 'R' + (639700 + i)));
    for (const key of ['breadth', 'browHeight', 'bridge', 'volume'] as const)
      expect(new Set(looks.map((a) => a[key]))).toEqual(new Set([0, 1, 2]));
    expect(new Set(looks.map((a) => a.eye)).size).toBe(eyeShapes.length);
    expect(new Set(looks.map((a) => a.brow)).size).toBe(brows.length);
    for (const look of looks) {
      const { eye, brow, breadth, browHeight, bridge, volume } = look;
      const player = art(look, 'pro', 320);
      expect(player.face).toMatchObject({ eye, brow, breadth, browHeight, bridge, volume });
      expect(art(look, 'medic', 56).face).toEqual(player.face);
      expect(player.face?.width).toEqual(features(look.id, look.age, look.weight, false, false, 2).width);
    }
  });
  it('avoids runs of the same features on consecutively numbered players', () => {
    const roster = Array.from({ length: 3000 }, (_, i) => features('R' + (630000 + i), 29, 235));
    // Neighbours should match about as often as two independent draws
    // from the same weighted pool (sum of squared frequencies).
    for (const key of ['brow', 'cut', 'beard', 'eye', 'tilt', 'skin', 'nose', 'lips'] as const) {
      const counts = new Map<string | number, number>();
      let repeats = 0;
      roster.forEach((f, i) => {
        const value = f[key];
        counts.set(value, (counts.get(value) ?? 0) + 1);
        if (i && value === roster[i - 1][key]) repeats++;
      });
      const expected = Array.from(counts.values()).reduce((acc, n) => acc + (n / roster.length) ** 2, 0);
      expect(Math.abs(repeats / (roster.length - 1) - expected), key).toBeLessThan(0.04);
    }
  });
  it('distinguishes different builds even with matching face, hair, kit and weight', () => {
    const pose = (height: number) =>
      renderToStaticMarkup(<Portrait {...art({ ...references[10], height, weight: 218 }, 'pro', 200)} />);
    const arm = (height: number) => pose(height).match(/data-arm="right" transform="([^"]+)"/)?.[1];
    expect(arm(68)).toBeDefined();
    expect(arm(68)).not.toEqual(arm(81));
  });
  it('preserves the six reported builds and their automatic expressions', () => {
    expect(fitCases.map(({ id, height, weight }) => [id, height, weight])).toEqual([
      ['R861704', 75, 204],
      ['R309074', 71, 181],
      ['R090263', 79, 195],
      ['R201305', 78, 213],
      ['R767902', 80, 323],
      ['R197467', 75, 201],
    ]);
    const expressions = ['smile', 'wry', 'smile', 'wry', 'calm', 'smile'];
    fitCases.forEach((look, i) => {
      const svg = renderToStaticMarkup(<Portrait {...art(look, 'pro', 320)} />);
      expect(svg).toContain(`data-mouth="${expressions[i]}"`);
      expect(svg.match(/data-iris=/g)).toHaveLength(2);
    });
  });
  it('keeps the tapered and wide New England examples editable with the reported settings', () => {
    expect(
      contourCases.map(({ id, shape, breadth, jaw, eye, spacing }) => [id, shape, breadth, jaw, eye, spacing]),
    ).toEqual([
      ['R146987', 2, 1, 0, 5, 0],
      ['R060495', 1, 2, 1, 1, 2],
      ['R367913', 3, 2, 1, 4, 2],
    ]);
    for (const look of contourCases) {
      const svg = renderToStaticMarkup(<Portrait {...art(look, 'pro', 320)} />);
      expect(svg).toContain('data-neck="player"');
      expect(svg.match(/data-arm=/g)).toHaveLength(2);
    }
  });
  it('limits the combined length of a long head and chin without losing chin choices', () => {
    const [player, gm] = collarCases;
    for (const look of [player, gm]) {
      const staff = look.role === 'gm';
      const lengths = [0, 1, 2].map((chin) => {
        const { face } = art({ ...look, chin }, look.role, 320);
        return jawBottom({ ...features(look.id, look.age, look.weight), ...face }, staff);
      });
      expect(lengths[0]).toBeLessThan(lengths[1]);
      expect(lengths[1]).toBeLessThan(lengths[2]);
      // Include the overhang of the GM's full beard.
      expect(staff ? fullBeardBottom(lengths[2], look.shape) : lengths[2]).toBeLessThan(staff ? 114 : 112);
    }
  });
  it('fits the neck and shoulders to a 5′9″ 180 lb and a 6′6″ 325 lb build on the same face', () => {
    const gm = collarCases[1];
    function fit(tall: number, weight: number) {
      const face = { ...features(gm.id, gm.age, weight), ...art({ ...gm, weight }, 'gm', 320).face };
      return { suit: staffFit('gm', face, tall, 114), pads: uniformFit(tall, face.fullness) };
    }
    const light = fit(-5 / 9, 180);
    const heavy = fit(4 / 8, 325);
    expect(heavy.suit.neck - light.suit.neck).toBeGreaterThan(3);
    expect(heavy.suit.offset).toBeLessThan(light.suit.offset);
    // A thin neck under pads read as a child's (the owner, v33.1), so the gap is smaller in pads.
    expect(heavy.pads.neck - light.pads.neck).toBeGreaterThan(1.5);
    expect(heavy.pads.shoulders).toBeGreaterThan(light.pads.shoulders);
    expect(heavy.pads.armWidth).toBeGreaterThan(light.pads.armWidth);
    const tallLight = fit(4 / 8, 180);
    expect(tallLight.suit.neck).toBeLessThan(light.suit.neck);
    expect(tallLight.pads.neck).toBeLessThan(light.pads.neck);
  });
  it('holds width below the cheekbone on long, lean tapered faces, including the narrowest chin', () => {
    const player = contourCases[0];
    for (const weight of [160, player.weight, 335]) {
      const widths = [0, 1, 2].map((jaw) => {
        const { face } = art({ ...player, weight, jaw }, 'pro', 320);
        const profile = jawProfile({ ...features(player.id, player.age, weight), ...face });
        // The skull has a half width of 31 at the top of the cheek, and the
        // cheek turns in from there toward the jaw (the owner's originals, v32).
        expect(profile.cheek).toBeGreaterThan(28);
        expect(profile.corner).toBeGreaterThan(22);
        expect(profile.chinWidth).toBeGreaterThan(10.75);
        expect(profile.chinWidth).toBeLessThan(profile.corner);
        return profile.chinWidth;
      });
      expect(widths[0]).toBeLessThan(widths[1]);
      expect(widths[1]).toBeLessThan(widths[2]);
    }
  });
  it('carries a fuller cheek out to the cheekbone and jaw, as the originals do', () => {
    const player = contourCases[0];
    for (const woman of [false, true]) {
      for (const shape of [0, 1, 2, 3, 4]) {
        const [lean, natural, full] = [-1, 0, 1].map((cheek) =>
          jawProfile({ ...features(player.id, player.age, player.weight, woman), shape, cheek }),
        );
        // A lean face keeps the old width; the full one is clearly broader.
        expect(Math.abs(lean.bone - 31)).toBeLessThan(woman ? 0.01 : 0.9);
        expect(natural.bone).toBeGreaterThan(lean.bone + 0.6);
        expect(full.bone).toBeGreaterThan(natural.bone + 0.6);
        // A tapered man's full cheek stops 1.4 past his cheekbone (the owner, v30).
        expect(full.cheek - lean.cheek).toBeGreaterThan(woman ? 3.5 : shape === 2 ? 3.2 : 3.8);
        expect(full.corner).toBeGreaterThanOrEqual(lean.corner);
        // A round or square woman stops short of a melon.
        if (woman && shape >= 3) expect(full.bone).toBeLessThan(32.5);
      }
    }
  });
  it('keeps the widest men inside the originals, and a large eye on a man never wide open', () => {
    // A wide skull, weight and full cheeks stacked read too wide (the owner, v30).
    for (let i = 0; i < 600; i++) {
      const f = features('W' + i, 24 + (i % 30), 190 + (i % 8) * 22, false);
      const width = settledWidth(f);
      // FACE_WIDE: beside the originals a man's face ran narrow for its length (v32).
      expect(width).toBeLessThan(1.01 * FACE_WIDE);
      expect(width * sideWidth(jawProfile(f))).toBeLessThan(32.8 * FACE_WIDE);
      if (f.eyeSize > 1) expect(f.open).toBeLessThanOrEqual(1);
      if (f.tilt >= 3) expect(f.liner).toBeLessThanOrEqual(1);
    }
  });
  it('keeps the three head widths distinct and proportionate to the pad span', () => {
    for (const bulk of [-0.6, -0.3, 0, 0.5, 1]) {
      for (const shape of [0, 1, 2, 3, 4]) {
        const widths = [0, 1, 2].map((breadth) => faceWidth(shape, breadth, bulk, false));
        expect(widths[1] - widths[0]).toBeGreaterThan(0.025);
        expect(widths[2] - widths[1]).toBeGreaterThan(0.025);
        for (const tall of [-1, 0, 1]) {
          const fit = uniformFit(tall, bulk);
          // Temples span x=68..132. Each cap reaches from x=46 to x=6.5
          // before the jersey is scaled about x=100.
          const span = 2 * (54 + 39.5 * fit.padWidth) * fit.shoulders;
          expect(fit.neck).toBeLessThan(23.5);
          for (const width of widths) {
            // A heavy man's whole head fills out a little (v24).
            expect(width).toBeLessThan(1.025 + Math.max(0, bulk) * 0.034);
            const ratio = (64 * width * fit.head) / span;
            expect(ratio).toBeGreaterThan(0.28);
            expect(ratio).toBeLessThan(0.365);
          }
        }
      }
    }
  });
  it('slows a heavy build past the middle, so the arms never read as a bodybuilder (the owner, v31)', () => {
    const lean = uniformFit(1, 0);
    const heavy = uniformFit(1, 1);
    expect(heavy.armWidth).toBeGreaterThan(lean.armWidth);
    expect(heavy.armWidth).toBeLessThan(1.11);
    expect(heavy.padWidth).toBeLessThan(1.045);
    // The head no longer fills out with him: his face is drawn wider already, and
    // a lineman's head over his pads read massive (the owner, v33.1 and v40).
    expect(heavy.head).toBeLessThan(lean.head);
    expect(heavy.head).toBeGreaterThan(lean.head - 0.04);
  });
  it("draws a woman's focused mouth calm and keeps her focused brow (the owner, v31)", () => {
    const woman = samples.find((s) => s.id === 'S4')!;
    expect(woman.woman).toBe(true);
    const svg = (mouth: number) => renderToStaticMarkup(<Portrait {...art({ ...woman, mouth }, woman.role, 200)} />);
    expect(svg(2)).toContain('data-mouth="calm"');
    expect(svg(2)).toContain('data-expression="focused"');
    const man = renderToStaticMarkup(<Portrait {...art({ ...references[0], mouth: 2 }, references[0].role, 200)} />);
    expect(man).toContain('data-mouth="focused"');
  });
  it('leaves a break in the ink between nostrils on each bridge', () => {
    const lines = [0, 1, 2].map((bridge) => {
      const svg = renderToStaticMarkup(<Portrait {...art({ ...references[0], bridge }, 'pro', 200)} />);
      const tip = svg.match(/d="([^"]+)" data-nose="tip"/)?.[1];
      expect(tip).toBeDefined();
      const parts = tip!.split('M').slice(1);
      expect(parts).toHaveLength(2);
      const xs = parts.map((part) => [...part.matchAll(/([0-9.]+) [0-9.]+/g)].map((m) => Number(m[1])));
      expect(Math.max(...xs[0])).toBeLessThan(100);
      expect(Math.min(...xs[1])).toBeGreaterThan(100);
      return tip;
    });
    expect(new Set(lines).size).toBe(3);
  });
  it('keeps eye size in proportion to the cheekbones even with the largest open lids', () => {
    for (const woman of [true, false])
      for (const eye of eyeShapes.keys())
        for (const bone of [30, 34]) {
          const e = eyeGeometry({ eye, spacing: eyeSpacing[1], woman, cut: 'buzz', open: 1.06, eyeSize: 1.04, bone });
          const span = (e.distance + e.half * e.scale) / bone;
          expect(span).toBeGreaterThan(0.59);
          expect(span).toBeLessThan(0.7);
          expect((e.lift + e.lower) * e.height).toBeLessThan(4.01);
          expect((e.irisRadius * e.scale) / bone).toBeLessThan(0.091);
        }
  });
  it('follows the sleeve side and keeps both upper arms under a short undershirt', () => {
    for (const [sleeve, side, bare] of [
      [0, 0, 2],
      [1, 0, 2],
      [2, 1, 1],
      [2, 2, 1],
      [2, 0, 0],
    ]) {
      const svg = renderToStaticMarkup(<Portrait {...art({ ...samples[0], sleeve, side }, 'pro', 200)} />);
      expect(svg.match(/data-layer="biceps"/g) ?? []).toHaveLength(bare);
      expect(svg.match(/data-layer="compression"/g) ?? []).toHaveLength(2 - bare);
    }
  });
  it('shades a bare arm softly on every build, with no muscle crease (the owner, 0.5.13)', () => {
    // Too much shading read as a bodybuilder: past the one shadow on the inside of the arm, no layer is darker than
    // 0.35, that shadow stays under 0.75, and the crease under the biceps is never drawn. Build still varies the arm.
    const seams = new Set<string>();
    for (const [n, weight] of [180, 215, 250, 290, 335].entries())
      for (const id of ['P1001', 'P2044', 'P3107', 'P4180', 'P5233']) {
        const svg = renderToStaticMarkup(
          <Portrait identity={id + n} role="pro" age={27} weight={weight} colors={colors} size={200} />,
        );
        for (const arm of svg.split('data-layer="biceps"').slice(1)) {
          const layer = arm.slice(0, arm.indexOf('</g>'));
          const opacities = [...layer.matchAll(/opacity="([\d.]+)"/g)].map((m) => +m[1]).sort((a, b) => b - a);
          expect(opacities[0]).toBeLessThan(0.75);
          expect(opacities[1]).toBeLessThanOrEqual(0.35);
          expect(layer.match(/<path/g)).toHaveLength(7 + (layer.includes('opacity=".13"') ? 1 : 0));
        }
        seams.add(svg.match(/data-arm="right"[\s\S]*?<path d="M46.5 144 Q([\d.]+)/)?.[1] ?? '');
      }
    expect(seams.size).toBeGreaterThan(10);
  });
  it('gives the shoulder cap depth: a domed top and a hem that wraps the arm (the owner, v32)', () => {
    const svg = renderToStaticMarkup(<Portrait {...art(references[0], 'pro', 200)} />);
    const top = svg.match(/data-pad="cap"><path d="([^"]+)"/)?.[1];
    expect(top).toBeDefined();
    const ys = [...top!.matchAll(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g)].map((m) => +m[2]);
    // The originals' cap runs about 34 units from its top to the hem; ours
    // ran 28 under a flat top, a plank with the arm hung under it.
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(33);
    // The top rises between the seam and the outer edge.
    expect(Math.min(...ys)).toBeLessThan(ys[0] - 1.5);
  });
  it('keeps both shoulder caps and their stripe clip inside each uniform SVG', () => {
    for (const role of ['pro', 'college'] as const) {
      const pair = renderToStaticMarkup(
        <>
          {fitCases.slice(0, 2).map((look, i) => (
            <Portrait key={look.id} {...art({ ...look, away: !!i }, role, 320)} sleeves="three" />
          ))}
        </>,
      );
      const seen = new Set<string>();
      const uniforms = pair.match(/<svg.*?<\/svg>/gs) ?? [];
      expect(uniforms).toHaveLength(2);
      for (const svg of uniforms) {
        expect(svg.match(/data-pad="cap"/g)).toHaveLength(2);
        const ids = new Set(Array.from(svg.matchAll(/id="([^"]+)"/g), (m) => m[1]));
        for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) {
          expect(ids.has(id)).toBe(true);
          expect(seen.has(id)).toBe(false);
        }
        for (const id of ids) seen.add(id);
      }
    }
    for (const role of ['combine', 'draft', 'coach', 'medic', 'scout', 'gm'] as const)
      expect(draw(role, 0)).not.toContain('data-pad=');
  });
  it('keeps the reported beard inputs editable and follows the jaw on both chin straps', () => {
    expect(reviewCases.map((f) => [f.id, f.beard])).toEqual([
      ['R889656', 3],
      ['R873131', 6],
      ['R124461', 1],
      ['R202660', 3],
      ['R110942', 6],
    ]);
    for (const look of reviewCases.filter((l) => l.beard === 3)) {
      const straps = [0, 1, 2].map((chin) => {
        const svg = renderToStaticMarkup(<Portrait {...art({ ...look, chin }, 'pro', 320)} />);
        const strap = svg.match(/data-beard="strap"><path d="([^"]+)" stroke="url[^"]+" stroke-width="([^"]+)"/);
        expect(strap?.[1]).toMatch(/Z$/);
        expect(Number(strap?.[2])).toBeLessThan(2);
        return strap?.[1];
      });
      expect(new Set(straps).size).toBe(3);
    }
  });
  it('keeps a jersey number between the arm seams and lets the circle crop its foot (the owner, v28)', () => {
    // Two digits sit on a pitch of 32, 60 units across before the font's width.
    for (const width of Object.values(NUMBER_WIDTH)) expect(60 * width).toBeLessThanOrEqual(NUMBER.span);
    for (const height of [66, 70, 74, 78, 82])
      for (const weight of [175, 240, 345]) {
        const tall = Math.max(-1, Math.min(1, (height - 74) / (height < 74 ? 9 : 8)));
        const face = features('R123456', 27, weight, false);
        const fit = uniformFit(tall, face.fullness);
        // Where Portrait puts the body under this chin, then the camera.
        const chin = fit.offset + 65 + fit.head * HEAD_SIZE * profileHeight(face) * (jawBottom(face, false) - 65);
        const body = Math.max(fit.rise, chin + fit.head * HEAD_SIZE * 3.3 - 117);
        const scale = statureScale(tall);
        const top = 200 - scale * (200 - body - fit.numberTop);
        const shown = (199 - top) / (42 * NUMBER.height * scale);
        // Never the whole number, and never so little that a 9 reads as an 8.
        expect(shown).toBeLessThan(0.85);
        expect(shown).toBeGreaterThan(0.6);
      }
  });
  it("dresses staff from their job's wardrobe and players' arms at the game's rates, keeping the samples' tops", () => {
    // Like the game's staff, one scout isn't every scout (the owner, v32).
    const ids = Array.from({ length: 200 }, (_, i) => 'R' + String(100000 + i * 7919));
    for (const role of ['coach', 'scout', 'medic'] as const) {
      const worn = new Set(ids.map((id) => staffGarment(role, id)));
      // Every top in the job's wardrobe turns up (v38: three for a coach or scout, four for a medic).
      expect(worn.size).toBe({ coach: 3, scout: 3, medic: 4 }[role]);
      expect(staffGarment(role, ids[0], role === 'medic' ? 'scrubs' : 'jacket')).toBe(
        role === 'medic' ? 'scrubs' : 'jacket',
      );
    }
    // A top his job doesn't wear is not kept.
    expect(staffGarment('scout', ids[0], 'scrubs')).not.toBe('scrubs');
    const svg = renderToStaticMarkup(<Portrait {...art(references.find((r) => r.id === 'S3')!, 'coach', 200)} />);
    expect(art(references.find((r) => r.id === 'S3')!, 'coach', 200).garment).toBe('jacket');
    expect(svg).toContain('data-layer="staff-neck"');
    const arms = ids.map(armsFor);
    const share = (n: number) => arms.filter((a) => a.sleeve === n).length / arms.length;
    expect(share(0)).toBeGreaterThan(0.4);
    expect(share(1)).toBeGreaterThan(0.05);
    expect(share(2)).toBeGreaterThan(0.1);
    expect(arms.every((a) => a.side >= 0 && a.color >= 0)).toBe(true);
  });
  it('drops the neck straight into a collar that opens at its side, players and staff', () => {
    // A long curve out from the jaw read as a tree trunk; the originals' neck
    // runs straight down and the collar meets it (the owner, v33).
    const num = (t: string) => Number(t);
    for (const shape of [0, 1, 2, 3, 4])
      for (const weight of [190, 260, 340]) {
        const look = { ...references[0], id: 'R10' + shape + weight, shape, weight };
        const svg = renderToStaticMarkup(<Portrait {...art(look, 'pro', 200)} />);
        const neck = svg.match(/data-neck="player"><path d="M([\d.]+) 80V([\d.]+)L([\d.]+) ([\d.]+)/)!;
        const [x, knee, x2, y2] = neck.slice(1).map(num);
        expect(knee).toBeGreaterThan(104);
        // Two stages: a short steep one under the jaw before the turn to the traps.
        expect((y2 - knee) / (x - x2)).toBeGreaterThan(2);
        const band = svg.match(/data-layer="collar"><path d="M[\d.]+ [\d.]+L([\d.]+) /)!;
        expect(Math.abs(num(band[1]) - Math.max(71, x - 0.4))).toBeLessThan(0.01);
      }
    const corners = {
      polo: / M([\d.]+) 118.71 L61.61|"M([\d.]+) 118.71 L61.61/,
      scrubs: /M([\d.]+) 123.54L100 149.73/,
      jacket: /M([\d.]+) 113.9 L49.64/,
    } as const;
    for (const [role, garment] of [
      ['scout', 'polo'],
      ['medic', 'scrubs'],
      ['coach', 'jacket'],
      ['medic', 'polo'],
    ] as const)
      for (const woman of [false, true]) {
        if (woman && role === 'coach') continue;
        const look = { ...references[0], id: 'R777001', role, woman, garment };
        const svg = renderToStaticMarkup(<Portrait {...art(look, role, 200)} />);
        const x = num(svg.match(/data-layer="staff-neck"[^>]*><path d="M([\d.]+) -36 V/)![1]);
        const corner = svg.match(corners[garment])!;
        expect(num(corner[1] ?? corner[2])).toBeCloseTo(x - 0.3, 6);
      }
  });

  it('opens a GM collar past the neck, more for a woman, and leaves other staff collars at the neck', () => {
    for (const woman of [false, true]) {
      const face = features('R889656', 40, 200, woman);
      const gm = staffFit('gm', face, 0, 114);
      expect(gm.open - gm.neck).toBeCloseTo(woman ? 4.5 : 2.5);
      for (const role of ['medic', 'scout', 'coach'] as const) {
        const fit = staffFit(role, face, 0, 114);
        expect(fit.open).toBe(fit.neck);
      }
    }
  });
  it('fits each staff collar to the moving chin through changes of height, weight and facial hair', () => {
    for (const role of ['gm', 'medic', 'scout', 'coach'] as const) {
      for (const woman of [false, true])
        for (const weight of [160, 269, 360])
          for (const tall of [-1, 1]) {
            const face = features('R889656', 29, weight, woman);
            const a = staffFit(role, { ...face, beard: 0 }, tall, 114);
            const b = staffFit(role, { ...face, beard: 0 }, tall, 121);
            const depth = a.opening + a.offset - 114;
            // A GM's chin clears the collar's points by a short neck (the owner, v28).
            // Other staff show a short straight neck above the collar (v33.1).
            const lower = role === 'gm' ? 0 : STAFF_NECK;
            expect(depth).toBeGreaterThan((role === 'gm' ? 15 : 16) + lower);
            expect(depth).toBeLessThan((role === 'gm' ? 23 : role === 'medic' ? 27 : 29) + lower);
            expect(b.offset - a.offset).toBeCloseTo(7);
            expect(staffFit(role, { ...face, beard: 1 }, tall, 114).offset).toBeCloseTo(a.offset);
          }
      expect(renderToStaticMarkup(<Portrait {...art(reviewCases[0], role, 230)} />)).toContain(
        'data-layer="staff-neck"',
      );
    }
    expect(renderToStaticMarkup(<Portrait {...art(reviewCases[0], 'pro', 230)} />)).not.toContain(
      'data-layer="staff-neck"',
    );
  });
  it('keeps cornrows and long braids distinct on saved looks, with a smaller share of automatic braided cuts', () => {
    const player = reviewCases.find((l) => l.id === 'R873131')!;
    const long = reviewCases.find((l) => l.id === 'R110942')!;
    for (const look of [player, long]) {
      const svg = renderToStaticMarkup(<Portrait {...art(look, 'pro', 320)} />);
      expect(svg).toContain('data-hair="' + look.cut + '"');
      expect(svg).not.toContain('data-hair="' + (look === long ? 'cornrows' : 'braids') + '"');
    }
    for (const woman of [false, true]) {
      const group = Array.from({ length: 2000 }, (_, i) => features('mix-' + i, 26, 208, woman)).filter((f) =>
        ['cornrows', 'braids', 'locs', 'locfade', 'twists'].includes(f.cut),
      );
      expect(group.length).toBeGreaterThan(40);
      expect(group.length).toBeLessThan(210);
      expect(group.some((f) => f.cut === 'braids')).toBe(true);
      expect(group.some((f) => f.cut === 'locs')).toBe(true);
    }
  });
  it('uses the brown palette for automatic medium to dark looks and preserves manual iris choices', () => {
    const browns = [0, 1, 3, 5, 7].map((i) => irises[i]);
    for (const tone of [2, 3, 4, 5]) {
      for (let i = 0; i < 12; i++) expect(browns).toContain(rolledIris(tone, i));
      expect(new Set(Array.from({ length: 12 }, (_, i) => rolledIris(tone, i))).size).toBeGreaterThanOrEqual(4);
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
  it('rolls the newer women’s cuts, shorter hair past fifty and the brow scar mostly on players (the owner, v29)', () => {
    const young = Array.from({ length: 3000 }, (_, i) => features('W' + (700000 + i), 30, 170, true));
    for (const cut of ['curtain', 'twa'] as const) {
      const share = young.filter((f) => f.cut === cut).length / young.length;
      expect(share).toBeGreaterThan(0.04);
      expect(share).toBeLessThan(0.12);
    }
    const older = Array.from({ length: 3000 }, (_, i) => features('W' + (700000 + i), 58, 170, true));
    const long = (faces: typeof young) => faces.filter((f) => f.cut === 'long' || f.cut === 'curtain').length;
    expect(long(older)).toBeLessThan(long(young) * 0.5);
    const scarred = Array.from({ length: 6000 }, (_, i) => 'R' + (800000 + i)).filter(
      (id) => features(id, 40, 230).detail === 4,
    );
    const kept = scarred.filter((id) => keepsScar(id, 'medic')).length / scarred.length;
    expect(scarred.every((id) => keepsScar(id, 'pro'))).toBe(true);
    expect(kept).toBeGreaterThan(0.25);
    expect(kept).toBeLessThan(0.42);
  });
  it('keeps a woman’s jaw within reach of her cheekbone and a real chin under it', () => {
    for (let i = 0; i < 500; i++) {
      const p = jawProfile(features('W' + (720000 + i), 45, 160, true));
      expect(p.bone - p.corner).toBeLessThanOrEqual(10.5 + 1e-9);
      expect(p.chinWidth).toBeGreaterThanOrEqual(10.25);
    }
  });
  it('greys in clean steps rather than blending a colour toward grey', () => {
    for (const color of hairColors) {
      expect(greyed(color, 0)).toBe(color);
      for (const stage of [1, 2, 3]) expect(greys).toContain(greyed(color, stage));
      // Salt and pepper, then a mid steel the oldest never pass: silver and
      // white read pale (the owner, v32).
      expect(greyed(color, 2)).toBe(greys[1]);
      expect(greyed(color, 3)).toBe(greys[1]);
    }
    expect(greyed(hairColors[0], 1)).toBe(greys[0]);
    expect(greys).toHaveLength(2);
  });
  it('shows height through the camera: a short man stands smaller in the frame than a tall one', () => {
    const scale = (height: number) =>
      Number(
        /data-layer="person" transform="translate\(100 200\) scale\(([\d.]+)\)/.exec(
          renderToStaticMarkup(
            <Portrait identity="R343204" role="pro" colors={colors} age={27} size={200} height={height} />,
          ),
        )?.[1] ?? 1,
      );
    expect(scale(67)).toBeLessThan(scale(74) - 0.04);
    expect(scale(80)).toBeGreaterThan(scale(74) + 0.025);
    // Zoomed out so the tallest still fits in the frame.
    expect(scale(82)).toBeLessThanOrEqual(1.02);
  });
  it('varies how wide each face opens its eyes and how heavy its liner is, lids still over the iris', () => {
    for (const eye of eyeShapes.keys()) {
      const at = (open: number, liner = 1) =>
        eyeGeometry({ eye, spacing: eyeSpacing[1], woman: false, cut: 'buzz', open, liner });
      expect(at(0.86).lift).toBeLessThan(at(1).lift);
      expect(at(1.07).lift).toBeGreaterThanOrEqual(at(1).lift);
      for (const open of [0.86, 1.07]) expect(at(open).lift).toBeLessThan(at(open).radius - at(open).irisY - 0.7);
      expect(at(1, 1.16).lid).not.toBe(at(1, 0.84).lid);
    }
    const looks = Array.from({ length: 300 }, (_, i) => features('E' + i, 27, 230));
    for (const key of ['eye', 'eyeSize', 'open', 'liner'] as const)
      expect(new Set(looks.map((f) => f[key])).size).toBeGreaterThanOrEqual(3);
  });
  it('keeps the owner’s v24 notes: lone moustaches rarer and trimmed on the young, no brow scar on a woman', () => {
    // Under 25 there is none at all (v38): the young man's trimmed one is read at 29.
    const men = Array.from({ length: 3000 }, (_, i) => features('M' + i, 29, 230));
    const lone = men.filter((f) => f.beard === 4);
    expect(lone.length / men.length).toBeLessThan(0.07);
    expect(lone.length).toBeGreaterThan(0);
    expect(lone.every((f) => f.stache > 0)).toBe(true);
    const women = Array.from({ length: 3000 }, (_, i) => features('W' + i, 45, 165, true));
    expect(women.some((f) => f.detail === 4)).toBe(false);
    // Braids, locs and a puff are rare on a woman with light skin, common on dark.
    const textured = (light: boolean) => {
      const set = women.filter((f) => tones.findIndex((t) => t[0] === f.skin) <= 1 === light);
      return set.filter((f) => ['braids', 'locs', 'puff'].includes(f.cut)).length / set.length;
    };
    expect(textured(true)).toBeLessThan(0.05);
    expect(textured(false)).toBeGreaterThan(textured(true) * 2);
  });
  it('never rolls the grin: no read grins, and personality still leans the expression (the owner, v40)', () => {
    const count = (label: string | undefined, mood: string) =>
      Array.from({ length: 2000 }, (_, i) => expressionFor('p' + i, label)).filter((m) => m === mood).length;
    for (const label of [...playerReads, ...coachReads, undefined]) expect(count(label, 'grin'), String(label)).toBe(0);
    expect(count('Easygoing', 'smile')).toBeGreaterThan(count('Clutch', 'smile'));
    expect(count('Hothead', 'focused')).toBeGreaterThan(count('Easygoing', 'focused'));
    expect(count('Disciplinarian', 'focused')).toBeGreaterThan(count('Player’s Coach', 'focused'));
  });
  it('gives every read a mood whose odds add up to one and match its rolls (v39)', () => {
    // Every read the editor offers is a player's or a coach's, and every one sits in a group.
    expect(new Set([...playerReads, ...coachReads])).toEqual(new Set(characters.filter((c) => c !== 'Unscouted')));
    const grouped = Object.values(moodLabels).flat();
    for (const read of [...playerReads, ...coachReads]) expect(grouped, read).toContain(read);
    expect(moodOf('Unscouted')).toBe('neutral');
    for (const read of ['Hothead', 'Quiet Pro', 'Clutch', 'Easygoing', 'Coaster', 'Jittery']) {
      const odds = expressionOdds(read);
      expect(Object.values(odds).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
      const rolls = Array.from({ length: 4000 }, (_, i) => expressionFor('q' + i, read));
      for (const m of Object.keys(odds) as Mouth[])
        expect(Math.abs(rolls.filter((x) => x === m).length / 4000 - odds[m]), read + ' ' + m).toBeLessThan(0.03);
    }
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
  it('keeps jewelry and eye black to the people who wear them (the owner, v34)', () => {
    for (let n = 0; n < 1500; n++) {
      const id = 'R' + String((n * 7919) % 1000000).padStart(6, '0');
      const player = features(id, 26, 230, false, false);
      const staffMan = features(id, 50, 200, false, true);
      const woman = features(id, 40, 150, true, true);
      // Piercings only on players; on staff only earrings, studs on a man.
      expect(staffMan.piercing).toBe(0);
      expect(woman.piercing).toBe(0);
      expect([0, 1, 2]).toContain(staffMan.earring);
      expect(player.tape).toBeLessThan(TAPES.length);
      expect([0, 1, 3]).toContain(player.piercing);
    }
    // Eye black is a player's: a coach rolled with it wears none.
    const look = { ...references[0], id: 'R550001', detail: 2, tape: 1 };
    expect(renderToStaticMarkup(<Portrait {...art(look, 'pro', 200)} />)).toContain('data-tape="Crosses"');
    expect(renderToStaticMarkup(<Portrait {...art({ ...look, role: 'coach' }, 'coach', 200)} />)).not.toContain(
      'data-gear="eye-black"',
    );
  });
  it('hangs earrings on the lobe where it shows, and none under hair that covers the ear', () => {
    for (const shape of [0, 1, 2, 3, 4])
      for (const earring of [2, 3]) {
        const look = { ...references[0], id: 'R55' + shape + earring, shape, earring, cut: 'fade' as const };
        const svg = renderToStaticMarkup(<Portrait {...art(look, 'pro', 200)} />);
        expect(svg.match(/data-jewel="(stud|hoop)"/g)).toHaveLength(2);
        // Every piece sits inside the ear's own drawing, low on it, not off its rim.
        for (const [, x, y] of svg.matchAll(/data-jewel="stud"><circle cx="([\d.]+)" cy="([\d.]+)"/g)) {
          expect(Number(x)).toBeGreaterThan(64.8);
          expect(Number(y)).toBeGreaterThan(EAR_JEWEL.high - 0.01);
        }
        for (const [, x, y] of svg.matchAll(/data-jewel="hoop"[^>]*><path d="M([\d.]+) ([\d.]+)A1.6/g)) {
          expect(Number(x)).toBeGreaterThan(64.3);
          expect(Number(y)).toBeGreaterThan(EAR_JEWEL.high - 0.01);
        }
      }
    for (const cut of ['locs', 'braids'] as const) {
      const look = { ...references[0], id: 'R559001', earring: 3, cut };
      expect(renderToStaticMarkup(<Portrait {...art(look, 'pro', 200)} />)).not.toContain('data-jewel');
    }
  });
  it('keeps the same jaw, eyes, nose, mouth and collar through all facial hair settings', () => {
    for (const look of [samples[0], samples[1], samples[2], samples[5]]) {
      const landmarks = Array.from({ length: 7 }, (_, beard) => {
        const svg = renderToStaticMarkup(<Portrait {...art({ ...look, beard }, look.role, 300)} />);
        const parts = [
          /id="[^"]*jaw"><path d="([^"]+)"/,
          /data-layer="features" transform="([^"]+)"/,
          /data-layer="eyes" transform="([^"]+)"/,
          /<path d="([^"]+)" data-nose="tip"/,
          /data-mouth="[^"]+" transform="([^"]+)"/,
          /data-ear="left" transform="([^"]+)"/,
          /data-layer="person"[^>]*><g[^>]*>[\s\S]*?<\/g><g transform="translate\(0 ([^"]+)"/,
        ].map((re) => re.exec(svg)?.[1]);
        expect(parts.every(Boolean)).toBe(true);
        return parts;
      });
      for (const parts of landmarks) expect(parts).toEqual(landmarks[0]);
    }
  });
  it('reserves old piercing IDs and varies stud shape, size, placement and count', () => {
    const draw = (earring: number, stud: number, studSize: number, piercing = 0) =>
      renderToStaticMarkup(<Portrait {...art({ ...samples[0], earring, stud, studSize, piercing }, 'pro', 300)} />);
    expect(piercingFor(2)).toBe(0);
    expect(draw(0, 0, 0, 2)).not.toContain('data-jewel');
    expect(draw(0, 0, 0, 3)).toContain('data-jewel="brow"');
    expect(draw(0, 0, 0, 1)).toContain('data-jewel="nose"');
    expect(draw(1, 0, 0)).not.toEqual(draw(4, 0, 0));
    const styles = new Set<string>();
    for (const stud of [0, 1, 2])
      for (const size of [0, 1, 2]) {
        const svg = draw(2, stud, size);
        expect(svg.match(/data-jewel="stud"/g)).toHaveLength(2);
        expect(draw(5, stud, size).match(/data-jewel="stud"/g)).toHaveLength(4);
        styles.add(svg);
      }
    expect(styles.size).toBe(9);
  });
  it('fits four distinct collars on Michigan and Buffalo without changing the player', () => {
    expect(collarExample).toMatchObject({
      id: 'R247212',
      school: 'Michigan',
      club: 'BUF',
      height: 77,
      weight: 191,
      number: 17,
    });
    for (const role of ['pro', 'college'] as const) {
      for (const weight of [160, 191, 360]) {
        const look = { ...collarExample, weight };
        const draw = (a: typeof look) => renderToStaticMarkup(<Portrait {...art(a, role, 320)} />);
        const before = draw(look);
        // A look with no cut of its own wears the crossover (the owner, v35.2).
        expect(before).toEqual(draw({ ...look, collar: 'cross' }));
        const cuts = new Set<string>();
        for (const collar of ['classic', 'cross', 'flat', 'insert'] as const) {
          const svg = draw({ ...look, collar });
          const [body, rest] = svg.split('data-layer="collar">');
          const [binding, ...below] = rest.split('</g>');
          const edges = [...binding.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
          expect(binding).toContain(`data-cut="${collar}"`);
          expect(edges.slice(0, 2)).toEqual([edges[2], edges[2]]);
          cuts.add(edges[2]);
          // Only the chest edge (sewn into the binding) and the binding itself can move.
          expect(body.split('data-neck="player">')[0]).toBe(before.split('data-neck="player">')[0]);
          expect(before.endsWith(below.join('</g>'))).toBe(true);
        }
        expect(cuts.size).toBe(4);
      }
    }
  });
  it('draws the neck and shoulder outline behind the hair in the same frame as each outfit', () => {
    for (const role of ['college', 'combine', 'draft', 'pro', 'coach', 'scout', 'medic', 'gm'] as const) {
      for (const look of [
        collarExample,
        samples[0],
        ...(['medic', 'gm', 'scout'].includes(role) ? [samples[3]] : []),
      ]) {
        const svg = renderToStaticMarkup(<Portrait {...art(look, role, 320)} />);
        const outline = svg.match(/data-layer="outline" transform="([^"]+)"[^>]*><path d="([^"]+)"/)!;
        const neck = svg.match(/(?:data-neck="player"|data-layer="staff-neck")[^>]*><path d="([^"]+)"/)!;
        expect(outline[2]).toBe(neck[1]);
        expect(svg.indexOf(outline[0])).toBeLessThan(svg.indexOf(neck[0]));
        expect(svg.split('transform="' + outline[1] + '"')).toHaveLength(3);
        const skin = svg.slice(svg.indexOf(neck[0])).split('</clipPath>')[0];
        expect(skin).toContain('<clipPath');
        expect(skin).toContain('<path d="' + neck[1] + '"></path>');
        expect(skin).not.toContain('stroke="#FFF2D9"');
        if (role === 'combine') {
          expect(svg).toContain('data-layer="compression-collar"');
          expect(svg).not.toContain('L100 136Z');
        }
      }
    }
  });
  it('keeps a thin player’s neck broad and runs the binding from the shoulder seam into a shallow V', () => {
    for (const weight of [160, 175, 190]) {
      const look = { ...references[0], id: 'R55' + weight, weight, height: 73 };
      const svg = renderToStaticMarkup(<Portrait {...art(look, 'pro', 200)} />);
      const x = Number(svg.match(/data-neck="player"><path d="M([\d.]+) 80V/)![1]);
      expect(100 - x).toBeGreaterThan(NECK_FLOOR - 0.01);
      const band = svg.match(
        /data-layer="collar"><path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)Q[\d. ]+ 100 ([\d.]+)Q[^"]+L[^"]+Q[\d. ]+ 100 ([\d.]+)Q[\d. ]+ \1 \2Z/,
      )!;
      const [outside, top, inside, innerY, throat, point] = band.slice(1).map(Number);
      expect(top).toBeLessThan(111);
      expect(top).toBeGreaterThan(innerY);
      expect(inside - outside).toBeCloseTo(point - throat);
      expect(point - throat).toBeLessThan(12);
      // The default crossover sits a little higher than the insert V did (v35.2).
      expect(throat).toBeCloseTo(collarCuts[COLLAR_DEFAULT].depth);
      expect(throat).toBeGreaterThan(122);
      expect(point).toBeLessThan(NUMBER.top - 10);
    }
  });
  it('keeps the combine collar slim all round, its opening where it was (the owner, v35.2, v35.3)', () => {
    for (const weight of [180, 260, 340]) {
      const look = { ...references[0], id: 'R56' + weight, weight };
      const svg = renderToStaticMarkup(<Portrait {...art(look, 'combine', 200)} />);
      const band = svg.match(
        /data-layer="compression-collar"><path d="M([\d.]+) [\d.]+L([\d.]+) ([\d.]+)Q100 ([\d.]+) [\d.]+ [\d.]+L[^C]+C[\d.]+ [\d.]+ 114 ([\d.]+) 100/,
      )!;
      const [end, n, top, dip, low] = band.slice(1).map(Number);
      // The opening never moves; the band below it is as deep as COMBINE_BAND.
      expect(dip).toBe(132.05);
      expect(low - (top + dip) / 2).toBeCloseTo(COMBINE_BAND, 1);
      // Its ends stop at the shoulder seam: at 66.5 a thin neck's band was
      // ten units deep at the sides and stood out past the shoulders.
      expect(end).toBeGreaterThan(69);
      expect(n - end).toBeLessThanOrEqual(7.2);
    }
  });
});
describe('GM wardrobe', () => {
  const ids = Array.from({ length: 600 }, (_, i) => 'GM' + i);
  const share = (list: string[], g: string) => list.filter((x) => x === g).length / list.length;
  it('dresses men GMs in a suit, an open collar or a quarter zip', () => {
    const men = ids.map((id) => staffGarment('gm', id, undefined, false));
    expect(new Set(men)).toEqual(new Set(['suit', 'opencollar', 'jacket']));
    expect(share(men, 'suit')).toBeGreaterThan(0.4);
    expect(share(men, 'suit')).toBeLessThan(0.6);
  });
  it('dresses women GMs in clothes cut for them', () => {
    const women = ids.map((id) => staffGarment('gm', id, undefined, true));
    expect(new Set(women)).toEqual(new Set(['pantsuit', 'blazerdress', 'dress', 'jacket']));
    for (const g of ['pantsuit', 'blazerdress', 'dress', 'jacket']) expect(share(women, g)).toBeGreaterThan(0.1);
  });
  it("keeps a saved GM outfit only when the wearer's wardrobe has it", () => {
    expect(staffGarment('gm', 'GM1', 'opencollar', false)).toBe('opencollar');
    expect(staffGarment('gm', 'GM1', 'dress', true)).toBe('dress');
    expect(staffGarment('gm', 'GM1', 'dress', false)).toBe(staffGarment('gm', 'GM1', undefined, false));
    expect(staffGarment('gm', 'GM1', 'scrubs', true)).toBe(staffGarment('gm', 'GM1', undefined, true));
    expect(staffGarment('scout', 'GM1', 'suit')).toBe(staffGarment('scout', 'GM1'));
  });
  it('rolls jewelry and trim on some GMs, never a necklace on a man or with a quarter zip', () => {
    for (const id of ids) {
      expect(tailoring(id, false, 'suit').necklace).toBe(0);
      expect(tailoring(id, true, 'jacket').necklace).toBe(0);
      expect(tailoring(id, true, 'pantsuit').tie).toBe(0);
    }
    const women = ids.map((id) => tailoring(id, true, 'pantsuit'));
    expect(women.filter((t) => t.necklace > 0).length / ids.length).toBeGreaterThan(0.5);
    expect(women.filter((t) => t.necklace > 0).length / ids.length).toBeLessThan(0.85);
    const men = ids.map((id) => tailoring(id, false, 'suit'));
    expect(men.filter((t) => t.pin).length / ids.length).toBeGreaterThan(0.35);
    expect(men.filter((t) => t.pin).length / ids.length).toBeLessThan(0.65);
    expect(new Set(men.map((t) => t.cloth)).size).toBe(4);
  });
  it('draws a GM man in each outfit with its own trim', () => {
    const man = { ...references[0], id: 'R777002', role: 'gm' as const };
    const svg = (garment: Garment, t: Partial<Tailoring> = {}) =>
      renderToStaticMarkup(<Portrait {...art({ ...man, garment }, 'gm', 200)} tailoring={t} />);
    expect(svg('suit', { tie: 3 })).toContain('data-tie="navy"');
    expect(svg('opencollar')).not.toContain('data-tie=');
    expect(svg('jacket')).toContain('data-garment="jacket"');
    expect(svg('suit', { pin: true, pocket: 0 })).toContain('data-trim="pin"');
    expect(svg('suit', { pin: false, pocket: 0 })).not.toMatch(/data-trim="(pin|pocket)"/);
    const coatFill = (s: string) => s.match(/<path[^>]*data-part="coat"[^>]*>/)![0].match(/fill="([^"]+)"/)![1];
    expect(new Set([0, 1, 2, 3].map((cloth) => coatFill(svg('suit', { cloth })))).size).toBe(4);
  });
  it("keeps a player's draft suit as it was: club-striped tie, white pocket square, no pin", () => {
    const svg = renderToStaticMarkup(<Portrait {...art(references[0], 'draft', 200)} />);
    expect(svg).toContain('data-tie="club"');
    expect(svg).toContain('data-trim="pocket"');
    expect(svg).not.toContain('data-trim="pin"');
  });
  it("cuts a woman GM's suit to her, and the keyline follows it (the owner, v35.3)", () => {
    for (const weight of [150, 200, 240])
      for (const height of [62, 70, 76])
        for (const garment of ['pantsuit', 'blazerdress', 'dress'] as const) {
          const look = {
            ...references[0],
            id: 'W777003',
            role: 'gm' as const,
            woman: true,
            cut: 'bob' as const,
            weight,
            height,
            garment,
          };
          const svg = renderToStaticMarkup(<Portrait {...art(look, 'gm', 200)} />);
          const outline = svg.split('data-layer="outline"')[1].split('</g>')[0];
          expect(outline).toContain(garment === 'dress' ? dressBody : softCoat);
          expect(outline).not.toContain(coat);
          expect(svg).toContain(`data-garment="${garment}"`);
        }
  });
  it("keeps a saved GM's tailoring only where the outfit has it", () => {
    const own = tailoring('W777005', true, 'dress');
    expect(tailorFor('W777005', true, 'dress', { cloth: undefined, necklace: 2 })).toEqual({ ...own, necklace: 2 });
    // A burgundy suit, a necklace and a tie from someone else's outfit fall back to his own.
    const his = tailoring('R777006', false, 'suit');
    expect(tailorFor('R777006', false, 'suit', { cloth: 4, necklace: 3, tie: 9, pocket: -1 })).toEqual(his);
    expect(tailorFor('W777005', true, 'pantsuit', { tie: 2, pin: true, pocket: 2 })).toMatchObject({
      tie: 0,
      pin: true,
      pocket: 2,
    });
    expect(tailorFor('W777005', true, 'dress', { pin: true, pocket: 1 })).toMatchObject({ pin: false, pocket: 0 });
  });
  it('hangs a necklace only where skin shows', () => {
    const look = { ...references[0], id: 'W777004', role: 'gm' as const, woman: true, cut: 'bob' as const };
    const draw = (garment: Garment, necklace: number) =>
      renderToStaticMarkup(<Portrait {...art({ ...look, garment }, 'gm', 200)} tailoring={{ necklace }} />);
    for (const g of ['pantsuit', 'blazerdress', 'dress'] as const) expect(draw(g, 3)).toContain('data-trim="necklace"');
    expect(draw('jacket', 3)).not.toContain('data-trim="necklace"');
    expect(draw('dress', 0)).not.toContain('data-trim="necklace"');
  });
});
describe('Sideline wardrobe', () => {
  const ids = Array.from({ length: 600 }, (_, i) => 'SL' + i);
  const worn = (role: 'coach' | 'strength' | 'scout' | 'medic', woman = false) =>
    ids.map((id) => staffGarment(role, id, undefined, woman));
  const share = (list: string[], g: string) => list.filter((x) => x === g).length / list.length;
  it("dresses coaches, scouts and medics from the game's wardrobe", () => {
    // v38: the tee and whistle are the strength coach's; every other coach runs the game in a headset.
    expect(new Set(worn('coach'))).toEqual(new Set(['jacket', 'hoodie', 'polo']));
    expect(new Set(worn('strength'))).toEqual(new Set(['tee', 'hoodie', 'jacket']));
    expect(new Set(worn('scout'))).toEqual(new Set(['polo', 'jacket', 'opencollar']));
    expect(new Set(worn('scout', true))).toEqual(new Set(['polo', 'jacket', 'pantsuit']));
    expect(new Set(worn('medic', true))).toEqual(new Set(['scrubs', 'labcoat', 'polo', 'jacket']));
    for (const [role, g] of [
      ['coach', 'hoodie'],
      ['scout', 'opencollar'],
      ['medic', 'labcoat'],
    ] as const) {
      expect(share(worn(role), g)).toBeGreaterThan(0.12);
      expect(share(worn(role), g)).toBeLessThan(0.33);
    }
  });
  it('keeps an older saved top and drops one the wardrobe lacks', () => {
    expect(staffGarment('scout', 'SL1', 'jacket')).toBe('jacket');
    expect(staffGarment('medic', 'SL1', 'polo', true)).toBe('polo');
    expect(staffGarment('coach', 'SL1', 'polo')).toBe('polo');
    // A coach saved in a v37 tee is a coach again: his own top, not the strength coach's.
    expect(staffGarment('coach', 'SL1', 'tee')).toBe(staffGarment('coach', 'SL1'));
    expect(staffGarment('strength', 'SL1', 'polo')).toBe(staffGarment('strength', 'SL1'));
    expect(staffGarment('scout', 'SL1', 'labcoat')).toBe(staffGarment('scout', 'SL1'));
    expect(staffGarment('scout', 'SL1', 'opencollar', true)).toBe(staffGarment('scout', 'SL1', undefined, true));
  });
  it('hangs the right thing around the neck for the job', () => {
    expect(staffGear('scout', 'opencollar')).toBe('lanyard');
    expect(staffGear('medic', 'labcoat')).toBe('stethoscope');
    expect(staffGear('medic', 'polo')).toBe('lanyard');
    for (const g of ['tee', 'hoodie', 'jacket'] as const) expect(staffGear('strength', g)).toBe('whistle');
    for (const g of ['hoodie', 'jacket', 'polo'] as const) expect(staffGear('coach', g)).toBe('none');
    expect(staffGear('gm', 'suit')).toBe('none');
  });
  const staffSvg = (role: Role, garment: Garment, woman = false, headset = false) =>
    renderToStaticMarkup(
      <Portrait
        {...art(
          {
            ...references[0],
            id: woman ? 'W881201' : 'R881201',
            role,
            woman,
            cut: woman ? 'bob' : 'part',
            garment,
            headset,
          },
          role,
          200,
        )}
      />,
    );
  it('puts the gear on the job that wears it and nowhere else', () => {
    for (const g of ['polo', 'jacket', 'opencollar'] as const)
      expect(staffSvg('scout', g)).toContain('data-trim="lanyard"');
    for (const g of ['scrubs', 'jacket'] as const) expect(staffSvg('medic', g)).toContain('data-trim="stethoscope"');
    for (const g of ['jacket', 'polo'] as const) {
      const coach = staffSvg('coach', g);
      for (const t of ['lanyard', 'stethoscope', 'whistle']) expect(coach).not.toContain(`data-trim="${t}"`);
    }
    expect(staffSvg('scout', 'jacket')).not.toContain('data-trim="stethoscope"');
    expect(staffSvg('medic', 'scrubs')).not.toContain('data-trim="whistle"');
  });
  it('hangs the credential high enough on a blazer that its badge shows above the ring (v38)', () => {
    for (const [g, woman] of [
      ['opencollar', false],
      ['pantsuit', true],
      ['jacket', false],
    ] as const) {
      const svg = staffSvg('scout', g, woman);
      const offset = Number(svg.match(/translate\(0 (-?[\d.]+)\) translate\(100 0\) scale\(/)![1]);
      const lift = Number(svg.match(/<g transform="translate\(0 (-[\d.]+)\)"><path d="M81.29/)?.[1] ?? 0);
      const top = Number(svg.match(/<path d="M81.29 ([\d.]+)L118.71/)![1]) + lift;
      // At least a third of the badge inside the ring, whose bottom is near y 196.
      expect(offset + top, g).toBeLessThanOrEqual(184);
    }
  });
  it('tucks the cord under the collar of a quarter zip and a blazer, the badge on top (v40)', () => {
    // Draped from behind the neck it stood off the neck or cut into it (the owner, v39).
    for (const [g, woman, collar] of [
      ['jacket', false, 'L49.64 125.99 L49.64 136.46'],
      ['opencollar', false, 'L87.5 142 L68 123Z'],
      ['pantsuit', true, 'L80.5 131L66.5 117.5Z'],
    ] as const) {
      const svg = staffSvg('scout', g, woman);
      const cord = svg.indexOf('data-trim="lanyard"');
      const piece = svg.indexOf(collar);
      const badge = svg.indexOf('<path d="M81.29');
      expect(cord, g).toBeGreaterThan(0);
      expect(cord, g).toBeLessThan(piece);
      expect(piece, g).toBeLessThan(badge);
      expect(svg.slice(cord, badge), g).not.toContain('clip-path');
    }
  });
  it("dresses a woman scout's blazer in the fitted cut with only her credential", () => {
    const svg = renderToStaticMarkup(
      <Portrait
        {...art(
          { ...references[0], id: 'W881202', role: 'scout', woman: true, cut: 'lob', garment: 'pantsuit' },
          'scout',
          200,
        )}
        tailoring={{ necklace: 3, pin: true, pocket: 1 }}
      />,
    );
    expect(svg.split('data-layer="outline"')[1].split('</g>')[0]).toContain(softCoat);
    expect(svg).toContain('data-trim="lanyard"');
    for (const t of ['necklace', 'pin', 'pocket']) expect(svg).not.toContain(`data-trim="${t}"`);
  });
  it('draws a hoodie, a tee and a lab coat, the keyline following each', () => {
    for (const [role, g] of [
      ['coach', 'hoodie'],
      ['strength', 'tee'],
      ['medic', 'labcoat'],
    ] as const) {
      const svg = staffSvg(role, g);
      expect(svg).toContain(`data-garment="${g}"`);
      expect(svg).toContain(`data-part="${g}"`);
    }
    for (const g of ['hoodie', 'tee'] as const) {
      const outline = staffSvg('strength', g).split('data-layer="outline"')[1].split('</g>')[0];
      expect(outline).not.toContain('L61.61 130.65');
    }
    expect(staffSvg('medic', 'labcoat')).toContain('data-trim="stethoscope"');
  });
  it('gives the strength coach a whistle and never a headset, and a coach his headset and no whistle', () => {
    for (const g of ['tee', 'hoodie', 'jacket'] as const) {
      const svg = staffSvg('strength', g, false, true);
      expect(svg).not.toContain('data-layer="headset"');
      expect(svg).toContain('data-trim="whistle"');
    }
    for (const g of ['hoodie', 'jacket', 'polo'] as const) {
      const svg = staffSvg('coach', g, false, true);
      expect(svg).toContain('data-layer="headset"');
      expect(svg).not.toContain('data-trim="whistle"');
    }
  });
});

describe('Older women (v38)', () => {
  const man = (age: number) => ({ woman: false, age, skin: tones[5][0] });
  const woman = (age: number, tone = 1) => ({ woman: true, age, skin: tones[tone][0] });
  it('keeps the far-side shadow light on a woman, lightest on the two deepest skins', () => {
    expect(ageMarks(man(50)).shade).toBe(0.88);
    expect(ageMarks(woman(50, 1)).shade).toBeLessThan(0.75);
    expect(ageMarks(woman(50, 5)).shade).toBeLessThanOrEqual(0.45);
    expect(ageMarks(woman(50, 4)).shade).toBe(ageMarks(woman(50, 5)).shade);
    expect(ageMarks(woman(50, 3)).shade).toBe(ageMarks(woman(50, 1)).shade);
  });
  it('lets the years show later and fainter on a woman than on a man', () => {
    expect(ageMarks(man(55)).forehead).toBe(1);
    expect(ageMarks(woman(61)).forehead).toBe(0);
    expect(ageMarks(woman(62)).forehead).toBeGreaterThan(0);
    expect(ageMarks(woman(62)).forehead).toBeLessThanOrEqual(0.3);
    expect(ageMarks(woman(60)).bags).toBeLessThanOrEqual(ageMarks(man(60)).bags * 0.4);
    expect(ageMarks(man(43)).crease).toBe(0.85);
    expect(ageMarks(woman(49)).crease).toBe(0);
    expect(ageMarks(woman(50)).crease).toBeLessThanOrEqual(0.4);
    expect(ageMarks(woman(60)).fold).toBeLessThanOrEqual(0.4);
    expect(ageMarks(woman(34)).fold).toBe(0);
  });
  it('draws no deep forehead lines on a woman of sixty', () => {
    const svg = renderToStaticMarkup(<Portrait {...art({ ...references[7], woman: true, age: 60 }, 'gm', 320)} />);
    expect(svg).not.toContain('data-lines="deep"');
  });
});

describe('The long head (v38)', () => {
  it('runs long without reading massive: within 1% of oval height and narrower', () => {
    const man = features('R441561', 22, 247);
    expect(profileHeight({ ...man, shape: 0 }) / profileHeight({ ...man, shape: 1 })).toBeLessThanOrEqual(1.01);
    expect(profileHeight({ ...man, shape: 0 })).toBe(LONG_HEAD.tall);
    expect(LONG_HEAD.wide).toBeLessThanOrEqual(0.98);
  });
});

describe('Hair on the deepest skin (v38)', () => {
  it('gives a man on the deepest skin black hair: brown hair and beard turned muddy on it (R270042)', () => {
    const men = Array.from({ length: 1500 }, (_, i) => features('D' + i, 30, 230)).filter(
      (f) => f.skin === tones[5][0],
    );
    expect(men.length).toBeGreaterThan(100);
    // Locs and braids keep their brown tips.
    const plaits = ['braids', 'cornrows', 'locs', 'locfade', 'twists'];
    expect(men.filter((f) => !plaits.includes(f.cut) && f.hairIndex !== 0).map((f) => f.cut)).toEqual([]);
    const next = Array.from({ length: 1500 }, (_, i) => features('D' + i, 30, 230)).filter(
      (f) => f.skin === tones[4][0],
    );
    expect(next.some((f) => f.hairIndex === 1)).toBe(true);
  });
});

describe('Young faces (v38)', () => {
  it('never gives a player under 25 a moustache on its own: it read as a coach (R441561)', () => {
    const ids = Array.from({ length: 600 }, (_, i) => 'Y' + i);
    expect(ids.filter((id) => features(id, 22, 230).beard === 4)).toEqual([]);
    expect(ids.filter((id) => features(id, 24, 230).beard === 4)).toEqual([]);
    expect(ids.filter((id) => features(id, 30, 230).beard === 4).length).toBeGreaterThan(10);
  });
});

describe('Jersey numbers (v38)', () => {
  it('keeps the digits after a leading 1 apart: pulled 6 in, they touched (R366012)', () => {
    const svg = renderToStaticMarkup(<Portrait {...art({ ...references[7], number: 12 }, 'pro', 320)} />);
    // The digits are drawn bent around the chest (0.5.11), so the gap is read off the paths themselves.
    // The digits as drawn: past the definitions (which copy them for the sheen's clip), before the sheen and stitches.
    const digits = svg.match(/<g data-number="12"[\s\S]*?<\/defs>([\s\S]*?)<rect data-number-sheen/)![1];
    const xs = Array.from(digits.matchAll(/<path d="([^"]+)"/g), (m) =>
      Array.from(m[1].matchAll(/(-?[\d.]+) -?[\d.]+/g), (p) => Number(p[1])),
    );
    expect(xs).toHaveLength(2);
    expect(Math.min(...xs[1]) - Math.max(...xs[0])).toBeGreaterThanOrEqual(2);
  });
});

describe('A smile on a big face (v38)', () => {
  it('never stretches a smile thin and wide: it read as a titan’s (R634135, 342 lb)', () => {
    const f = { ...features('R634135', 22, 342), lips: 2, volume: 0, shape: 1 };
    const smile = mouthSize(f, 'smile');
    expect(smile.width).toBeLessThanOrEqual(1);
    expect(smile.height).toBeGreaterThanOrEqual(0.95);
    // A calm mouth still widens with a heavy man's cheeks (v31).
    expect(mouthSize(f, 'calm').width).toBeGreaterThan(mouthSize({ ...f, fullness: 0 }, 'calm').width);
  });
});

describe('The grin (v39)', () => {
  const man = { ...samples[1], role: 'pro' as Role, age: 26 };
  const svg = (mouth: number) => renderToStaticMarkup(<Portrait {...art({ ...man, mouth }, 'pro', 300)} />);
  it('reaches the eyes: the lower lid rises, a crease under it and the smile lines', () => {
    const smile = svg(4);
    const grin = svg(5);
    expect(grin).toContain('data-mouth="grin"');
    // The cheek pushes a crease under each eye, and the fold runs from the nose to the corners.
    expect(grin.match(/M-6\.4 3\.2Q-1 6\.2/g)).toHaveLength(2);
    expect(smile).not.toContain('M-6.4 3.2Q-1 6.2');
    expect(grin).toContain('M88.35 82.75Q83.95 85.72');
    expect(smile).not.toContain('M88.35 82.75Q83.95 85.72');
  });
  it('shows the top teeth in a band no wider than the smile, never a bright crescent', () => {
    const f = features(man.id, man.age, man.weight, false);
    for (const lips of [0, 1, 2]) {
      const face = { ...f, lips, fullness: 1, shape: 3 };
      expect(mouthSize(face, 'grin').width).toBeLessThanOrEqual(mouthSize(face, 'smile').width);
    }
    expect(svg(5)).not.toContain('#FFFAF0');
  });
});

describe('The v38 marks (v39.2)', () => {
  it('never inks a man’s Deep set eye with the heaviest liner: it drew eyeliner (R165575)', () => {
    const eye = (woman: boolean, liner: number) =>
      eyeGeometry({ eye: 4, spacing: eyeSpacing[1], woman, cut: woman ? 'bob' : 'crop', liner });
    expect(eye(false, 1.16)).toEqual(eye(false, 1));
    // A woman keeps her heaviest liner, and a man his on the other eyes.
    expect(eye(true, 1.16)).not.toEqual(eye(true, 1));
    const other = (liner: number) => eyeGeometry({ eye: 1, spacing: eyeSpacing[1], woman: false, cut: 'crop', liner });
    expect(other(1.16)).not.toEqual(other(1));
  });
  it('keeps a man’s narrowest mouth thin: narrow and full read as a pout (R165575)', () => {
    const man = { ...features('R165575', 28, 222), lips: 0 };
    expect(mouthSize({ ...man, volume: 1 }, 'calm').height).toBeLessThanOrEqual(0.85);
    expect(mouthSize({ ...man, volume: 2 }, 'focused').height).toBeLessThanOrEqual(0.85);
    expect(mouthSize({ ...man, volume: 0 }, 'calm').height).toBe(0.75);
    expect(mouthSize({ ...man, lips: 1, volume: 2 }, 'calm').height).toBe(1.21);
    expect(mouthSize({ ...man, woman: true, volume: 2 }, 'calm').height).toBe(1.21);
  });
  it('draws no forehead line on a woman before sixty-two (W591175)', () => {
    const line = 'M86 44Q100 42 114 44';
    const at = (woman: boolean, age: number) =>
      renderToStaticMarkup(<Portrait {...art({ ...references[1], woman, age }, 'medic', 320)} />);
    expect(at(true, 52)).not.toContain(line);
    expect(at(true, 40)).not.toContain(line);
    // A man's light line from 35 stays.
    expect(at(false, 40)).toContain(line);
  });
  it('keeps the eye black across the nose a strip, not a thread over the bridge (R287978)', () => {
    const svg = renderToStaticMarkup(<Portrait {...art({ ...references[0], detail: 2, tape: 2 }, 'pro', 320)} />);
    expect(svg).toContain('data-tape="Across the nose"');
    const band = svg.match(/<path d="(M76\.3 70\.9[^"]+)"/)![1];
    const [top, bottom] = Array.from(band.matchAll(/Q100 ([\d.]+)/g), (m) => Number(m[1]));
    expect(bottom - top).toBeGreaterThanOrEqual(2.6);
  });
  it('never rolls braids, locs or a coily cut for a woman with light skin, as for a man (W591175)', () => {
    const fair = [0, 1, 6].map((t) => tones[t][0]);
    const women = Array.from({ length: 4000 }, (_, i) => features('F' + i, 52, 163, true, true)).filter((f) =>
      fair.includes(f.skin),
    );
    expect(women.length).toBeGreaterThan(1000);
    const textured = ['braids', 'cornrows', 'locs', 'locfade', 'twists', 'puff', 'twa'];
    expect(women.filter((f) => textured.includes(f.cut)).map((f) => f.cut)).toEqual([]);
  });
  it('gives a man on the staff with a long head a smaller head over broader shoulders (R401117)', () => {
    const look = {
      ...references[1],
      woman: false,
      age: 45,
      weight: 216,
      height: 73,
      breadth: 2,
      cut: 'quiff' as const,
    };
    const frames = (shape: number) => {
      const svg = renderToStaticMarkup(<Portrait {...art({ ...look, shape }, 'medic', 320)} />);
      const head = Number(svg.match(/rotate\([-\d.]+\) scale\(([\d.]+) [\d.]+\)/)![1]);
      const body = Number(svg.match(/translate\(100 0\) scale\(([\d.]+) 1\)/)![1]);
      return { head, body };
    };
    const long = frames(0);
    const oval = frames(1);
    expect(long.head).toBeLessThan(oval.head);
    expect(long.body).toBeGreaterThanOrEqual(oval.body * 1.04);
  });
});

describe('A lean player on the square head (v39.3)', () => {
  // Elijah Hill, a 226 lb quarterback, rolled the square head with the fullest
  // cheek and a wide jaw: a lineman's face (the owner, v39 in game).
  it('gives a lean man on the square head neither the full cheek nor the widest jaws (P3320)', () => {
    const hill = features('P3320', 33, 226, false, false);
    expect(hill.shape).toBe(4);
    expect(hill.cheek).toBe(-1);
    expect(hill.jaw).toBeLessThanOrEqual(20);
    for (let i = 0; i < 3000; i++) {
      const f = features('R' + i, 26, 190 + (i % 46), false, false);
      if (f.shape !== 4) continue;
      expect(f.cheek).toBeLessThan(1);
      expect(f.jaw).toBeLessThanOrEqual(20);
    }
  });

  it('leaves a heavy man on the square head and lean men on other heads as rolled', () => {
    const rolls = (weight: number, shape: number) => {
      const seen = new Set<number>();
      for (let i = 0; i < 3000; i++) {
        const f = features('R' + i, 26, weight, false, false);
        if (f.shape === shape) seen.add(f.cheek);
      }
      return [...seen].sort();
    };
    expect(rolls(300, 4)).toEqual([-1, 0, 1]);
    expect(rolls(200, 1)).toEqual([-1, 0, 1]);
  });
});

describe('An easy look and a softer grin (v40)', () => {
  const man = { ...samples[1], role: 'pro' as Role, age: 26 };
  const svg = (mouth: number) => renderToStaticMarkup(<Portrait {...art({ ...man, mouth }, 'pro', 300)} />);
  const share = (read: string | undefined, look: Mouth) =>
    Array.from({ length: 2000 }, (_, i) => expressionFor('p' + i, read)).filter((m) => m === look).length / 2000;
  const EASY = mouths.indexOf('Easy');

  it('gives a share of Coasters and Easygoing players the easy look and no other read', () => {
    for (const read of ['Coaster', 'Easygoing']) {
      // Not every Coaster looks easy: the rest keep their mood's mix.
      expect(share(read, 'easy'), read).toBeGreaterThan(0.3);
      expect(share(read, 'easy'), read).toBeLessThan(0.5);
    }
    for (const read of [...playerReads, ...coachReads, undefined])
      if (read !== 'Coaster' && read !== 'Easygoing') expect(share(read, 'easy'), String(read)).toBe(0);
  });

  it('draws each of the six looks as a face of its own, the scowl and worried looks left out (the owner, v40)', () => {
    expect(mouths.slice(1)).toEqual(['Calm', 'Focused', 'Wry', 'Smile', 'Grin', 'Easy']);
    const faces = mouths.slice(1).map((_, i) => svg(i + 1));
    faces.forEach((face, i) => expect(face).toContain(`data-mouth="${mouths[i + 1].toLowerCase()}"`));
    expect(new Set(faces).size).toBe(6);
    expect(faces.some((face) => face.includes('data-pinch'))).toBe(false);
  });

  it('lets the upper lids hang on the easy look only', () => {
    expect(svg(EASY).match(/data-lids="heavy"/g)).toHaveLength(2);
    for (let other = 1; other < EASY; other++) expect(svg(other)).not.toContain('data-lids');
  });

  it('opens the grin in the middle: the teeth stop short of the corners, with a dark gap under them', () => {
    const grin = svg(5);
    const [, teeth] = grin.match(/<path data-teeth="" d="([^"]+)"/)!;
    const xs = teeth
      .match(/-?[\d.]+/g)!
      .map(Number)
      .filter((_, i) => i % 2 === 0);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(89);
    expect(Math.max(...xs)).toBeLessThanOrEqual(111);
    expect(grin).toContain('data-gap=""');
    expect(svg(4)).not.toContain('data-teeth');
  });
});

describe('Smaller heads on heavy players and coaches (the owner, v40)', () => {
  const fitFor = (weight: number, height: number) =>
    uniformFit((height - 74) / (height < 74 ? 9 : 8), Math.max(-1, Math.min(1, (weight - 235) / 115)));
  // The head's scale across, as the head is drawn.
  const across = (markup: string) =>
    Number(markup.match(/translate\(100 [\d.]+\) rotate\(-?[\d.]+\) scale\(([\d.]+) /)![1]);
  const draw = (role: Role, weight: number) =>
    renderToStaticMarkup(
      <Portrait role={role} identity="coach:12" age={40} weight={weight} height={74} colors={colors} size={200} />,
    );

  it('draws a lineman’s head about 5% smaller and leaves a lean player’s as it was', () => {
    expect(fitFor(226, 74).head).toBeCloseTo(0.944, 3);
    expect(fitFor(305, 77).head).toBeLessThan(0.954 * 0.96);
    expect(fitFor(305, 77).head).toBeGreaterThan(0.954 * 0.93);
    // Heavier still, never past 6% off.
    expect(fitFor(340, 78).head).toBeGreaterThan(0.96 * 0.935);
    expect(fitFor(340, 78).head).toBeLessThanOrEqual(fitFor(305, 77).head + 0.005);
  });

  it('no longer draws a coach’s head 8% larger than the same man’s as a player', () => {
    const ratio = across(draw('coach', 226)) / across(draw('pro', 226));
    expect(ratio).toBeGreaterThan(1);
    expect(ratio).toBeLessThan(1.03);
  });
});
