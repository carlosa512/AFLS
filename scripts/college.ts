/**
 * The draft class's college season, judged against history (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`,
 * "Checks"; research `docs/research/college-honors.md`; all knobs in `COLLEGE`, `src/engine/collegeTuning.ts`).
 *
 * Builds many classes with `startDraftClass` on fresh seeds (one built league, cloned; no NFL games), reads a draft round
 * from the draft-day consensus rank (1-32 round 1, then 32 a round) and judges:
 *
 * 1. The rules and nonsense: one winner an award, every All-America spot once and nobody twice, no honoree off his
 *    position, no kicker or punter Player of the Year, lines shaped for their position and never negative, no school with
 *    too many games, one champion from the bracket, no prospect touched by a pro step. Any one fails.
 * 2. Draft day as today's generator: class strength by rank band, ages, the consensus error's size by position group (the
 *    same draws replayed with no college season), the film on draft day. Fails outside 5%.
 * 3. History, in two bands (`band.ts`): each honor's share outside the class, Player of the Year in round 1, first-team
 *    All-Americans in rounds 1-2, specialists drafted in round 4 or later, board churn. Usual band: the research value
 *    +-25% (a share's sampling noise widens it when the count is small: two standard errors, three for the normal band);
 *    normal band +-50%.
 * 4. Hype leans the right way (honorees' consensus rank beats their true rank); fails if not.
 * 5. Standout games in the semifinals and the title game (SNN needs one), season totals by position (no researched
 *    source: a warning only), and the unjudged context lines.
 *
 *   npm run college            # 200 classes
 *   npm run college -- 50
 *   npm run college -- 20 --full   # also plays two leagues through a real draft and reports honorees' real rounds
 */
import { asRatings } from '../src/engine/college';
import { ALL_AMERICA_SPOTS, finishThrough } from '../src/engine/collegeBoard';
import { honorsOf } from '../src/engine/collegeHonors';
import { LINE_STATS } from '../src/engine/collegeLines';
import { COLLEGE, COLLEGE_WEEKS } from '../src/engine/collegeTuning';
import { boardScore, CONSENSUS_SD } from '../src/engine/consensus';
import { collegeFilm } from '../src/engine/collegeFilm';
import { createLeague } from '../src/engine/generate';
import { simToEndOfSeason } from '../src/engine/league';
import { generateDraftClass, startDraftClass } from '../src/engine/offseason/draft';
import { simOffseason } from '../src/engine/offseason';
import { overall } from '../src/engine/positions';
import { ORIGINS } from '../src/engine/data/origins';
import { filmScale } from '../src/engine/origin';
import { Rng } from '../src/engine/rng';
import { bandMark } from './band';
import type { CollegeAward, CollegeStat, CollegeHonor, League, Player, Position } from '../src/engine/types';

const args = process.argv.slice(2);
const CLASSES = Number(args.find((a) => /^\d+$/.test(a)) ?? 200);
const FULL = args.includes('--full');

let misses = 0;
const bad = (mark: string) => /[▲▼✗]/.test(mark);
const say = (label: string, shown: string, range: string, mark = '') => {
  if (bad(mark)) misses++;
  console.log(`${label.padEnd(58)} ${shown.padStart(9)}   ${range}${mark}`);
};
/** A line that must hold exactly (a count of breaks is 0). */
const rule = (label: string, count: number) => say(label, String(count), '0', count === 0 ? '' : '  ✗ BREAKS THE RULE');
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};
/** A share judged against its research value in two bands, widened by its sampling noise (`n` events). */
function share(label: string, hits: number, n: number, target: number, opts: { cap?: number } = {}) {
  const v = n ? hits / n : NaN;
  const se = Math.sqrt((target * (1 - target)) / Math.max(1, n));
  const clip = (x: number, lo: number, hi: number): [number, number] => [
    Math.max(lo, x - hi),
    Math.min(opts.cap ?? 1, x + hi),
  ];
  const usual = clip(target, 0, Math.max(0.25 * target, 2 * se));
  const normal = clip(target, 0, Math.max(0.5 * target, 3 * se));
  const r = (x: number) => x.toFixed(2);
  say(
    label,
    `${v.toFixed(3)}`,
    `${r(usual[0])}–${r(usual[1])} (n ${n})`,
    bandMark(Number(r(v)), [Number(r(usual[0])), Number(r(usual[1]))], [Number(r(normal[0])), Number(r(normal[1]))]),
  );
}
/** Within 5% of today's generator. */
function same(label: string, value: number, base: number) {
  const lo = base * 0.95;
  const hi = base * 1.05;
  const ok = value >= lo && value <= hi;
  say(label, value.toFixed(3), `${base.toFixed(3)} ±5%`, ok ? '' : value < lo ? '  ▼ LOW' : '  ▲ HIGH');
}

