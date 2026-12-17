import { useState } from 'react';
import type { FaceEdit, Gear, GearColor, GearSide, League, Player } from '../engine/types';
import { ownGear } from './playerGear';
import {
  choicesOf,
  cutsOffered,
  drawnEdit,
  HAIR_NAMES,
  LABELS,
  onlyChanges,
  SPACING_ORDER,
  type Choices,
} from './portraits/choices';
import { earsHidden, features, hoopsHidden, keepsScar, piercingIds } from './portraits/face';
import { DRAWN_SLEEVES } from './portraits/kits';
import { outfitFor } from './portraits/look';

// The card's pencil: the portrait studio's editor cut down to one player (spec
// docs/superpowers/specs/2026-12-17-portraits-in-game-design.md, round 2). Its tabs and labels are the studio's, it
// offers only what makes sense on a player (no glasses, no Grin, nothing the game decides) and it keeps only what you
// changed.

/** What the editor holds while it is open: the parts of his face you changed, and his gear if you changed it. */
export interface LookDraft {
  look: FaceEdit;
  /** Absent: his own, as the game picks it. */
  gear?: Gear;
}

export const draftFor = (p: Player): LookDraft => ({ look: p.look ?? {}, gear: p.gear });
/** His own face and gear again. */
export const RESET: LookDraft = { look: {} };

const PLAYER = { woman: false, player: true };
const SIDES: readonly GearSide[] = ['both', 'right', 'left'];
const COLORS: readonly GearColor[] = ['white', 'black', 'primary', 'secondary'];

/** The studio's three sleeve rows: none, an undershirt or a compression sleeve; its arm; its color. */
export interface SleeveRows {
  sleeves: 0 | 1 | 2;
  arm: 0 | 1 | 2;
  color: 0 | 1 | 2 | 3;
}

const drawnSleeve = (g: Gear) => (g.sleeve && DRAWN_SLEEVES.includes(g.sleeve.length) ? g.sleeve : undefined);

/** His gear as the sleeve rows read it. A sleeve the portrait doesn't draw reads as none. */
export function sleeveRows(g: Gear): SleeveRows {
  const sleeve = drawnSleeve(g);
  const color = sleeve?.color ?? g.undershirt;
  return {
    sleeves: sleeve ? 2 : g.undershirt ? 1 : 0,
    arm: sleeve ? (Math.max(0, SIDES.indexOf(sleeve.side)) as SleeveRows['arm']) : 0,
    color: color ? (Math.max(0, COLORS.indexOf(color)) as SleeveRows['color']) : 0,
  };
}

/** His gear with the sleeve rows set; the rest of it as it was. A new sleeve is full: the four lengths look the same. */
export function withSleeves(g: Gear, rows: SleeveRows): Gear {
  const next: Gear = { ...g };
  delete next.sleeve;
  delete next.undershirt;
  if (rows.sleeves === 1) next.undershirt = COLORS[rows.color];
  if (rows.sleeves === 2)
    next.sleeve = { length: drawnSleeve(g)?.length ?? 'full', color: COLORS[rows.color], side: SIDES[rows.arm] };
  return next;
}

/** A skin tone set, keeping the cut if that tone rolls it, else his own if it does, else the first it rolls. */
export function pickTone(choices: Choices, tone: number, own: Choices): Choices {
  const offered = cutsOffered(tone, false);
  const cut = offered.includes(choices.cut) ? choices.cut : offered.includes(own.cut) ? own.cut : offered[0];
  return { ...choices, tone, cut };
}

/** His face as the game draws it, as choices: the generator's roll, less a scar his outfit doesn't keep. */
function ownChoices(league: League, p: Player): Choices {
  const own = choicesOf(features('P' + p.id, p.age, p.weightLb, false, false));
  if (own.detail === 4 && !keepsScar('P' + p.id, outfitFor(league, p))) own.detail = 0;
  return own;
}

const TABS = ['Shape', 'Face', 'Hair', 'Details'] as const;
// Grin is never offered (the owner): Auto, Calm, Focused, Wry, Smile, Easy.
const EXPRESSIONS = [0, 1, 2, 3, 4, 6];

