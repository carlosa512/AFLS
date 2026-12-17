import { memo, useState, useRef, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { TEAM_SEEDS } from '../src/engine/data/teams';
import { Portrait, type Role } from '../src/ui/portraits/Portrait';
import { eyeShapes, eyeTilts, brows, eyeSpacing } from '../src/ui/portraits/eyes';
import {
  cuts,
  straightCuts,
  womensCuts,
  type Cut,
  greyings,
  frameStyles,
  TAPES,
  EARRINGS,
  PIERCINGS,
  piercingIds,
  piercingFor,
  STUDS,
  STUD_SIZES,
  hoopsHidden,
  METALS,
  earsHidden,
} from '../src/ui/portraits/face';

const details = ['None', 'Freckles', 'Eye black', 'Nose strip', 'Brow scar', 'Mole'];
import {
  names,
  proportions,
  characters,
  clubs,
  schools,
  shapes,
  mouths,
  hairNames,
  staffs,
  allRoles,
  stages,
  references,
  reviewCases,
  fitCases,
  contourCases,
  collarCases,
  collarExample,
  eyeCases,
  strongCases,
  revisitCases,
  samples,
  roll,
  art,
  type Look,
  kitted,
  coachReads,
  drawnMouth,
} from './portrait-looks';
import { expressionFor, expressionOdds, moodLabels, type Mood, type Mouth } from '../src/ui/portraits/look';
import { COLLAR_DEFAULT, type CollarCut } from '../src/ui/portraits/kits';
import { staffGarment, staffGear, wardrobeFor, type Garment } from '../src/ui/portraits/staff';
import { showsSkin, tailorFor, tailoring, TIES, type Tailoring } from '../src/ui/portraits/office';
import { originals } from './portrait-originals';
import { Review, REVIEW_MODE, reviewIds, reviewLook } from './portrait-review';

// Bump with every build handed over for review, so feedback names the version it saw.
const VERSION = 'v39.1';
const collarNames: Record<CollarCut, string> = {
  classic: 'A · Classic V',
  cross: 'B · Crossover',
  flat: 'C · Flat front',
  insert: 'D · Insert V',
};
const cutsForKit = Object.keys(collarNames) as CollarCut[];
const garments: Record<Garment, string> = {
  jacket: 'Quarter zip',
  polo: 'Club polo',
  scrubs: 'Scrubs',
  suit: 'Suit and tie',
  opencollar: 'Open collar',
  pantsuit: 'Suit',
  blazerdress: 'Dress and blazer',
  dress: 'Dress',
  hoodie: 'Hoodie',
  tee: 'Tee and whistle',
  labcoat: 'Lab coat',
};
// A GM's choices inside an outfit, in the order of the palettes in office.tsx.
const SUIT_NAMES = ['Navy', 'Charcoal', 'Grey', 'Black'];
const cloths: Partial<Record<Garment, string[]>> = {
  suit: SUIT_NAMES,
  opencollar: SUIT_NAMES,
  pantsuit: [...SUIT_NAMES, 'Burgundy'],
  blazerdress: [
    'Black on black',
    'Navy over cream',
    'Charcoal over burgundy',
    'Grey over black',
    'Burgundy over black',
  ],
  dress: ['Black', 'Navy', 'Burgundy', 'Emerald', 'Club color'],
};
// What a coach, scout or medic wears around the neck, a rule of the job and the top (staffGear).
const gearNames = { lanyard: 'Lanyard', stethoscope: 'Stethoscope', whistle: 'Whistle' };
const tieNames = ['None', 'Club stripe', 'Club', 'Navy', 'Burgundy'];
const necklaces = ['None', 'Chain', 'Pendant', 'Pearls'];
const pockets = ['None', 'White', 'Club'];

const beards = ['Clean', 'Full beard', 'Goatee', 'Chin strap', 'Moustache', 'Short beard', 'Stubble'];
const SETS = ['rush', 'blackout', 'classic'] as const;

function save(data: string, name: string, type: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
const lengths = ['Short', 'Medium', 'Long'],
  widths = ['Narrow', 'Medium', 'Wide'];
const options = Array.from({ length: 100 }, (_, i) => String(i));
const lookup = [
  ...references,
  ...samples,
  ...reviewCases,
  ...fitCases,
  ...contourCases,
  ...collarCases,
  collarExample,
  ...eyeCases,
  ...revisitCases,
  ...strongCases,
  ...reviewIds.map((id) => reviewLook(id, REVIEW_MODE)),
];
const builds = [
  { height: 69, weight: 180 },
  { height: 73, weight: 220 },
  { height: 75, weight: 266 },
  { height: 78, weight: 325 },
];
const params = new URLSearchParams(location.search);
const startView =
  params.get('view') ?? (params.has('look') ? 'editor' : document.getElementById('studio')?.dataset.view);
const initial = lookup.find((a) => a.id === params.get('look')) ?? samples[0];
const cols = (n: number) => ({ '--cols': String(n) }) as CSSProperties;

const FixedPortrait = memo(({ look, size }: { look: Look; size: number }) => (
  <Portrait {...art(look, look.role, size)} />
));
const heightLabel = (inches: number) => Math.floor(inches / 12) + '′ ' + (inches % 12) + '″';
const makeBatch = () =>
  Array.from({ length: 10 }, () => 'R' + String(Math.floor(Math.random() * 1000000)).padStart(6, '0'));

function Studio() {
  const [keepBuild, setKeepBuild] = useState(false);
  const [batch, nextBatch] = useState(makeBatch);
  const [a, set] = useState<Look>(initial);
  const [tab, setTab] = useState(0);
  const [status, notify] = useState('');
  const [showOriginal, setShowOriginal] = useState(false);
  const [view, setView] = useState(startView === 'review' ? 1 : 0);
  const history = useRef<Look[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const [collarZoom, setCollarZoom] = useState(true);
  const [roleZoom, setRoleZoom] = useState(false);
  const cut = a.collar ?? COLLAR_DEFAULT;
  const office = a.role === 'gm';
  const job =
    a.role === 'scout' || a.role === 'medic' || a.role === 'coach' || a.role === 'strength' || a.role === 'gm'
      ? a.role
      : undefined;
  const tops = job ? [...new Set(wardrobeFor(job, a.woman))] : [];
  const rolesMenu = a.woman ? staffs : [...allRoles, ...stages.slice(0, 3)];
  const kit = a.role === 'pro' || a.role === 'college';
  // Players in uniform may wear eye black or a nose strip; only staff wear glasses.
  const marks = kit ? [0, 1, 2, 3, 4, 5] : [0, 1, 4, 5];
  const garment = job ? staffGarment(job, a.id, a.garment, a.woman) : undefined;
  // A coach runs the game in a headset; the strength coach wears a whistle and never one (v38).
  const headset = a.role === 'coach' && !!a.headset;
  const gear = job && garment ? staffGear(job, garment) : 'none';
  // What a GM wears inside the outfit: a saved choice where it fits, else the person's own.
  const own = office && garment ? tailoring(a.id, a.woman, garment) : undefined;
  const trim = office && garment ? tailorFor(a.id, a.woman, garment, a) : undefined;
  const jacketed =
    garment === 'suit' || garment === 'opencollar' || garment === 'pantsuit' || garment === 'blazerdress';
  const wearsGlasses = a.role === 'coach' || a.role === 'strength' || staffs.includes(a.role);
  const showEars = !earsHidden(a) && !headset;
  const earrings = showEars && !(a.earring === 3 && hoopsHidden(a.cut)) ? (a.earring ?? 0) : 0;
  const earStud = earrings !== 0 && earrings !== 3;
  const piercing = wearsGlasses ? 0 : piercingFor(a.piercing);
  const styles: readonly Cut[] = a.woman ? womensCuts : cuts;
  const edited = lookup.find((row) => row.id === a.id);
  // A saved sample can predate the jewelry controls. Include newly added fields
  // so a stud-only edit is visible in its label.
  const isEdited =
    edited && Object.keys({ ...edited, ...a }).some((k) => a[k as keyof Look] !== edited[k as keyof Look]);
  const original = originals[a.id];
  const sliderStart = useRef<Look | null>(null);
  // A sample, a saved look or a review face is a whole look: merged over the
  // face on screen, it kept that face's moustache or uniform (the owner's
  // coach, v31).
  const whole = (b: Look): Partial<Look> => ({
    stache: undefined,
    uniform: undefined,
    garment: undefined,
    cloth: undefined,
    tie: undefined,
    necklace: undefined,
    pin: undefined,
    pocket: undefined,
    collar: undefined,
    tape: undefined,
    earring: undefined,
    metal: undefined,
    stud: undefined,
    studSize: undefined,
    ...b,
    piercing: b.piercing === undefined ? undefined : piercingFor(b.piercing),
  });
  // A choice equal to the person's own is stored as unset, so it follows the roll.
  function tailor<K extends keyof Tailoring>(key: K, v: Tailoring[K]) {
    edit({ [key]: own && v === own[key] ? undefined : v });
  }
  function edit(patch: Partial<Look>, top = false) {
    const next = { ...a, ...patch };
    const list = next.woman ? womensCuts : cuts;
    if (!list.some((c) => c === next.cut)) next.cut = next.woman ? 'bob' : 'part';
    if (next.woman) next.beard = 0;
    if (!sliderStart.current || sliderStart.current === a) history.current = [...history.current.slice(-59), a];
    setShowOriginal(false);
    set(next);
    notify('');
    if (top) window.scrollTo(0, 0);
  }
  function choose(
    title: string,
    items: readonly string[],
    idx: number,
    change: (i: number) => void,
    off = false,
    order = items.map((_, i) => i),
  ) {
    return (
      <label>
        <span>{title}</span>
        <select disabled={off} value={idx} onChange={(e) => change(Number(e.target.value))}>
          {order.map((i) => (
            <option value={i} key={i}>
              {items[i]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function numeric(title: string, key: keyof Look, items: string[], off = false, order?: number[]) {
    // A look saved before a field existed reads as its first choice.
    return choose(title, items, Number(a[key] ?? 0), (v) => edit({ [key]: v }), off, order);
  }
  function range(title: string, key: 'age' | 'weight' | 'height', min: number, max: number, unit: string, note = '') {
    return (
      <div className="range">
        <div>
          <label htmlFor={key}>
            {title}{' '}
            <b>
              {a[key]}
              {unit}
            </b>
          </label>
          <span className="note">{note}</span>
        </div>
        <input
          id={key}
          type="range"
          min={min}
          max={max}
          value={a[key]}
          onPointerDown={(e) => {
            sliderStart.current = a;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onLostPointerCapture={() => {
            sliderStart.current = null;
          }}
          onBlur={() => {
            sliderStart.current = null;
          }}
          onChange={(e) => edit({ [key]: Number(e.target.value) })}
        />
      </div>
    );
  }
  function framing(zoom: boolean, change: (enabled: boolean) => void) {
    return (
      <div className="views">
        {['Full portrait', 'Neckline'].map((label, i) => (
          <button
            key={label}
            aria-pressed={zoom === !!i}
            className={zoom === !!i ? 'on' : ''}
            onClick={() => change(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }
  function collarGrid(role: 'pro' | 'college') {
    const team = role === 'pro' ? clubs[TEAM_SEEDS.findIndex((t) => t.abbrev === a.club)] : a.school;
    return (
      <>
        <div className="lineup-label">
          {team} · {names[role]}
        </div>
        <div className="grid compare" style={cols(cutsForKit.length)}>
          {cutsForKit.map((collar) => {
            const active = a.role === role && collar === cut;
            return (
              <button
                key={collar}
                aria-pressed={active}
                className={active ? 'current' : ''}
                onClick={() => edit({ role, collar: collar === COLLAR_DEFAULT ? undefined : collar }, true)}
              >
                <span className={collarZoom ? 'neckline' : undefined}>
                  <Portrait {...art({ ...a, collar }, role, 460)} />
                </span>
                {collarNames[collar]}
              </button>
            );
          })}
        </div>
      </>
    );
  }
  function roleGrid(list: Role[]) {
    // Show the other jobs on the same person, keeping the active outfit; any top a job has may stand in.
    const opposite = (top: Garment | undefined) => (top === 'polo' ? 'jacket' : 'polo');
    const coach =
      a.role === 'scout' ? opposite(garment) : staffGarment('coach', a.id, a.role === 'coach' ? garment : undefined);
    const outfits: Partial<Record<Role, Garment>> = { coach, scout: opposite(coach), medic: 'scrubs' };
    return (
      <div className="grid compare" style={cols(list.length)}>
        {list.map((role) => {
          const top = role === a.role ? garment : outfits[role];
          const patch = { role, garment: top };
          return (
            <button
              key={role}
              className={a.role === role ? 'current' : ''}
              aria-pressed={a.role === role}
              onClick={() => edit(patch, true)}
            >
              <span className={roleZoom ? 'neckline' : undefined}>
                <Portrait {...art({ ...a, ...patch }, role, 460)} />
              </span>
              {names[role]}
              {top && ' · ' + garments[top]}
            </button>
          );
        })}
      </div>
    );
  }
  function compare(key: 'age' | 'height' | 'weight', values: number[]) {
    return (
      <div className="grid compare" id={'compare-' + key} style={cols(values.length)}>
        {values.map((v) => {
          const b = { ...a, [key]: v };
          return (
            <button key={v} className={a[key] === v ? 'current' : ''} onClick={() => edit({ [key]: v }, true)}>
              <Portrait {...art(b, b.role, 222)} />
              {key === 'height' ? heightLabel(v) : key === 'age' ? 'Age ' + v : v + ' lb'}
            </button>
          );
        })}
      </div>
    );
  }
  function preset(b: Look, size: number, generated = false, pair = false) {
    return (
      <button
        key={b.id}
        className={b.id === a.id ? 'current' : ''}
        onClick={() => {
          edit(whole(b), true);
          setTab(0);
        }}
      >
        {pair ? (
          <span className="pair">
            <img width={size} height={size} alt="" src={originals[b.id]} />
            <FixedPortrait look={b} size={size} />
          </span>
        ) : (
          <FixedPortrait look={b} size={size} />
        )}
        {b.id}
        {generated && (
          <span className="measure">
            {heightLabel(b.height)} · {b.weight} lb
          </span>
        )}
      </button>
    );
  }
  function json() {
    return JSON.stringify(a, null, 2);
  }
  function exportLook() {
    save(json(), a.id + '.json', 'application/json');
  }
  async function load(f: File) {
    try {
      const b = { ...proportions, eye: 1, tilt: 2, nose: 1, lips: 1, grey: 0, frame: 0, ...JSON.parse(await f.text()) };
      for (const [value, list] of [
        [b.earring, EARRINGS],
        [b.stud, STUDS],
        [b.studSize, STUD_SIZES],
        [b.metal, METALS],
        [b.tape, TAPES],
        [b.beard, beards],
        [b.cloth, cloths.pantsuit!],
        [b.tie, TIES],
        [b.necklace, necklaces],
        [b.pocket, pockets],
      ] as const) {
        if (value !== undefined && (!Number.isInteger(value) || !list[value])) throw Error();
      }
      if (typeof b.specs === 'boolean') b.specs = Number(b.specs);
      if (
        !Object.entries(references[0]).every(([k, v]) => typeof b[k] === typeof v) ||
        !Object.hasOwn(names, b.role) ||
        (b.collar !== undefined && !cutsForKit.includes(b.collar)) ||
        (b.garment !== undefined && (typeof b.garment !== 'string' || !Object.hasOwn(garments, b.garment))) ||
        (b.pin !== undefined && typeof b.pin !== 'boolean') ||
        !Object.hasOwn(hairNames, b.cut) ||
        !Number.isInteger(b.tone) ||
        b.tone < 0 ||
        b.tone > 6 ||
        !Number.isInteger(b.eye) ||
        !eyeShapes[b.eye] ||
        !Number.isInteger(b.brow) ||
        !brows[b.brow] ||
        !Number.isInteger(b.tilt) ||
        eyeTilts[b.tilt] === undefined ||
        !Number.isInteger(b.shape) ||
        !shapes[b.shape] ||
        ![b.breadth, b.browHeight, b.bridge, b.volume, b.nose, b.lips, b.cheek, b.chin, b.jaw].every(
          (x) => Number.isInteger(x) && x >= 0 && x < 3,
        ) ||
        !Number.isInteger(b.spacing) ||
        eyeSpacing[b.spacing] === undefined ||
        !Number.isInteger(b.hair) ||
        b.hair < 0 ||
        b.hair > 5 ||
        b.mouth < 0 ||
        b.mouth >= mouths.length ||
        !Number.isInteger(b.mouth) ||
        !TEAM_SEEDS.some((t) => t.abbrev === b.club) ||
        !schools.includes(b.school)
      )
        throw Error();
      edit(whole(b), true);
    } catch {
      notify('Choose a JSON look saved by this studio.');
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(json());
      notify('Look copied.');
    } catch {
      exportLook();
      notify('Clipboard blocked. Saved the editable look as JSON.');
    }
  }
  function svg() {
    const el = document.querySelector('.preview>svg')!;
    save(new XMLSerializer().serializeToString(el), a.id + '-' + a.role + '.svg', 'image/svg+xml');
  }
  const school = choose('University', schools, schools.indexOf(a.school), (i) => edit({ school: schools[i] }));
  return (
    <>
      <header>
        <h1>Sunday Ink</h1>
        <div className="views">
          {['Editor', 'Review 20'].map((t, i) => (
            <button key={t} className={i === view ? 'on' : ''} onClick={() => setView(i)}>
              {t}
            </button>
          ))}
        </div>
        <span className="note">AFLS &nbsp; / &nbsp; Portrait studio &nbsp; / &nbsp; {VERSION}</span>
      </header>
      {view === 1 ? (
        <Review
          version={VERSION}
          onOpen={(look) => {
            edit(whole(look), true);
            setTab(0);
            setView(0);
          }}
        />
      ) : (
        <>
          <div className="hero">
            <div className="preview">
              {original && showOriginal ? (
                <img className="original" src={original} alt={'Original render of ' + a.id} />
              ) : (
                <Portrait {...art(a, a.role, 768)} />
              )}
              <div className="identity">
                {a.id}
                {isEdited ? ' · edited' : ''}
                <button onClick={copy}>Copy look</button>
                {original && (
                  <button aria-pressed={showOriginal} onClick={() => setShowOriginal(!showOriginal)}>
                    {showOriginal ? 'Show ' + VERSION : 'Show original'}
                  </button>
                )}
              </div>
              <div className="presets">{samples.map((b) => preset(b, 46))}</div>
              <div className="meta">
                {shapes[a.shape]} · {lengths[a.chin]} length · {widths[a.jaw]} chin
              </div>
              <div className="bodylink">
                <a href="#build" onClick={() => setTab(3)}>
                  {heightLabel(a.height)} · {a.weight} lb
                </a>
              </div>
              <div className="jump">
                {!a.woman && <a href="#collars">Compare collars ↓</a>}
                <a href="#roles">Compare roles ↓</a>
                <a href="#expressions">Compare expressions ↓</a>
                <a href="#references">Compare archive portraits ↓</a>
              </div>
              <div className="status" role="status">
                {status}
              </div>
            </div>
            <div>
              <div className="controls">
                {stages.includes(a.role) && a.role !== 'pro'
                  ? school
                  : choose(
                      'Club',
                      clubs,
                      TEAM_SEEDS.findIndex((t) => t.abbrev === a.club),
                      (i) => edit({ club: TEAM_SEEDS[i].abbrev }),
                    )}
                {choose(
                  'Role',
                  rolesMenu.map((r) => names[r]),
                  rolesMenu.indexOf(a.role),
                  (i) => edit({ role: rolesMenu[i] }),
                )}
                {choose(
                  'Profile',
                  ['Man', 'Woman'],
                  Number(a.woman),
                  (i) => edit({ woman: !!i, cut: i ? 'bob' : 'part', brow: 0 }),
                  !staffs.includes(a.role),
                )}
              </div>
              <nav>
                {['Shape', 'Face', 'Hair', 'Details'].map((t, i) => (
                  <button key={t} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>
                    {t}
                  </button>
                ))}
              </nav>
              {tab === 0 ? (
                <div className="panel">
                  {numeric('Head shape', 'shape', shapes)}
                  {numeric('Head width', 'breadth', widths)}
                  {numeric('Cheeks', 'cheek', ['Lean', 'Natural', 'Full'])}
                  {numeric('Chin length', 'chin', lengths)}
                  {numeric('Chin width', 'jaw', widths)}
                  {numeric('Eye spacing', 'spacing', ['Close', 'Medium', 'Wide', 'Closer'], false, [3, 0, 1, 2])}
                  {numeric('Brows', 'brow', brows)}
                  {numeric('Brow height', 'browHeight', ['Low', 'Medium', 'High'])}
                </div>
              ) : tab === 1 ? (
                <div className="panel">
                  {numeric('Skin tone', 'tone', ['Fair', 'Light', 'Medium', 'Bronze', 'Deep', 'Dark', 'Tan'])}
                  {numeric('Eyes', 'iris', ['Brown', 'Amber', 'Blue', 'Hazel', 'Green', 'Dark brown'])}
                  {numeric('Eye shape', 'eye', eyeShapes)}
                  {numeric('Eye tilt', 'tilt', ['Down', 'Level', 'Slight up', 'Up', 'Cat'])}
                  {numeric('Nose width', 'nose', widths)}
                  {numeric('Nose bridge', 'bridge', ['Low', 'Straight', 'High'])}
                  {numeric('Lip width', 'lips', widths)}
                  {numeric('Lip fullness', 'volume', ['Thin', 'Medium', 'Full'])}
                  {choose('Personality', characters, characters.indexOf(a.character), (i) =>
                    edit({ character: characters[i], mouth: 0 }),
                  )}
                  {numeric('Expression', 'mouth', mouths)}
                  {numeric('Glasses', 'specs', frameStyles, !wearsGlasses)}
                  {numeric('Frame colour', 'frame', ['Black', 'Tortoise', 'Gold', 'Silver'], !wearsGlasses || !a.specs)}
                </div>
              ) : tab === 2 ? (
                <div className="panel">
                  {choose(
                    'Hair style',
                    styles.map((c) => hairNames[c]),
                    styles.indexOf(a.cut),
                    (i) => edit({ cut: styles[i] }),
                  )}
                  {numeric('Hair colour', 'hair', ['Ink', 'Espresso', 'Brown', 'Copper', 'Blond', 'Mahogany'])}
                  {numeric('Greying', 'grey', greyings)}
                  {!a.woman && numeric('Facial hair', 'beard', beards)}
                  {!a.woman && a.beard === 4 && numeric('Moustache', 'stache', ['Full', 'Trimmed', 'With stubble'])}
                  {!a.woman && (
                    <a className="compare-link" href="#facial-hair">
                      Compare hair and beards ↓
                    </a>
                  )}
                </div>
              ) : (
                <>
                  <div className="panel">
                    {choose(
                      'Face detail',
                      marks.map((m) => details[m]),
                      Math.max(0, marks.indexOf(a.detail)),
                      (i) => edit({ detail: marks[i] }),
                    )}
                    {kit && numeric('Eye black', 'tape', [...TAPES], a.detail !== 2)}
                    {choose(
                      'Earrings',
                      EARRINGS,
                      earrings,
                      (earring) => edit({ earring }),
                      !showEars,
                      hoopsHidden(a.cut) ? [0, 1, 4, 2, 5] : [0, 1, 4, 2, 5, 3],
                    )}
                    {!wearsGlasses &&
                      choose('Piercing', PIERCINGS, piercingIds.indexOf(piercing), (i) =>
                        edit({ piercing: piercingIds[i] }),
                      )}
                    {numeric('Stud shape', 'stud', [...STUDS], !earStud)}
                    {numeric('Stud size', 'studSize', [...STUD_SIZES], !earStud && piercing !== 1)}
                    {numeric('Metal', 'metal', [...METALS], !earrings && !piercing)}
                  </div>
                  {range('WEIGHT', 'weight', 160, 360, ' lb')}
                  {range('HEIGHT', 'height', 65, 82, ' in', heightLabel(a.height))}
                  <label className="lock">
                    <input type="checkbox" checked={keepBuild} onChange={(e) => setKeepBuild(e.target.checked)} /> Keep
                    height and weight for new faces
                  </label>
                  {a.role === 'pro' && <div className="staff">{school}</div>}
                  {a.role === 'coach' && (
                    <div className="staff">
                      {choose('Headset', ['Off', 'On'], Number(headset), (i) => edit({ headset: !!i }))}
                    </div>
                  )}
                  <div className="file">
                    <button onClick={exportLook}>Save look</button>
                    <button onClick={() => file.current?.click()}>Load look</button>
                    <button onClick={() => edit(whole(samples[0]))}>Reset</button>
                  </div>
                </>
              )}
              <input
                ref={file}
                type="file"
                hidden
                accept=".json"
                onChange={(e) => {
                  if (e.target.files?.[0]) void load(e.target.files[0]);
                  e.target.value = '';
                }}
              />
              {kit ? (
                <div className="gear">
                  {numeric('Jersey #', 'number', options)}
                  {choose(
                    'Uniform',
                    ['Home', 'Away', 'Color rush', 'Blackout', 'Classic'],
                    a.role === 'college' ? 0 : a.uniform ? 2 + SETS.indexOf(a.uniform) : Number(a.away),
                    (i) => edit(i < 2 ? { away: !!i, uniform: undefined } : { away: false, uniform: SETS[i - 2] }),
                    a.role === 'college',
                  )}
                  {numeric('Base layer', 'base', ['None', 'White', 'Black', 'Club'])}
                  {numeric('Captain', 'captain', ['None', '1 star', '2 stars', '3 stars', '4 stars', 'Gold'])}
                  {choose('Collar', Object.values(collarNames), cutsForKit.indexOf(cut), (i) =>
                    edit({ collar: cutsForKit[i] === COLLAR_DEFAULT ? undefined : cutsForKit[i] }),
                  )}
                  {numeric('Sleeves', 'sleeve', ['Bare arms', 'Undershirt', 'Compression'])}
                  {numeric('Arm', 'side', ['Both', 'Right', 'Left'], a.sleeve !== 2)}
                  {numeric('Colour', 'color', ['White', 'Black', 'Club', 'Accent'], a.sleeve === 0)}
                </div>
              ) : a.role === 'combine' ? (
                <div className="staff">
                  {numeric('Combine #', 'number', options)}
                  <span className="note">Compression shirt</span>
                </div>
              ) : (
                <div className="staff">
                  {garment &&
                    choose(
                      'Outfit',
                      tops.map((g) => garments[g]),
                      tops.indexOf(garment),
                      (i) => edit({ garment: tops[i] }),
                    )}
                  {trim && own ? (
                    <>
                      {cloths[garment!] && choose('Cloth', cloths[garment!]!, trim.cloth, (i) => tailor('cloth', i))}
                      {garment === 'suit' &&
                        choose('Tie', tieNames, trim.tie, (i) => tailor('tie', i), false, [1, 2, 3, 4])}
                      {a.woman &&
                        showsSkin(garment) &&
                        choose('Necklace', necklaces, trim.necklace, (i) => tailor('necklace', i))}
                      {jacketed &&
                        choose('Lapel pin', ['None', 'Club pin'], Number(trim.pin), (i) => tailor('pin', !!i))}
                      {jacketed && choose('Pocket square', pockets, trim.pocket, (i) => tailor('pocket', i))}
                    </>
                  ) : (
                    gear !== 'none' && <span className="note">{gearNames[gear]}</span>
                  )}
                </div>
              )}
              {range('AGE', 'age', 18, 84, '', 'Auto · Light at 35 / Deep at 55')}
              <div className="actions">
                <button
                  disabled={!history.current.length}
                  onClick={() => {
                    setShowOriginal(false);
                    set(history.current.pop()!);
                    notify('');
                  }}
                >
                  Undo
                </button>
                <button onClick={() => edit(roll(a, keepBuild))}>New face</button>
                <button
                  className="solid"
                  onClick={svg}
                  disabled={showOriginal && !!original}
                  title={showOriginal ? 'Show the editable portrait to export its SVG' : undefined}
                >
                  Save SVG ↓
                </button>
              </div>
            </div>
          </div>
          {!a.woman && (
            <section id="collars" aria-label="Jersey collars">
              <div className="lineup-heading">
                <h2>Jersey collars &nbsp; / &nbsp; {a.id}</h2>
                {framing(collarZoom, setCollarZoom)}
              </div>
              <p className="note">Choose a portrait to try its collar and kit in the editor. D is the v35 collar.</p>
              {collarGrid('pro')}
              {collarGrid('college')}
            </section>
          )}
          <section id="roles" aria-label="Role comparison">
            <div className="lineup-heading">
              <h2>Same person &nbsp; / &nbsp; {a.id}</h2>
              {framing(roleZoom, setRoleZoom)}
            </div>
            {!a.woman && roleGrid(stages)}
            {roleGrid(a.woman ? staffs : allRoles.slice(1))}
          </section>
          <section id="expressions" aria-label="Expressions">
            <h2>Same face &nbsp; / &nbsp; Expressions</h2>
            <div className="grid grooming" style={cols(5)}>
              {mouths.slice(1).map((name, i) => {
                const mouth = name.toLowerCase() as Mouth;
                const drawn = drawnMouth({ ...a, mouth: i + 1 });
                const rolled = expressionFor(a.id, a.character) === mouth;
                return (
                  <button
                    key={name}
                    aria-pressed={drawnMouth(a) === mouth}
                    className={drawnMouth(a) === mouth ? 'current' : ''}
                    onClick={() => edit({ mouth: i + 1 }, true)}
                  >
                    <span className="headshot">
                      <Portrait {...art({ ...a, mouth: i + 1 }, a.role, 320)} />
                    </span>
                    {name}
                    {drawn !== mouth && ' (drawn calm)'}
                    {rolled && ' · his roll'}
                  </button>
                );
              })}
            </div>
            <h2>Personality &nbsp; / &nbsp; How often each expression rolls</h2>
            <table className="odds">
              <thead>
                <tr>
                  <th>Read</th>
                  {mouths.slice(1).map((m) => (
                    <th key={m}>{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(Object.keys(moodLabels) as Mood[]).map((mood) => {
                  const reads = mood === 'neutral' ? [...moodLabels[mood], 'Unscouted'] : moodLabels[mood];
                  const odds = expressionOdds(reads[0]);
                  return reads.map((read, row) => (
                    <tr key={read} className={row === 0 ? 'group' : undefined}>
                      <td>
                        <button
                          className="linkish"
                          aria-pressed={a.character === read}
                          onClick={() => edit({ character: read, mouth: 0 }, true)}
                        >
                          {read === 'Unscouted' ? 'No read' : read}
                        </button>
                        {coachReads.includes(read) && <small> coach</small>}
                      </td>
                      {row === 0 &&
                        mouths.slice(1).map((m) => (
                          <td key={m} rowSpan={reads.length}>
                            {Math.round(odds[m.toLowerCase() as Mouth] * 100)}%
                          </td>
                        ))}
                    </tr>
                  ));
                })}
              </tbody>
            </table>
            <p className="note">
              Every read in a group shares its odds. A woman&rsquo;s focused mouth is drawn calm. Scouts, medics and GMs
              carry no read.
            </p>
          </section>
          {!a.woman && (
            <section id="facial-hair">
              <h2>Same face &nbsp; / &nbsp; Facial hair</h2>
              <div className="grid grooming" style={cols(beards.length)}>
                {beards.map((name, beard) => (
                  <button
                    key={name}
                    aria-pressed={a.beard === beard}
                    className={a.beard === beard ? 'current' : ''}
                    onClick={() => {
                      setTab(2);
                      edit({ beard }, true);
                    }}
                  >
                    <span className="headshot">
                      <Portrait {...art({ ...a, beard }, a.role, 320)} />
                    </span>
                    {name}
                  </button>
                ))}
              </div>
              <h2>Same face &nbsp; / &nbsp; Straight hair</h2>
              <div className="grid grooming" id="straight-hair" style={cols(straightCuts.length)}>
                {straightCuts.map((cut) => (
                  <button
                    key={cut}
                    aria-pressed={a.cut === cut}
                    className={a.cut === cut ? 'current' : ''}
                    onClick={() => {
                      setTab(2);
                      edit({ cut }, true);
                    }}
                  >
                    <Portrait {...art({ ...a, cut }, a.role, 245)} />
                    {hairNames[cut]}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section id="build">
            {(kit || a.role === 'gm') && (
              <>
                <h2>Same face &nbsp; / &nbsp; Builds</h2>
                <div className="grid compare" id="compare-build" style={cols(builds.length)}>
                  {builds.map(({ height, weight }) => (
                    <button
                      key={height}
                      className={a.height === height && a.weight === weight ? 'current' : ''}
                      onClick={() => edit({ height, weight }, true)}
                    >
                      <Portrait {...art({ ...a, height, weight }, a.role, 222)} />
                      {heightLabel(height)} · {weight} lb
                    </button>
                  ))}
                </div>
              </>
            )}
            <h2>Weight &nbsp; / &nbsp; {heightLabel(a.height)}</h2>
            {compare('weight', [175, 225, 285, 350])}
            <h2>Height &nbsp; / &nbsp; {a.weight} lb</h2>
            {compare('height', [66, 71, 76, 81])}
          </section>
          <section id="aging">
            <h2>Age &nbsp; / &nbsp; {names[a.role]}</h2>
            {compare('age', [25, 35, 55, 70])}
          </section>
          <section>
            <h2>Generated faces &nbsp; / &nbsp; {names[a.role]}</h2>
            <div className="grid" id="generated">
              {batch.map((id) => preset(roll(kitted(a, id), keepBuild, id), 170, true))}
            </div>
            <button className="batch" onClick={() => nextBatch(makeBatch())}>
              Generate 10 more
            </button>
          </section>
          <h2 id="review">Revisited &nbsp; / &nbsp; v27 feedback</h2>
          <div className="grid" id="revisit-cases" style={cols(5)}>
            {revisitCases.map((b) => preset(b, 170))}
          </div>
          <h2>Favorites &nbsp; / &nbsp; v27</h2>
          <div className="grid" id="strong-cases" style={cols(4)}>
            {strongCases.map((b) => preset(b, 185, true))}
          </div>
          <h2>Eyes &nbsp; / &nbsp; New England</h2>
          <div className="grid" id="eye-cases" style={cols(eyeCases.length)}>
            {eyeCases.map((b) => preset(b, 185, true))}
          </div>
          <h2>Chin and collar</h2>
          <div className="grid" id="collar-cases" style={cols(collarCases.length + 1)}>
            {[collarExample, ...collarCases].map((b) => preset(b, 220, true))}
          </div>
          <h2>Player proportions</h2>
          <div className="grid" id="contour-cases" style={cols(contourCases.length)}>
            {contourCases.map((b) => preset(b, 200, true))}
          </div>
          <h2>Player builds</h2>
          <div className="grid" id="fit-cases" style={cols(fitCases.length)}>
            {fitCases.map((b) => preset(b, 170, true))}
          </div>
          <h2>Facial hair and staff</h2>
          <div className="grid" id="cases">
            {reviewCases.map((b) => preset(b, 170, true))}
          </div>
          <h2>Archive portraits &nbsp; / &nbsp; Original left · {VERSION} right</h2>
          <div className="grid" id="references">
            {references.filter((b) => originals[b.id]).map((b) => preset(b, 236, false, true))}
          </div>
          <h2>Additional looks</h2>
          <div className="grid">{references.filter((b) => !originals[b.id]).map((b) => preset(b, 170))}</div>
          <footer className="note">
            Sunday Ink reconstruction {VERSION} · Save editable looks in Details. Save SVG exports the portrait artwork.
          </footer>
        </>
      )}
    </>
  );
}
createRoot(document.getElementById('studio')!).render(<Studio />);
