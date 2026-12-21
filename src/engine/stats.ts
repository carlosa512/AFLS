import type { League, Player, Position, StatKey, StatLine } from './types';
import { qualifies, RATES, type RateKey } from './qualify';
import { MAX_STATS } from './types';
import { REAL_CATEGORIES, realMarks, type RealCategory, type RealMark } from './data/history';

/** One season's regular-season totals, or a whole career's. */
export type StatScope = number | 'career';

/** Adds one stat line into another: counts sum, longest plays keep the max. */
export function addStats(target: StatLine, source: StatLine) {
  for (const [key, value] of Object.entries(source) as [keyof StatLine, number][]) {
    target[key] = MAX_STATS.has(key) ? Math.max(target[key] ?? 0, value) : (target[key] ?? 0) + value;
  }
}

/** A player's regular-season totals across every season he played. */
export function careerLine(p: Player): StatLine {
  const total: StatLine = {};
  for (const line of Object.values(p.stats)) addStats(total, line);
  return total;
}

/** The totals a career is told by at each position (a retirement card, SNN's retirement story). Linemen have none. */
export const CAREER_TOTALS: Record<Position, StatKey[]> = {
  QB: ['passYds', 'passTd'],
  RB: ['rushYds', 'rushTd'],
  WR: ['rec', 'recYds', 'recTd'],
  TE: ['rec', 'recYds', 'recTd'],
  OL: [],
  DT: ['sacks'],
  EDGE: ['sacks'],
  LB: ['tackles', 'sacks'],
  CB: ['defInt'],
  S: ['defInt'],
  K: ['fgMade'],
  P: ['punts'],
};

/** The one stat a position's careers are ranked by (a best season, the Hall's place among careers). Linemen have none. */
export const MAIN_STAT: Record<Position, StatKey | null> = {
  QB: 'passYds',
  RB: 'rushYds',
  WR: 'recYds',
  TE: 'recYds',
  OL: null,
  DT: 'sacks',
  EDGE: 'sacks',
  LB: 'tackles',
  CB: 'defInt',
  S: 'defInt',
  K: 'fgMade',
  P: 'punts',
};

/** A total in words after its number: "61 sacks", "7,880 rushing yards". */
export const STAT_WORDS: Partial<Record<StatKey, [one: string, many: string]>> = {
  passYds: ['passing yard', 'passing yards'],
  passTd: ['touchdown pass', 'touchdown passes'],
  rushYds: ['rushing yard', 'rushing yards'],
  rushTd: ['rushing touchdown', 'rushing touchdowns'],
  rec: ['catch', 'catches'],
  recYds: ['receiving yard', 'receiving yards'],
  recTd: ['receiving touchdown', 'receiving touchdowns'],
  sacks: ['sack', 'sacks'],
  tackles: ['tackle', 'tackles'],
  defInt: ['interception', 'interceptions'],
  fgMade: ['field goal', 'field goals'],
  punts: ['punt', 'punts'],
};

/** "7,880 rushing yards", "61.5 sacks". */
export const statWords = (key: StatKey, n: number) =>
  `${n.toLocaleString('en-US', { maximumFractionDigits: 1 })} ${STAT_WORDS[key]?.[n === 1 ? 0 : 1] ?? key}`;

/** His best regular season at one stat, or null when he never recorded it. */
export function bestSeason(p: Player, key: StatKey): { season: number; value: number } | null {
  let best: { season: number; value: number } | null = null;
  for (const [s, line] of Object.entries(p.stats)) {
    const v = line[key] ?? 0;
    if (v > 0 && (!best || v > best.value)) best = { season: Number(s), value: v };
  }
  return best;
}

export function statLine(p: Player, scope: StatScope): StatLine | undefined {
  if (scope !== 'career') return p.stats[scope];
  return Object.keys(p.stats).length ? careerLine(p) : undefined;
}

/** Seasons with any recorded stats, newest first. Players are never deleted, so this reaches back to the first season. */
export function statSeasons(league: League): number[] {
  const seasons = new Set<number>();
  for (const p of Object.values(league.players)) for (const s of Object.keys(p.stats)) seasons.add(Number(s));
  return [...seasons].sort((a, b) => b - a);
}

/** NFL passer rating (0–158.3). */
export function passerRating(s: StatLine): number {
  const att = s.passAtt ?? 0;
  if (!att) return 0;
  const c = (v: number) => Math.max(0, Math.min(2.375, v));
  const a = c(((s.passCmp ?? 0) / att - 0.3) * 5);
  const b = c(((s.passYds ?? 0) / att - 3) * 0.25);
  const t = c(((s.passTd ?? 0) / att) * 20);
  const i = c(2.375 - ((s.passInt ?? 0) / att) * 25);
  return ((a + b + t + i) / 6) * 100;
}

export interface LeaderRow {
  player: Player;
  value: number;
  line: StatLine;
}

export interface LeaderCategory {
  key: string;
  label: string;
  stat: (s: StatLine) => number;
  format?: (v: number) => string;
  /** A rate: only men who've done enough for it in the scope are ranked (`qualify.ts`). */
  rate?: RateKey;
}

