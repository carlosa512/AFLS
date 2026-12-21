import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createLeague } from '../engine/generate';
import { slimRetired } from '../engine/roster';
import type { Gear, GeneralManager, Player, Staff, StaffEdit } from '../engine/types';
import { draftFor, FaceEditor, outfitChanges, pickTone, sleeveRows, StaffFaceEditor, withSleeves } from './faceEditor';
import { choicesOf, cutsOffered, GARMENT_NAMES } from './portraits/choices';
import { features, portraitRolls } from './portraits/face';
import { tailoring } from './portraits/office';
import { StaffLookForm } from './staffEditor';
import { staffGarment } from './portraits/staff';

const l = createLeague({ seed: 'face-editor' });
const players = Object.values(l.players).filter((p) => p.teamId !== null && !p.retired);
const pro = players[0];
const ownOf = (p: Player) => choicesOf(features('P' + p.id, p.age, p.weightLb, false, false, portraitRolls(p)));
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
      'Lip shape',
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
      ['Color', ['White', 'Black', 'Team', 'Accent']],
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

describe('The staff editor (round 3)', () => {
  const scout = Object.values(l.staff).find((s) => s.role !== 'director' && !s.woman)!;
  const woman = { ...scout, woman: true } as Staff;
  const coach = Object.values(l.coaches).find((c) => c.playerId === undefined)!;
  const gm = Object.values(l.gms).find((g) => !g.woman)!;
  const staff = (person: Staff | GeneralManager | typeof coach, draft: StaffEdit = {}) =>
    renderToStaticMarkup(<StaffFaceEditor league={l} person={person} draft={draft} onDraft={noop} />);
  const options = (html: string, label: string) => words(select(html, label)).slice(1);

  it("offers a scout glasses, not a player's extras", () => {
    const html = staff(scout);
    const shown = words(html);
    expect(shown).toContain('Glasses');
    expect(shown).toContain('Frame color');
    for (const gone of ['Eye black', 'Piercing', 'Sleeves']) expect(shown).not.toContain(gone);
    expect(options(html, 'Face detail')).toEqual(['None', 'Freckles', 'Brow scar', 'Mole']);
  });
  it('a man on the staff wears studs', () => {
    expect(options(staff(scout), 'Earrings')).toEqual(['None', 'Left stud', 'Right stud', 'Both studs']);
  });
  it("a woman's hair: the women's cuts and no facial hair", () => {
    const html = staff(woman);
    const tone = choicesOf(features(`staff:${scout.id}`, scout.age, 225, true, true)).tone;
    expect(options(html, 'Hair style').length).toBe(cutsOffered(tone, true).length);
    expect(words(html)).not.toContain('Facial hair');
  });
  it("a coach's outfit is his job's", () => {
    const html = staff(coach);
    expect(options(html, 'Outfit').sort()).toEqual(['Hoodie', 'Quarter zip', 'Team polo']);
    expect(words(html)).not.toContain('Cloth');
  });
  it("a GM's suit: its cloth and tie; a woman wears no tie", () => {
    const html = staff(gm, { garment: 'suit' });
    expect(options(html, 'Cloth')).toContain('Gray');
    expect(words(html)).toContain('Tie');
    expect(words(staff({ ...gm, woman: true }, { garment: 'suit' }))).not.toContain('Tie');
  });
  it('opens on what is drawn: his own top for one his job has not', () => {
    const own = staffGarment('scout', `staff:${scout.id}`, undefined, false);
    const html = select(staff(scout, { garment: 'suit' }), 'Outfit');
    expect(/<option value="\d+" selected="">([^<]+)</.exec(html)?.[1]).toBe(GARMENT_NAMES[own]);
  });
  it('offers no headset, and speaks American', () => {
    const shown = words(staff(gm, { garment: 'suit' }) + staff(coach) + staff(woman)).join(' ');
    expect(shown).not.toMatch(/Headset|Colour|Grey|Moustache/);
  });
  it('a coach who played is offered studs only, his hoops among them as a stud in each ear', () => {
    const base = Object.values(l.coaches)[0];
    const played = players.find(
      (p) => features('P' + p.id, base.age, p.weightLb, false, false, portraitRolls(p)).earring === 3,
    )!;
    const html = staff({ ...base, playerId: played.id });
    expect(options(html, 'Earrings')).toEqual(['None', 'Left stud', 'Right stud', 'Both studs']);
    expect(/<option value="\d+" selected="">([^<]+)</.exec(select(html, 'Earrings'))?.[1]).toBe('Both studs');
  });
  it('says team, never club', () => {
    const shown = words(
      staff(gm, { garment: 'suit' }) + staff({ ...gm, woman: true }, { garment: 'dress' }) + staff(coach) + editor(pro),
    ).join(' ');
    expect(shown).toContain('Team');
    expect(shown).not.toMatch(/\bClub\b/);
  });
  it('a coach who played: no stud rows for a nose stud staff never wear', () => {
    const base = Object.values(l.coaches)[0];
    const played = players.find((p) => {
      const f = features('P' + p.id, base.age, p.weightLb, false, false, portraitRolls(p));
      return f.piercing && !f.earring;
    })!;
    const html = staff({ ...base, playerId: played.id });
    for (const row of ['Stud size', 'Metal']) expect(select(html, row), row).toContain('disabled=""');
  });
  it('keeps only the outfit you changed', () => {
    const id = gm.appearanceId;
    const own = staffGarment('gm', id, undefined, false);
    expect(outfitChanges('gm', id, false, { garment: own, tailoring: tailoring(id, false, own) })).toEqual({});
    const other = own === 'suit' ? 'opencollar' : 'suit';
    expect(outfitChanges('gm', id, false, { garment: other, tailoring: tailoring(id, false, other) })).toEqual({
      garment: other,
    });
    const trim = tailoring(id, false, 'suit');
    const tie = trim.tie === 2 ? 3 : 2;
    expect(outfitChanges('gm', id, false, { garment: 'suit', tailoring: { ...trim, tie } })).toMatchObject({ tie });
  });
});

describe('Shuffle', () => {
  it('both editors pick what to shuffle in a dropdown, then roll on a button', () => {
    const coach = Object.values(l.coaches).find((c) => c.playerId === undefined)!;
    for (const html of [
      editor(pro),
      renderToStaticMarkup(<StaffFaceEditor league={l} person={coach} draft={{}} onDraft={noop} />),
    ]) {
      const at = html.indexOf('aria-label="What to shuffle"');
      expect(at).toBeGreaterThan(-1);
      const picker = html.slice(at, html.indexOf('</select>', at));
      expect(words(picker)).toEqual(['Whole face', 'Shape tab only']);
      expect(html).toMatch(/<button type="button"[^>]*>Shuffle<\/button>/);
    }
  });
});

describe('Undo', () => {
  it('the edit form opens with Undo off: nothing to step back to yet', () => {
    const coach = Object.values(l.coaches).find((c) => c.playerId === undefined)!;
    const html = renderToStaticMarkup(
      <StaffLookForm
        league={l}
        who={{ kind: 'coach', id: coach.id }}
        person={coach}
        draft={{}}
        onDraft={noop}
        onDone={noop}
        label="Edit face"
      />,
    );
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Undo<\/button>/);
  });
});
