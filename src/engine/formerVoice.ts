/**
 * The director's words for "where are they now" (`formerMail.ts`; spec
 * `docs/superpowers/specs/2026-12-04-where-are-they-now-design.md`, "Words"): who a former player or coach was to you,
 * then what he did. Analytical and plain, to the house rules in `docs/NEWS.md` ("Words in a letter"): a team and never a
 * club, players and never "men", no semicolon, no colon or dash inside a sentence, a letter that starts with its news
 * and stops on a fact. How a player left sets the tone of his line. A retired player keeps no record of how he left
 * (`RETIRED_KEEP`), so his line is about his career.
 */
import type { NewsKind } from './formerNews';
import type { Line } from './voice';

export interface FormerFacts {
  name: string;
  /** The sentence's subject for him: his name in the letter, where he is introduced, "He" in a note, which names him first. */
  who: string;
  /** The same as an object: his name, or "him". */
  whom: string;
  coach: boolean;
  /** "offensive lineman", or a coach's highest job on your staff ("defensive coordinator"). */
  job: string;
  /** The city of your team he was with. */
  city: string;
  /** Seasons he started for you, or a coach's seasons on your staff, in words ("two seasons"). */
  years: string;
  starts: number;
  /** "first", when you drafted him; null otherwise. */
  round: string | null;
  captain: boolean;
  how: 'cut' | 'traded' | 'walked' | 'youLeft' | null;
  retired: boolean;
  /** A retired player's seasons in the league and with you, in words; how many with you; all of them with you. */
  career: string;
  withYou: string;
  withN: number;
  whole: boolean;
  /** His team for the news, by nickname ("Blizzard"), and its city; empty when he has none. */
  team: string;
  teamCity: string;
  /** An award's name ("Defensive Player of the Year"). */
  award: string;
  /** How far his team went ("the divisional round"). */
  reached: string;
  /** A starter's line ("gave up 2 sacks and 11 pressures in 17 games"). */
  words: string;
  /** His new job on a staff ("defensive coordinator"). */
  role: string;
}

/** How he left you, after a sentence about his years as a starter. */
const until = (f: FormerFacts) =>
  f.how === 'traded'
    ? ' until you traded him'
    : f.how === 'cut'
      ? ' until you released him'
      : f.how === 'walked'
        ? ' until he left in free agency'
        : f.how === 'youLeft'
          ? ' until you changed jobs'
          : '';

/** How he left you, after a sentence about how he came to you. */
const after = (f: FormerFacts) =>
  f.how === 'traded'
    ? ', and you traded him later'
    : f.how === 'cut'
      ? ', and you released him later'
      : f.how === 'walked'
        ? ', and he left in free agency'
        : f.how === 'youLeft'
          ? ', and he stayed there when you changed jobs'
          : '';

const player = (f: FormerFacts) => !f.coach && !f.retired;