/** One labelled dropdown: its options in `order`, each an index into `labels`. */
function Pick({
  label,
  labels,
  value,
  onChange,
  order = labels.map((_, i) => i),
  off = false,
}: {
  label: string;
  labels: readonly string[];
  value: number;
  onChange: (i: number) => void;
  order?: readonly number[];
  off?: boolean;
}) {
  return (
    <label>
      <span className="eyebrow">{label}</span>
      <select value={value} disabled={off} onChange={(e) => onChange(Number(e.target.value))}>
        {order.map((i) => (
          <option key={i} value={i}>
            {labels[i]}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * A player's face and sleeves, as the portrait studio edits them, in four tabs and the sleeve rows. Every dropdown opens
 * on what his portrait shows; a change keeps only what differs from his own. A roster mod's picture has no face to edit.
 */
export function FaceEditor({
  league,
  player,
  draft,
  onDraft,
}: {
  league: League;
  player: Player;
  draft: LookDraft;
  onDraft: (d: LookDraft) => void;
}) {
  const [tab, setTab] = useState(0);
  if (player.portrait) return null;
  const own = ownChoices(league, player);
  // What the game draws: the saved look kept to the rules, a cut his skin tone rolls among them.
  const shown = { ...own, ...drawnEdit(draft.look, PLAYER, own) } as Choices;
  // Eye black and a nose strip are drawn only in pads: out of them the row reads None, and the saved one stays.
  const kit = ['pro', 'college'].includes(outfitFor(league, player));
  const drawn = kit || (shown.detail !== 2 && shown.detail !== 3) ? shown : { ...shown, detail: 0 };
  const set = (patch: Partial<Choices>) => {
    const next = { ...shown, ...patch };
    onDraft({ ...draft, look: onlyChanges(patch.tone === undefined ? next : pickTone(next, patch.tone, own), own) });
  };
  const pick = (
    label: string,
    key: Exclude<keyof Choices, 'cut'>,
    extra: { order?: readonly number[]; off?: boolean } = {},
  ) => <Pick label={label} labels={LABELS[key]} value={drawn[key]} onChange={(v) => set({ [key]: v })} {...extra} />;
  const cuts = cutsOffered(shown.tone, false);
  const showEars = !earsHidden({ woman: false, cut: shown.cut });
  const earrings = showEars && !(shown.earring === 3 && hoopsHidden(shown.cut)) ? shown.earring : 0;
  const earStud = earrings !== 0 && earrings !== 3;
  const gear = draft.gear ?? ownGear(player);
  const rows = sleeveRows(gear);
  const setRows = (patch: Partial<SleeveRows>) => {
    const next = withSleeves(gear, { ...rows, ...patch });
    // Back on his own gear, nothing is kept.
    onDraft({ ...draft, gear: JSON.stringify(next) === JSON.stringify(ownGear(player)) ? undefined : next });
  };
  const panels = [
    <>
      {pick('Head shape', 'shape')}
      {pick('Head width', 'breadth')}
      {pick('Cheeks', 'cheek')}
      {pick('Chin length', 'chin')}
      {pick('Chin width', 'jaw')}
      {pick('Eye spacing', 'spacing', { order: SPACING_ORDER })}
      {pick('Brows', 'brow')}
      {pick('Brow height', 'browHeight')}
    </>,
    <>
      {pick('Skin tone', 'tone')}
      {pick('Eyes', 'iris')}
      {pick('Eye shape', 'eye')}
      {pick('Eye tilt', 'tilt')}
      {pick('Nose width', 'nose')}
      {pick('Nose bridge', 'bridge')}
      {pick('Lip width', 'lips')}
      {pick('Lip fullness', 'volume')}
      {pick('Expression', 'mouth', { order: EXPRESSIONS })}
    </>,
    <>
      <Pick
        label="Hair style"
        labels={cuts.map((c) => HAIR_NAMES[c])}
        value={cuts.indexOf(shown.cut)}
        onChange={(i) => set({ cut: cuts[i] })}
      />
      {pick('Hair color', 'hair')}
      {pick('Graying', 'grey')}
      {pick('Facial hair', 'beard')}
      {shown.beard === 4 && pick('Mustache', 'stache')}
    </>,
    <>
      {pick('Face detail', 'detail', { order: kit ? [0, 1, 2, 3, 4, 5] : [0, 1, 4, 5] })}
      {pick('Eye black', 'tape', { off: drawn.detail !== 2 })}
      <Pick
        label="Earrings"
        labels={LABELS.earring}
        value={earrings}
        onChange={(earring) => set({ earring })}
        order={hoopsHidden(shown.cut) ? [0, 1, 4, 2, 5] : [0, 1, 4, 2, 5, 3]}
        off={!showEars}
      />
      <Pick
        label="Piercing"
        labels={LABELS.piercing}
        value={Math.max(0, piercingIds.indexOf(shown.piercing as (typeof piercingIds)[number]))}
        onChange={(i) => set({ piercing: piercingIds[i] })}
      />
      {pick('Stud shape', 'stud', { off: !earStud })}
      {pick('Stud size', 'studSize', { off: !earStud && shown.piercing !== 1 })}
      {pick('Metal', 'metal', { off: !earrings && !shown.piercing })}
    </>,
  ];
  return (
    <fieldset className="face-edit">
      <div className="seg seg-sm" role="group" aria-label="Face editor">
        {TABS.map((name, i) => (
          <button key={name} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>
            {name}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div key={TABS[i]} className="face-edit-grid" hidden={tab !== i}>
          {panel}
        </div>
      ))}
      <div className="face-edit-grid">
        <Pick
          label="Sleeves"
          labels={['Bare arms', 'Undershirt', 'Compression']}
          value={rows.sleeves}
          onChange={(v) => setRows({ sleeves: v as SleeveRows['sleeves'] })}
        />
        <Pick
          label="Arm"
          labels={['Both', 'Right', 'Left']}
          value={rows.arm}
          onChange={(v) => setRows({ arm: v as SleeveRows['arm'] })}
          off={rows.sleeves !== 2}
        />
        <Pick
          label="Color"
          labels={['White', 'Black', 'Club', 'Accent']}
          value={rows.color}
          onChange={(v) => setRows({ color: v as SleeveRows['color'] })}
          off={rows.sleeves === 0}
        />
      </div>
    </fieldset>
  );
}