const AWARDS: Record<CollegeAward, readonly Position[]> = {
  player: ['QB', 'RB', 'WR', 'TE', 'OL', 'DT', 'EDGE', 'LB', 'CB', 'S'],
  qb: ['QB'],
  rb: ['RB'],
  receiver: ['WR', 'TE'],
  lineman: ['OL'],
  defense: ['DT', 'EDGE', 'LB', 'CB', 'S'],
  kicker: ['K'],
};
const AWARD_KEYS = Object.keys(AWARDS) as CollegeAward[];
const HONOR_KEYS = [...AWARD_KEYS, 'aa1', 'aa2'] as const;
const GROUP = (p: Position) => (p === 'K' || p === 'P' ? 'ST' : p);

// ---- the classes ----

const base = createLeague({ seed: 'college-base' });
const roundOf = (rank: number) => Math.min(8, Math.ceil(rank / 32));

const nonsense = {
  awardCount: 0, // awards without a winner or null, a winner twice
  aaSpots: 0, // an All-America spot count off, or a man twice on a team or on both
  offPosition: 0,
  kpPlayer: 0,
  lineShape: 0,
  gamesCount: 0,
  champion: 0,
  proStep: 0,
  lineLength: 0,
};
const outside: Record<string, { out: number; all: number }> = Object.fromEntries(
  HONOR_KEYS.map((k) => [k, { out: 0, all: 0 }]),
);
const drafted = { poy: [0, 0], aa1: [0, 0], spec: [0, 0] }; // [hits, drafted]
const churn = [0, 0];
const truthBands: [number, number][] = [
  [0, 32],
  [32, 96],
  [96, 224],
];
const strengthNow: number[][] = truthBands.map(() => []);
const strengthBase: number[][] = truthBands.map(() => []);
const agesNow: number[] = [];
const agesBase: number[] = [];
const errNow: Record<string, number[]> = {};
const errBase: Record<string, number[]> = {};
/** Each player's expected error variance under today's generator: the draw's, over his film, and the half-point rounding. */
const expGrade: Record<string, number[]> = {};
const expCeil: Record<string, number[]> = {};
const ROUNDING = 0.5 ** 2 / 12;
const ceilNow: Record<string, number[]> = {};
const ceilBase: Record<string, number[]> = {};
let filmDay = 0;
const lean: number[] = [];
const top32Bracket = [0, 0];
const standout = [0, 0]; // games with a prospect over the bar, games
const standoutByRound = { semi: [0, 0], final: [0, 0] };
const tiers = { bracketPower: 0, bracketAll: 0 };
const champFinish = { power: 0, all: 0 };
const totals = new Map<string, number[]>(); // `${pos}:${stat}` → season totals of the first-round prospects
let hypeSd: number[] = [];
const wins: number[] = [];

