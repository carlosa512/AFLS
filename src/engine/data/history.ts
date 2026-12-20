/**
 * The NFL's regular-season records through the 2025 season, as the record book opens with them (spec
 * `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md`, Part 2): the top five of each count
 * category the Records tab ranks, single season and career, ties kept, and the real Hall of Fame's members the league's
 * Hall opens with (up to 20 a position). No one is named: a
 * holder is a key (position, jersey number, the team of his longest stint: the league's code for the team in its city,
 * `nye` or `nyk` in New York, or the city's where the league has none), told on screen by his number, cities and
 * years. Cities are as they were then.
 *
 * Values were read from StatMuse's leader tables (regular season, 1920–2025) and Wikipedia's career sacks list, both
 * from public play-by-play records; a season's jersey number from that season's roster at Pro Football Archives or
 * the player's encyclopedia page. A member's class, teams and years are from Wikipedia's list of Pro Football Hall of
 * Fame inductees; his number and honors (league titles won in a season he played, in the season's last game: the
 * championship game before the 1966 season, the title game since; the AP's first-team All-Pro, league MVP and its
 * Defensive Player of the Year from 1971) from his encyclopedia page's infobox at the revision in `source`. Sacks count
 * from 1982, when they became official. Single-season records stand as set, whatever the schedule's length.
 *
 * Constants, never in the save; nothing in the sim reads them.
 */
import type { League, Position } from '../types';

export const REAL_CATEGORIES = [
  'passYds',
  'passTd',
  'rushYds',
  'rushTd',
  'rec',
  'recYds',
  'recTd',
  'sacks',
  'defInt',
  'fgMade',
] as const;
export type RealCategory = (typeof REAL_CATEGORIES)[number];

/** One real mark. A season mark has `from === to`; its jersey is the one worn that season. */
export interface RealMark {
  holder: string;
  category: RealCategory;
  span: 'season' | 'career';
  value: number;
  position: Position;
  jersey: number;
  cities: string[];
  from: number;
  to: number;
  source: string;
}

/** A member of the real Hall of Fame, on the wall before the league's first class. */
export interface RealMember {
  key: string;
  position: Position;
  jersey: number;
  cities: string[];
  from: number;
  to: number;
  /** League titles: the season's last game won. */
  titles: number;
  /** First-team All-Pro selections. */
  firstTeam: number;
  mvps: number;
  dpoys: number;
  /** The year the real Hall elected him: his class. */
  inducted: number;
  /** A picture for his plaque, when the game has one. */
  image?: string;
  source: string;
}

const SM = 'https://www.statmuse.com/nfl/ask/';
const SEASON: Record<RealCategory, string> = {
  passYds: `${SM}most-passing-yards-in-a-single-season-regular-season`,
  passTd: `${SM}most-passing-touchdowns-in-a-single-season-regular-season`,
  rushYds: `${SM}most-rushing-yards-in-a-single-season-regular-season`,
  rushTd: `${SM}most-rushing-touchdowns-in-a-single-season-regular-season`,
  rec: `${SM}most-receptions-in-a-single-season-regular-season`,
  recYds: `${SM}most-receiving-yards-in-a-single-season-regular-season`,
  recTd: `${SM}most-receiving-touchdowns-in-a-single-season-regular-season`,
  sacks: `${SM}most-sacks-in-a-single-season-regular-season`,
  defInt: `${SM}top-25-most-interceptions-in-a-single-season-regular-season`,
  fgMade: `${SM}most-field-goals-made-in-a-single-season-regular-season`,
};
const CAREER: Record<RealCategory, string> = {
  passYds: `${SM}most-career-passing-yards-from-1920-to-2025-regular-season`,
  passTd: `${SM}most-career-passing-touchdowns-from-1920-to-2025-regular-season`,
  rushYds: `${SM}most-career-rushing-yards-from-1920-to-2025-regular-season`,
  rushTd: `${SM}most-career-rushing-touchdowns-from-1920-to-2025-regular-season`,
  rec: `${SM}most-career-receptions-from-1920-to-2025-regular-season`,
  recYds: `${SM}most-career-receiving-yards-from-1920-to-2025-regular-season`,
  recTd: `${SM}most-career-receiving-touchdowns-from-1920-to-2025-regular-season`,
  sacks: 'https://en.wikipedia.org/w/index.php?oldid=1392193508',
  defInt: `${SM}most-career-interceptions-from-1920-to-2025-regular-season`,
  fgMade: `${SM}most-career-field-goals-made-from-1920-to-2025-regular-season`,
};

