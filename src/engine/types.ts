import type { SeasonAwards, WeeklyAwards } from './awards';
import type { PersonalityName } from './personality';
/**
 * Core data model. Everything here is plain JSON-serializable data so a League
 * can be saved, loaded, exported and modded without custom (de)serializers.
 */
import type { QuirkId } from './quirks';
import type { CoachQuirkId } from './coachQuirks';
import type { RngState } from './rng';
import type {
  PersonnelState,
  PlayerService,
  ServiceAssignment,
  SquadMembership,
  GameDayPlan,
  GameDayList,
} from './personnel/types';
import type { Weather } from './weather';
import type { FieldFacts } from './field/moment';
import type { AgingFamily } from './attributes';
import type { FieldSnapshot } from './field/snapshot';

export const POSITIONS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DT', 'EDGE', 'LB', 'CB', 'S', 'K', 'P'] as const;
export type Position = (typeof POSITIONS)[number];

/** A college award (plain names of our own, `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`). */
export type CollegeAward = 'player' | 'qb' | 'rb' | 'receiver' | 'lineman' | 'defense' | 'kicker';

/** How far a school went in its postseason, best first. */
export type CollegeFinish = 'champion' | 'final' | 'semi' | 'quarter' | 'first' | 'none';

/** A stat in a prospect's college line (a game's or a season's). */
export type CollegeStat =
  | 'cmp'
  | 'att'
  | 'passYds'
  | 'passTd'
  | 'int'
  | 'rushAtt'
  | 'rushYds'
  | 'rushTd'
  | 'rec'
  | 'recYds'
  | 'recTd'
  | 'gs'
  | 'tkl'
  | 'tfl'
  | 'sacks'
  | 'defInt'
  | 'pd'
  | 'fgm'
  | 'fga'
  | 'fgLong'
  | 'punts'
  | 'puntAvg';

/** A round of the college season after the regular games: the championship weekend and the 12-team bracket. */
export type CollegeRound = 'championship' | 'first' | 'quarter' | 'semi' | 'final';

/** One game's (or a season's) stats for a prospect; only his position's stats are present. */
export type CollegeLine = Partial<Record<CollegeStat, number>>;

/** One game of a school's season. */
export interface CollegeGame {
  /** An AFLS week (`COLLEGE_WEEKS`). */
  week: number;
  /** Index into `ORIGINS` (`data/origins.ts`) of the opponent, -1 for a school the league does not name. */
  opp: number;
  us: number;
  them: number;
  round?: CollegeRound;
}

/** A school's season. */
export interface CollegeSchool {
  /** Index into `ORIGINS`. */
  origin: number;
  /** Rating-like (0 = an average Group of 5 school), higher is better; hidden from screens. */
  strength: number;
  /** In week order; the schools' mutual games are stored on both sides. */
  games: CollegeGame[];
  /** The bracket seed, 1-12, for a school that made it. */
  seed?: number;
  finish: CollegeFinish;
}

/** A prospect's college season: his draft-day self, the senior-year change and his game lines. */
export interface CollegeProspect {
  id: number;
  /** His draft-day ratings, in `ATTRIBUTES` order: what the class generator rolled, reached at week 20. */
  target: number[];
  /** The change over the season, in rating points an attribute of each aging family carries (`college.ts`). */
  delta: Record<AgingFamily, number>;
  /** Index into `CollegeSeason.schools`. */
  school: number;
  /** One line per game of his school's, in the same order. */
  lines: (CollegeLine | null)[];
  kickoff?: { grade: number; ceiling: number };
  hype?: number;
  draft?: { grade: number; ceiling: number };
  kickoffRank?: number;
}

/** An All-America spot (the AP's shape, `ALL_AMERICA_SPOTS` in `collegeBoard.ts`). */
export type AllAmericaSpot = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'S' | 'K' | 'P';

/** One honor a prospect holds: an award, or a place on an All-America team. */
export type CollegeHonor = { award: CollegeAward } | { team: 1 | 2; spot: AllAmericaSpot };

/** The season's awards and All-America teams; `null` is an honor that went outside the class (an underclassman). */
export interface CollegeHonors {
  awards: Record<CollegeAward, number | null>;
  allAmerica: { team: 1 | 2; spot: AllAmericaSpot; playerId: number | null }[];
}

/** What a class member keeps of his college season once the draft is over (`Player.college`). */
export interface CollegeRecord {
  /** The league year it was played in. */
  season: number;
  /** Index into `ORIGINS`: his school. */
  school: number;
  w: number;
  l: number;
  finish: CollegeFinish;
  /** His season totals. */
  line: CollegeLine;
  honors: CollegeHonor[];
  /** His consensus rank at kickoff and on draft day (1 = best). */
  rankKickoff: number;
  rankDraft: number;
}

/** The draft class's final college season, kept on the league until the draft. */
export interface CollegeSeason {
  /** The league year it is played in. */
  season: number;
  /** The league year of the draft this class goes into. */
  draftYear: number;
  /** AFLS weeks revealed so far. */
  revealed: number;
  schools: CollegeSchool[];
  prospects: Record<number, CollegeProspect>;
  honors?: CollegeHonors;
  /** Index into `schools` of the champion. */
  champion: number;
}

/** How a draft pick turned out against what its round should produce (`draftGrade.ts`). */
export type PickVerdict = 'steal' | 'hit' | 'miss';

/** All attributes use a 1–20 scale (FM-style) to avoid rating inflation. */
export const ATTRIBUTES = [
  'speed',
  'strength',
  'agility',
  'awareness',
  'throwPower',
  'throwAccShort',
  'throwAccDeep',
  'carrying',
  'elusiveness',
  'catching',
  'routeRunning',
  'passBlock',
  'runBlock',
  'tackling',
  'passRush',
  'runStop',
  'coverage',
  'kickPower',
  'kickAccuracy',
] as const;
export type Attribute = (typeof ATTRIBUTES)[number];
export type Ratings = Record<Attribute, number>;

/** One league year of a contract. Money is in thousands of dollars. */
export interface ContractYear {
  season: number;
  /** Base salary (paid weekly in season; counts on the cap in full for that year). */
  base: number;
  /** How much of `base` is owed even if the player is released. */
  guaranteed: number;
  /**
   * Weekly checks of this season already paid (by anyone) when `base` was set. A mid-season
   * signing or trade resets the base to cover only the weeks left, so the paid share of it is
   * counted from here, not from week 1.
   */
  paidBefore?: number;
  /** A dummy year that exists only to spread bonus money; it voids before it is played. */
  void?: true;
  /** Weekly game checks withheld from a holdout (G4): off his pay and his club's cap charge. */
  withheld?: number;
}

/** Bonus money paid up front and spread evenly over at most five league years of cap. */
export interface Proration {
  amount: number;
  /** First league year it counts against. */
  start: number;
  years: number;
  /** 'roster': next year's salary paid ahead as a bonus that counts in full this year. */
  source: 'signing' | 'restructure' | 'roster';
}

export type ContractKind = 'rookie' | 'veteran' | 'tag' | 'minimum';

/**
 * A contract is a list of league years plus bonus prorations, not a single salary number,
 * so every cap consequence (dead money, restructures, void years) falls out of simple formulas.
 */
export interface Contract {
  kind: ContractKind;
  signedSeason: number;
  /** Regular-season week it was signed in; 0 = offseason, -1 = existed before the league began. Drives the trade cooldown. */
  signedWeek: number;
  /** Average per real year of the deal as signed (bonus included), $K. */
  apy: number;
  /** Real (non-void) seasons as signed. */
  length: number;
  /** Current and future league years (past years are dropped), including any void years. */
  years: ContractYear[];
  bonuses: Proration[];
  /** First-round rookie deals carry a team option for a fifth season. */
  fifthYearOption?: 'eligible' | 'exercised' | 'declined';
}

export const STAT_KEYS = [
  'gp',
  /** Scrimmage snaps on the field (kick plays aside): what tells a starter from a backup who dressed. Games before v33 have none. */
  'snaps',
  'passAtt',
  'passCmp',
  'passYds',
  'passTd',
  'passInt',
  'sacked',
  'sackYds',
  'rushAtt',
  'rushYds',
  'rushTd',
  'rushLong',
  'fumbles',
  'fumblesLost',
  'targets',
  'rec',
  'recYds',
  'recTd',
  'recLong',
  'tackles',
  'tfl',
  'sacks',
  /** Rusher who beat his man and got to the quarterback or forced him off his spot (sacks included). */
  'pressures',
  /** Rusher who hit the quarterback as or after he threw (sacks included). */
  'qbHits',
  /** Blocker beaten on a sack, a pressure or a hit. */
  'sacksAllowed',
  'pressuresAllowed',
  'hitsAllowed',
  'defInt',
  'passDef',
  'forcedFum',
  'fumRec',
  'defTd',
  'fgAtt',
  'fgMade',
  'fgLong',
  'xpAtt',
  'xpMade',
  'punts',
  'puntYds',
  'krAtt',
  'krYds',
  'krTd',
  'prAtt',
  'prYds',
  'prTd',
  /** Punter whose punt was blocked. */
  'puntsBlocked',
  /** Accepted penalties charged to the player, and the yards they cost. */
  'penalties',
  'penaltyYds',
  /** Quarterback hit late, low or high, and the flag accepted. */
  'roughingDrawn',
  /** Pass attempts, sacks and scrambles: the plays a quarterback drops back on (`analytics.ts`). */
  'dropbacks',
  /** Expected points added, on the passer for a dropback and the ball carrier for a designed run. */
  'epa',
  /** Successful plays by the NFL's rule (`isSuccess`), credited like `epa`. */
  'successes',
  /** Snaps rushing the passer: a front player or the rush rotation on a dropback. */
  'rushSnaps',
] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type StatLine = Partial<Record<StatKey, number>>;
/** Stats where season/career totals take the max rather than the sum. */
export const MAX_STATS: ReadonlySet<StatKey> = new Set(['rushLong', 'recLong', 'fgLong']);

import type { CoachScheme, CoverageId, FrontId, OffSchemeId, Personnel } from './schemes';

/** A player's arm gear (`ui/playerGear.ts` picks it, the portrait draws it). Cosmetic: never read by play. */
export type GearColor = 'black' | 'white' | 'primary' | 'secondary';
/** Seen from behind: his left arm is on the viewer's left. */
export type GearSide = 'left' | 'right' | 'both';
/** A shooter sleeve starts partway down the upper arm, bare skin above it, and runs to the wrist. */
export type SleeveLength = 'half' | 'threeQuarter' | 'full' | 'forearm' | 'shooter' | 'padded' | 'paddedElbow';
export interface Gear {
  sleeve?: { length: SleeveLength; color: GearColor; side: GearSide };
  /** A short, solid sleeve under the jersey's (the jersey keeps its stripes). */
  undershirt?: GearColor;
  /** Bands go on both biceps; a single band goes on the forearm. */
  band?: { at: 'biceps' | 'forearm'; color: GearColor; side: GearSide };
  elbowPads?: { color: GearColor; side: GearSide };
  /** Black neoprene with a strap in the team's colour, on one shoulder. */
  shoulderBrace?: { side: 'left' | 'right'; strap: 'primary' | 'secondary' };
  /** The helmet shell you picked for him; absent, the avatar picks one from his id and position. */
  helmet?: HelmetModel;
  /** The quarterback's play-call wristband, the card behind its window: always one wrist. */
  wristband?: { side: 'left' | 'right'; color: GearColor };
}

/**
 * Which feature rolls a face uses; all versions share the drawing fixes. Absent is the current rolls (2), so a new
 * person stores nothing (the save-size budget). `1` marks someone from a save before them (v111): he keeps his
 * original face. Read it through `portraitRolls` (`ui/portraits/face.tsx`).
 */
export interface PortraitGeneration {
  portraitVersion?: 1;
}

/**
 * A face's edited parts as the portrait studio names its choices (`src/ui/portraits/choices.ts`): only what differs from
 * the generated face is kept, so the rest follows the generator. Small numbers (list positions) and a cut's name; never
 * a face's measures. The engine never reads it.
 */
export interface FaceEdit {
  shape?: number;
  breadth?: number;
  cheek?: number;
  chin?: number;
  jaw?: number;
  spacing?: number;
  brow?: number;
  browHeight?: number;
  tone?: number;
  iris?: number;
  eye?: number;
  tilt?: number;
  nose?: number;
  bridge?: number;
  lipShape?: number;
  lips?: number;
  volume?: number;
  mouth?: number;
  cut?: string;
  hair?: number;
  grey?: number;
  beard?: number;
  stache?: number;
  detail?: number;
  tape?: number;
  earring?: number;
  piercing?: number;
  stud?: number;
  studSize?: number;
  metal?: number;
  specs?: number;
  frame?: number;
}

/**
 * A staff member's or general manager's edited look: his face's edited parts and the outfit you picked (`garment`, a
 * top his job's wardrobe holds) and, in a GM's suit or dress, its tailoring (`cloth`, `tie`, `necklace`, `pin`,
 * `pocket`, as `src/ui/portraits/office.tsx` numbers them). Only what differs from his own is kept. The engine never
 * reads it.
 */
export interface StaffEdit extends FaceEdit {
  garment?: string;
  cloth?: number;
  tie?: number;
  necklace?: number;
  pin?: boolean;
  pocket?: number;
}

/** The number font a club's jerseys use (`ui/uniform.ts` maps each to a face); every classic uses `slab`. */
export type NumberFont = 'standard' | 'tall' | 'wide' | 'squared' | 'slab';
/** The stripes on the shoulder pads' outer face: today's two, three thin (the classics), one wide band. */
export type SleeveStyle = 'two' | 'three' | 'wide';
/** One special uniform. Colours are "#RRGGBB". */
export interface UniformSet {
  jersey: string;
  pants: string;
  /** The number and nameplate. */
  ink: string;
  /** The number's outline when the design names one; absent, the outline rule picks it (`ui/uniform.ts`). */
  outline?: { color: string; width: number };
  sleeves: SleeveStyle;
  /** The sleeve stripes' second colour (the wide band's fill). */
  accent: string;
  pantsStripe: string;
  /** Its own helmet (the blackout's, a classic's); absent, the club's usual one. */
  helmet?: HelmetDesign;
}
/** A club's special uniforms: a colour rush, a blackout for some, a classic; and its number font. */
export interface ClubUniforms {
  font: NumberFont;
  rush: UniformSet;
  blackout?: UniformSet;
  classic: UniformSet;
}

