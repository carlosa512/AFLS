import { useEffect, useRef, useState, type ReactNode } from 'react';
import type {
  Coach,
  FaceEdit,
  Gear,
  GearColor,
  GearSide,
  GeneralManager,
  League,
  Medic,
  Player,
  Staff,
  StaffEdit,
} from '../engine/types';
import { Icon } from './icons';
import { ownGear } from './playerGear';
import {
  choicesOf,
  CLOTH_NAMES,
  cutsOffered,
  drawnEdit,
  GARMENT_NAMES,
  HAIR_NAMES,
  LABELS,
  NECKLACE_NAMES,
  onlyChanges,
  outfitOf,
  POCKET_NAMES,
  SPACING_ORDER,
  TIE_NAMES,
  type Choices,
  type Wearer,
} from './portraits/choices';
import { earsHidden, features, hoopsHidden, keepsScar, piercingIds } from './portraits/face';
import { DRAWN_SLEEVES } from './portraits/kits';
import { staffOwn } from './portraits/inGame';
import { outfitFor } from './portraits/look';
import { showsSkin, tailorFor, tailoring, type Tailoring } from './portraits/office';
import { rollChoices, shuffledLook } from './portraits/shuffle';
import { staffGarment, wardrobeFor, type Garment, type StaffJob } from './portraits/staff';

// The card's pencil: the portrait studio's editor cut down to one person (spec
// docs/superpowers/specs/2026-12-17-portraits-in-game-design.md, rounds 2 and 3). Its tabs and labels are the studio's,
// it offers only what makes sense on that person (a player no glasses, the staff no eye black, nobody a Grin, nothing
// the game decides) and it keeps only what you changed.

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
export function pickTone(choices: Choices, tone: number, own: Choices, woman = false): Choices {
  const offered = cutsOffered(tone, woman);
  const cut = offered.includes(choices.cut) ? choices.cut : offered.includes(own.cut) ? own.cut : offered[0];
  return { ...choices, tone, cut };
}