/** A season mark: who, what, the number he wore, the city, the year. */
const s = (
  holder: string,
  category: RealCategory,
  value: number,
  position: Position,
  jersey: number,
  city: string,
  year: number,
): RealMark => ({
  holder,
  category,
  span: 'season',
  value,
  position,
  jersey,
  cities: [city],
  from: year,
  to: year,
  source: SEASON[category],
});
/** A career mark: the number from his longest stint, every city in order, the years. */
const c = (
  holder: string,
  category: RealCategory,
  value: number,
  position: Position,
  jersey: number,
  cities: string[],
  from: number,
  to: number,
): RealMark => ({
  holder,
  category,
  span: 'career',
  value,
  position,
  jersey,
  cities,
  from,
  to,
  source: CAREER[category],
});

// Careers told in more than one list.
const QB18 = ['Indianapolis', 'Denver'];
const QB12 = ['New England', 'Tampa Bay'];
const QB9 = ['San Diego', 'New Orleans'];
const QB4 = ['Atlanta', 'Green Bay', 'New York', 'Minnesota'];
const QB12GB = ['Green Bay', 'New York', 'Pittsburgh'];
const RB22 = ['Dallas', 'Arizona'];
const RB28 = ['Minnesota', 'New Orleans', 'Arizona', 'Washington', 'Detroit', 'Tennessee', 'Seattle'];
const WR80 = ['San Francisco', 'Oakland', 'Seattle'];
const WR84 = ['Minnesota', 'Oakland', 'New England', 'Tennessee', 'San Francisco'];
const WR81 = ['San Francisco', 'Philadelphia', 'Dallas', 'Buffalo', 'Cincinnati'];
const WR11 = ['Arizona'];
const WR88 = ['Indianapolis'];
const TE88 = ['Kansas City', 'Atlanta'];