/** The helmet shells the avatar draws, by our own names (never a maker's or a model's). */
export type HelmetModel = 'modern' | 'modernSmooth' | 'plated' | 'classic' | 'pod' | 'podWide' | 'ridgeback' | 'retro';

/** A club's helmet: the same home and away, on whatever shell each player wears. Colours are "#RRGGBB". */
export interface HelmetDesign {
  shell: string;
  finish: 'gloss' | 'matte' | 'metal';
  stripe: 'none' | 'single' | 'double' | 'triple';
  /** The stripe; a triple's middle. */
  stripeA?: string;
  /** A triple's edges. */
  stripeB?: string;
  /** The number on the back, its ink and outline; absent, no number. */
  number?: { ink: string; trim: string };
  bumper: string;
  /** The facemask's colour. */
  mask: string;
}

/** What a player did wrong, on or off the field (`conduct.ts`). */
export type ConductKind =
  | 'curfew'
  | 'meeting'
  | 'late'
  | 'teamEvent'
  | 'spat'
  | 'practiceScuffle'
  | 'fight'
  | 'ejected'
  | 'dangerousFouls';

/** One trouble on his record and how it was settled. */
export interface ConductEntry {
  season: number;
  week: number;
  kind: ConductKind;
  outcome: 'fine' | 'sat' | 'letGo' | 'leagueFine' | 'suspended';
  games?: number;
  public?: true;
  /** Your head coach answered it for you (`setConductByCoach`), so his letter tells it as a note. */
  byCoach?: true;
  /** You answered it yourself, on your desk, while you ran the team: only then does his card say "You". */
  byYou?: true;
  /** The club he was with when it happened (SNN reads it through `publicConduct`). */
  teamId?: number;
}

export interface Player extends PortraitGeneration {
  /** His trouble record; `lean.by` multiplies his trouble odds until the step clock reaches `until`. Gone when he retires. */
  discipline?: {
    entries: ConductEntry[];
    lean?: { by: number; until: number };
    /** The clocks of his recent dangerous fouls, for the league's pattern review (`REVIEW`). */
    fouls?: number[];
  };
  /** Games still to miss, served game by game (`serveGames`); `by` says who ruled. Gone when he retires. */
  suspension?: { games: number; by: 'league' | 'team'; reason: ConductKind };
  id: number;
  firstName: string;
  lastName: string;
  /** A name the user (or a mod) chose: no names pass ever replaces it. */
  nameEdited?: true;
  position: Position;
  age: number;
  heightIn: number;
  weightLb: number;
  /** Plays bigger than his size: an outlier build costs him half (`sizeEdge`). Hidden like a trait; absent for most. */
  playsBig?: true;
  /** His number on his club (`jerseys.ts`): his favourite or the closest he could get to it. */
  jersey: number;
  /** A number the user chose: the new league year's switches leave it alone; it stays behind if he changes clubs. */
  numberEdited?: true;
  /** Years of pro experience (0 = rookie). */
  experience: number;
  /** Separate from calendar experience: accrued, minimum-salary and pension service. */
  service?: PlayerService;
  /** The season a holdout who missed camp didn't accrue (G4; the CBA's report-30-days-before rule). */
  lostAccrual?: number;
  /** Exclusive practice-squad list membership; ordinary active/IR membership remains implicit. */
  squad?: SquadMembership;
  /** Pending waivers are not free agency; the NFL contract remains intact until settlement. */
  waiver?: { id: number; fromTeamId: number };
  /** AI gives a newly claimed player a trial instead of immediately churning him through another notice. */
  waiverArrival?: { season: number; week: number; phase: Phase };
  ratings: Ratings;
  /** Hidden ceiling for overall rating (1–20). Revealed only through scouting. */
  potential: number;
  /**
   * How his ceiling settled in each of his first league years (season → change, true, in overall points;
   * `ceiling.ts`). Hidden like the ceiling: no screen reads it. Present means that season has settled.
   */
  ceilingShifts?: Record<number, number>;
  /** null for free agents and retired players. */
  teamId: number | null;
  /** Free agents have no contract. */
  contract: Contract | null;
  retired?: boolean;
  /** `rank`: where the consensus ranked him in his class when he was taken (kept here because old picks are pruned). */
  /** `verdict`: how the pick turned out in your scouts' eyes, locked after his third season (`draftGrade.ts`). */
  draft?: {
    season: number;
    round: number;
    pick: number;
    teamId: number;
    rank?: number;
    verdict?: PickVerdict;
    /** The team that held the pick first, when it came from another team. */
    via?: number;
    /** Place within his round (comp picks run past 32); `pick` is the overall. Absent on older drafts. */
    slot?: number;
    /** A pick moved during the draft: the team that sent it and what it got, as pick labels. */
    deal?: PickDeal;
  };
  /** Times franchise-tagged (each consecutive tag costs more). */
  tagCount?: number;
  /** Draft prospects: the league-wide consensus read of overall and ceiling (true ratings stay hidden). AI boards use it. */
  scouting?: { grade: number; ceiling: number };
  /** Ratings at the start of each league year, in `ATTRIBUTES` order (league year → values). */
  ratingHistory?: Record<number, number[]>;
  /** Measurables and combine drills, taken once (as a prospect, or when he entered the league). */
  combine?: Combine;
  /** What the player weighs in a negotiation; 0–1 each. */
  personality: Personality;
  /** His agent (`agents.ts`); null when he represents himself; absent for a prospect before the draft and a retired player. */
  agentId?: number | null;
  /** Hidden makeup (1–20 each). Never shown as numbers: scouts describe it in words (`characterRead`). */
  traits: Traits;
  /** On-field habits and their grip (1 = starting to show, 2 = established, 3 = ingrained): see `quirks.ts`. */
  quirks?: Partial<Record<QuirkId, number>>;
  /** Marbles left in his quirk bag this league year (quirk ids, `fix:<id>`, `blank`). */
  quirkBag?: Record<string, number>;
  /** Recent quirks gained and lost (week 0 = the offseason), oldest first. */
  quirkLog?: { id: QuirkId; change: 'gained' | 'lost'; season: number; week: number }[];
  /** Between games, from his quirks: shaken for his next game (a beaten QB), a kicker's slump. */
  form?: { shaken?: boolean; slump?: { season: number; untilWeek: number } };
  /** Season year → accumulated stats. */
  stats: Record<number, StatLine>;
  /** Season year → the teams he played for that season, in order (regular season). Older saves may lack early years. */
  statTeams?: Record<number, number[]>;
  /**
   * Season year → team id → that team's share of `stats`. Only kept for seasons split between teams
   * (a trade or a mid-season signing); a one-team season's line is simply `stats[season]`.
   */
  splitStats?: Record<number, Record<number, StatLine>>;
  /** Index into `ORIGINS` (`data/origins.ts`): his college, Pathway country or the CFL. Public; never read by play. */
  origin?: number;
  /** His last college season, kept after the draft (`writeCollegeRecords`): public, never read by play. */
  college?: CollegeRecord;
  /** CFL arrivals with no NFL season yet: seasons up north, counted as half film by `knowledge`. */
  cflSeasons?: number;
  /** Optional picture URL (or data: URI) supplied by a roster mod; the UI shows a placeholder otherwise. */
  portrait?: string;
  /** The gear you chose for his avatar (the card's pencil); without it the avatar picks his own. Never read by play. */
  gear?: Gear;
  /**
   * The parts of his face you changed (the card's pencil), as the studio names them; without it his face is the
   * generator's. Never read by play.
   */
  look?: FaceEdit;
  /** The league years he was named a captain, oldest first (his avatar's patch counts the ones in a row). */
  captainSeasons?: number[];
  /** A player who retired over his concussions: how many he had, kept for his retirement letter after his injuries go. */
  retiredConcussions?: number;
  /**
   * His personality as he retired and the league year he did (`farewell.ts`), kept after he is slimmed so his
   * retirement and Hall of Fame letters are in his own voice. `camp` for a player who left football from camp, who gets
   * no retirement letter. Read only by the letter writers.
   */
  farewell?: { voice: PersonalityName; season: number; camp?: true };
  /** What he is hurt with right now, if anything (see `injuries.ts`). */
  injury?: Injury;
  /** Every injury that cost him time, oldest first. Public: the league's injury reports. */
  injuries?: InjuryRecord[];
  /** Match condition, 0–100 (100 = fresh, the default): each game takes some, each week gives some back. */
  condition?: number;
  /** On injured reserve: off the 53, and out at least `IR_MIN_WEEKS`. Weeks counts the weeks he has served. */
  ir?: { season: number; week: number; weeks: number };
  /** A new position his coaches are teaching him (`training.ts`). He plays his old one until it's done. */
  learning?: Learning;
  /** Every position change, oldest first. The first `from` is the body's position: its physical aging stays his. */
  moves?: PositionMove[];
  /** His mentor (a veteran on his club), while he's 21–24 (`mentoring.ts`). */
  mentor?: number;
  /** Weeks this season he and his mentor have both been on the active 53. */
  mentorWeeks?: number;
  /** You chose this mentor: your staff leave the pair alone. */
  mentorSetByYou?: true;
  /** What mentors have moved, beside the traits themselves (which never change); read through `workEthicOf` and co. */
  shifts?: Partial<Record<'workEthic' | 'temperament' | 'poise', number>>;
  /** What a pair that split this season taught him, waiting for the new league year to land. */
  mentorBank?: Partial<Record<'workEthic' | 'temperament' | 'poise', number>>;
  /** Who mentored him, and when (the last two), for his card. */
  mentoredBy?: { id: number; from: number; to: number }[];
  /** What mentoring moved at the last new league year, for the letters that year. */
  shiftedLast?: { season: number } & Partial<Record<'workEthic' | 'temperament' | 'poise', number>>;
  /** His mentor left the club mid-pair (for the head coach's letter). */
  lostMentor?: { id: number; season: number; week: number };
  /** How he left his last three clubs (`relationships.ts`): homecomings and grudges are read off it. */
  left?: Departure[];
  /** Friendships and feuds, three at most (`relationships.ts`). */
  ties?: Tie[];
  /** This league year's development, rolled once and still landing in steps (`development.ts`). Gone once the year has landed. */
  dev?: DevYear;
  /** His mood (`morale.ts`): rostered players and free agents only. Screens read it through `moraleView`. */
  morale?: Morale;
}

/** A big moment that jolts a player's mood, then fades (`morale.ts`). */
export type MoraleJolt =
  | 'benched'
  | 'snubbed'
  | 'friendGone'
  | 'paid'
  | 'captain'
  | 'playoffs'
  // G3: a talk's answer and what became of a promise (`playerTalks.ts`).
  | 'promised'
  | 'kept'
  | 'broken'
  | 'reassured'
  | 'firm'
  | 'ignored'
  // G4: a holdout who gave in.
  | 'gaveIn'
  // L2: a team meeting landing or bristling (`meetings/react.ts`).
  | 'meeting'
  // A job question left open, and a clear word on it (`benching.ts`).
  | 'unsure'
  | 'settled'
  // A rookie's guarantee ask you turned down (`threads.ts`).
  | 'refused'
  // He went around his agent and you stayed with the agent (`threads.ts`).
  | 'passedOver'
  // Discipline (`conduct.ts`): a fine, a suspension, a night on the bench.
  | 'fined'
  | 'suspended'
  | 'satDown';

/** A talk gone wrong, escalated (G4, `disputes.ts`): a hold-in, a holdout or a trade request. */
export type DisputeKind = 'holdIn' | 'holdOut' | 'trade';
/** Your answers to a dispute's letter. */
export type DisputeChoice = 'negotiate' | 'promise' | 'firm' | 'shop' | 'refuse';
/** How a dispute ended. */
export type DisputeHow = 'signed' | 'traded' | 'promise' | 'gaveIn' | 'week1' | 'withdrawn' | 'released' | 'newYear';

export interface Dispute {
  kind: DisputeKind;
  cause: TalkCause;
  /** Morale's clock when it started. */
  since: number;
  /** The club it's with: leaving it (a trade, a release) ends the dispute. */
  club: number;
  /** A holdout on the Reserve/Did Not Report list (from camp's step): off the 53, unavailable. */
  out?: true;
  /** Camp fines, $K. */
  fined?: number;
  /** Fines plus withheld game checks, $K: what giving in reads. */
  lost?: number;
  /** Your letter's answer. */
  answered?: { choice: DisputeChoice; at: number };
  /** A trade request gone public: the clock it leaked (G4b). */
  public?: number;
  /** A trade request his club turned down (G4b). */
  refused?: true;
  /** A trade request's steps in a row at Poor or better since it started: four and he withdraws it (G4b). */
  calm?: number;
}

/** What an unhappy player asks his club about (`playerTalks.ts`). */
/** `benched`: a job-holder sat healthy asks where he stands (`benching.ts`). */
/** `form`: a leader who has started every game of his unit's slump asks where he stands (`formCase`, `slump.ts`). */
export type TalkCause = 'snaps' | 'deal' | 'losing' | 'feud' | 'benched' | 'form';
/** What a meeting is about: a grievance, nothing in particular, or a room's doubt in its coordinator (L4). */
export type MeetingTopic = TalkCause | 'none' | 'coordinator';
// ───────── team meetings (L2, `meetings/`) ─────────

/** A meeting's room, or the whole team. */
export type MeetingScope = CoachRoom | 'team';
/** What the meeting is about and who says it: the coach's five, then the GM address's three. */
export type Approach =
  | 'leader'
  | 'straight'
  | 'callout'
  | 'losing'
  | 'standard'
  | 'ownIt'
  | 'raiseBar'
  | 'freshStart'
  /** L4: the head coach backs his coordinator to a doubting room. */
  | 'backHim';
/** What's put behind it: a commitment, or words only. */
export type Backing = 'snaps' | 'talks' | 'feud' | 'move' | 'jobs' | 'notice' | 'words';
/** When a trouble meeting is held (a moment sets its own). */
export type Timing = 'afterGame' | 'monday' | 'wednesday';
export type MeetingKind = 'moment' | 'trouble' | 'gm';
/** The calendar's fixed points that always bring a suggestion. */
export type Moment = 'camp' | 'newCoach' | 'deadline' | 'push' | 'final' | 'end';
/** How one man took it. */
export type Outcome = 'lands' | 'shrug' | 'bristles';