for (let c = 0; c < CLASSES; c++) {
  const l = structuredClone(base);
  l.seed = `college-class-${c}`;
  const b = structuredClone(l);
  startDraftClass(l);
  generateDraftClass(b, new Rng(`${b.seed}:class:${b.season}`));
  const season = l.college!;
  const ids = l.draftClass;
  const players = ids.map((id) => l.players[id]);
  const cp = (p: Player) => season.prospects[p.id];
  const truthOvr = (p: Player) => overall(asRatings(cp(p).target), p.position);
  const truthRank = new Map(
    [...players]
      .sort(
        (x, y) =>
          boardScore(y.position, { grade: truthOvr(y), ceiling: y.potential }) -
            boardScore(x.position, { grade: truthOvr(x), ceiling: x.potential }) || x.id - y.id,
      )
      .map((p, i) => [p.id, i + 1]),
  );
  const draftRank = new Map(
    [...players]
      .sort((x, y) => boardScore(y.position, cp(y).draft!) - boardScore(x.position, cp(x).draft!) || x.id - y.id)
      .map((p, i) => [p.id, i + 1]),
  );
  const rankOf = (id: number) => draftRank.get(id)!;
  const roundFor = (id: number) => roundOf(rankOf(id));

  // Draft day as today's generator: the same draws, replayed with no college season.
  const baseRows = b.draftClass.map((id) => b.players[id]);
  const nowOvr = players.map(truthOvr).sort((x, y) => y - x);
  const baseOvr = baseRows.map((p) => overall(p.ratings, p.position)).sort((x, y) => y - x);
  truthBands.forEach(([lo, hi], i) => {
    strengthNow[i].push(mean(nowOvr.slice(lo, hi)));
    strengthBase[i].push(mean(baseOvr.slice(lo, hi)));
  });
  agesNow.push(...players.map((p) => p.age));
  agesBase.push(...baseRows.map((p) => p.age));
  for (const p of players) {
    const g = GROUP(p.position);
    (expGrade[g] ??= []).push(CONSENSUS_SD.grade ** 2 / filmScale(p) + ROUNDING);
    (expCeil[g] ??= []).push(CONSENSUS_SD.ceiling ** 2 / filmScale(p) + ROUNDING);
    (errNow[g] ??= []).push(cp(p).draft!.grade - truthOvr(p));
    (ceilNow[g] ??= []).push(cp(p).draft!.ceiling - p.potential);
  }
  for (const p of baseRows) {
    const g = GROUP(p.position);
    (errBase[g] ??= []).push(p.scouting!.grade - overall(p.ratings, p.position));
    (ceilBase[g] ??= []).push(p.scouting!.ceiling - p.potential);
  }
  season.revealed = COLLEGE_WEEKS.final;
  filmDay += collegeFilm(l);

  // The rules and the nonsense.
  const honors = season.honors!;
  for (const a of AWARD_KEYS) {
    const id = honors.awards[a];
    outside[a].all++;
    if (id === null) outside[a].out++;
    else {
      const p = l.players[id];
      if (!p || !ids.includes(id)) nonsense.awardCount++;
      else if (!AWARDS[a].includes(p.position)) nonsense.offPosition++;
      if (a === 'player' && p && (p.position === 'K' || p.position === 'P')) nonsense.kpPlayer++;
    }
  }
  const seen = new Set(Object.values(honors.awards).filter((x): x is number => x !== null));
  if (seen.size !== Object.values(honors.awards).filter((x) => x !== null).length) nonsense.awardCount++;
  const spots = ALL_AMERICA_SPOTS.reduce((n, s) => n + s.count, 0);
  for (const team of [1, 2] as const) {
    const slots = honors.allAmerica.filter((a) => a.team === team);
    if (slots.length !== spots) nonsense.aaSpots++;
    const men = slots.map((a) => a.playerId).filter((x): x is number => x !== null);
    if (new Set(men).size !== men.length) nonsense.aaSpots++;
    for (const s of slots) {
      const key = team === 1 ? 'aa1' : 'aa2';
      outside[key].all++;
      if (s.playerId === null) outside[key].out++;
      else {
        const def = ALL_AMERICA_SPOTS.find((x) => x.spot === s.spot)!;
        if (!def.positions.includes(l.players[s.playerId].position)) nonsense.offPosition++;
      }
    }
  }
  const one = new Set(honors.allAmerica.filter((a) => a.team === 1).map((a) => a.playerId));
  if (honors.allAmerica.some((a) => a.team === 2 && a.playerId !== null && one.has(a.playerId))) nonsense.aaSpots++;

  for (const p of players) {
    if (p.teamId !== null || p.retired || p.contract) nonsense.proStep++;
    const sc = season.schools[cp(p).school];
    if (cp(p).lines.length !== sc.games.length) nonsense.lineLength++;
    for (const line of cp(p).lines) {
      if (!line) continue;
      const allowed = LINE_STATS[p.position] as readonly CollegeStat[];
      for (const [k, v] of Object.entries(line) as [CollegeStat, number][]) {
        if (!allowed.includes(k) || !Number.isFinite(v) || v < 0 || (k !== 'puntAvg' && !Number.isInteger(v)))
          nonsense.lineShape++;
      }
      if (line.cmp !== undefined && line.att !== undefined && line.cmp > line.att) nonsense.lineShape++;
      if (line.fgm !== undefined && line.fga !== undefined && line.fgm > line.fga) nonsense.lineShape++;
    }
  }
  for (const s of season.schools) {
    const weeks = s.games.map((g) => g.week);
    const reg = s.games.filter((g) => !g.round).length;
    if (s.games.length > 17 || reg > 12 || new Set(weeks).size !== weeks.length) nonsense.gamesCount++;
  }
  const champs = season.schools.filter((s) => s.finish === 'champion');
  const seeds = season.schools.map((s) => s.seed).filter((x): x is number => x !== undefined);
  const champ = season.schools[season.champion];
  const finalGame = champ.games.find((g) => g.round === 'final');
  if (
    champs.length !== 1 ||
    champs[0] !== champ ||
    champ.seed === undefined ||
    !finalGame ||
    finalGame.us <= finalGame.them ||
    new Set(seeds).size !== 12 ||
    seeds.length !== 12 ||
    finishThrough(champ, COLLEGE_WEEKS.final) !== 'champion'
  )
    nonsense.champion++;
  tiers.bracketAll += seeds.length;
  tiers.bracketPower += season.schools.filter((s) => s.seed !== undefined && ORIGINS[s.origin].tier === 'power').length;
  champFinish.all++;
  champFinish.power += ORIGINS[champ.origin].tier === 'power' ? 1 : 0;
  for (const s of season.schools) {
    const reg = s.games.filter((g) => !g.round && g.week <= COLLEGE_WEEKS.lastRegular);
    if (s.seed !== undefined) wins.push(reg.filter((g) => g.us > g.them).length);
  }

  // History lines.
  const byId = (id: number | null) => (id === null ? null : l.players[id]);
  const poy = byId(honors.awards.player);
  if (poy && rankOf(poy.id) <= 224) {
    drafted.poy[1]++;
    if (roundFor(poy.id) === 1) drafted.poy[0]++;
  }
  for (const a of honors.allAmerica.filter((x) => x.team === 1 && x.playerId !== null)) {
    if (rankOf(a.playerId!) > 224) continue;
    drafted.aa1[1]++;
    if (roundFor(a.playerId!) <= 2) drafted.aa1[0]++;
  }
  for (const p of players) {
    if ((p.position === 'K' || p.position === 'P') && rankOf(p.id) <= 224) {
      drafted.spec[1]++;
      if (roundFor(p.id) >= 4) drafted.spec[0]++;
    }
  }
  for (const p of players) {
    if (cp(p).kickoffRank! <= 32) {
      churn[1]++;
      if (rankOf(p.id) <= 32) churn[0]++;
    }
    if (rankOf(p.id) <= 32) {
      top32Bracket[1]++;
      if (season.schools[cp(p).school].seed !== undefined) top32Bracket[0]++;
    }
  }

  // Hype's lean: honorees go earlier than their truth.
  const honored = new Set<number>();
  for (const p of players) if (honorsOf(season, p.id).length) honored.add(p.id);
  for (const id of honored) lean.push(truthRank.get(id)! - rankOf(id));
  hypeSd.push(sd(players.map((p) => cp(p).hype ?? 0)));

  // Standout games: the semifinals and the title game, did any prospect clear the bar.
  const checked = new Set<string>();
  season.schools.forEach((s, si) =>
    s.games.forEach((g) => {
      if (g.round !== 'semi' && g.round !== 'final') return;
      const key = `${g.round}:${Math.min(s.origin, g.opp)}:${Math.max(s.origin, g.opp)}`;
      if (checked.has(key)) return;
      checked.add(key);
      const oi = season.schools.findIndex((o) => o.origin === g.opp);
      const clears = players.some((p) => {
        const c = cp(p);
        if (c.school !== si && c.school !== oi) return false;
        const sc = season.schools[c.school];
        const gi = sc.games.findIndex((x) => x.week === g.week);
        const line = c.lines[gi];
        const bar = COLLEGE.standout[p.position];
        return (
          !!line &&
          !!bar &&
          (Object.entries(bar) as [CollegeStat, number][]).some(([stat, min]) => (line[stat] ?? 0) >= min)
        );
      });
      standout[1]++;
      standoutByRound[g.round][1]++;
      if (clears) {
        standout[0]++;
        standoutByRound[g.round][0]++;
      }
    }),
  );

  // Season totals: first-round prospects (draft-day rank 1-32); kickers and punters who kicked, drafted or not.
  for (const p of players) {
    const bar = COLLEGE.lines[p.position];
    if (!bar) continue;
    const kicker = p.position === 'K' || p.position === 'P';
    if (
      kicker
        ? !(season.prospects[p.id].lines.reduce((n, x) => n + (x?.fga ?? x?.punts ?? 0), 0) >= 10)
        : rankOf(p.id) > 32
    )
      continue;
    const total = lineTotal(season, p.id);
    for (const stat of Object.keys(bar) as CollegeStat[]) {
      const key = `${p.position}:${stat}`;
      (totals.get(key) ?? totals.set(key, []).get(key)!).push(total[stat] ?? 0);
    }
  }
}