const ratio =
  (a: keyof StatLine, b: keyof StatLine, scale = 1) =>
  (s: StatLine) =>
    (s[b] ?? 0) ? ((s[a] ?? 0) / s[b]!) * scale : 0;
const oneDecimal = (v: number) => v.toFixed(1);
const percent = (v: number) => `${v.toFixed(1)}%`;

export const LEADER_CATEGORIES: LeaderCategory[] = [
  { key: 'passYds', label: 'Passing yards', stat: (s) => s.passYds ?? 0 },
  { key: 'passTd', label: 'Passing TD', stat: (s) => s.passTd ?? 0 },
  {
    key: 'rating',
    label: 'Passer rating',
    stat: passerRating,
    format: (v) => v.toFixed(1),
    rate: 'passing',
  },
  { key: 'cmpPct', label: 'Completion %', stat: ratio('passCmp', 'passAtt', 100), format: percent, rate: 'passing' },
  { key: 'ypa', label: 'Yards per attempt', stat: ratio('passYds', 'passAtt'), format: oneDecimal, rate: 'passing' },
  { key: 'rushYds', label: 'Rushing yards', stat: (s) => s.rushYds ?? 0 },
  { key: 'rushTd', label: 'Rushing TD', stat: (s) => s.rushTd ?? 0 },
  { key: 'ypc', label: 'Yards per carry', stat: ratio('rushYds', 'rushAtt'), format: oneDecimal, rate: 'rushing' },
  { key: 'recYds', label: 'Receiving yards', stat: (s) => s.recYds ?? 0 },
  { key: 'rec', label: 'Receptions', stat: (s) => s.rec ?? 0 },
  { key: 'recTd', label: 'Receiving TD', stat: (s) => s.recTd ?? 0 },
  { key: 'ypr', label: 'Yards per catch', stat: ratio('recYds', 'rec'), format: oneDecimal, rate: 'receiving' },
  { key: 'sacks', label: 'Sacks', stat: (s) => s.sacks ?? 0 },
  { key: 'pressures', label: 'Pressures', stat: (s) => s.pressures ?? 0 },
  { key: 'tackles', label: 'Tackles', stat: (s) => s.tackles ?? 0 },
  { key: 'defInt', label: 'Interceptions', stat: (s) => s.defInt ?? 0 },
  { key: 'fgMade', label: 'Field goals', stat: (s) => s.fgMade ?? 0 },
  { key: 'fgPct', label: 'Field goal %', stat: ratio('fgMade', 'fgAtt', 100), format: percent, rate: 'kicking' },
  { key: 'puntAvg', label: 'Punt average', stat: ratio('puntYds', 'punts'), format: oneDecimal, rate: 'punting' },
];

export function leaders(
  league: League,
  category: LeaderCategory,
  limit = 10,
  scope: StatScope = league.season,
): LeaderRow[] {
  const rows: LeaderRow[] = [];
  for (const player of Object.values(league.players)) {
    const line = statLine(player, scope);
    if (!line) continue;
    if (category.rate && !qualifies(league, player, line, scope, RATES[category.rate])) continue;
    const value = category.stat(line);
    if (value > 0) rows.push({ player, value, line });
  }
  return rows.sort((a, b) => b.value - a.value || a.player.id - b.player.id).slice(0, limit);
}

export interface RecordRow extends LeaderRow {
  season: number;
}

/** The best single seasons ever recorded in a category. */
export function seasonRecords(league: League, category: LeaderCategory, limit = 10): RecordRow[] {
  const rows: RecordRow[] = [];
  for (const player of Object.values(league.players)) {
    for (const [season, line] of Object.entries(player.stats)) {
      // Against a whole season, the one under way too: the all-time best are whole seasons.
      if (category.rate && !qualifies(league, player, line, Number(season), RATES[category.rate], { fullSeason: true }))
        continue;
      const value = category.stat(line);
      if (value > 0) rows.push({ player, value, line, season: Number(season) });
    }
  }
  return rows.sort((a, b) => b.value - a.value || a.season - b.season || a.player.id - b.player.id).slice(0, limit);
}

export interface CareerRecordRow {
  player: Player;
  value: number;
  from: number;
  to: number;
}

/** The best careers ever recorded in a count category, retired players among them. A rate has no career board. */
export function careerRecords(league: League, category: LeaderCategory, limit = 10): CareerRecordRow[] {
  if (category.rate) return [];
  const rows: CareerRecordRow[] = [];
  for (const player of Object.values(league.players)) {
    const seasons = Object.keys(player.stats).map(Number);
    if (!seasons.length) continue;
    const value = category.stat(careerLine(player));
    if (value > 0) rows.push({ player, value, from: Math.min(...seasons), to: Math.max(...seasons) });
  }
  // A tie: the one who got there first.
  return rows.sort((a, b) => b.value - a.value || a.to - b.to || a.player.id - b.player.id).slice(0, limit);
}

/** A row of the record book: one of the NFL's marks through 2025, or a league season or career. */
export type BookRow = { real: RealMark } | { season: RecordRow } | { career: CareerRecordRow };