/** A promise to the room, judged at each step until `closes` (a clock). */
export interface Commitment {
  backing: Exclude<Backing, 'words'>;
  scope: MeetingScope;
  opened: number;
  closes: number;
  /** The men it names (snaps: him; talks: those who want a deal; feud: the two). */
  named: number[];
  /** Who it landed with: they feel it kept or broken. */
  boughtIn: number[];
  by: 'coach' | 'gm';
  /** What each man who bought in got from the meeting: a broken one costs him more than that. */
  lift?: Record<number, number>;
  /** The starters when it opened (`jobs`, `move`): kept when they change. */
  starters?: number[];
  /** The 53 when it opened (`move`): a starter from outside it is the move. */
  roster?: number[];
  /** The head coach who made it: his word gains or loses by it only while he's still in the chair. */
  coachId?: number;
  /** A notice (L4): the coordinator it's about, by coach id. */
  coord?: number;
}

/** A meeting held, this season. */
export interface MeetingRecord {
  clock: number;
  scope: MeetingScope;
  kind: MeetingKind;
  approach: Approach;
  backing: Backing;
  timing: Timing;
  /** Who took it well and who bristled, by player id; a shrug is left out (most of a room), so the log stays small. */
  outcomes: { lands: number[]; bristles: number[] };
  /** The leader who said it, or the man called out. */
  speaker?: number;
  moment?: Moment;
  /** What it was about: a feud met about once isn't trouble again. */
  topic?: MeetingTopic;
  /** The room's read when it was held, when it was in trouble (Split or Down). */
  word?: 'Split' | 'Down';
  /** Your team: the players whose trouble was a contract, which the coach could not promise (his plan says so). */
  owed?: number[];
}

/** What the head coach (or the crisis) puts in front of you: only the choices that fit right now. */
export interface MeetingSuggestion {
  clock: number;
  scope: MeetingScope;
  kind: MeetingKind;
  moment?: Moment;
  topic: MeetingTopic;
  approaches: Approach[];
  backings: Backing[];
  /** Empty for a moment: it sets its own. */
  timings: Timing[];
  named: number[];
  /** The men each commitment would name (`named` is all of them, for the letter). */
  namedFor?: Partial<Record<Exclude<Backing, 'words'>, number[]>>;
  /** The man driving it (a stirring voice). */
  driver?: number;
  /** The leader who could say it. */
  leader?: number;
  /** You asked for it (from the Locker Room): his letter answers your ask. */
  asked?: boolean;
}

/** A club's meetings: this season's log, open commitments, the one waiting on you. */
export interface TeamMeetings {
  log: MeetingRecord[];
  open: Commitment[];
  pending?: MeetingSuggestion;
  /** This league year's moments already offered (`2026:camp`, `2026:newCoach:41`): each comes once, held or skipped. */
  moments?: string[];
  /** The clock of the last suggestion: one a week at most. */
  lastOffer?: number;
  /** The rooms reading Split or Down when the coach last looked: trouble is a room turning, not one staying, that way. */
  reads?: Partial<Record<CoachRoom, 'Split' | 'Down'>>;
  /** The rooms doubting their coordinator when the coach last looked (L4): trouble is a room turning, not staying. */
  doubts?: CoachRoom[];
  /** Feuds the coach has seen start this league year (`2026:12-40`): each is trouble once. */
  feuds?: string[];
  /** When each room (or the team) was last offered a trouble meeting, held or not: its cooldown runs from there. */
  offeredAt?: Partial<Record<MeetingScope, number>>;
  gmAddressSeason?: number;
  /** This league year's commitments as they closed: what the season's-end report tells. */
  settled?: {
    clock: number;
    scope: MeetingScope;
    backing: Exclude<Backing, 'words'>;
    kept: boolean;
    named: number[];
    /** Who made it: your address to the team ('gm'), else the head coach's meeting. */
    by?: 'gm';
    /** A notice: the coordinator it was about. */
    coord?: number;
  }[];
  /** Last league year's meetings, kept past the log's clearing for the re-sign window's report. */
  lastYear?: { season: number; held: number; settled: NonNullable<TeamMeetings['settled']> };
}

/** How a club answers him. */
export type TalkReply = 'promise' | 'reassure' | 'firm';

/** His talks with his club: an open ask, the last answer, an open promise, and what he remembers (`playerTalks.ts`). */
export interface Talk {
  /** The club this record is with: leaving it breaks an open promise and clears the record. */
  club: number;
  /** He's asked and not been answered yet (your club only: an AI GM answers at once). */
  ask?: { cause: TalkCause; at: number };
  /** The clock his mood first read Poor or worse in the current run (cleared when it lifts). */
  downSince?: number;
  /** The season he last asked where he stands in a slump (`formCase`): once a man a season. */
  form?: number;
  /** The last answer, when, and the ask it answered: the eight-step quiet after it, and what the letter shows. */
  answered?: {
    reply: TalkReply | 'ignored';
    at: number;
    ask: number;
    cause?: TalkCause;
    /** The losing answered by asking him to lead the room: `reply` is 'reassure', the words differ. */
    lead?: true;
    /** A benched ask's own answer (`benching.ts`); `reply` holds the nearest of the three. */
    bench?: 'backIn' | 'thisWeek' | 'earn' | 'his' | 'yours' | 'compete';
  };
  /**
   * An open promise. A snaps promise counts its games: `role` asked for, `left` games to keep it in, `games` and `snaps`
   * since it was made, and where his club's games and his snaps stood at the last check (`seen`). A deal promise is
   * `due` at a clock.
   */
  promise?: {
    kind: 'snaps' | 'deal';
    made: number;
    due?: number;
    role?: number;
    left?: number;
    games?: number;
    snaps?: number;
    seen?: { season: number; games: number; snaps: number };
    /** A promise made to end a dispute (G4): broken, the dispute starts again at once. */
    dispute?: DisputeKind;
  };
  /** A talk that ended badly (ignored, firm, a promise broken): about what, when, the Very poor steps since, and the
   * dispute it followed when one ended without a deal, and `now` when a promise made to end one broke: it starts again
   * at once (G4). */
  sour?: { cause: TalkCause; at: number; run: number; after?: DisputeKind; now?: true };
  /** Reassurances this league year; promises kept and broken that he still remembers. */
  reassured?: number;
  kept?: number;
  broken?: number;
}

export interface Morale {
  /** −10…+10, the slow part of his mood; the words are bands of it plus his live jolts. */
  level: number;
  /** Recent big moments, newest last; at most four (absent: none). `at` is morale's clock when it landed. */
  jolts?: { kind: MoraleJolt; size: number; at: number }[];
  /** This league year's events already felt (`captain`, `snub:12`…), so none jolts him twice. */
  seen?: string[];
  /** The APY of the last deal he was seen on, to tell a raise when he signs. */
  apy?: number;
  /** His talks with his club (G3); absent for most players. */
  talk?: Talk;
  /** An open hold-in, holdout or trade request (G4, `disputes.ts`). */
  dispute?: Dispute;
  /** How his last dispute ended, for the letters. */
  disputeEnd?: { kind: DisputeKind; since: number; how: DisputeHow; at: number };
  /** Back after missing camp: the first regular-season week he's back (rust that week and the next). */
  rust?: { season: number; week: number };
  /**
   * A holdout who reported to your full 53: he waits on the Reserve/Did Not Report list until there's room, as a man
   * back from reserve does (your staff never cuts to make it).
   */
  reported?: true;
}

/** A year of development on its way: the roll's inputs (its targets come back from the seed) and what has landed so far. */
export interface DevYear {
  /** League year it was rolled in (he was a year younger than he is now). */
  season: number;
  /**
   * The roll's inputs (`DevContext`): last season's games played (`share` instead when it wasn't a whole
   * number of games), and his coaches' effect at the time, kept only where the roll read it: the growth
   * rate under 26, the decline effects (physical, technical, mental) once a family of his is fading.
   */
  games?: number;
  share?: number;
  rate?: number;
  decline?: number[];
  bodyAs?: Position;
  /** The ceiling the year was rolled with, under 26 (a settle during the year moves only the next roll). Missing before v57. */
  potential?: number;
  /** His mood's tilt on a growth year so far (G2, `MOOD_TILT`), four places; absent at 0. */
  mood?: number;
  /** The development rules it was rolled under (`DEV_RULES`, v100); absent on a year from an older save: v1. */
  rules?: 2;
  /** Share of the year released so far (0–1). */
  done: number;
  /** Integer change applied so far to each rating, in `ATTRIBUTES` order; trailing zeros are dropped (missing = 0). */
  applied: number[];
}

/** A position-learning plan. Nothing here is ever shown for another team's player. */
export interface Learning {
  to: Position;
  /** Learning-weeks banked (`training.ts`); ready when it reaches the move's weeks. */
  done: number;
  /** Hidden pace, 0.85–1.15, rolled once when the plan starts. */
  pace: number;
  /** League year it started. */
  since: number;
  /** The team teaching him: a trade or release ends the plan. */
  teamId: number;
  /** Why his team started it (`training.ts`), shown in the news when he moves. */
  why?: MoveReason;
  /** Reserved for mentoring (docs/TRAINING.md §8): the veteran helping him learn. Unused. */
  mentor?: number;
}

/**
 * Why a team teaches a player a new position. A move needs one: "he's a little better there" isn't a
 * reason to spend a year teaching him (`training.ts`, `motivesFor`).
 */
export type MoveReason = 'hole' | 'nextYear' | 'scheme' | 'upside' | 'reps' | 'age' | 'upgrade' | 'build';

/** A position change, made on cut-down day of league year `season`. */
export interface PositionMove {
  season: number;
  from: Position;
  to: Position;
}

export type InjurySeverity = 'minor' | 'moderate' | 'severe' | 'career-threatening';

/**
 * What a player does about an injury besides resting (the default, no entry): a pain injection to
 * play through a minor one, protective gear to come back early, or a fast-track to heal sooner.
 * Which ones an injury allows, and what each costs: `injuries.ts`, `docs/INJURIES.md`.
 */
export type TreatmentId = 'injection' | 'brace' | 'fastTrack';

/** A current injury. The engine knows `weeksRemaining`; screens show the medical staff's estimate. */
export interface Injury {
  /** Key into `INJURY_TYPES` (injuries.ts). */
  type: string;
  severity: InjurySeverity;
  /** Weeks he will still miss (each week of the calendar takes one off, games or not). */
  weeksRemaining: number;
  /** The medical staff's estimate of `weeksRemaining`, low to high; it counts down with it. */
  estimate: [number, number];
  /** When it happened (week 0 = the offseason). */
  season: number;
  week: number;
  /** In a game or on the practice field. */
  where: 'game' | 'practice';
  /** The treatment he agreed to, if any (absent = resting it). */
  treatment?: TreatmentId;
  /** In protective gear: weeks still to sit before he can play in it (absent or 0 = playing). */
  braceWait?: number;
  /** In protective gear: rating points he plays down on until it heals (the engine reads it in `skill`). */
  braceCost?: Partial<Record<Attribute, number>>;
  /** A concussion: in the protocol, cleared by a weekly draw instead of a set layoff. */
  protocol?: ConcussionProtocol;
}

/**
 * The concussion protocol (`injuries.ts`, concussions): a bag of marbles built from his concussion
 * history, one drawn each week, never put back. An all-clear ends it; a week with symptoms doesn't;
 * a setback brings the symptoms back (two more of them go in).
 */
export interface ConcussionProtocol {
  clear: number;
  symptoms: number;
  setbacks: number;
  /** The week of his latest setback, if he has had one. */
  setbackWeek?: number;
  /** Sit him one more week once he's cleared (his team's call). */
  hold?: true;
  /** He shut himself down for the season to think about his future: no tests, back next year. */
  shutdown?: true;
}

/** One injury in a player's history. */
export interface InjuryRecord {
  type: string;
  severity: InjurySeverity;
  season: number;
  week: number;
  /** Weeks it was expected to cost when it happened. */
  weeks: number;
  /** Physical ratings it cost him for good, if any. */
  scar?: Partial<Record<Attribute, number>>;
  /** An old injury made worse by playing through it. */
  aggravated?: true;
  /** Healed on a fast-track: back sooner, and likelier to go again in his first weeks back. */
  fastTracked?: true;
  /** A concussion: his team held him a week after the protocol cleared him (counted in `weeks`). */
  held?: true;
}

/** Combine results. A missing drill means he skipped it. */
export interface Combine {
  /** Arm length and hand size, inches. */
  arms: number;
  hands: number;
  /** 40-yard dash and the agility drills, seconds. */
  forty?: number;
  shuttle?: number;
  cone?: number;
  /** 225 lb bench press, reps. */
  bench?: number;
  /** Vertical and broad jump, inches. */
  vertical?: number;
  broad?: number;
}

/** How a player left a club. */
export interface Departure {
  teamId: number;
  season: number;
  how: 'cut' | 'traded' | 'walked';
}

/** A friendship or a feud with another player; a feud an event started remembers what started it. */
export interface Tie {
  kind: 'friend' | 'feud';
  with: number;
  since: number;
  why?: 'benched' | 'snubbed';
}

/** How an agent does business (`agents.ts`): his tactics and words, never his client's price. */
export type AgentStyle = 'pushy' | 'steady' | 'friendly';

/** What an agent remembers of your dealings with his clients (`agentMemory.ts`). */
export type AgentMomentKind =
  | 'paidUp'
  | 'fair'
  | 'squeezed'
  | 'lowball'
  | 'brokeOff'
  | 'promiseKept'
  | 'promiseBroken'
  | 'tagged'
  | 'cutSoon'
  | 'tradedSoon'
  | 'wentAround';

export interface AgentMoment {
  kind: AgentMomentKind;
  playerId: number;
  season: number;
  phase: Phase;
  /** A second tag in a row: it counts twice. */
  double?: true;
}

/** What kind of talk a contract thread is (spec 2026-12-15-contract-threads-and-agents, §3). */
export type ThreadKind = 'rookie' | 'extension' | 'resign' | 'tag' | 'option' | 'holdout' | 'direct';
/** How a contract thread ended. */
export type ThreadEnd = 'signed' | 'shelved' | 'broken' | 'declined' | 'closed';
/** Why an offer was answered the way it was (`makeOffer`), for the agent's words. */
export type OfferReason =
  | 'signed'
  | 'market'
  | 'problem'
  | 'brokenAlready'
  | 'broken'
  | 'insult'
  | 'years'
  | 'close'
  | 'apart'
  | 'short';