function lineTotal(season: League['college'] & object, id: number) {
  const cpr = season.prospects[id];
  const t: Partial<Record<CollegeStat, number>> = {};
  let puntYards = 0;
  for (const line of cpr.lines) {
    if (!line) continue;
    for (const [k, v] of Object.entries(line) as [CollegeStat, number][]) {
      if (k === 'fgLong') t.fgLong = Math.max(t.fgLong ?? 0, v);
      else if (k === 'puntAvg') puntYards += v * (line.punts ?? 0);
      else t[k] = (t[k] ?? 0) + v;
    }
  }
  if (t.punts) t.puntAvg = puntYards / t.punts;
  return t;
}

// ---- the report ----

console.log(`College check: ${CLASSES} classes, ${base.draftClass.length} prospects each\n`);

console.log('Rules and nonsense (any one fails)');
rule('award without one winner in the class, or a winner twice', nonsense.awardCount);
rule('All-America spots not filled once (count, a man twice)', nonsense.aaSpots);
rule('honoree at a spot not his position', nonsense.offPosition);
rule('kicker or punter as Player of the Year', nonsense.kpPlayer);
rule('line not shaped for his position, or negative', nonsense.lineShape);
rule('lines not one a game of his school', nonsense.lineLength);
rule('school with too many games (over 17, 12 regular, a week twice)', nonsense.gamesCount);
rule('champion outside the bracket, or not one', nonsense.champion);
rule('prospect touched by a pro step before the draft', nonsense.proStep);

