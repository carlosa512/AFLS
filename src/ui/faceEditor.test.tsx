import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createLeague } from '../engine/generate';
import { slimRetired } from '../engine/roster';
import type { Gear, Player } from '../engine/types';
import { draftFor, FaceEditor, pickTone, sleeveRows, withSleeves } from './faceEditor';
import { choicesOf, cutsOffered } from './portraits/choices';
import { features } from './portraits/face';

const l = createLeague({ seed: 'face-editor' });
const players = Object.values(l.players).filter((p) => p.teamId !== null && !p.retired);
const pro = players[0];
const ownOf = (p: Player) => choicesOf(features('P' + p.id, p.age, p.weightLb, false, false));
const toned = (tone: number) => players.find((p) => ownOf(p).tone === tone)!;
const noop = () => {};
const editor = (p: Player) =>
  renderToStaticMarkup(<FaceEditor league={l} player={p} draft={draftFor(p)} onDraft={noop} />);
/** The words a reader sees: labels and options. */
const words = (html: string) => [...html.matchAll(/>([^<>]+)</g)].map((m) => m[1]);
/** One labelled dropdown's markup. */
const select = (html: string, label: string) => {
  const at = html.indexOf(`>${label}<`);
  expect(at, label).toBeGreaterThan(-1);
  return html.slice(at, html.indexOf('</select>', at));
};

describe('The face editor (round 2)', () => {
  it("offers the studio's tabs and fields", () => {
    const shown = words(editor({ ...pro, look: { beard: 4 } }));
    for (const text of [
      'Shape',
      'Face',
      'Hair',
      'Details',
      'Head shape',
      'Head width',
      'Cheeks',
      'Chin length',
      'Chin width',
      'Eye spacing',
      'Brows',
      'Brow height',
      'Skin tone',
      'Eyes',
      'Eye shape',
      'Eye tilt',
      'Nose width',
      'Nose bridge',
      'Lip width',
      'Lip fullness',
      'Expression',
      'Hair style',
      'Hair color',
      'Graying',
      'Facial hair',
      'Mustache',
      'Face detail',
      'Eye black',
      'Earrings',
      'Piercing',
      'Stud shape',
      'Stud size',
      'Metal',
    ])
      expect(shown, text).toContain(text);
    // the mustache's own row shows with the Mustache facial hair only
    const label = '<span class="eyebrow">Mustache</span>';
    expect(editor({ ...pro, look: { beard: 4 } })).toContain(label);
    expect(editor({ ...pro, look: { beard: 1 } })).not.toContain(label);
  });

  it('keeps none of the old form', () => {
    const shown = words(editor(pro));
    for (const text of [
      'Gear',
      'Your pick.',
      'His own, as the game picked it.',
      'Back to his own',
      'Colour',
      'Helmet',
      'Wristband',
      'Grin',
      'Glasses',
      'Personality',
    ])
      expect(shown, text).not.toContain(text);
  });

  it('offers the sleeves as the studio does', () => {
    const html = editor(pro);
    for (const [label, options] of [
      ['Sleeves', ['Bare arms', 'Undershirt', 'Compression']],
      ['Arm', ['Both', 'Right', 'Left']],
      ['Color', ['White', 'Black', 'Club', 'Accent']],
    ] as const)
      expect(words(select(html, label)), label).toEqual([label, ...options]);
  });

  it('opens on his own face', () => {
    expect(select(editor(pro), 'Head shape')).toContain(`<option value="${ownOf(pro).shape}" selected`);
    expect(select(editor({ ...pro, look: { shape: 4 } }), 'Head shape')).toContain('<option value="4" selected');
  });

  it('offers only cuts his skin tone rolls', () => {
    expect(words(select(editor(toned(0)), 'Hair style'))).not.toContain('Long locs');
    expect(words(select(editor(toned(5)), 'Hair style'))).not.toContain('Crew cut');
  });

  it("hides the face for a roster mod's picture", () => {
    const html = editor({ ...pro, portrait: 'x.png' });
    expect(words(html)).not.toContain('Shape');
    expect(words(html)).not.toContain('Sleeves');
  });

  it('offers eye black and a nose strip only in pads, and opens on what the picture shows', () => {
    const draftDay = { ...l, phase: 'draft' as const };
    const prospect = l.draftClass.map((id) => l.players[id]).find((p) => ownOf(p).detail === 2)!;
    const html = renderToStaticMarkup(
      <FaceEditor league={draftDay} player={prospect} draft={draftFor(prospect)} onDraft={noop} />,
    );
    const detail = select(html, 'Face detail');
    expect(words(detail)).toEqual(['Face detail', 'None', 'Freckles', 'Brow scar', 'Mole']);
    expect(detail).toContain('<option value="0" selected');
    expect(select(html, 'Eye black')).toContain('disabled');
    expect(words(select(editor(prospect), 'Face detail'))).toContain('Eye black');
  });

  it('speaks American', () => {
    const shown = words(editor(toned(0)));
    for (const text of ['Graying', 'Gray', 'Side-swept bangs']) expect(shown, text).toContain(text);
    for (const text of ['Greying', 'Grey', 'Side-swept fringe']) expect(shown, text).not.toContain(text);
  });

  it('draws for a retired player and a prospect', () => {
    const gone = { ...pro, retired: true, teamId: null } as Player;
    slimRetired(gone);
    expect(words(editor(gone))).toContain('Shape');
    expect(words(editor(l.players[l.draftClass[0]]))).toContain('Shape');
  });
});

describe('The face editor drafts (round 2)', () => {
  it('reads and writes the sleeves the portrait draws', () => {
    const sleeve: Gear = { sleeve: { length: 'half', color: 'primary', side: 'left' }, band: undefined };
    expect(sleeveRows(sleeve)).toEqual({ sleeves: 2, arm: 2, color: 2 });
    expect(withSleeves(sleeve, sleeveRows(sleeve))).toEqual(sleeve);
    const under: Gear = { undershirt: 'black', wristband: { side: 'right', color: 'white' } };
    expect(sleeveRows(under)).toEqual({ sleeves: 1, arm: 0, color: 1 });
    expect(withSleeves(under, sleeveRows(under))).toEqual(under);
    expect(withSleeves(sleeve, { sleeves: 2, arm: 2, color: 3 }).sleeve).toEqual({
      length: 'half',
      color: 'secondary',
      side: 'left',
    });
    expect(withSleeves(under, { sleeves: 2, arm: 0, color: 0 })).toEqual({
      sleeve: { length: 'full', color: 'white', side: 'both' },
      wristband: { side: 'right', color: 'white' },
    });
    expect(withSleeves(sleeve, { sleeves: 0, arm: 0, color: 0 })).toEqual({ band: undefined });
    expect(sleeveRows({ sleeve: { length: 'shooter', color: 'white', side: 'both' } }).sleeves).toBe(0);
  });

  it('keeps his own cut, or the first that fits, when the skin tone rules his out', () => {
    const own = { ...ownOf(pro), cut: 'crew' as const };
    const locs = { ...own, tone: 5, cut: 'locs' as const };
    expect(pickTone(locs, 0, own).cut).toBe('crew');
    expect(pickTone(locs, 0, { ...own, cut: 'locs' }).cut).toBe(cutsOffered(0, false)[0]);
    expect(pickTone(locs, 4, own)).toEqual({ ...locs, tone: 4 });
  });
});