/** What one message in a thread does. */
export type ThreadMove =
  | 'open'
  | 'ask'
  | 'offer'
  | 'counter'
  | 'insult'
  | 'deal'
  | 'signed'
  | 'broken'
  | 'shelved'
  | 'deadline'
  | 'deadlinePassed'
  | 'noAnswer'
  | 'tense'
  | 'declined'
  | 'later'
  | 'notNow'
  | 'promise'
  | 'reassure'
  | 'firm'
  | 'letWalk'
  | 'tag'
  | 'option'
  | 'holdout'
  | 'leak'
  | 'direct'
  | 'fired'
  | 'rookie'
  | 'welcome'
  | 'guarantee'
  | 'noGuarantee'
  | 'takeHis'
  | 'stayAgent'
  | 'closed';

/** One message in a contract thread, as sent. */
export interface ThreadEntry {
  /** Morale's clock when it was sent. */
  at: number;
  from: 'agent' | 'player' | 'you';
  move: ThreadMove;
  /** An offer made or named in it. */
  offer?: Offer;
  /** The words as sent. */
  text: string;
}

/** A contract talk with one of your players, as an email thread (your team's only). */
export interface ContractThread {
  /** `ct:${season}:${playerId}:${n}` */
  id: string;
  playerId: number;
  /** The agent when it opened; null when he represents himself. */
  agentId: number | null;
  kind: ThreadKind;
  /** Who wrote first. */
  by: 'agent' | 'player' | 'you';
  /** Morale's clock when it opened. */
  opened: number;
  /** A date the agent set (morale's clock): past it the thread shelves. */
  deadline?: number;
  /** Your offers so far: three at most. */
  offers: number;
  end?: { how: ThreadEnd; at: number };
  entries: ThreadEntry[];
}

/** A player's agent: a named person with several clients, who remembers how you treated them. */
export interface Agent {
  id: number;
  firstName: string;
  lastName: string;
  woman?: true;
  style: AgentStyle;
  /** How big his business is: a few big agents hold many of the best players. */
  size: number;
  /** His dealings with your GM (`agentMemory.ts`). Absent: nothing yet. */
  withYou?: AgentMoment[];
}

/** An offer in contract talks: years, money a year and its structure. */
export interface Offer {
  years: number;
  /** Average per year, $K (bonus included). */
  apy: number;
  /** Share of the total paid as a signing bonus (0–1). */
  bonusPct: number;
  /** Share of the total guaranteed (bonus + guaranteed base), ≥ bonusPct. */
  gtdPct: number;
  voidYears: number;
}

export interface Personality {
  /** Agent greed: how far above market the opening ask sits. */
  greed: number;
  /** Discount for staying with the current team. */
  loyalty: number;
  /** How much a contender's pitch matters. */
  winning: number;
  /** Agent patience: how many lowball offers before talks break down. */
  patience: number;
}

/**
 * Hidden traits on the ratings scale (1–20, average 10.5). Each one moves something the player does:
 * see `traits.ts` for the hooks.
 */
export interface Traits {
  /** Work ethic: how much of his ceiling he reaches, and how well he keeps his game as he ages. */
  workEthic: number;
  /** Body clock: when the decline starts and how steep it is, and how long he lasts. */
  durability: number;
  /** Composure under the whistle (high = calm): linemen with a short fuse draw more flags. */
  temperament: number;
  /** Injury resistance (high = rarely hurt): soft tissue and bone that hold up to a season of hits. */
  injuryResistance: number;
  /** Natural fitness: how much condition a game takes, how fast it comes back, and how well he heals. */
  naturalFitness: number;
  /** Versatility: how well he plays away from his own position, and how fast he learns a new one (`familiarity.ts`). */
  versatility: number;
  /** Leadership: how much the room follows him (mentoring, captains, calming a feud). */
  leads: number;
  /** Poise: how he holds up when it counts (the pressure habits in his marble bag). */
  poise: number;
  /** Controversy: how readily he says it out loud (feuds, speaking out). */
  controversy: number;
  /** Sportsmanship: how clean he plays (roughing, unnecessary roughness, face masks). */
  sportsmanship: number;
}

export type StaffRole = 'director' | 'collegeScout' | 'proScout';
/** A known appointment boundary; weeks are the next game week, and 0 in the offseason. */
export interface CareerDate {
  season: number;
  phase: Phase;
  week: number;
}

export interface StaffAppointment {
  teamId: number;
  role: StaffRole;
  start: CareerDate;
  end?: CareerDate;
  reason?: 'released' | 'promoted' | 'gm';
}
/** Position groups a scout can specialise in. Kickers and punters are the Director's job. */
export type ScoutFocus = 'skill' | 'line' | 'front' | 'back';

/** A member of a front office's scouting department (or a candidate on the market). */
export interface Staff extends PortraitGeneration {
  id: number;
  firstName: string;
  lastName: string;
  role: StaffRole;
  /** Set once at creation with the name (`newIdentity`), so the name, the avatar and the text agree. Absent = a man. */
  woman?: true;
  /** The parts of his look you changed (`StaffEdit`); unset, all his own. */
  look?: StaffEdit;
  age: number;
  /** Reading what a player is today (1–20). */
  evaluation: number;
  /** Reading what a player will become (1–20). */
  projection: number;
  /** Scouts only: the position group he knows best. */
  focus?: ScoutFocus;
  /** null = on the market. */
  teamId: number | null;
  /** League years he has sat on the market unhired (counted at each new league year; absent on a staff). Three and he's gone. */
  idle?: number;
  /** Salary in $K per league year, through the end of league year `through`. null while on the market. */
  contract: { salary: number; through: number } | null;
  /** Only appointments observed by this save; promotions preserve the same person's history. */
  appointments?: StaffAppointment[];
}

/** Severance owed to a dismissed staff member, charged to that league year's staff budget. */
export interface StaffSeverance {
  season: number;
  amount: number;
  name: string;
}

/** An owner's promise to keep a particular person in a particular coaching chair. */
export interface OwnerCoachMandate {
  coachId: number;
  role: CoachRole;
  room?: CoachRoom;
  issued: CareerDate;
  through: number;
  reason: string;
}

export type CoachRole = 'headCoach' | 'offCoord' | 'defCoord' | 'positionCoach' | 'strengthCoach' | 'stCoord';
/** Position rooms, each with its own coach. Kickers and punters have none: the special teams coordinator coaches them. */
export type CoachRoom = 'QB' | 'RB' | 'WR' | 'OL' | 'DL' | 'LB' | 'DB';

/**
 * How a play-caller likes to call a game, −1…1 (0 = league average). Style, not skill: it changes the
 * mix, never the execution. It belongs to the coach, so it moves with him when he changes jobs.
 */
export interface CoachStyle {
  /** Passes more (+) or runs more (−) than the situation calls for. Offensive coordinators (they call the plays). */
  passLean?: number;
  /** Goes for it on fourth down more (+) or kicks more (−). Head coach. */
  fourthDown?: number;
}

/** A season in one role: future midseason promotions can produce several rows in the same year. */
export interface CoachSeason {
  season: number;
  teamId: number;
  role: CoachRole;
  room?: CoachRoom;
  /** Exact results in this role. Absent on legacy seasons, whose team record is used instead. */
  record?: ServiceRecord;
}

/** Results credited as games finish, so a departure cannot erase a partial season. */
export interface ServiceRecord {
  fromWeek: number;
  throughWeek: number;
  regular: { w: number; l: number; t: number };
  playoffs: { w: number; l: number; round: PlayoffRound } | null;
  champion: boolean;
}

/** A member of a team's coaching staff (or a candidate on the market). */
export interface CoachGameReport {
  /** At most four accepted late-game calls, independent of replay retention and habit modifiers. */
  defensiveDecisions?: {
    quarter: number;
    clock: number;
    down: number;
    distance: number;
    call: 'base' | 'runD' | 'passD' | 'blitz';
    outcome: 'fourthDownStop' | 'turnover' | 'touchdownAllowed';
    text: string;
    marginBefore: number;
    marginAfter: number;
  }[];
  coachId: number;
  name: string;
  role: CoachRole;
  teamId: number;
  opportunities: Partial<Record<CoachQuirkId, number>>;
  choices: Partial<Record<CoachQuirkId, number>>;
  uses: Partial<Record<CoachQuirkId, number>>;
  events: { quirk: CoachQuirkId; quarter: number; clock: number; text: string; outcome?: string }[];
}
export interface CoachAdvice {
  /** Durable publication stamps survive mail deletion and history trimming. */
  noted?: Partial<Record<'offer' | 'followup' | 'revisit', number>>;
  review?: { week: number; promising: boolean; adopted: boolean };
  revisit?: { week: number; text: string };
  season: number;
  week: number;
  coachId: number;
  coachName: string;
  position: Position;
  playerId: number;
  playerName: string;
  aheadId: number;
  aheadName: string;
  reason: string;
  applied: boolean;
  baselineGames: number;
  baselineStats?: StatLine;
  resolved?: string;
}

/** A coach's character (`coachTraits.ts`): hidden, 1–20, shown only in words. */
export interface CoachTraits {
  /** Whether he goes after the step up, or stays put; whether a fired head coach waits for another or steps down. */
  ambition: number;
  /** How hard he answers his old boss's call, and how readily he re-signs (a little cheaper) with his club. */
  loyalty: number;
  /** Coordinators: how far he bends to his head coach's plan. */
  adaptability: number;
  /** Head coaches: a disciplinarian draws fewer flags and runs a quieter room; a player's coach the reverse. */
  discipline: number;
}

/** `CoachTraits` as a save stores it (`packTraits`): ambition, loyalty, adaptability, discipline. */
export type CoachTraitsPacked = [ambition: number, loyalty: number, adaptability: number, discipline: number];

export interface Coach extends PortraitGeneration {
  teachingBlock?: string;
  teachingNote?: {
    season: number;
    week: number;
    playerId: number;
    playerName: string;
    habit: QuirkId;
    coachName: string;
    receptive: boolean;
  };
  quirks?: Partial<Record<CoachQuirkId, number>>;
  quirkBag?: Record<string, number>;
  quirkEvidence?: Partial<Record<CoachQuirkId, number>>;
  quirkLog?: { id: CoachQuirkId; grip: number; from?: number; season: number; week: number }[];
  quirkOrigin?: { id: CoachQuirkId; playerId: number; source: string };
  quirkYear?: number;
  quirkWeek?: string;
  quirkIntroduced?: string[];
  id: number;
  firstName: string;
  lastName: string;
  role: CoachRole;
  /** Position coaches only: the room he runs. */
  room?: CoachRoom;
  age: number;
  /** Youth development (1–20): how fast players under 26 grow toward their ceiling. */
  youth: number;
  /** Veteran care (1–20): how gently players past their prime decline. */
  veterans: number;
  /** Head coaches (fourth downs) and offensive coordinators (run/pass): how they call a game. */
  style?: CoachStyle;
  /** Coordinators: the offense, or the front and coverage, they run (see `schemes.ts`). */
  scheme?: CoachScheme;
  /** null = on the market. */
  teamId: number | null;
  /** League years he has sat on the market unhired (counted at each new league year; absent on a staff). Three and he's gone. */
  idle?: number;
  /** League year he joined his current team (tenure). */
  since?: number;
  /** His last job, for the market ("Head coach, NYX: fired after 3–14"). */
  lastJob?: string;
  /** Observed service by season, team and role; legacy rows look up the team's historical record. */
  career?: CoachSeason[];
  /** Pre-league years on a founding coach's staff (`trees.ts`), kept apart from `career` so no record counts them. */
  pastUnder?: { coachId: number; role: CoachRole; seasons: number }[];
  /** A temporary leadership appointment; conversion to permanent is always explicit. */
  interim?: boolean;
  /** An interim head coach promoted from a coordinator chair still runs it until the offseason. */
  actingAs?: 'offCoord' | 'defCoord';
  /** A head coach runs a side whose coordinator chair is empty, unless his team switched it off for that side. */
  coverOff?: ('offCoord' | 'defCoord')[];
  /** Head coaches: his word with the room, −1…1, hidden (`meetings/credibility.ts`); unset reads as 0. */
  credibility?: number;
  /** Whoever runs a side (a coordinator, or a head coach covering): each room's belief in him, −1…1, hidden (`belief.ts`). */
  belief?: Partial<Record<CoachRoom, number>>;
  /** A new head coach's first meetings land a little easier while this counts down. */
  newVoice?: number;
  /** Observed interim takeovers survive dismissal, permanent hiring and retirement. */
  interimAppointments?: { season: number; teamId: number; week: number }[];
  /** A former player: his playing career is that player's record in `league.players`. */
  playerId?: number;
  /** The parts of his look you changed (`StaffEdit`), over his player face if he played; unset, all his own. */
  look?: StaffEdit;
  /** Salary in $K per league year, through the end of league year `through`. null while on the market. */
  contract: { salary: number; through: number } | null;
  /** His character (`coachTraits.ts`), packed as [ambition, loyalty, adaptability, discipline] to keep saves small; a
   * coach without it reads as typical. Read through `traitOf`. */
  traits?: CoachTraitsPacked;
  /** The league year a fired head coach stepped down to coordinate: no head coach's talks for him that offseason. */
  steppedDown?: number;
}

export type MedicRole = 'doctor' | 'physio' | 'scientist';

/** A member of a team's medical staff (or a candidate on the market). Ratings are public, like coaches'. */
export interface Medic extends PortraitGeneration {
  id: number;
  firstName: string;
  lastName: string;
  role: MedicRole;
  /** Set once at creation with the name (`newIdentity`), so the name, the avatar and the text agree. Absent = a man. */
  woman?: true;
  /** The parts of his look you changed (`StaffEdit`); unset, all his own. */
  look?: StaffEdit;
  age: number;
  /** Physiotherapy (1–20): rehab that gets injured players back sooner. */
  physio: number;
  /** Sports science (1–20): load management that keeps players fresh and off the table. */
  science: number;
  /** null = on the market. */
  teamId: number | null;
  /** League years he has sat on the market unhired (counted at each new league year; absent on a staff). Three and he's gone. */
  idle?: number;
  /** League year he joined his current team (tenure). */
  since?: number;
  lastJob?: string;
  /** Salary in $K per league year, through the end of league year `through`. null while on the market. */
  contract: { salary: number; through: number } | null;
}

export interface Conference {
  name: string;
  abbrev: string;
}

export interface Division {
  name: string;
  conference: number;
}

export type DepthChart = Record<Position, number[]>;

/** A player lined up at another position: where, and who put him there. */
export interface PlayingAt {
  pos: Position;
  by: 'staff' | 'user';
  /** When staff lined him up there (its cover note to you is filed once per move). */
  since?: { season: number; week: number };
}