/** His face as the game draws it, as choices: the generator's roll, less a scar his outfit doesn't keep. */
function ownChoices(league: League, p: Player): Choices {
  const own = choicesOf(features('P' + p.id, p.age, p.weightLb, false, false, p.portraitVersion));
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

// A man on the staff keeps to studs: none, his left, his right, both.
const STUDS = [0, 1, 4, 2];

/**
 * The Shuffle button and its menu: the whole face, or the open tab. The menu stays open after a pick, so one face after
 * another is one click each, and closes on Escape or a press outside it.
 */
function ShuffleMenu({ tab, onShuffle }: { tab: string; onShuffle: (part: 'all' | 'tab') => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  return (
    <div
      className="shuffle-menu"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className="btn btn-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Shuffle
        <Icon name="chevron-down" />
      </button>
      {open && (
        <div role="menu" aria-label="Shuffle">
          <button type="button" role="menuitem" onClick={() => onShuffle('all')}>
            Whole face
          </button>
          <button type="button" role="menuitem" onClick={() => onShuffle('tab')}>
            {tab} tab only
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * A face as the portrait studio edits it, in four tabs, with what makes sense for who wears it; `children` sit under the
 * tabs (a player's sleeves, the staff's outfit). Every dropdown opens on what his portrait shows; a change keeps only
 * what differs from his own. `kit`: he is in pads, so eye black and a nose strip are drawn.
 */
function FaceTabs({
  who,
  own,
  kit,
  body,
  look,
  onLook,
  children,
}: {
  who: Wearer;
  own: Choices;
  kit: boolean;
  /** His age and weight, for a shuffle's roll. */
  body: { age: number; weight: number };
  look: FaceEdit;
  onLook: (look: FaceEdit) => void;
  children: ReactNode;
}) {
  const [tab, setTab] = useState(0);
  // What the game draws: the saved look kept to the rules, a cut his skin tone rolls among them.
  const shown = { ...own, ...drawnEdit(look, who, own) } as Choices;
  // Eye black and a nose strip are drawn only in pads: out of them the row reads None, and the saved one stays.
  const drawn = kit || (shown.detail !== 2 && shown.detail !== 3) ? shown : { ...shown, detail: 0 };
  const set = (patch: Partial<Choices>) => {
    const next = { ...shown, ...patch };
    onLook(onlyChanges(patch.tone === undefined ? next : pickTone(next, patch.tone, own, who.woman), own));
  };
  // A fresh face, or the open tab of one, on his skin tone: his expression and outfit stay.
  const shuffle = (part: 'all' | 'tab') => {
    const fresh = rollChoices({ ...body, woman: who.woman, staff: !who.player }, shown.tone);
    onLook(shuffledLook(shown, own, fresh, part === 'all' ? 'all' : tab, who, kit));
  };
  const pick = (
    label: string,
    key: Exclude<keyof Choices, 'cut'>,
    extra: { order?: readonly number[]; off?: boolean } = {},
  ) => <Pick label={label} labels={LABELS[key]} value={drawn[key]} onChange={(v) => set({ [key]: v })} {...extra} />;
  const cuts = cutsOffered(shown.tone, who.woman);
  const showEars = !earsHidden({ woman: who.woman, cut: shown.cut });
  const earrings = showEars && !(shown.earring === 3 && hoopsHidden(shown.cut)) ? shown.earring : 0;
  const earStud = earrings !== 0 && earrings !== 3;
  // Staff never wear a piercing (a coach who played may have rolled one as a player): no row waits on it.
  const piercing = who.player ? shown.piercing : 0;
  const anyEarring = hoopsHidden(shown.cut) ? [0, 1, 4, 2, 5] : [0, 1, 4, 2, 5, 3];
  // His own earring stays on offer, though a man on the staff picks among studs (a coach who played may wear hoops).
  const earOrder = who.player || who.woman ? anyEarring : STUDS;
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
      {pick('Lip shape', 'lipShape')}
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
      {!who.woman && pick('Facial hair', 'beard')}
      {!who.woman && shown.beard === 4 && pick('Mustache', 'stache')}
    </>,
    <>
      {pick('Face detail', 'detail', { order: kit ? [0, 1, 2, 3, 4, 5] : [0, 1, 4, 5] })}
      {who.player && pick('Eye black', 'tape', { off: drawn.detail !== 2 })}
      {!who.player && pick('Glasses', 'specs')}
      {!who.player && pick('Frame color', 'frame', { off: !shown.specs })}
      <Pick
        label="Earrings"
        labels={LABELS.earring}
        value={earrings}
        onChange={(earring) => set({ earring })}
        order={earOrder}
        off={!showEars}
      />
      {who.player && (
        <Pick
          label="Piercing"
          labels={LABELS.piercing}
          value={Math.max(0, piercingIds.indexOf(shown.piercing as (typeof piercingIds)[number]))}
          onChange={(i) => set({ piercing: piercingIds[i] })}
        />
      )}
      {pick('Stud shape', 'stud', { off: !earStud })}
      {pick('Stud size', 'studSize', { off: !earStud && piercing !== 1 })}
      {pick('Metal', 'metal', { off: !earrings && !piercing })}
    </>,
  ];
  return (
    <fieldset className="face-edit">
      <div className="face-edit-bar">
        <div className="seg seg-sm" role="group" aria-label="Face editor">
          {TABS.map((name, i) => (
            <button key={name} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>
              {name}
            </button>
          ))}
        </div>
        {/* Keyed by the tab: a new tab closes the menu. */}
        <ShuffleMenu key={tab} tab={TABS[tab]} onShuffle={shuffle} />
      </div>
      {panels.map((panel, i) => (
        <div key={TABS[i]} className="face-edit-grid" hidden={tab !== i}>
          {panel}
        </div>
      ))}
      <div className="face-edit-grid">{children}</div>
    </fieldset>
  );
}

/**
 * A player's face and sleeves, as the portrait studio edits them, in four tabs and the sleeve rows. A roster mod's
 * picture has no face to edit.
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
  if (player.portrait) return null;
  const gear = draft.gear ?? ownGear(player);
  const rows = sleeveRows(gear);
  const setRows = (patch: Partial<SleeveRows>) => {
    const next = withSleeves(gear, { ...rows, ...patch });
    // Back on his own gear, nothing is kept.
    onDraft({ ...draft, gear: JSON.stringify(next) === JSON.stringify(ownGear(player)) ? undefined : next });
  };
  return (
    <FaceTabs
      who={PLAYER}
      own={ownChoices(league, player)}
      kit={['pro', 'college'].includes(outfitFor(league, player))}
      body={{ age: player.age, weight: player.weightLb }}
      look={draft.look}
      onLook={(look) => onDraft({ ...draft, look })}
    >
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
        labels={['White', 'Black', 'Team', 'Accent']}
        value={rows.color}
        onChange={(v) => setRows({ color: v as SleeveRows['color'] })}
        off={rows.sleeves === 0}
      />
    </FaceTabs>
  );
}

const TAILORING = ['cloth', 'tie', 'necklace', 'pin', 'pocket'] as const;
// The outfits a GM's tailoring shows on: a jacket (cloth, pin, pocket square) or a dress (cloth, necklace).
const JACKETED: readonly Garment[] = ['suit', 'opencollar', 'pantsuit', 'blazerdress'];

/** The outfit you picked, less what is his own: his job's own top for him, and that top's own tailoring. */
export function outfitChanges(
  job: StaffJob,
  identity: string,
  woman: boolean,
  picked: { garment: Garment; tailoring: Tailoring },
): Partial<StaffEdit> {
  const out: Partial<StaffEdit> = {};
  if (picked.garment !== staffGarment(job, identity, undefined, woman)) out.garment = picked.garment;
  const own = tailoring(identity, woman, picked.garment);
  for (const key of TAILORING)
    if (picked.tailoring[key] !== own[key]) (out as Record<string, unknown>)[key] = picked.tailoring[key];
  return out;
}

/** The face part of a staff look: everything but the outfit. */
function faceOnly(edit: StaffEdit): FaceEdit {
  const face: StaffEdit = { ...edit };
  delete face.garment;
  for (const key of TAILORING) delete face[key];
  return face;
}

/**
 * A coach's, scout's, medic's or general manager's face and outfit. The face as a player's, with what the staff wear
 * (glasses, a man's studs) and none of what only a player wears; under it the tops his job's wardrobe holds and, in a
 * GM's suit or dress, its cloth, tie, necklace, lapel pin and pocket square. The headset and what hangs around the neck
 * are the job's.
 */
export function StaffFaceEditor({
  league,
  person,
  draft,
  onDraft,
}: {
  league: League;
  person: Coach | Medic | Staff | GeneralManager;
  draft: StaffEdit;
  onDraft: (d: StaffEdit) => void;
}) {
  const o = staffOwn(league, person);
  const face = faceOnly(draft);
  const outfit = outfitOf(draft);
  // What he wears: the saved top if his job has it, else his own.
  const garment = staffGarment(o.job, o.identity, outfit.garment, o.woman);
  const trim = tailorFor(o.identity, o.woman, garment, outfit.tailoring);
  const setOutfit = (g: Garment, t: Tailoring) =>
    onDraft({ ...face, ...outfitChanges(o.job, o.identity, o.woman, { garment: g, tailoring: t }) });
  const tops = [...new Set(wardrobeFor(o.job, o.woman))];
  const office = o.job === 'gm';
  const jacketed = office && JACKETED.includes(garment);
  const cloths = office ? CLOTH_NAMES[garment] : undefined;
  return (
    <FaceTabs
      who={{ woman: o.woman, player: false }}
      own={o.own}
      kit={false}
      body={{ age: person.age, weight: o.played?.weightLb ?? 225 }}
      look={face}
      onLook={(look) => onDraft({ ...draftOutfit(draft), ...look })}
    >
      <Pick
        label="Outfit"
        labels={tops.map((g) => GARMENT_NAMES[g])}
        value={tops.indexOf(garment)}
        // A new top keeps the tailoring you picked where it can wear it.
        onChange={(i) => setOutfit(tops[i], tailorFor(o.identity, o.woman, tops[i], outfit.tailoring))}
      />
      {cloths && (
        <Pick
          label="Cloth"
          labels={cloths}
          value={trim.cloth}
          onChange={(cloth) => setOutfit(garment, { ...trim, cloth })}
        />
      )}
      {office && garment === 'suit' && (
        <Pick
          label="Tie"
          labels={TIE_NAMES}
          value={trim.tie}
          onChange={(tie) => setOutfit(garment, { ...trim, tie })}
          order={[1, 2, 3, 4]}
        />
      )}
      {office && o.woman && showsSkin(garment) && (
        <Pick
          label="Necklace"
          labels={NECKLACE_NAMES}
          value={trim.necklace}
          onChange={(necklace) => setOutfit(garment, { ...trim, necklace })}
        />
      )}
      {jacketed && (
        <Pick
          label="Lapel pin"
          labels={['None', 'Team pin']}
          value={Number(trim.pin)}
          onChange={(pin) => setOutfit(garment, { ...trim, pin: !!pin })}
        />
      )}
      {jacketed && (
        <Pick
          label="Pocket square"
          labels={POCKET_NAMES}
          value={trim.pocket}
          onChange={(pocket) => setOutfit(garment, { ...trim, pocket })}
        />
      )}
    </FaceTabs>
  );
}

/** The outfit part of a staff look. */
function draftOutfit(edit: StaffEdit): Partial<StaffEdit> {
  const out: Partial<StaffEdit> = {};
  if (edit.garment !== undefined) out.garment = edit.garment;
  for (const key of TAILORING) if (edit[key] !== undefined) (out as Record<string, unknown>)[key] = edit[key];
  return out;
}