console.log("\nDraft day as today's generator (fails outside 5%)");
['top 1-32', '33-96', '97-224'].forEach((name, i) =>
  same(`class strength, ranks ${name}`, mean(strengthNow[i]), mean(strengthBase[i])),
);
same('mean age', mean(agesNow), mean(agesBase));
// By position group against what today's generator draws for exactly these players (no sampling noise in the baseline);
// a group with few players is printed but not judged (its own sampling noise is wider than the band).
for (const g of Object.keys(errBase).sort()) {
  const judged = errNow[g].length >= 1500;
  const line = (what: string, now: number[], exp: number[]) => {
    const e = Math.sqrt(mean(exp));
    if (judged) same(`consensus ${what} error sd, ${g}`, sd(now), e);
    else say(`consensus ${what} error sd, ${g}`, sd(now).toFixed(3), `${e.toFixed(3)} (n ${now.length}, not judged)`);
  };
  line('grade', errNow[g], expGrade[g]);
  line('ceiling', ceilNow[g], expCeil[g]);
}
const all = (m: Record<string, number[]>) => Object.values(m).flat();
same('consensus grade error sd, class', sd(all(errNow)), sd(all(errBase)));
say('consensus error, plain-draw size for reference', CONSENSUS_SD.grade.toFixed(2), `grade sd ${CONSENSUS_SD.grade}`);
same('film on draft day', filmDay / CLASSES, 1);

console.log('\nHonors against history (warns outside the usual band, fails outside the normal one)');
for (const k of HONOR_KEYS)
  share(`share outside the class: ${k}`, outside[k].out, outside[k].all, COLLEGE.targets.outside[k]);
share('Player of the Year in round 1 (of those drafted)', drafted.poy[0], drafted.poy[1], COLLEGE.targets.poyRound1, {
  cap: 1,
});
share(
  'first-team All-Americans in rounds 1-2 (of those drafted)',
  drafted.aa1[0],
  drafted.aa1[1],
  COLLEGE.targets.aa1Rounds12,
);
share(
  'kickers and punters drafted in round 4 or later (of those drafted)',
  drafted.spec[0],
  drafted.spec[1],
  COLLEGE.targets.specialistsLate,
  { cap: 1 },
);
share('board churn: kickoff top 32 still in draft-day top 32', churn[0], churn[1], COLLEGE.targets.churnTop32);