export interface JobQuestion {
  pos: Position;
  holder: number;
  other?: number;
  since: number;
  asked?: number[];
  paused?: true;
  /** "Back in next week": owed his next available game. */
  promise?: { to: number; at: number };
  /** "Just this week". */
  soft?: { to: number; at: number };
  /** The answer it was given, and when (none: nobody has told them). Cleared when a word given to it is broken. */
  answered?: { reply: 'backIn' | 'thisWeek' | 'earn' | 'his' | 'yours' | 'compete'; at: number; by: number };
  /** Starts in a row the holder has made since he sat: three settle it his way, as three earn the other man the job. */
  back?: number;
}

export interface Team {
  /** Trouble waiting on your ruling, and whether the head coach rules on it (`conduct.ts`). */
  conduct?: { pending?: { playerId: number; kind: ConductKind; clock: number }[]; byCoach?: true };
  /**
   * Who holds a starting job at each position, kept by `benching.ts`: set on cut-down day, earned by three starts in a
   * row, cleared at the new league year. At your club, `out`: he was out at a kickoff (his injury count then, which
   * keys the coach's reminder), kept until he starts; `cleared`: the step he could play again after it (his grace runs
   * from it); `reminded`: you chose Leave it on that reminder.
   */
  jobs?: {
    held: Record<number, { pos: Position; since: number; out?: number; cleared?: number; reminded?: number }>;
    runs?: Record<number, number>;
    questions?: JobQuestion[];
  };
  /**
   * Who started this week, read from the chart at kickoff (not from snaps). `at`: the position each started at;
   * `out`: job-holders who could not play at kickoff (so a man healed or hurt by week's end is read as he was).
   */
  kickoff?: { week: number; ids: number[]; at?: Record<number, Position>; out?: number[] };
  /** The season you confirmed your lineup for. */
  lineupSet?: number;
  /** What you last told the club about the losing, so a man asking inside `LOSING_GAP` steps is answered the same. */
  losingAnswer?: { team?: { reply: 'reassure' | 'firm'; at: number } };
  /** Rooms whose belief in their coordinator fell past the warning line after a bad game in the last step (L4). */
  beliefFell?: { clock: number; rooms: CoachRoom[] };
  coachAdvice?: CoachAdvice[];
  /** Season-long suppression is independent of the six readable threads and the coach who proposed them. */
  coachAdviceMemory?: {
    season: number;
    players: number[];
    pairs: string[];
    positions: Partial<Record<Position, number>>;
  };
  id: number;
  city: string;
  name: string;
  abbrev: string;
  conference: number;
  division: number;
  colors: [string, string];
  /** The club's helmet, copied from its seed; absent (a mod's club), the avatar builds one from `colors`. */
  helmet?: HelmetDesign;
  /** Its special uniforms, copied from `data/uniforms.ts`; absent (a mod's club), built from `colors`. */
  uniforms?: ClubUniforms;
  depthChart: DepthChart;
  /** The kick and punt returners the user picked (player ids); unset, the lineup picks the best backup. */
  returners?: { kr?: number; pr?: number };
  /** If true the depth chart is rebuilt from ratings before every game. */
  autoDepth: boolean;
  /**
   * Players lined up away from their own position ("Play at…"), by player id: where, and whether the user or the
   * staff put him there (staff sends its own back once the position is healthy). Kept by auto-sort too.
   */
  playingAt?: Record<number, PlayingAt>;
  /** Dead money charged to this team, by league year. */
  deadMoney: DeadMoney[];
  /** Unused cap rolled over from the previous league year, in $K. */
  carryover: number;
  /** Post-June 1 release designations used this league year (max 2). */
  postJune1Used: number;
  /** Player franchise-tagged this league year, if any. */
  taggedId?: number | null;
  /** AI general manager tendencies (the user's team keeps one too, unused). */
  gm: GmTraits;
  /** Persistent person currently running this front office; null only during an appointment transition. */
  gmId: number | null;
  /**
   * Owner's spending on football staff relative to the league norm (the user's is 1): scales both the
   * scouting and the coaching budget. Staff pay is not on the cap.
   */
  staffBudgetMult: number;
  staffDead: StaffSeverance[];
  /** League year the team last finished over its coaching budget: the owner won't go over again the year after. */
  coachOverspent?: number;
  /** Severance owed to dismissed coaches, charged to the coaching budget. */
  coachDead: StaffSeverance[];
  /** Coaches this club let go this year are excluded from its own immediate replacements. */
  coachDepartures?: { season: number; ids: number[] };
  /** Promises follow the club, including when its GM changes. Expired promises remain on file. */
  ownerMandates: OwnerCoachMandate[];
  /** Makes opening-year owner decisions idempotent across saves and repeated calendar calls. */
  ownerReviewSeason?: number;
  leadershipReview?: LeadershipReview;
  leadershipWeek?: { season: number; week: number };
  /** The owner's patience and the heat on the GM and head coach (`ownerBag.ts`). */
  ownerBag?: OwnerBag;
  /** Severance owed to dismissed medical staff, charged to the medical budget. */
  medicalDead: StaffSeverance[];
  /** False when the user manages injuries by hand (IR moves, replacements). AI teams always delegate. */
  autoInjuries?: boolean;
  /** Practice squads: false when you run the squad yourself (refills, call-ups, futures). Absent: your staff does. */
  autoSquad?: false;
  /** Injured-reserve return designations used, by league year (`IR_RETURNS` per season). */
  irReturns?: Record<number, number>;
  /**
   * Position moves (`training.ts`). `coachesDecide`: the coaches start their own suggestion (the user's
   * team only; AI teams always do). `passed`: suggestions turned down, player id → league year.
   */
  training?: { coachesDecide?: boolean; passed?: Record<number, number> };
  /** You pair your own mentors; without it your position coaches do. */
  mentoringByYou?: true;
  /** The captains named at camp. */
  captains?: { season: number; offense: number; defense: number; specialTeams: number };
  /**
   * Your interim head coach, waiting on your call in the re-sign window (`leadership.ts`): the owner asks before he
   * offers the job. `lean` is what the owner does if the window closes with no answer (hidden).
   */
  interimCall?: { season: number; coachId: number; lean: boolean };
  /** Expiring players you've decided to let walk this re-sign window (`setLettingWalk`). */
  lettingWalk?: { season: number; ids: number[] };
  /**
   * Where the front office sees itself (`trade/plans.ts`) and the league year it got there: kept so
   * a team on the line doesn't flip between buying and selling from one week to the next.
   */
  stance?: { mode: Stance; since: number };
  /** Team meetings (L2, `meetings/`). */
  meetings?: TeamMeetings;
}

/** Contend, bubble, retool or rebuild: it decides who buys and who sells. */
export type Stance = 'contend' | 'bubble' | 'retool' | 'rebuild';

/** What one side of a trade sends. */
export interface TradeSide {
  teamId: number;
  players: number[];
  picks: number[];
  /**
   * Salary it keeps paying ($K of this season's base still owed, by player): booked as its dead
   * money, taken off the buyer's base. Never below the minimum the player is owed.
   */
  retain?: Record<number, number>;
}

/** What a trade was, for the news: a contender's rental, a rebuilder's sale, a star, a swap, a cap dump, next year's pick for this year's. */
export type DealKind =
  | 'rental'
  | 'buy'
  | 'sale'
  | 'star'
  | 'swap'
  | 'dump'
  | 'futureSwap'
  | 'cutdown'
  | 'casualty'
  /** A pick moved during the draft. */
  | 'draft'
  | 'user';

/** One player's exam by the buyer's doctor (`trade/physicals.ts`); `note` is the doctor's words. */
export interface Physical {
  playerId: number;
  result: 'passed' | 'failed' | 'concerns' | 'rehab';
  note: string;
}

/** A trade with its assets, kept for trade trails and the market's memory (the transaction log keeps only text). */
export interface TradeRecord {
  season: number;
  phase: Phase;
  week: number;
  sides: [TradeSide, TradeSide];
  kind: DealKind;
  /** Players their new team extended on arrival (the trade-and-extend), with the deal each was traded on. */
  extended?: { playerId: number; tradedOn: Contract }[];
  /** The players' physicals, when any were flagged. */
  physicals?: Physical[];
}

/** A front office watching another team's player: interest builds over market moments and fades when nothing comes of it. */
export interface TradeInterest {
  teamId: number;
  playerId: number;
  /** 1 watching, 2 asking around, 3 ready to deal. */
  level: number;
  /** The market moment it was last raised (`TradeMarket.moment`). */
  at: number;
}

/** One player on the GM's watch list: when it was added and by whom (you, or the director's starting ten). */
export interface WatchEntry {
  playerId: number;
  added: { season: number; week: number };
  by: 'you' | 'director';
}

/** Public talk about the market, from what front offices are really doing (see `trade/market.ts`). */
export interface Rumor {
  id: string;
  season: number;
  phase: Phase;
  week: number;
  kind: 'shopping' | 'interest' | 'wantsOut';
  teamIds: number[];
  playerId: number;
  text: string;
}

/** Your say on one of your players: never asked about, or on the block (absent: available). */
export type TradeStatus = 'untouchable' | 'listed';

/**
 * An AI team's offer to the user (`trade/offers.ts`). `sides[0]` is the AI team's, `sides[1]` yours.
 * It stays open until you next advance the calendar (play a week, take an offseason step).
 */
export interface TradeOffer {
  id: number;
  teamId: number;
  sides: [TradeSide, TradeSide];
  /** What the deal is; an enquiry carries no package ("Is your CB available?"). */
  kind: DealKind | 'enquiry';
  /**
   * Why he called: he wants your player, he's selling one you need, he needs cap room, he's answering your shop or
   * your counter, he wants to move up to your pick on the clock (`draft`), or his price for his pick (`ask`).
   */
  reason: 'bid' | 'pitch' | 'dump' | 'enquiry' | 'shop' | 'counter' | 'draft' | 'ask';
  season: number;
  phase: Phase;
  week: number;
  /** The market moment it was made at (`TradeMarket.moment`). */
  moment: number;
  status: 'pending' | 'accepted' | 'declined' | 'answered' | 'expired' | 'withdrawn';
  /** The one line the card shows once it is resolved: what happened to it. */
  outcome?: string;
  /** Counters he'll still hear before he walks away; at 0 his counter is his final offer. */
  patience: number;
  final?: boolean;
  /** What he gives up in it, at the league's prices: an offer after a decline must beat it by 10%. */
  worth: number;
  /** The offer this counter answers. */
  replyTo?: number;
}

/** Your dealings with one AI GM: proposals this moment, who he won't ask about, the decline cooldowns, and talks he's called off. */
export interface TradeTalks {
  /** The market moment `asks` counts for. */
  moment: number;
  /** Your proposals to him this moment (about four, then he's done talking). */
  asks: number;
  /** Talks are off until this moment passes (a final offer turned down). */
  offUntil?: number;
  /** Players he won't ask about until a moment ("Not for sale", a declined offer), and the offer he'd have to beat. */
  cooldowns: Record<number, { until: number; worth: number }>;
}

/**
 * A deal of yours waiting on your decision after a physical flagged a player: your doctor's (you're
 * buying) or theirs (they're buying yours, and come back with `reduced`). It lapses when you advance.
 */
export interface TradeExam {
  sides: [TradeSide, TradeSide];
  aiId: number;
  kind: DealKind;
  tag?: string;
  exams: Physical[];
  by: 'yours' | 'theirs';
  reduced?: [TradeSide, TradeSide];
  /** The offer it came from, and the players you chose to release to make room. */
  offerId?: number;
  release?: number[];
}

/** The trade market's memory (`trade/market.ts`): what was traded, who is watching whom, what's being said, what's on your desk. */
export interface TradeMarket {
  /** Market moments so far (a week up to the deadline, an offseason step): interest fades by them. */
  moment: number;
  /** The last five league years of trades. */
  history: TradeRecord[];
  interest: TradeInterest[];
  /** The latest rumors, oldest first. */
  rumors: Rumor[];
  nextOfferId: number;
  /** Offers to you: the pending ones and the last 60 resolved. */
  offers: TradeOffer[];
  /** Your players' statuses (absent: available). */
  status: Record<number, TradeStatus>;
  /** Your dealings with each AI GM, by team id. */
  talks: Record<number, TradeTalks>;
  /** The moment each of your players was last shopped (once a moment). */
  shopped: Record<number, number>;
  /** A deal of yours waiting on your call after its physical. */
  exam?: TradeExam;
  /** The pick (id) of yours the draft-day offers were last made for: once a pick. */
  clockPick?: number;
  /** The pick (id) you last shopped on the clock. */
  shoppedPick?: number;
  /** The overall on the clock when you last called the teams ahead of you. */
  calledAhead?: number;
}

export interface DeadMoney {
  season: number;
  amount: number;
  playerId: number;
  note: string;
}

/** Numeric traits rather than scripted behaviour, so AI front offices disagree with each other. */
export interface GmTraits {
  archetype: string;
  /** Contention focus: values veterans now over picks later. */
  winNow: number;
  /** Willingness to restructure, push money into void years. */
  capAggression: number;
  /** Old-school pick chart (steep) vs analytics chart (flat). */
  pickChart: 'johnson' | 'analytics';
  /** Per-year discount on future draft picks (0.15–0.40). */
  futureDiscount: number;
  /** Pays its own stars early and is reluctant to trade them. */
  loyalty: number;
  /** Wants a bigger win in any trade. */
  stubbornness: number;
}

export interface GmAppointment {
  teamId: number;
  start: CareerDate;
  /** The last morale step when it began (`League.moraleAt`, what the meetings' `stepClock` reads): his club's meetings
   * at or before it were held before he came, so they file no letters. Absent before v88 or any morale step. */
  clock?: number;
  end?: CareerDate;
  interim: boolean;
  through: number;
  terms?: GmJobTerms;
  /** Generated opening-world tenure, without inventing prior game results. Not used by migrated saves. */
  priorSeasons?: number;
  reason?: 'dismissed' | 'expired' | 'retired' | 'permanent';
}

export interface GmSeason {
  season: number;
  teamId: number;
  record?: ServiceRecord;
}