const bookValue = (r: BookRow) => ('real' in r ? r.real.value : 'season' in r ? r.season.value : r.career.value);
/** When a row's mark was set: a season's year, a career's last. */
const bookYear = (r: BookRow) => ('real' in r ? r.real.to : 'season' in r ? r.season.season : r.career.to);

/**
 * The record book: the NFL's marks through 2025 in the categories it counts as the league does
 * (`REAL_CATEGORIES`), and the league's own, ranked together by value. A tie puts the earlier one first, so a real
 * mark comes before a league player's equal.
 */
export function recordBook(league: League, category: LeaderCategory, span: 'season' | 'career', limit = 10): BookRow[] {
  const real = (REAL_CATEGORIES as readonly string[]).includes(category.key)
    ? realMarks(category.key as RealCategory, span).map((m): BookRow => ({ real: m }))
    : [];
  const own: BookRow[] =
    span === 'season'
      ? seasonRecords(league, category, limit).map((r) => ({ season: r }))
      : careerRecords(league, category, limit).map((r) => ({ career: r }));
  // Each list is already in order: a stable sort keeps each one's own tie-breaks.
  return [...real, ...own].sort((a, b) => bookValue(b) - bookValue(a) || bookYear(a) - bookYear(b)).slice(0, limit);
}

/** Team's leader in a stat this season (players currently on the team). */
export function teamLeader(league: League, teamId: number, key: StatKey, season = league.season): LeaderRow | null {
  let best: LeaderRow | null = null;
  for (const player of Object.values(league.players)) {
    if (player.teamId !== teamId) continue;
    const line = player.stats[season];
    const value = line?.[key] ?? 0;
    if (line && value > 0 && (!best || value > best.value)) best = { player, value, line };
  }
  return best;
}

export interface Rec {
  w: number;
  l: number;
  t: number;
}

/** A team's regular season from its box scores: what it scored, gained and turned over, what it gave up, and its splits. */
export interface TeamSeasonLine {
  games: number;
  pointsFor: number;
  pointsAgainst: number;
  yards: number;
  yardsAllowed: number;
  /** Its own turnovers, and the other side's. */
  giveaways: number;
  takeaways: number;
  thirdDownAtt: number;
  thirdDownConv: number;
  /** Times its defense sacked the quarterback. */
  sacks: number;
  home: Rec;
  road: Rec;
  division: Rec;
}

const emptyLine = (): TeamSeasonLine => ({
  games: 0,
  pointsFor: 0,
  pointsAgainst: 0,
  yards: 0,
  yardsAllowed: 0,
  giveaways: 0,
  takeaways: 0,
  thirdDownAtt: 0,
  thirdDownConv: 0,
  sacks: 0,
  home: { w: 0, l: 0, t: 0 },
  road: { w: 0, l: 0, t: 0 },
  division: { w: 0, l: 0, t: 0 },
});

/** Every team's regular-season line, summed from the box scores (kept for the last two seasons). */
export function teamSeasonStats(league: League, season = league.season): Map<number, TeamSeasonLine> {
  const out = new Map(league.teams.map((t) => [t.id, emptyLine()]));
  for (const g of league.games) {
    if (g.season !== season || g.playoffRound || !g.result) continue;
    const r = g.result;
    const sameDivision = league.teams[g.homeId].division === league.teams[g.awayId].division;
    for (const home of [true, false]) {
      const line = out.get(home ? g.homeId : g.awayId)!;
      const [us, them] = home ? [r.homeScore, r.awayScore] : [r.awayScore, r.homeScore];
      const [ours, theirs] = home ? [r.home, r.away] : [r.away, r.home];
      line.games++;
      line.pointsFor += us;
      line.pointsAgainst += them;
      line.yards += ours.totalYds;
      line.yardsAllowed += theirs.totalYds;
      line.giveaways += ours.turnovers;
      line.takeaways += theirs.turnovers;
      line.thirdDownAtt += ours.thirdDownAtt;
      line.thirdDownConv += ours.thirdDownConv;
      line.sacks += theirs.sacked;
      const result = us > them ? 'w' : us < them ? 'l' : 't';
      for (const split of [home ? line.home : line.road, ...(sameDivision ? [line.division] : [])]) split[result]++;
    }
  }
  return out;
}

/**
 * Seasons of a player's career before the league's record began. Experience counts every league year he was in
 * football, signed or not, so a year out of the game is no season before the record: only what the league's own years
 * can't hold came before it. Read at the league year he retired (his last season's next, for an old save).
 */
export function seasonsBeforeRecord(league: League, p: Player): number {
  const played = Object.keys(p.stats ?? {}).map(Number);
  // The league's first season (his own first, when a test or an old save has no history before it).
  const first = Math.min(...league.history.map((h) => h.season), ...played, league.season);
  const until = p.farewell?.season ?? (p.retired && played.length ? Math.max(...played) + 1 : league.season);
  return Math.max(0, (p.experience ?? 0) - Math.max(0, until - first));
}