export const REAL_RECORDS: readonly RealMark[] = [
  // Single season.
  s('qb18ind', 'passYds', 5477, 'QB', 18, 'Denver', 2013),
  s('qb9no', 'passYds', 5476, 'QB', 9, 'New Orleans', 2011),
  s('qb12ne', 'passYds', 5316, 'QB', 12, 'Tampa Bay', 2021),
  s('qb15kc', 'passYds', 5250, 'QB', 15, 'Kansas City', 2022),
  s('qb12ne', 'passYds', 5235, 'QB', 12, 'New England', 2011),

  s('qb18ind', 'passTd', 55, 'QB', 18, 'Denver', 2013),
  s('qb12ne', 'passTd', 50, 'QB', 12, 'New England', 2007),
  s('qb15kc', 'passTd', 50, 'QB', 15, 'Kansas City', 2018),
  s('qb18ind', 'passTd', 49, 'QB', 18, 'Indianapolis', 2004),
  s('qb13mia', 'passTd', 48, 'QB', 13, 'Miami', 1984),
  s('qb12gb', 'passTd', 48, 'QB', 12, 'Green Bay', 2020),

  s('rb29las', 'rushYds', 2105, 'RB', 29, 'Los Angeles', 1984),
  s('rb28min', 'rushYds', 2097, 'RB', 28, 'Minnesota', 2012),
  s('rb31bal', 'rushYds', 2066, 'RB', 31, 'Baltimore', 2003),
  s('rb20det', 'rushYds', 2053, 'RB', 20, 'Detroit', 1997),
  s('rb22ten', 'rushYds', 2027, 'RB', 22, 'Tennessee', 2020),

  s('rb21sd', 'rushTd', 28, 'RB', 21, 'San Diego', 2006),
  s('rb31kc', 'rushTd', 27, 'RB', 31, 'Kansas City', 2003),
  s('rb37sea', 'rushTd', 27, 'RB', 37, 'Seattle', 2005),
  s('rb22dal', 'rushTd', 25, 'RB', 22, 'Dallas', 1995),
  s('rb44was', 'rushTd', 24, 'RB', 44, 'Washington', 1983),

  s('wr13no', 'rec', 149, 'WR', 13, 'New Orleans', 2019),
  s('wr10las', 'rec', 145, 'WR', 10, 'Los Angeles', 2021),
  s('wr88ind', 'rec', 143, 'WR', 88, 'Indianapolis', 2002),
  s('wr84pit', 'rec', 136, 'WR', 84, 'Pittsburgh', 2015),
  s('wr11atl', 'rec', 136, 'WR', 11, 'Atlanta', 2015),

  s('wr81det', 'recYds', 1964, 'WR', 81, 'Detroit', 2012),
  s('wr10las', 'recYds', 1947, 'WR', 10, 'Los Angeles', 2021),
  s('wr11atl', 'recYds', 1871, 'WR', 11, 'Atlanta', 2015),
  s('wr80sf', 'recYds', 1848, 'WR', 80, 'San Francisco', 1995),
  s('wr84pit', 'recYds', 1834, 'WR', 84, 'Pittsburgh', 2015),

  s('wr84min', 'recTd', 23, 'WR', 81, 'New England', 2007),
  s('wr80sf', 'recTd', 22, 'WR', 80, 'San Francisco', 1987),
  s('wr83mia', 'recTd', 18, 'WR', 83, 'Miami', 1984),
  s('wr84gb', 'recTd', 18, 'WR', 84, 'Green Bay', 1994),
  s('wr17gb', 'recTd', 18, 'WR', 17, 'Green Bay', 2020),

  s('edge95cle', 'sacks', 23, 'EDGE', 95, 'Cleveland', 2025),
  s('edge92nye', 'sacks', 22.5, 'EDGE', 92, 'New York', 2001),
  s('edge90pit', 'sacks', 22.5, 'EDGE', 90, 'Pittsburgh', 2021),
  s('edge99nyk', 'sacks', 22, 'EDGE', 99, 'New York', 1984),
  s('edge69min', 'sacks', 22, 'EDGE', 69, 'Minnesota', 2011),
  s('edge50kc', 'sacks', 22, 'EDGE', 50, 'Kansas City', 2014),

  s('cb81chi', 'defInt', 14, 'CB', 81, 'Los Angeles', 1952),
  s('s20was', 'defInt', 13, 'S', 20, 'Washington', 1948),
  s('s81ny', 'defInt', 13, 'S', 81, 'New York', 1950),
  s('cb37oak', 'defInt', 13, 'CB', 37, 'Oakland', 1980),
  s('s98chi', 'defInt', 12, 'S', 98, 'Chicago', 1949),
  s('cb44det', 'defInt', 12, 'CB', 44, 'Detroit', 1950),
  s('cb30la', 'defInt', 12, 'CB', 30, 'Los Angeles', 1950),
  s('s24det', 'defInt', 12, 'S', 24, 'Detroit', 1953),
  s('s27hou', 'defInt', 12, 'S', 27, 'Houston', 1963),
  s('s22min', 'defInt', 12, 'S', 26, 'Washington', 1964),
  s('s40nyk', 'defInt', 12, 'S', 40, 'New York', 1964),
  s('cb18kc', 'defInt', 12, 'CB', 18, 'Kansas City', 1974),
  s('s37hou', 'defInt', 12, 'S', 37, 'Houston', 1979),

  s('k2phi', 'fgMade', 44, 'K', 2, 'San Francisco', 2011),
  s('k7hou', 'fgMade', 44, 'K', 7, 'Houston', 2025),
  s('k9pit', 'fgMade', 41, 'K', 9, 'Pittsburgh', 2024),
  s('k5sea', 'fgMade', 41, 'K', 5, 'Seattle', 2025),
  s('k1ari', 'fgMade', 40, 'K', 1, 'Arizona', 2005),
  s('k2lv', 'fgMade', 40, 'K', 2, 'Las Vegas', 2021),
  s('k17dal', 'fgMade', 40, 'K', 17, 'Dallas', 2024),

  // Career.
  c('qb12ne', 'passYds', 89214, 'QB', 12, QB12, 2000, 2022),
  c('qb9no', 'passYds', 80358, 'QB', 9, QB9, 2001, 2020),
  c('qb18ind', 'passYds', 71940, 'QB', 18, QB18, 1998, 2015),
  c('qb4gb', 'passYds', 71838, 'QB', 4, QB4, 1991, 2010),
  c('qb12gb', 'passYds', 66274, 'QB', 12, QB12GB, 2005, 2025),

  c('qb12ne', 'passTd', 649, 'QB', 12, QB12, 2000, 2022),
  c('qb9no', 'passTd', 571, 'QB', 9, QB9, 2001, 2020),
  c('qb18ind', 'passTd', 539, 'QB', 18, QB18, 1998, 2015),
  c('qb12gb', 'passTd', 527, 'QB', 12, QB12GB, 2005, 2025),
  c('qb4gb', 'passTd', 508, 'QB', 4, QB4, 1991, 2010),

  c('rb22dal', 'rushYds', 18355, 'RB', 22, RB22, 1990, 2004),
  c('rb34chi', 'rushYds', 16726, 'RB', 34, ['Chicago'], 1975, 1987),
  c(
    'rb21sf',
    'rushYds',
    16000,
    'RB',
    21,
    ['San Francisco', 'Indianapolis', 'Miami', 'Buffalo', 'New York'],
    2005,
    2020,
  ),
  c('rb20det', 'rushYds', 15269, 'RB', 20, ['Detroit'], 1989, 1998),
  c('rb28min', 'rushYds', 14918, 'RB', 28, RB28, 2007, 2021),

  c('rb22dal', 'rushTd', 164, 'RB', 22, RB22, 1990, 2004),
  c('rb21sd', 'rushTd', 145, 'RB', 21, ['San Diego', 'New York'], 2001, 2011),
  c('rb32la', 'rushTd', 123, 'RB', 32, ['Los Angeles', 'Kansas City'], 1982, 1997),
  c('rb22ten', 'rushTd', 122, 'RB', 22, ['Tennessee', 'Baltimore'], 2016, 2025),
  c('rb28min', 'rushTd', 120, 'RB', 28, RB28, 2007, 2021),

  c('wr80sf', 'rec', 1549, 'WR', 80, WR80, 1985, 2004),
  c('wr11ari', 'rec', 1432, 'WR', 11, WR11, 2004, 2020),
  c('te88kc', 'rec', 1325, 'TE', 88, TE88, 1997, 2013),
  c('te82dal', 'rec', 1228, 'TE', 82, ['Dallas', 'Las Vegas'], 2003, 2020),
  c('wr88ind', 'rec', 1102, 'WR', 88, WR88, 1996, 2008),

  c('wr80sf', 'recYds', 22895, 'WR', 80, WR80, 1985, 2004),
  c('wr11ari', 'recYds', 17492, 'WR', 11, WR11, 2004, 2020),
  c('wr81sf', 'recYds', 15934, 'WR', 81, WR81, 1996, 2010),
  c('wr84min', 'recYds', 15292, 'WR', 84, WR84, 1998, 2012),
  c('wr80stl', 'recYds', 15208, 'WR', 80, ['Los Angeles', 'St. Louis', 'San Francisco'], 1994, 2009),

  c('wr80sf', 'recTd', 197, 'WR', 80, WR80, 1985, 2004),
  c('wr84min', 'recTd', 156, 'WR', 84, WR84, 1998, 2012),
  c('wr81sf', 'recTd', 153, 'WR', 81, WR81, 1996, 2010),
  c('wr80min', 'recTd', 130, 'WR', 80, ['Philadelphia', 'Minnesota', 'Miami'], 1987, 2002),
  c('wr88ind', 'recTd', 128, 'WR', 88, WR88, 1996, 2008),

  c('edge78buf', 'sacks', 200, 'EDGE', 78, ['Buffalo', 'Washington'], 1985, 2003),
  c('edge92phi', 'sacks', 198, 'EDGE', 92, ['Philadelphia', 'Green Bay', 'Carolina'], 1985, 2000),
  c('edge91las', 'sacks', 160, 'EDGE', 91, ['Los Angeles', 'Pittsburgh', 'Carolina', 'San Francisco'], 1985, 1999),
  c('edge90car', 'sacks', 159.5, 'EDGE', 90, ['Carolina', 'Chicago', 'Green Bay'], 2002, 2018),
  c('edge56min', 'sacks', 150.5, 'EDGE', 56, ['Minnesota', 'Atlanta', 'San Francisco'], 1985, 1999),

  c('s22min', 'defInt', 81, 'S', 22, ['Washington', 'Minnesota'], 1964, 1979),
  c('s45nye', 'defInt', 79, 'S', 45, ['New York', 'Green Bay'], 1948, 1961),
  c('cb26pit', 'defInt', 71, 'CB', 26, ['Pittsburgh', 'San Francisco', 'Baltimore', 'Oakland'], 1987, 2003),
  c('cb81chi', 'defInt', 68, 'CB', 81, ['Los Angeles', 'Chicago', 'Detroit'], 1952, 1965),
  c('cb13cin', 'defInt', 65, 'CB', 13, ['Cincinnati'], 1969, 1983),
  c('cb24oak', 'defInt', 65, 'CB', 24, ['Oakland', 'Green Bay'], 1998, 2015),

  c('k4ind', 'fgMade', 599, 'K', 4, ['New England', 'Indianapolis'], 1996, 2019),
  c('k7no', 'fgMade', 565, 'K', 7, ['New Orleans', 'Atlanta', 'New York', 'Kansas City', 'Minnesota'], 1982, 2007),
  c(
    'k1pit',
    'fgMade',
    538,
    'K',
    1,
    ['Pittsburgh', 'Philadelphia', 'San Francisco', 'Minnesota', 'Tennessee'],
    1982,
    2004,
  ),
  c('k4det', 'fgMade', 495, 'K', 4, ['Detroit'], 1992, 2012),
  c(
    'k3sd',
    'fgMade',
    478,
    'K',
    3,
    ['Tampa Bay', 'Los Angeles', 'San Diego', 'New Orleans', 'Jacksonville', 'Kansas City', 'New York'],
    1988,
    2010,
  ),
];