/** A GM's identity outlives any one club, including their former scouting career. */
export interface GeneralManager extends PortraitGeneration {
  id: number;
  firstName: string;
  lastName: string;
  nameEdited?: true;
  woman?: true;
  age: number;
  /** Stable across scouting promotions, team changes, unemployment and retirement. */
  appearanceId: string;
  /** The parts of his look you changed (`StaffEdit`); unset, all his own. */
  look?: StaffEdit;
  teamId: number | null;
  retired?: true;
  /** While employed, tendencies live in their club's `gm`; on departure they move here. */
  traits?: GmTraits;
  appointments: GmAppointment[];
  career: GmSeason[];
  /** Opening incumbents are supplied with the world; all later entrants come from scouting directors. */
  origin: 'opening' | 'director';
  scouting?: Staff;
  /** Hidden habits (`gmHabits.ts`): grip 2+ is active. Absent on an older save and on yours. */
  habits?: Record<string, HabitHold>;
  /** What he did with each habit, kept eight seasons; read to tell a year's use and how it worked out. */
  habitLog?: HabitMove[];
  /** This year's extra marbles by habit (or `fade:` habit), emptied by each offseason draw. */
  habitMarbles?: Record<string, number>;
  /** Moments with your GM (gmMemory.ts); absent until one happens. */
  withYou?: YouMoment[];
  /** His notable trades and signings, oldest first (`gmMoves.ts`); absent until one happens. */
  deals?: GmMove[];
}

export interface MoveSide {
  players: number[];
  /** Each pick as it was when traded: the rounds outlive `League.draftPicks`. */
  picks: { season: number; round: number }[];
}

/** A notable move on a GM's public record (`gmMoves.ts`): record-keeping, read only by SNN. */
export type GmMove =
  | {
      kind: 'trade';
      season: number;
      phase: Phase;
      week: number;
      teamId: number;
      otherId: number;
      gave: MoveSide;
      got: MoveSide;
    }
  | {
      kind: 'sign';
      season: number;
      phase: Phase;
      week: number;
      teamId: number;
      playerId: number;
      years: number;
      /** $K over the whole deal. */
      total: number;
    };

export type YouMomentKind = 'trade' | 'tookOffer' | 'ledOn' | 'finalNo';
export type TradeVerdictLater = 'heWon' | 'both' | 'youWon' | 'brokeDown' | 'even';

/** Something that passed between an AI GM and your GM (`gmMemory.ts`). */
export interface YouMoment {
  kind: YouMomentKind;
  season: number;
  phase: Phase;
  /** What moved to him. */
  got?: { players: number[]; picks: number[] };
  /** What he sent you. */
  gave?: { players: number[]; picks: number[] };
  /** How the deal looked to him when it closed. */
  atClose?: 'paidUp' | 'fair' | 'squeezed';
  /** How it looked a season later (absent until judged). */
  verdict?: TradeVerdictLater;
  /** A trade with a starter or a first-round pick in it counts more. */
  big?: boolean;
}

export interface HabitHold {
  grip: 1 | 2 | 3;
  /** Gun-Shy only: the position that burned him. */
  pos?: Position;
}

export interface HabitMove {
  habit: string;
  season: number;
  teamId: number;
  playerId?: number;
  pos?: Position;
  /** The move's own terms met the + condition (a sale that brought back a round 1-2 pick). */
  good?: true;
  /** His overall when logged (Sticks With His Young QB). */
  ovr?: number;
  resolved?: 1 | -1 | 0;
}

/** The owner's marble bag (`ownerBag.ts`). Heat belongs to the people named; a new face starts clean. */
export interface OwnerBag {
  /** The last finished season whose result went in. */
  season: number;
  calm: number;
  gm: number;
  coach: number;
  gmId: number | null;
  coachId: number | null;
}

export interface LeadershipReview {
  season: number;
  week: number;
  gmId: number;
  coachId?: number;
  outcome: 'back' | 'warning' | 'coachChange' | 'gmChange' | 'bothChange';
  /** Private instructions, visible only to the club's current GM. */
  reason: string;
}

export interface LeadershipEvent {
  id: number;
  date: CareerDate;
  teamId: number;
  kind:
    | 'gmDismissed'
    | 'gmRetired'
    | 'gmHired'
    | 'gmExtended'
    | 'coachDismissed'
    | 'coachInterim'
    | 'coachPermanent'
    | 'warning'
    | 'coachChange'
    /** A coordinator relieved in season (L4). */
    | 'coachRelieved';
  gmId?: number;
  coachId?: number;
  /** Confirmed public news or explicitly qualified reporting. Never the private instruction. */
  report: string;
  privateText?: string;
}

/** The Arena Gazette's tables (`gazette.ts`), saved with the column as they read when filed. */
export type GazetteUnit = 'epa' | 'pct' | 'perDropback' | 'rushSuccess' | 'pressureRate';
export interface GazetteRow {
  teamId: number;
  playerId?: number;
  name: string;
  value: number;
  rank: number;
}
export interface GazetteTable {
  title: string;
  unit: GazetteUnit;
  players?: true;
  /** Lower is better (a defense's numbers allowed). */
  lowerBetter?: true;
  /** The average of the clubs a team table ranks (the league, or the playoff field), for the mark on its bars. */
  avg?: number;
  rows: GazetteRow[];
}

/** One of the director's recommendations, as it read when filed. */
export interface AdviceRow {
  /**
   * 'draft': a prospect at one of our needs who should be there when we pick. 'asked': a free agent who let us know he
   * wants to join us (he thinks of us as home, or played well for one of our coaches).
   */
  kind: 'buy' | 'sell' | 'sign' | 'asked' | 'draft';
  playerId: number;
  /** His club when filed; null for a free agent. */
  teamId: number | null;
  name: string;
  position: Position;
  why: string;
  /** The director's ballpark: "likely a 4th", "about $8.5M a year". */
  price: string;
  /** For a sale: the club to open talks with (it asked about him, or it's buying). */
  partnerId?: number;
  /** For a draft option: the pick of ours he is an option at. */
  pick?: { overall: number; round: number };
}

export interface CarouselRow {
  group: 'out' | 'hired' | 'extended' | 'hotSeat' | 'coaches';
  teamId: number;
  gmId?: number;
  coachId?: number;
  name: string;
  line: string;
}

export interface GmJobOffer {
  teamId: number;
  through: number;
  expiresRound: number;
  incumbent?: boolean;
  /** The owner's offer to extend the user in the job he already holds: accept, or decline and go into the job market. */
  extension?: boolean;
  /** A quiet-year conditional offer replaces this incumbent only on acceptance. */
  replacesGmId?: number;
  terms?: GmJobTerms;
}

export interface GmJobTerms {
  expectation: string;
  staffing: string[];
}

/** Staff in their actual roles when a game began, independent of later employment changes. */
export interface GameManagement {
  home: { gmId: number | null; coaches: { id: number; role: CoachRole; room?: CoachRoom }[] };
  away: { gmId: number | null; coaches: { id: number; role: CoachRole; room?: CoachRoom }[] };
}

/** A compensatory pick earned in a league year's free agency, frozen at camp and awarded at the next new league year. */
export interface CompOwed {
  /** The league year of the free agency that earned it. */
  season: number;
  teamId: number;
  playerId: number;
  round: 3 | 4 | 5 | 6 | 7;
  apy: number;
  /** The team he signed with, kept so a letter a year on does not name wherever he plays by then. */
  to?: number;
}

export interface DraftPick {
  id: number;
  /** Draft year (the draft held in that league year's offseason). */
  season: number;
  round: number;
  originalTeamId: number;
  ownerId: number;
  /** Overall slot once the order is known. */
  overall?: number;
  /** A compensatory pick: awarded at the new league year for a free agent lost, last in its round. */
  comp?: true;
  /** The free agent it pays for (comp picks). */
  compFor?: number;
  /** What he signed for elsewhere, in $K a year: orders the comp picks of a round (best paid first). */
  compApy?: number;
  /** The team the lost player signed with, carried from `CompOwed.to`. */
  compTo?: number;
  /** The player taken with it, once used. */
  playerId?: number;
  /** Where the league consensus ranked that player in his class: reach or steal. */
  consRank?: number;
  /** Moved during the draft: who sent it and what it got (copied to the player it's used on). */
  moved?: PickDeal;
}

/** A pick traded during the draft: the team that sent it and what it got for it, as pick labels ("No. 18"). */
export interface PickDeal {
  from: number;
  got: string[];
}

/** A team's standing offer for a free agent in the race (`offseason/race.ts`). */
export interface RaceOffer {
  teamId: number;
  offer: Offer;
  /** The free-agency day it was placed or last changed. */
  day: number;
  /** The team's opening price for him ($K a year), kept across days: its raises stop short of a share above it. */
  first: number;
  /** Your offer ranked first when you placed or last raised it (`placeUserOffer`): on the last day that lead stands. */
  led?: boolean;
}

/** An agent's call that his player is about to sign elsewhere while your offer is behind. */
export interface RaceWarning {
  playerId: number;
  day: number;
  answered: boolean;
}

/** A free agent who chose in the race: where, on which day, how many offers he weighed and your place among them. */
export interface RaceResult {
  playerId: number;
  teamId: number;
  day: number;
  offers: number;
  userPlace: number | null;
  /** What your offer paid a year ($K) when he weighed it. */
  userApy?: number;
  /** The deal he signed, a year's pay over that year's cap (the offseason check's good and elite signings). */
  apyShare?: number;
  userDropped?: true;
}

/**
 * Free agency's race (`offseason/race.ts`): the standing offers by player, the day each first drew one (`since`), the
 * agents' warnings and the players warned about since you last led, and who chose where. `dropped`: players whose
 * offer of yours the race dropped (it no longer fit) and who haven't chosen yet, so their result says so; kept past
 * free agency's last day until the next race opens.
 */
export interface FaRace {
  season: number;
  offers: Record<number, RaceOffer[]>;
  since: Record<number, number>;
  warnings: RaceWarning[];
  warnedSinceLead: number[];
  results: RaceResult[];
  dropped?: number[];
  /** Why each of them was dropped: `cap` when you could no longer make it, `floor` when it fell under his walk-away. */
  droppedWhy?: Record<number, 'cap' | 'floor'>;
  /** The free-agency day each of them was dropped. */
  droppedOn?: Record<number, number>;
}

/** A user negotiation with a player (re-signing or free agency). Asks are derived, not stored. */
export interface Negotiation {
  playerId: number;
  teamId: number;
  /** Lowball offers left before the agent walks away (insults cost two). */
  patience: number;
  status: 'open' | 'broken';
  /** Talks broken off in this phase reopen in the next one. */
  brokenPhase?: Phase;
  message?: string;
}

export interface Transaction {
  season: number;
  phase: Phase;
  week: number;
  teamIds: number[];
  /**
   * The player the move is about: a signing, a re-signing or a tag (v90), a release, a pick or a position change (v96). Older entries have
   * none, and SNN's big-day editions skip an entry without one.
   */
  playerId?: number;
  /** Free agency's day when the move was made (`League.faDay`), set only in that phase: a release's alert is keyed by it. */
  day?: number;
  /** A free agent's signing: the team he walked from (compensatory picks, `offseason/comp.ts`). Never set on a release-and-sign, squad or waiver move. */
  from?: number;
  /** A free agent's signing: the average yearly pay of the deal, in $K, when `from` is set. */
  apy?: number;
  kind:
    | 'sign'
    | 'resign'
    | 'release'
    | 'waiver'
    | 'claim'
    | 'trade'
    | 'restructure'
    | 'tag'
    | 'option'
    | 'draft'
    | 'retire'
    | 'staff'
    | 'coach'
    | 'gm'
    | 'injury'
    | 'medical'
    | 'position'
    | 'elevation';
  text: string;
}

export type InboxCategory =
  | 'awards'
  | 'contracts'
  | 'retirement'
  | 'medical'
  | 'scouting'
  | 'matchup'
  | 'trades'
  | 'staff'
  | 'league';

/** Where a message's buttons go: a player's card, a team's roster, a game's box score, a front-office tab, the cap sheet or the standings. */
export type InboxAction =
  | { kind: 'player'; playerId: number }
  | { kind: 'team'; teamId: number }
  | { kind: 'game'; gameId: number }
  | { kind: 'resign' }
  | { kind: 'fa'; pos?: Position }
  | { kind: 'draft' }
  | { kind: 'coaches' }
  | { kind: 'gms' }
  | { kind: 'staff' }
  | { kind: 'medical' }
  | { kind: 'trades' }
  | { kind: 'cap' }
  | { kind: 'standings' }
  | { kind: 'locker' }
  | { kind: 'waivers' };

/** Public, event-time facts retained with a rookie checkpoint letter. */
export interface RookieReportRow {
  playerId: number;
  name: string;
  position: Position;
  round: number;
  pick: number;
  snaps: number | null;
  production: string;
  context: string;
  contributed: boolean;
}

export interface LeagueNewsReport {
  division: string;
  table?: 'division' | 'team' | 'yearOverYear';
  teamId: number;
  season: number;
  standings: { teamId: number; name: string; w: number; l: number; t: number; gap: number; streak: string }[];
  stats: { label: string; current: string; previous: string; currentRank: string; previousRank: string }[];
}

/** One table in a letter: a title, a line above it, and a row per player in the writer's words. */
export interface MailSection {
  title: string;
  lead?: string;
  columns?: string[];
  /**
   * 'people': a row a person, with his face (the weekly letter as it was filed before v95). 'letter': the head coach
   * writes it as a letter, each matter a paragraph, with answers on one line under what needs you. 'report': the
   * locker room report, a short list a block with no table (a room and its read, a player, or several in one line).
   */
  layout?: 'people' | 'letter' | 'report';
  rows: {
    playerId?: number;
    /** In column order, plain text; the first is the player's name when there is one. */
    cells: string[];
    /** A sentence under the row. */
    note?: string;
    /** The players a row's sentence names when it speaks for several at once (the locker room report's groups). */
    cast?: number[];
    /** The coach's words leading into the man's own, after his name: "came to see me about his contract." */
    lead?: string;
    /** A man still waiting on an answer: his name and his answers, under the section's one sentence. */
    compact?: true;
    /** A waiver claim the row offers (the waiver letter's wire). */
    claim?: { entryId: number };
    /** A practice squad man the row keeps or lets go (the futures letter): its button is drawn from the league as it is. */
    futures?: { playerId: number };
    /** An expiring player the row acts on (the contracts letter): its buttons are drawn from the league as it is. */
    contract?: { playerId: number };
    /** A player who spoke up (a step's players' letters): his answers are drawn from his talk record. */
    talk?: { playerId: number; clock: number };
    /** A player the row offers contract talks with (the promises reminder's deals). */
    negotiate?: { playerId: number };
    /** A position coach's face, for a room's row (the weekly letter). */
    coachId?: number;
    /** The coach's line on what came before with this man, above his quote (the weekly letter). */
    before?: string;
    /** The meeting request's choices, drawn from the suggestion waiting on you (`meetingCard`). */
    meeting?: { clock: number; scope: MeetingScope };
    /** A man's job question (the benching chain): his answers are drawn from the question as it stands (`benchCard`). */
    bench?: { playerId: number; clock: number };
    /** A starter cleared and not in his spot: Put him back and Leave it (`restoreCard`). */
    restore?: { playerId: number };
    /** Trouble waiting on your ruling (`conduct.ts`): Fine him, Sit him a game, Let it go, drawn from the team's pending list. */
    conduct?: { playerId: number; clock: number };
    /** His row speaks for the club's losing: the one answer goes to every man with an open ask (`answerRoomTalk`). */
    talkRoom?: { unit: 'team'; clock: number };
    /** A prospect the row offers a Scout button for (the director's draft letter). */
    scout?: { playerId: number };
    /** A player the row puts on your watch list or takes off it (the director's draft letter and the pro alert). */
    watch?: { playerId: number };
  }[];
}