console.log("\nHype's lean (fails if honorees do not go earlier than their truth)");
const leanMean = mean(lean);
say(
  'honorees: true rank less draft-day rank, mean (ranks earlier)',
  leanMean.toFixed(2),
  '> 0',
  leanMean > 0 ? '' : '  ▼ LOW',
);
say('honorees counted', String(lean.length), '');

console.log('\nStandout games (SNN needs a prospect over the bar in a semifinal or the title game)');
const so = standout[0] / standout[1];
say(
  'semifinals and title games with a standout prospect',
  so.toFixed(3),
  '0.70–1.00 (AFLS estimate: most)',
  bandMark(Number(so.toFixed(2)), [0.7, 1], [0.5, 1]),
);
say('  semifinals', (standoutByRound.semi[0] / standoutByRound.semi[1]).toFixed(3), `n ${standoutByRound.semi[1]}`);
say('  title games', (standoutByRound.final[0] / standoutByRound.final[1]).toFixed(3), `n ${standoutByRound.final[1]}`);

console.log(
  '\nSeason totals by position (no researched source: a warning only; mean of first-round prospects against COLLEGE.lines)',
);
let warned = 0;
for (const pos of Object.keys(COLLEGE.lines)) {
  const bar = COLLEGE.lines[pos as Position]!;
  const parts: string[] = [];
  for (const stat of Object.keys(bar) as CollegeStat[]) {
    const xs = totals.get(`${pos}:${stat}`) ?? [];
    if (xs.length < 20) continue;
    const ratio = mean(xs) / bar[stat]!;
    const flag = ratio < 0.7 || ratio > 1.3 ? '⚠' : '';
    if (flag) warned++;
    parts.push(`${stat} ${mean(xs).toFixed(stat === 'puntAvg' ? 1 : 0)}/${bar[stat]}${flag}`);
  }
  console.log(
    `  ${pos.padEnd(5)} ${parts.join('  ')}   (n ${totals.get(`${pos}:${Object.keys(bar)[0]}`)?.length ?? 0})`,
  );
}
console.log(
  `  ${warned} total(s) off their typical season by more than 30% (⚠, a warning: nothing here is researched)`,
);

console.log('\nContext (not judged)');
say(
  'top-32 draft-day prospects at a bracket school',
  (top32Bracket[0] / top32Bracket[1]).toFixed(3),
  'no researched figure',
);
say('bracket schools from a power-tier origin', (tiers.bracketPower / tiers.bracketAll).toFixed(3), '');
say('champions from a power-tier origin', (champFinish.power / champFinish.all).toFixed(3), '');
say('bracket school regular-season wins, mean', mean(wins).toFixed(2), 'of 12 games');
say('hype sd across the class, mean', mean(hypeSd).toFixed(2), 'grade points');

if (FULL) {
  console.log('\nHonorees in two real drafts (not judged): honor, his draft-day rank, the round he went');
  for (const seed of ['college-full-0', 'college-full-1']) {
    const l = createLeague({ seed });
    simToEndOfSeason(l);
    simOffseason(l);
    const picks = new Map(l.draftPicks.filter((p) => p.playerId !== undefined).map((p) => [p.playerId!, p]));
    const rows: { honor: CollegeHonor; rank: number; round: number | string; pos: Position }[] = [];
    for (const p of Object.values(l.players)) {
      if (!p.college || !p.college.honors.length) continue;
      const pk = picks.get(p.id);
      for (const h of p.college.honors)
        if ('award' in h)
          rows.push({ honor: h, rank: p.college.rankDraft, round: pk ? pk.round : 'undrafted', pos: p.position });
    }
    console.log(`${seed}:`);
    for (const r of rows.sort((a, b) => a.rank - b.rank))
      console.log(
        `  ${(r.honor as { award: string }).award.padEnd(9)} ${r.pos.padEnd(5)} rank ${String(r.rank).padStart(3)}  round ${r.round}`,
      );
  }
}

console.log(`\n${misses} number(s) outside target range`);
if (misses > 0) process.exit(1);