const WP = 'https://en.wikipedia.org/w/index.php?oldid=';
const member = (
  key: string,
  position: Position,
  jersey: number,
  cities: string[],
  from: number,
  to: number,
  honors: { titles?: number; firstTeam: number; mvps?: number; dpoys?: number },
  inducted: number,
  revision: number,
): RealMember => ({
  key,
  position,
  jersey,
  cities,
  from,
  to,
  titles: honors.titles ?? 0,
  firstTeam: honors.firstTeam,
  mvps: honors.mvps ?? 0,
  dpoys: honors.dpoys ?? 0,
  inducted,
  source: `${WP}${revision}`,
});

/**
 * The real Hall's members the league's Hall opens with, by position then class: up to 20 a position. Every inducted
 * holder of a mark in the record book is one; the rest are the most decorated careers that began in 1950 or later
 * (first-team All-Pro picks, an MVP counting two, a Defensive Player of the Year one and a half, a title a half, the
 * later class first on a tie). Where the real Hall has fewer than 20 at a position (tight end, the interior line,
 * safety, kicker, punter), all of them. A holder the real Hall has not elected (still waiting, or never voted in)
 * keeps his marks and has no plaque. A career's years are its regular seasons: a camp with a team he never played for
 * is left out. A position is the one his marks say, else the list's first (a linebacker who rushed off the edge by
 * the list's word stays a linebacker).
 */