/** Storylines (`stories.ts`): what happened to one subject of your club, beat by beat. Record-keeping only: the sim never reads it. */
export type StoryKind = 'deal' | 'snaps' | 'benched' | 'losing' | 'feud' | 'room' | 'staff' | 'form';
export type OutletId = 'coach' | 'snn';
export type BeatKind =
  | 'asked'
  | 'quiet'
  | 'answered'
  | 'promised'
  | 'kept'
  | 'broken'
  | 'commitment'
  | 'dispute'
  | 'disputeEnd'
  | 'leaked'
  | 'turned'
  | 'eased'
  | 'suggested'
  | 'held'
  | 'passed'
  | 'recovered'
  | 'started'
  | 'ended'
  | 'warned'
  | 'doubt'
  | 'worn'
  | 'stood'
  | 'notice'
  | 'relieved'
  | 'sat'
  | 'backIn'
  | 'satAgain'
  | 'swapped'
  | 'settled'
  | 'left'
  | 'lifted'
  /** A headline only, for the cleared-starter reminder: it is never filed as a beat. */
  | 'cleared';
/** `at` is the morale clock; `pub` marks a beat the public could know; `how` is a short reason or reply. */
export interface Beat {
  at: number;
  kind: BeatKind;
  pub?: true;
  how?: string;
}
export interface Story {
  id: number;
  kind: StoryKind;
  teamId: number;
  playerId?: number;
  unit?: CoachRoom | 'ST' | 'team';
  coachId?: number;
  other?: number;
  opened: number;
  closed?: number;
  due?: number;
  feeds?: number[];
  beats: Beat[];
  /** Per outlet, how many beats it has already told. */
  told?: Partial<Record<OutletId, number>>;
}

/** What an edition story is: a game, or one of the week's other public events (`snnWeek.ts`). */
export type EditionKind =
  | 'game'
  | 'division'
  | 'trade'
  | 'rumor'
  | 'starOut'
  | 'leaderOut'
  | 'run'
  | 'speak'
  | 'room'
  | 'mentor'
  /** A player in trouble or doing good (`snnConduct.ts`). */
  | 'conduct'
  /** SNN's opinion piece: a claim and its evidence (`snnColumn.ts`). */
  | 'column'
  /** One of your club's public storylines (`stories.ts`). */
  | 'storyline'
  /** A story of one of the calendar's big days (`snnDays.ts`): a pick, a signing, a release, a change at the top. */
  | 'day'
  /** The season's awards, told in the final's edition (`snnTitle.ts`). */
  | 'award'
  /** A league player moving into the record book's top five (`recordCandidates` in `snnWeek.ts`). */
  | 'record'
  /** The Hall of Fame's class voted in, the week of the final (`snnHallVoice.ts`). */
  | 'hall'
  /** The draft class's college semifinals and title game, buzz only (`snnCollege.ts`). */
  | 'college';

/** The calendar's big days SNN gives an edition of their own (`snnDays.ts`). */
export type EditionDay = 'year' | 'market' | 'draft' | 'cuts' | 'kickoff';

/** A big-day edition's list box, where the division race sits in season: the day's rows at a glance. */
export interface EditionList {
  title: string;
  head: string[];
  /** The page links the cell under "Player" to the row's player and the cell under "Club" or "To" to its club. */
  rows: { playerId?: number; teamId?: number; otherId?: number; gameId?: number; cells: string[] }[];
}

/** A final as SNN's weekly edition keeps it. */
export interface EditionScore {
  gameId: number;
  homeId: number;
  awayId: number;
  home: number;
  away: number;
  overtime?: true;
}

/** One story of SNN's weekly edition, as it read when filed: later games, trades and pruning cannot rewrite it. */
export interface EditionStory {
  /** What it is about, for the edition's `covered`: 'game:{gameId}', 'run:{teamId}:{season}:{startWeek}'… */
  key: string;
  kind: EditionKind;
  /** The one thing it says: a game's angle (`snnStory.ts`), a trade's, 'streak', 'faded', 'bye'… */
  angle: string;
  tier: 1 | 2 | 3 | 4 | 5;
  /** The club the angle is about. */
  clubId: number;
  /** It is about the reader's club. */
  yours?: true;
  kicker: string;
  headline: string;
  /** The closed tile's one or two sentences. */
  summary: string;
  picture: { playerId?: number; coachId?: number; gameId?: number; teamIds?: number[] };
  score?: EditionScore;
  /** The men it names, in the order it names them: for linking a name in a paragraph, and for the rules. */
  cast: number[];
  /** At most three. */
  numbers: { value: string; label: string }[];
  /** Two to four. */
  paragraphs: string[];
  /** A second story about the reader's club: one paragraph, its news alone. */
  brief?: true;
  /** A Column's evidence: a few rows of two values each, the second the one the claim rests on. */
  table?: { head: string[]; rows: string[][] };
  /** `line`: the key of the player's line, kept in the edition's `covered` so it is said once a league year. */
  quote?: { coachId?: number; playerId?: number; name: string; role: string; text: string; line?: string };
  links: InboxAction[];
  /** The ids the separate mails of old filed the same news under, for the edition's `covered`. */
  covers?: string[];
}

/** SNN's weekly edition (`snnWeek.ts`): a front page whose tiles open into stories. */
export interface Edition {
  /** 'Week 9', 'Wild Card'… */
  label: string;
  scores: EditionScore[];
  lead: EditionStory;
  /** The reader's club, while he runs one and its game is not the lead. */
  club?: EditionStory;
  tiles: EditionStory[];
  race?: { division: string; rows: { teamId: number; w: number; l: number; t: number; last: string; next: string }[] };
  /** In the playoffs, in place of the race and the game of the week. */
  bracket?: { results: EditionScore[]; next: { homeId: number; awayId: number }[] };
  /** The game of the week, with each club's record as text. */
  next?: { gameId: number; homeId: number; awayId: number; home: string; away: string };
  /** One of the calendar's big days, not a week: no scores, and `lists` in place of the race (v96). */
  day?: EditionDay;
  lists?: EditionList[];
}

export interface InboxMessage {
  /** Internal correspondence belongs to the club, even after its GM changes jobs. */
  organizationId?: number;
  /** Stable coaching thread observation, used only to avoid repeating it in other mail. */
  coachNoteKey?: string;
  /** Snapshot of a staff recommendation within an existing report, also retained in body for search. */
  coachNote?: { coachId: number; coachName: string; text: string; kind: 'recommendation' | 'followup' | 'revisit' };
  /** Built from what the message is about, so delivering twice can't duplicate it. */
  id: string;
  /** A letter's tables (the locker room report, the waiver letter…), as they read when filed. */
  sections?: MailSection[];
  /** A digest's record of what it told (old one-off letters' ids among them), so the next one doesn't tell it again. */
  covered?: string[];
  season: number;
  phase: Phase;
  /** The week it's dated (0 in the offseason). */
  week: number;
  /**
   * Where the inbox files it, when that is not its own date: a game's mail arrives once the desk has moved on to the
   * next week, and is read there. Screens read `mailDate`; `week` stays what the letter is about.
   */
  filed?: { phase: Phase; week: number };
  from: string;
  /** Another club's front office wrote it (offers, deals): the inbox draws it in that club's colours. */
  fromTeamId?: number;
  /** The sender's staff card, when one of the team's own staff signs it. */
  fromCard?: { kind: 'coach' | 'scout' | 'medic'; id: number };
  category: InboxCategory;
  subject: string;
  body: string;
  leagueReport?: LeagueNewsReport;
  /** SNN's weekly edition (`snnWeek.ts`), as filed. */
  edition?: Edition;
  /** The head coach's rundown for a new GM, as filed: unit ranks on our scouts' read (1 = the league's best), key players, prospects. */
  rundown?: { offenseRank: number; defenseRank: number; offense: number[]; defense: number[]; prospects: number[] };
  /** The director's market report: per trade (in `marketTrades` order), his note on what it means for us and whether SNN ran it, as filed. */
  marketNotes?: { note?: string; snn?: true }[];
  /** The Arena Gazette's numbers column (`gazette.ts`): its edition and tables, as filed. */
  gazette?: { edition: string; tables: GazetteTable[] };
  /** The director's recommendations, as they read when filed (`directorAdvice.ts`). */
  advice?: { lean?: 'buy' | 'targeted' | 'sell'; rows: AdviceRow[] };
  /** SNN's offseason front-office digest, as it read when filed: one row per change around the league. */
  carousel?: CarouselRow[];
  /** GMs a story names, each with one line in words about what the league knows of him (`gmVoice.ts`). */
  gmNotes?: { gmId: number; line: string }[];
  tradeReport?: {
    period?: string;
    exchanges: { teamId: number; receives: string }[];
    rumors: { playerId: number; name: string; position: Position; clubId: number; status: string; sourceId?: string }[];
  };
  rookieReport?: { teamId: number; games: number; rows: RookieReportRow[] };
  read: boolean;
  actions: InboxAction[];
  /** Filed away by the user: out of the inbox, under Archived. */
  archived?: true;
  /** Deleted by the user: hidden everywhere, but kept so the same news is never filed again. */
  deleted?: true;
}

export type PlayoffRound = 'WC' | 'DIV' | 'CONF' | 'FINAL';

/** A side's advanced numbers for one game, as the offense (`analytics.ts`); its defense's are the opponent's. */
export interface AdvancedStats {
  /** Dropbacks and designed runs that counted (kneels and spikes aside). */
  plays: number;
  success: number;
  epa: number;
  explosive: number;
  dropbacks: number;
  passSuccess: number;
  passEpa: number;
  rushes: number;
  rushSuccess: number;
  rushEpa: number;
  /** Dropbacks with a pass rusher getting home or forcing the quarterback off his spot. */
  pressured: number;
}

export interface TeamGameStats {
  firstDowns: number;
  /** Plays that counted: runs, passes and sacks. A play a flag wipes out isn't one, as in the NFL's count. */
  plays: number;
  totalYds: number;
  passYds: number;
  rushYds: number;
  passAtt: number;
  passCmp: number;
  rushAtt: number;
  sacked: number;
  turnovers: number;
  penalties: number;
  penaltyYds: number;
  /** Accepted penalties by kind, what the officiating crew pages read (games before v15 have none). */
  flags?: Partial<Record<Foul, number>>;
  /** Flags the other side declined, and flags that offset one of theirs (games before v16 have none). */
  declined?: Partial<Record<Foul, number>>;
  offset?: Partial<Record<Foul, number>>;
  thirdDownAtt: number;
  thirdDownConv: number;
  fourthDownAtt: number;
  fourthDownConv: number;
  redZoneAtt: number;
  redZoneTd: number;
  /** Seconds of possession. */
  top: number;
  /** Advanced numbers (`analytics.ts`); games before v52 have none. */
  adv?: AdvancedStats;
}

/** The fouls the engine calls (see `FOULS` in `officials.ts`). */
export type Foul =
  | 'falseStart'
  | 'grounding'
  | 'offside'
  | 'holding'
  | 'passInterference'
  | 'defHolding'
  | 'roughingPasser'
  | 'unnecessaryRoughness'
  | 'faceMask'
  | 'horseCollar'
  | 'unsportsmanlike'
  | 'returnHolding'
  | 'blockInBack'
  | 'kickoffMiss'
  | 'kickoffFormation'
  | 'kickCatch'
  | 'runningIntoKicker'
  | 'roughingKicker';

/**
 * An officiating crew, known by its head referee (see `officials.ts`). Its tendencies are 1–20 like
 * ratings and just as hidden: screens show only what the crew calls, never these numbers.
 */
export interface Crew {
  id: number;
  firstName: string;
  lastName: string;
  /** How many flags of every kind it throws. */
  flagVolume: number;
  /** How often it calls offensive holding. */
  holding: number;
  /** How often it calls pass interference and defensive holding. */
  coverage: number;
  /** How closely it protects the quarterback: roughing the passer (saves before v17 get it on load). */
  qbProtection: number;
}

/** What the replay viewer animates for a logged play. */
export type PlayKind =
  | 'run'
  | 'pass'
  | 'incomplete'
  | 'int'
  | 'sack'
  | 'scramble'
  | 'kneel'
  | 'spike'
  | 'penalty'
  | 'kickoff'
  | 'punt'
  | 'fg'
  | 'xp'
  | 'two';

export interface PlayLogEntry {
  quarter: number;
  clock: number;
  offense: number;
  down: number;
  distance: number;
  /** Ball spot as yards from the offense's own goal line. */
  yardLine: number;
  text: string;
  homeScore: number;
  awayScore: number;
  scoring?: boolean;
  /**
   * Ball path for the replay viewer, in field coordinates: 0 = home goal line,
   * 100 = away goal line (end zones run to -10 and 110). Home attacks toward 100.
   */
  kind?: PlayKind;
  from?: number;
  /** Where a pass or kick comes down. */
  air?: number;
  to?: number;
  /** Direction across the field from the offense's view: -1 left … 1 right. */
  lane?: number;
  /** Who the play was about (All-22 stages it), packed: read it with `actorsIn` (`playActors.ts`). Games before v71
   * and kicks have none. */
  who?: PackedActors;
  /**
   * A snap a flag wiped out (an accepted foul, `kind` 'penalty', or offsetting fouls): the play as it ran, so All-22
   * can stage it before the walk-off. It starts where the entry does (`from`, `lane`). Games before v72 have none.
   */
  ran?: Pick<PlayLogEntry, 'kind' | 'air' | 'to' | 'who' | 'loose' | 'open' | 'field'>;
  /**
   * Where the ball came out on a fumble the defense recovered (field yards, as `from` and `to`): `to` is where its
   * return ended. Games before v78 have none.
   */
  loose?: number;
  /** What the engine decided in the open field on a run or a catch, for All-22 to show. Games before v81 have none. */
  open?: OpenField;
  /** A play the spatial engine played (`field/`): what its replay needs to start it again. Games before v85 have none. */
  field?: FieldFacts;
}