/** Who he was to you. */
export const WHO: readonly Line<FormerFacts>[] = [
  // A retired player who played only for you: his career.
  {
    when: (f) => !f.coach && f.retired && f.whole,
    reads: 4,
    text: (f) => `${f.who} played his whole career for you in ${f.city}, ${f.career} in all.`,
  },
  {
    when: (f) => !f.coach && f.retired && f.whole,
    reads: 4,
    text: (f) => `${f.who} played every season of his career for you in ${f.city}.`,
  },
  {
    when: (f) => !f.coach && f.retired && f.whole,
    reads: 4,
    text: (f) => `${f.who} spent his ${f.career} in the league with you in ${f.city}.`,
  },
  // A retired player: his career, his seasons with you and in all.
  {
    when: (f) => !f.coach && f.retired,
    reads: 3,
    text: (f) => `${f.who} played ${f.career} in the league, ${f.withYou} of them for you in ${f.city}.`,
  },
  {
    when: (f) => !f.coach && f.retired,
    reads: 3,
    text: (f) => `${f.who} played ${f.withYou} of his ${f.career} for you in ${f.city}.`,
  },
  {
    when: (f) => !f.coach && f.retired,
    reads: 3,
    text: (f) =>
      `${f.who} had a career of ${f.career}, and ${f.withYou} of them ${f.withN === 1 ? 'was' : 'were'} with you in ${f.city}.`,
  },
  // Your draft pick who started for you.
  {
    when: (f) => player(f) && !!f.round && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} was your ${f.round}-round pick in ${f.city} and started for ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts > 0,
    reads: 2,
    text: (f) =>
      `You drafted ${f.whom} in the ${f.round} round in ${f.city}, and he started for ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts > 0,
    reads: 2,
    text: (f) =>
      `In ${f.city} you took ${f.whom} in the ${f.round} round, and he was a starter for ${f.years}${until(f)}.`,
  },
  // A captain who started for you.
  {
    when: (f) => player(f) && f.captain && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} started for you in ${f.city} for ${f.years} and was a captain${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.captain && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} was one of your captains in ${f.city} and a starter for ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.captain && f.starts > 0,
    reads: 2,
    text: (f) => `You had ${f.whom} as a captain and a starter in ${f.city} for ${f.years}${until(f)}.`,
  },
  // A starter for you.
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `${f.who} started for you in ${f.city} for ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `${f.who} was your starting ${f.job} in ${f.city} for ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `${f.who} spent ${f.years} as a starter for you in ${f.city}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `You had ${f.whom} as a starter in ${f.city} for ${f.years}${until(f)}.`,
  },
  // Your draft pick who never started for you.
  {
    when: (f) => player(f) && !!f.round && f.starts === 0,
    reads: 1,
    text: (f) => `You drafted ${f.whom} in the ${f.round} round in ${f.city}${after(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts === 0,
    reads: 1,
    text: (f) => `${f.who} was your ${f.round}-round pick in ${f.city}${after(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts === 0,
    reads: 1,
    text: (f) => `${f.who} came to you in ${f.city} as a ${f.round}-round pick${after(f)}.`,
  },
  // A coach on your staff.
  {
    when: (f) => f.coach,
    reads: 1,
    text: (f) => `${f.who} was your ${f.job} in ${f.city} for ${f.years}.`,
  },
  {
    when: (f) => f.coach,
    reads: 1,
    text: (f) => `${f.who} spent ${f.years} on your staff in ${f.city} as ${f.job}.`,
  },
  {
    when: (f) => f.coach,
    reads: 1,
    text: (f) => `You had ${f.whom} as your ${f.job} in ${f.city} for ${f.years}.`,
  },
  // Anyone else you brought in: a trade or a signing.
  { text: (f) => `${f.who} played for you in ${f.city}${after(f)}.` },
  { text: (f) => `${f.who} was on your roster in ${f.city}${after(f)}.` },
  { text: (f) => `You brought ${f.whom} to ${f.city}${after(f)}.` },
];

/** What he did, one bank a kind of news. */
export const WHAT: Record<NewsKind, readonly Line<FormerFacts>[]> = {
  award: [
    { text: (f) => `He was named ${f.award} this season with the ${f.team}.` },
    { text: (f) => `He won ${f.award} this season for the ${f.team}.` },
    { text: (f) => `The league named him ${f.award} this season, playing in ${f.teamCity}.` },
  ],
  finalMvp: [
    { text: (f) => `He was the most valuable player of the final as the ${f.team} won the title.` },
    { text: (f) => `The ${f.team} won the title this season, and he was the final's most valuable player.` },
    { text: (f) => `He was named the most valuable player of the final, which the ${f.team} won.` },
  ],
  title: [
    { text: (f) => `He won the title with the ${f.team} this season.` },
    { text: (f) => `The ${f.team} won the title this season with him.` },
    { text: (f) => `He is a champion now, with the ${f.team}.` },
    { text: (f) => `He was on the ${f.team} team that won the title this season.` },
    { text: (f) => `The title went to the ${f.team} this season, and he was part of it.` },
  ],
  allLeague: [
    { text: (f) => `He made first-team All-League with the ${f.team} this season.` },
    { text: (f) => `He was first-team All-League this season in ${f.teamCity}.` },
    { text: (f) => `The league named him first-team All-League this season, playing for the ${f.team}.` },
    { text: (f) => `He was one of the best at his position this season, first-team All-League for the ${f.team}.` },
    { text: (f) => `He earned first-team All-League honors with the ${f.team} this season.` },
  ],
  headCoach: [
    { text: (f) => `The ${f.team} hired him as their head coach this year.` },
    { text: (f) => `He is the head coach of the ${f.team} now.` },
    { text: (f) => `He took the head coaching job with the ${f.team} this year.` },
  ],
  promoted: [
    { text: (f) => `He is the ${f.role} of the ${f.team} now.` },
    { text: (f) => `The ${f.team} made him their ${f.role} this year.` },
    { text: (f) => `He moved up to ${f.role} with the ${f.team} this year.` },
  ],
  joinedStaff: [
    { text: (f) => `He joined the coaching staff of the ${f.team} this year.` },
    { text: (f) => `He is coaching now, on the staff of the ${f.team}.` },
    { text: (f) => `The ${f.team} hired him onto their coaching staff this year.` },
  ],
  moved: [
    { text: (f) => `He played for the ${f.team} this season.` },
    { text: (f) => `He spent this season with the ${f.team}.` },
    { text: (f) => `He was with the ${f.team} this season.` },
  ],
  retired: [
    { text: () => `He retired before this season.` },
    { text: () => `He retired at the start of this league year.` },
    { text: () => `He has retired from football.` },
  ],
  playoffs: [
    { text: (f) => `The ${f.team} reached ${f.reached} with him this season.` },
    { text: (f) => `He helped the ${f.team} reach ${f.reached} this season.` },
    { text: (f) => `He played in the playoffs for the ${f.team}, who went as far as ${f.reached}.` },
  ],
  standout: [
    { text: (f) => `He ${f.words} for the ${f.team} this season.` },
    { text: (f) => `With the ${f.team} this season he ${f.words}.` },
    { text: (f) => `He started for the ${f.team} this season and ${f.words}.` },
  ],
  comeback: [
    { text: (f) => `He came back from a long injury and started for the ${f.team} this season.` },
    { text: (f) => `After missing most of last season hurt, he started for the ${f.team} this season.` },
    { text: (f) => `He was a starter again this season with the ${f.team}, back from a long injury.` },
  ],
  facesYou: [
    { text: (f) => `He starts for the ${f.team}, and we play them this week.` },
    { text: (f) => `We play the ${f.team} this week, and he starts for them.` },
    { text: (f) => `He holds a starting job with the ${f.team}, our opponent this week.` },
  ],
};

export type NoteKind = 'award' | 'allLeague' | 'retired' | 'headCoach' | 'joinedStaff' | 'facesYou';

/** A note's first sentence: the news, with his name. */
export const NOTE_OPEN: Record<NoteKind, readonly Line<FormerFacts>[]> = {
  award: [
    { text: (f) => `${f.name} has been named ${f.award}.` },
    { text: (f) => `The league named ${f.name} ${f.award}.` },
    { text: (f) => `${f.name} won ${f.award} with the ${f.team}.` },
  ],
  allLeague: [
    { text: (f) => `${f.name} made first-team All-League with the ${f.team}.` },
    { text: (f) => `${f.name} is on this season's first-team All-League, with the ${f.team}.` },
    { text: (f) => `${f.name} was named first-team All-League for the ${f.team}.` },
  ],
  retired: [
    { text: (f) => `${f.name} has retired from the league.` },
    { text: (f) => `${f.name} is retiring from football.` },
    { text: (f) => `${f.name} has played his last season and retired.` },
  ],
  headCoach: [
    { text: (f) => `The ${f.team} hired ${f.name} as their head coach.` },
    { text: (f) => `${f.name} is the new head coach of the ${f.team}.` },
    { text: (f) => `${f.name} got the head coaching job with the ${f.team}.` },
  ],
  joinedStaff: [
    { text: (f) => `${f.name} has joined the coaching staff of the ${f.team}.` },
    { text: (f) => `The ${f.team} hired ${f.name} onto their coaching staff.` },
    { text: (f) => `${f.name} is coaching now, on the staff of the ${f.team}.` },
  ],
  facesYou: [
    { text: (f) => `${f.name} starts for the ${f.team}, and we play them this week.` },
    { text: (f) => `We play the ${f.team} this week, and ${f.name} starts for them.` },
    { text: (f) => `${f.name} faces us this week as a starter for the ${f.team}.` },
  ],
};

export interface OpenFacts {
  /** How many people the letter tells, in words ("Four"). */
  count: string;
  one: boolean;
  /** "players", "coaches" or "players and coaches". */
  group: string;
}

/** The letter's first sentence, on the season. */
export const OPEN: readonly Line<OpenFacts>[] = [
  { when: (f) => !f.one, text: (f) => `${f.count} of your former ${f.group} had news this season.` },
  {
    when: (f) => !f.one,
    text: (f) => `This season brought news for ${f.count.toLowerCase()} of your former ${f.group}.`,
  },
  {
    when: (f) => !f.one,
    text: (f) => `We kept track of your former ${f.group} this season, and ${f.count.toLowerCase()} of them had news.`,
  },
  { when: (f) => f.one, text: (f) => `One of your former ${f.group} had news this season.` },
  { when: (f) => f.one, text: (f) => `This season brought news for one of your former ${f.group}.` },
  {
    when: (f) => f.one,
    text: (f) => `We kept track of your former ${f.group} this season, and one of them had news.`,
  },
];