export const REAL_MEMBERS: readonly RealMember[] = [
  member(
    'qb16sf',
    'QB',
    16,
    ['San Francisco', 'Kansas City'],
    1979,
    1994,
    { titles: 4, firstTeam: 3, mvps: 2 },
    2000,
    1392246454,
  ),
  member('qb13mia', 'QB', 13, ['Miami'], 1983, 1999, { firstTeam: 3, mvps: 1 }, 2005, 1391374733),
  member('qb4gb', 'QB', 4, QB4, 1991, 2010, { titles: 1, firstTeam: 3, mvps: 3 }, 2016, 1388994971),
  member('qb18ind', 'QB', 18, QB18, 1998, 2015, { titles: 2, firstTeam: 7, mvps: 5 }, 2021, 1389281579),
  member('rb34chi', 'RB', 34, ['Chicago'], 1975, 1987, { titles: 1, firstTeam: 5, mvps: 1 }, 1993, 1391392955),
  member(
    'rb29las',
    'RB',
    29,
    ['Los Angeles', 'Indianapolis', 'Atlanta'],
    1983,
    1993,
    { firstTeam: 5 },
    1999,
    1392351513,
  ),
  member('rb20det', 'RB', 20, ['Detroit'], 1989, 1998, { firstTeam: 6, mvps: 1 }, 2004, 1388264830),
  member('rb22dal', 'RB', 22, RB22, 1990, 2004, { titles: 3, firstTeam: 4, mvps: 1 }, 2010, 1387194843),
  member('rb21sd', 'RB', 21, ['San Diego', 'New York'], 2001, 2011, { firstTeam: 3, mvps: 1 }, 2017, 1391694775),
  member('wr80sf', 'WR', 80, WR80, 1985, 2004, { titles: 3, firstTeam: 10 }, 2010, 1389072894),
  member('wr88ind', 'WR', 88, WR88, 1996, 2008, { titles: 1, firstTeam: 3 }, 2016, 1389348923),
  member('wr81sf', 'WR', 81, WR81, 1996, 2010, { firstTeam: 5 }, 2018, 1389014265),
  member('wr84min', 'WR', 84, WR84, 1998, 2012, { firstTeam: 4 }, 2018, 1390552380),
  member('wr81det', 'WR', 81, ['Detroit'], 2007, 2015, { firstTeam: 3 }, 2021, 1391744402),
  member('te88kc', 'TE', 88, TE88, 1997, 2013, { firstTeam: 6 }, 2019, 1391335664),
  member('ol78cin', 'OL', 78, ['Cincinnati'], 1980, 1992, { firstTeam: 9 }, 1998, 1383836200),
  member(
    'edge92phi',
    'EDGE',
    92,
    ['Philadelphia', 'Green Bay', 'Carolina'],
    1985,
    2000,
    { titles: 1, firstTeam: 8, dpoys: 2 },
    2006,
    1389485919,
  ),
  member('edge78buf', 'EDGE', 78, ['Buffalo', 'Washington'], 1985, 2003, { firstTeam: 8, dpoys: 2 }, 2009, 1392340267),
  member('edge92nye', 'EDGE', 92, ['New York'], 1993, 2007, { titles: 1, firstTeam: 4, dpoys: 1 }, 2014, 1389428778),
  member(
    'lb56nye',
    'LB',
    56,
    ['New York'],
    1981,
    1993,
    { titles: 2, firstTeam: 8, mvps: 1, dpoys: 3 },
    1999,
    1390816812,
  ),
  member('lb52bal', 'LB', 52, ['Baltimore'], 1996, 2012, { titles: 2, firstTeam: 7, dpoys: 2 }, 2018, 1390173316),
  member('cb81chi', 'CB', 81, ['Los Angeles', 'Chicago', 'Detroit'], 1952, 1965, { firstTeam: 7 }, 1974, 1390241040),
  member(
    'cb26pit',
    'CB',
    26,
    ['Pittsburgh', 'San Francisco', 'Baltimore', 'Oakland'],
    1987,
    2003,
    { titles: 1, firstTeam: 6, dpoys: 1 },
    2009,
    1387926646,
  ),
  member('s22min', 'S', 22, ['Washington', 'Minnesota'], 1964, 1979, { firstTeam: 3 }, 1998, 1384079253),
  member(
    'k7no',
    'K',
    7,
    ['New Orleans', 'Atlanta', 'New York', 'Kansas City', 'Minnesota'],
    1982,
    2007,
    { firstTeam: 4 },
    2017,
    1389190149,
  ),
  member('k4ind', 'K', 4, ['New England', 'Indianapolis'], 1996, 2019, { titles: 4, firstTeam: 3 }, 2026, 1389880656),
  member('p8oak', 'P', 8, ['Oakland', 'Los Angeles'], 1973, 1986, { titles: 3, firstTeam: 6 }, 2014, 1391086699),
];

/** One category's real marks, biggest first; a tie puts the earlier one first. */
export function realMarks(category: RealCategory, span: 'season' | 'career'): RealMark[] {
  return REAL_RECORDS.filter((m) => m.category === category && m.span === span).sort(
    (a, b) => b.value - a.value || a.from - b.from || a.to - b.to,
  );
}

/** The color of the league's team in a city, for a real mark's jersey tile; a city with none is neutral. */
export function cityColor(league: League, city: string): string {
  return league.teams.find((t) => t.city === city)?.colors[0] ?? 'var(--muted)';
}

/**
 * A holder's tile color: the league's team his key names (`edge92nye`: the Empire of New York, not the Knights) when
 * it plays in one of these cities, else the first city's team. A key ends in a team's code, or a city's where the
 * league has no team.
 */
export function holderColor(league: League, key: string, cities: readonly string[]): string {
  const tag = key.replace(/^[a-z]+\d+/, '');
  const own = league.teams.find((t) => t.abbrev.toLowerCase() === tag && cities.includes(t.city));
  return own?.colors[0] ?? cityColor(league, cities[0]);
}