/**
 * The open field as the engine played it: the rolls it already made on a run or a catch, written down (never a new
 * draw), and the film-visible habits it found in play.
 */
export interface OpenField {
  /** An inside call the back took to the edge (`bouncesExternal`). */
  bounce?: 1;
  /** The tackle he broke: who missed (a player id), and whether size won it or a move did. */
  broke?: { by: number; how: 'size' | 'move' };
  /** He got past the deep safety. */
  gone?: 1;
  /** He fell forward for the extra yard (`finishesForward`). */
  forward?: 1;
  /** The film-visible habits (`FILM_HABITS`) the engine checked and found, as [player id, quirk], once each. */
  habits?: [number, QuirkId][];
}

/** One side's players by group: the eleven each way, the rush rotation and the kick units (ids). */
export interface FieldUnits {
  qb: number;
  /** LT, LG, C, RG, RT. */
  ol: number[];
  rb: number;
  /** The second back, who spells the lead back on the plays he's part of. */
  rb2?: number;
  /** The receivers on the field for the personnel. */
  wr: number[];
  te: number[];
  dt: number[];
  edge: number[];
  lb: number[];
  cb: number[];
  s: number[];
  /** The rotation that spells the front on passing downs, by the spot each man takes. */
  rot: [number, 'EDGE' | 'DT'][];
  k: number;
  p: number;
  kr: number;
  pr: number;
  /** The ten around the kicker, punter or returner. */
  st: number[];
  /** The field goal unit's blockers. */
  fg: number[];
}

/** What each side's coordinators ran: how All-22 lines a side up. */
export interface FieldScheme {
  /** The offense it runs (how much it moves before the snap, in All-22). Games before 0.2.32 have none. */
  offense?: OffSchemeId;
  personnel: Personnel;
  front: FrontId;
  coverage: CoverageId | null;
}

/** Who was on the field in a kept game (All-22). Index 0 is home, 1 away, as in the engine. */
export interface FieldRecord {
  /** At kickoff. */
  units: [FieldUnits, FieldUnits];
  scheme: [FieldScheme, FieldScheme];
  /** Jersey numbers as they were, so a later trade or a new number can't change an old game. */
  jerseys: Record<number, number>;
  /** [index of the first play these units are on the field for, side, units]: injuries rebuild a lineup. */
  changes: [number, 0 | 1, FieldUnits][];
  /**
   * The defense's call on each kept play, a character a play ('r' run defense, 'p' pass defense, 'b' blitz, '.' its
   * base call; trailing base calls left off): read it with `defenseCallAt`. Games before 0.2.32 have none.
   */
  calls?: string;
  /** A spatial game's snapshot of what the open field read (`field/snapshot.ts`). Games before v85 have none. */
  snap?: FieldSnapshot;
}

/** Who a play was about, by player id: what All-22 stages. Recorded only, never drawn: the sim already chose them. */
export interface PlayActors {
  /** The target or the ball carrier. */
  ball?: number;
  /** The man in coverage on a pass. */
  cover?: number;
  /** The first tackler. */
  tackle?: number;
  /** Who got home: the sack, or the pressure without one. */
  rush?: number;
  /** The blocker he beat, when the engine charged one. */
  beat?: number;
  /** The interceptor or fumble recoverer. */
  take?: number;
}

/** `PlayActors` as a save keeps it: ball, tackle, cover, rush, beat, take, in that order (see `playActors.ts`). */
export type PackedActors = (number | null)[];

export interface GameResult {
  /** Accepted dangerous personal fouls by man, what the league's pattern review counts (`conduct.ts`). */
  personalFouls?: { playerId: number; foul: Foul }[];
  /** Players thrown out of the game (`conduct.ts`). */
  ejections?: {
    playerId: number;
    teamId: number;
    quarter: number;
    clock: number;
    why: 'fight' | 'twoUnsportsmanlike' | 'flagrant';
    /** A fight's other man (on both men's entries; on the one entry when the other stayed in). */
    with?: number;
    /** He threw the first punch: the league suspends him, and fines the man who hit back (`conduct.ts`). */
    started?: true;
  }[];
  /** Event-time coaching evidence; independent of replay retention. */
  coaching?: CoachGameReport[];
  homeScore: number;
  awayScore: number;
  overtime: boolean;
  quarters: { home: number[]; away: number[] };
  home: TeamGameStats;
  away: TeamGameStats;
  playerStats: Record<number, StatLine>;
  /** Player id → team id at kickoff, so box scores survive trades and retirements. */
  playerTeams: Record<number, number>;
  plays?: PlayLogEntry[];
  /** Who was on the field, for All-22; kept and pruned with `plays`. Games before v71 have none. */
  field?: FieldRecord;
  /** Players hurt in the game, in the order it happened, with the doctor's word at the time. */
  injuries?: GameInjury[];
  /**
   * The truth behind `injuries` (player id → diagnosis and any scar). Applied when the result is
   * recorded, then dropped like `condition`: the box score keeps only what the doctor said.
   */
  diagnoses?: Record<number, { injury: Injury; scar?: Partial<Record<Attribute, number>> }>;
  /**
   * Each player's condition at the final whistle. Applied when the result is recorded, then dropped:
   * the game itself doesn't keep it.
   */
  condition?: Record<number, number>;
  /** What the game did to players' form (player id → change): see `recordForm` in `quirks.ts`. */
  form?: Record<number, { shaken?: true; slump?: 'start' | 'end'; clutch?: true }>;
  /** The conditions it was played in (games before v14 have none). */
  weather?: Weather;
  /** The officiating crew that worked it (games before v15 have none). */
  crewId?: number;
}

/** An injury as a box score keeps it: who, when, what, and the estimate as it was made then. */
export interface GameInjury {
  playerId: number;
  teamId: number;
  quarter: number;
  clock: number;
  /** Key into `INJURY_TYPES` (injuries.ts). */
  type: string;
  /** The medical staff's estimate in weeks, frozen at the time (the player's own counts down). */
  estimate: [number, number];
}

/** When a game kicks off: its day of the game week and the time, in minutes after midnight US Eastern. */
export interface Kickoff {
  day: 'thu' | 'sat' | 'sun' | 'mon';
  et: number;
}

export interface Game {
  /** Staff/user plans stay editable until 90 minutes before kickoff; lists are immutable game snapshots. */
  personnel?: { plans: Record<number, GameDayPlan>; elevationsFiled?: true; lists?: Record<number, GameDayList> };
  /** Membership at kickoff, cleared when service is settled with the result. */
  serviceRoster?: ServiceAssignment[];
  id: number;
  season: number;
  /** 1–18 regular season; 19+ playoffs. */
  week: number;
  homeId: number;
  awayId: number;
  playoffRound?: PlayoffRound;
  neutral?: boolean;
  /** Its slot (`season/kickoff.ts`); missing on games from saves before v30. */
  kickoff?: Kickoff;
  /** The slot it was first scheduled in, once the league has flexed it (`season/flex.ts`). */
  flexed?: Kickoff;
  /** The home team's special uniform, stamped when the schedule is made (`season/uniforms.ts`); a flex never changes it. */
  uniform?: 'rush' | 'blackout' | 'classic';
  result?: GameResult;
  /** In-flight attribution, consumed when the result is committed to career records. */
  management?: GameManagement;
}

/**
 * `complete` is the gap after the title game. The offseason phases belong to the next league
 * year: `league.season` ticks over when the offseason begins, like the NFL's March new year.
 */
export type Phase = 'regular' | 'playoffs' | 'complete' | 'resign' | 'freeAgency' | 'draft' | 'preseason';
export const OFFSEASON_PHASES: readonly Phase[] = ['resign', 'freeAgency', 'draft', 'preseason'];
/** Free agency's days (`League.faDay` runs 1 to this). Kept here, a leaf, so the race and the calendar can both read it. */
export const FA_DAYS = 5;

export interface SeasonSummary {
  season: number;
  championId: number;
  runnerUpId: number;
  /** Final regular-season records, by team id. */
  records: Record<number, { w: number; l: number; t: number }>;
  /** Playoff teams only: their playoff record and the furthest round they played. Missing in older saves. */
  playoffs?: Record<number, { w: number; l: number; round: PlayoffRound }>;
}

/** League settings that change results, so they live in the save (the theme and other display choices don't). */
export interface LeagueSettings {
  /** Your games' open field played by the spatial engine (`field/`). Off until its checks pass. */
  spatialField?: boolean;
}

export interface League {
  /** The incoming draft class's final college season, from kickoff to the draft (`college.ts`). */
  college?: CollegeSeason;
  settings?: LeagueSettings;
  /** Foundation profile; transactions stay disabled until the complete personnel lifecycle ships. */
  personnel?: PersonnelState;
  /** Save-format version; bump and add a migration when the shape changes. */
  version: number;
  name: string;
  seed: string;
  /** Optional comparison branch for future match outcomes; preserves the world's people and owner personalities. */
  simulationSalt?: string;
  rngState: RngState;
  season: number;
  /** Next week to be played (1-based). */
  week: number;
  phase: Phase;
  /** Morale's clock at its last step (`morale.ts`): a step already taken isn't taken twice. */
  moraleAt?: number;
  /** Clubs that clinched a playoff place this season, so the playoffs jolt lands once (`morale.ts`). */
  moraleClinched?: { season: number; teams: number[] };
  /** The week's locker-room stories SNN can tell (L2): a room lost or won back, a coach struggling, a GM address. */
  lockerBeats?: { season: number; week: number; teamId: number; kind: 'lost' | 'won' | 'struggling' | 'address' }[];
  userTeamId: number;
  /** The user's persistent identity; does not change when a different team is viewed or managed. */
  userGmId: number;
  gms: Record<number, GeneralManager>;
  /** Players' agents (`agents.ts`): named people with clients. Absent on saves before v110 until migrated. */
  agents?: Record<number, Agent>;
  /** Your team's contract talks as threads, kept two league years after they end. */
  threads?: ContractThread[];
  /** The league year one of your players last went around his agent (at most one a year, `threads.ts`). */
  directSeason?: number;
  nextGmId: number;
  leadership: {
    nextEventId: number;
    events: LeadershipEvent[];
    search?: { season: number; round: number; offers: GmJobOffer[]; playerDeclined?: boolean };
  };
  /** League-year salary cap, in $K, by season (future years are projections until reached). */
  caps: Record<number, number>;
  conferences: Conference[];
  divisions: Division[];
  teams: Team[];
  players: Record<number, Player>;
  nextPlayerId: number;
  games: Game[];
  nextGameId: number;
  history: SeasonSummary[];
  /** Season awards, oldest first, voted when each regular season ends (see `awards.ts`). */
  awards: SeasonAwards[];
  /** Players of the week and month, oldest season first (see `awards.ts`). */
  weeklyAwards: WeeklyAwards[];
  draftPicks: DraftPick[];
  nextPickId: number;
  /** Prospects for the upcoming draft (player ids, teamId null until drafted). */
  draftClass: number[];
  /** The user GM's watch list (`watch.ts`): kept through job changes. Unset in older saves, read as empty. */
  watch?: WatchEntry[];
  transactions: Transaction[];
  /** The user's mail, oldest first (see `inbox.ts`). Unset until the first delivery. */
  inbox?: InboxMessage[];
  /** Your club's storylines (see `stories.ts`). Unset until the first beat. */
  stories?: { next: number; open: Story[]; closed: Story[] };
  /** Eviction boundary: older mail cannot return; same-date IDs distinguish removed mail from new arrivals. */
  mailFloor?: { date: number; ids: string[] };
  /** What digest letters have told (their `covered` keys), by league year: it outlives the letters' eviction. */
  mailTold?: Record<string, number>;
  negotiations: Record<number, Negotiation>;
  /** Free-agency day within the current offseason (0 before it opens). */
  faDay: number;
  /**
   * Free agency's race (`offseason/race.ts`). Unset until the first race; its offers are emptied when free agency
   * ends and its results kept until the next race opens.
   */
  faRace?: FaRace;
  /** Comp picks earned and not yet awarded (`offseason/comp.ts`). Unset on saves from before they existed. */
  compOwed?: CompOwed[];
  /** The league year whose comp picks `compOwed` already holds: freezing happens once a year. */
  compFrozen?: number;
  /**
   * What the user's scouts have learned beyond film, by player id (0–1). Only scouted players
   * appear; everyone else's knowledge is derived (see `engine/scouting.ts`).
   */
  knowledge: Record<number, number>;
  /** Scouting visits left this league year. */
  scoutPoints: number;
  /** Every scouting staff member, employed (teamId set) or on the market (teamId null). */
  staff: Record<number, Staff>;
  nextStaffId: number;
  /** Every coach, employed (teamId set) or on the market (teamId null). */
  coaches: Record<number, Coach>;
  nextCoachId: number;
  /** Coaches who left football (retired, or never hired again) after coaching a season: kept for records. */
  retiredCoaches: Record<number, Coach>;
  /** The Hall of Fame's votes, one a season (`hall.ts`): members, ballots and who dropped off are read from it. */
  hall?: HallVote[];
  /** Every member of a medical staff, employed or on the market (see `medical.ts`). */
  medics: Record<number, Medic>;
  nextMedicId: number;
  /** The league's officiating crews, by id (see `officials.ts`). */
  crews: Crew[];
  /** The trade market's memory (`trade/market.ts`). Unset until the first market moment. */
  market?: TradeMarket;
}

export type HallKind = 'player' | 'coach' | 'gm';

/** One name on a Hall of Fame ballot (`hall.ts`): his votes of `HALL.voters` and his year on the ballot (1 is his first). */
export interface HallCandidate {
  kind: HallKind;
  id: number;
  votes: number;
  year: number;
}

/** A season's Hall of Fame vote, held the week of its final: the ballot and who it elected, the Class of `classOf`. */
export interface HallVote {
  season: number;
  classOf: number;
  ballot: HallCandidate[];
  elected: HallCandidate[];
}
