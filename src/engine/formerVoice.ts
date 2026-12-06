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
  /** He changed teams during the season (`moved`). */
  midseason: boolean;
}

/** Where he was with you, " in Buffalo", only when your GM has run more than one team: otherwise it goes without saying. */
const at = (f: FormerFacts) => (f.city ? ` in ${f.city}` : '');

/** How he left you, at the end of the sentence about his time with you. */
const until = (f: FormerFacts) =>
  f.how === 'traded'
    ? ' before you traded him'
    : f.how === 'cut'
      ? ' before you let him go'
      : f.how === 'walked'
        ? ' before he left in free agency'
        : f.how === 'youLeft'
          ? ' before you took a new job'
          : '';

const player = (f: FormerFacts) => !f.coach && !f.retired;

/** Who he was to you. */
export const WHO: readonly Line<FormerFacts>[] = [
  // A retired player who played only for you: his career.
  {
    when: (f) => !f.coach && f.retired && f.whole,
    reads: 4,
    text: (f) => `${f.who} spent his whole career with you${at(f)}, ${f.career} in all.`,
  },
  {
    when: (f) => !f.coach && f.retired && f.whole,
    reads: 4,
    text: (f) => `${f.who} played every season of his career for you${at(f)}.`,
  },
  {
    when: (f) => !f.coach && f.retired && f.whole && f.withN > 1,
    reads: 4,
    text: (f) => `${f.who} never played for another team. All ${f.career} were with you${at(f)}.`,
  },
  // A retired player: his career, his seasons with you and in all.
  {
    when: (f) => !f.coach && f.retired,
    reads: 3,
    text: (f) => `${f.who} played ${f.withYou} of his ${f.career} for you${at(f)}.`,
  },
  {
    when: (f) => !f.coach && f.retired,
    reads: 3,
    text: (f) => `${f.who} spent ${f.withYou} of his ${f.career} with you${at(f)}.`,
  },
  {
    when: (f) => !f.coach && f.retired,
    reads: 3,
    text: (f) => `${f.who} played ${f.career} in all, ${f.withYou} of them for you${at(f)}.`,
  },
  // Your draft pick who started for you.
  {
    when: (f) => player(f) && !!f.round && f.starts > 0,
    reads: 2,
    text: (f) => `You drafted ${f.whom} in the ${f.round} round${at(f)}, and he started ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} was your ${f.round}-round pick${at(f)} and started ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} came to you in the ${f.round} round${at(f)} and started ${f.years}${until(f)}.`,
  },
  // A captain who started for you.
  {
    when: (f) => player(f) && f.captain && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} started ${f.years} for you${at(f)} and was a captain${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.captain && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} was one of your captains${at(f)} and started ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.captain && f.starts > 0,
    reads: 2,
    text: (f) => `${f.who} was a captain for you${at(f)} and a starter for ${f.years}${until(f)}.`,
  },
  // A starter for you.
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `${f.who} started ${f.years} for you${at(f)}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `${f.who} was your starting ${f.job}${at(f)} for ${f.years}${until(f)}.`,
  },
  {
    when: (f) => player(f) && f.starts > 0,
    reads: 1,
    text: (f) => `${f.who} gave you ${f.years} as a starter${at(f)}${until(f)}.`,
  },
  // Your draft pick who never started for you.
  {
    when: (f) => player(f) && !!f.round && f.starts === 0,
    reads: 1,
    text: (f) => `You drafted ${f.whom} in the ${f.round} round${at(f)}${until(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts === 0,
    reads: 1,
    text: (f) => `${f.who} was your ${f.round}-round pick${at(f)}${until(f)}.`,
  },
  {
    when: (f) => player(f) && !!f.round && f.starts === 0,
    reads: 1,
    text: (f) => `${f.who} came to you as a ${f.round}-round pick${at(f)}${until(f)}.`,
  },
  // A coach on your staff.
  {
    when: (f) => f.coach,
    reads: 1,
    text: (f) => `${f.who} was your ${f.job}${at(f)} for ${f.years}.`,
  },
  {
    when: (f) => f.coach,
    reads: 1,
    text: (f) => `${f.who} spent ${f.years} on your staff${at(f)} as your ${f.job}.`,
  },
  {
    when: (f) => f.coach,
    reads: 1,
    text: (f) => `${f.who} worked ${f.years} as your ${f.job}${at(f)}.`,
  },
  // Anyone else you brought in: a trade or a signing.
  { text: (f) => `${f.who} played for you${at(f)}${until(f)}.` },
  { text: (f) => `${f.who} was on your roster${at(f)}${until(f)}.` },
  { text: (f) => `You brought ${f.whom} in${at(f)}${until(f)}.` },
];

/** What he did, one bank a kind of news. The letter is about this season, so most lines leave it unsaid. */
export const WHAT: Record<NewsKind, readonly Line<FormerFacts>[]> = {
  award: [
    { text: (f) => `He won ${f.award} with the ${f.team}.` },
    { text: (f) => `He was named ${f.award} this season, playing for the ${f.team}.` },
    { text: (f) => `The league named him ${f.award}.` },
  ],
  finalMvp: [
    { text: (f) => `He was the final's most valuable player as the ${f.team} won the title.` },
    { text: (f) => `He won the title with the ${f.team} and was the final's most valuable player.` },
    { text: (f) => `The ${f.team} won the title, and he was the most valuable player of the final.` },
  ],
  title: [
    { text: (f) => `He won the title with the ${f.team}.` },
    { text: (f) => `He is a champion now with the ${f.team}.` },
    { text: (f) => `The ${f.team} won the title, and he was part of it.` },
    { text: (f) => `He finished the season as a champion with the ${f.team}.` },
    { text: (f) => `His ${f.team} won the title this season.` },
  ],
  allLeague: [
    { text: (f) => `He made first-team All-League with the ${f.team}.` },
    { text: (f) => `He was first-team All-League for the ${f.team} this season.` },
    { text: (f) => `He earned first-team All-League with the ${f.team}.` },
    { text: (f) => `He was one of the best at his position, first-team All-League for the ${f.team}.` },
    { text: (f) => `The ${f.team} got a first-team All-League season out of him.` },
  ],
  headCoach: [
    { text: (f) => `The ${f.team} hired him as their head coach.` },
    { text: (f) => `He is the head coach of the ${f.team} now.` },
    { text: (f) => `He got the head coaching job with the ${f.team}.` },
  ],
  promoted: [
    { text: (f) => `He is the ${f.role} of the ${f.team} now.` },
    { text: (f) => `The ${f.team} made him their ${f.role}.` },
    { text: (f) => `He moved up to ${f.role} with the ${f.team}.` },
  ],
  joinedStaff: [
    { text: (f) => `He went into coaching with the ${f.team}.` },
    { text: (f) => `He is coaching now, on the ${f.team} staff.` },
    { text: (f) => `The ${f.team} hired him onto their staff.` },
  ],
  moved: [
    { when: (f) => f.midseason, reads: 1, text: (f) => `He moved to the ${f.team} during the season.` },
    { when: (f) => f.midseason, reads: 1, text: (f) => `He finished the season with the ${f.team}.` },
    {
      when: (f) => f.midseason,
      reads: 1,
      text: (f) => `He changed teams during the season and ended it with the ${f.team}.`,
    },
    { text: (f) => `He played for the ${f.team} this season.` },
    { text: (f) => `He spent this season with the ${f.team}.` },
    { text: (f) => `He is with the ${f.team} now.` },
  ],
  retired: [
    { text: () => `He retired after last season.` },
    { text: () => `He has retired.` },
    { text: () => `He retired this year.` },
  ],
  playoffs: [
    { text: (f) => `The ${f.team} reached ${f.reached} with him.` },
    { text: (f) => `He helped the ${f.team} reach ${f.reached}.` },
    { text: (f) => `He made the playoffs with the ${f.team}, who got as far as ${f.reached}.` },
  ],
  standout: [
    { text: (f) => `He ${f.words} for the ${f.team}.` },
    { text: (f) => `With the ${f.team} he ${f.words}.` },
    { text: (f) => `He started for the ${f.team} and ${f.words}.` },
  ],
  comeback: [
    { text: (f) => `He came back from a long injury to start for the ${f.team}.` },
    { text: (f) => `After missing most of last season hurt, he started for the ${f.team}.` },
    { text: (f) => `He is back from a long injury and starting for the ${f.team}.` },
  ],
  facesYou: [
    { text: (f) => `He starts for the ${f.team}, and we play them this week.` },
    { text: (f) => `We play the ${f.team} this week, and he is one of their starters.` },
    { text: (f) => `He is a starter for the ${f.team}, our opponent this week.` },
  ],
};

export type NoteKind = 'award' | 'allLeague' | 'retired' | 'headCoach' | 'joinedStaff' | 'facesYou';

/** A note's first sentence: the news, with his name. */
export const NOTE_OPEN: Record<NoteKind, readonly Line<FormerFacts>[]> = {
  award: [
    { text: (f) => `${f.name} won ${f.award}.` },
    { text: (f) => `${f.name} was named ${f.award}.` },
    { text: (f) => `${f.name} won ${f.award} with the ${f.team}.` },
  ],
  allLeague: [
    { text: (f) => `${f.name} made first-team All-League with the ${f.team}.` },
    { text: (f) => `${f.name} was named first-team All-League with the ${f.team}.` },
    { text: (f) => `${f.name} is first-team All-League this season with the ${f.team}.` },
  ],
  retired: [
    { text: (f) => `${f.name} has retired.` },
    { text: (f) => `${f.name} announced his retirement.` },
    { text: (f) => `${f.name} is done playing.` },
  ],
  headCoach: [
    { text: (f) => `The ${f.team} hired ${f.name} as their head coach.` },
    { text: (f) => `${f.name} is the new head coach of the ${f.team}.` },
    { text: (f) => `${f.name} got the head coaching job with the ${f.team}.` },
  ],
  joinedStaff: [
    { text: (f) => `${f.name} went into coaching with the ${f.team}.` },
    { text: (f) => `The ${f.team} hired ${f.name} onto their staff.` },
    { text: (f) => `${f.name} is coaching now, on the ${f.team} staff.` },
  ],
  facesYou: [
    { text: (f) => `${f.name} starts for the ${f.team}, and we play them this week.` },
    { text: (f) => `We play the ${f.team} this week, and ${f.name} is one of their starters.` },
    { text: (f) => `${f.name} faces us this week as a starter for the ${f.team}.` },
  ],
};

export interface AlsoFacts {
  /** The other former players in this week's opponent's lineup, by name ("Tom Hall and Ray Diaz"). */
  names: string;
  many: boolean;
}

/** A faces-us note's last sentence, when more than one former player starts for this week's opponent. */
export const ALSO: readonly Line<AlsoFacts>[] = [
  { text: (f) => `${f.names} ${f.many ? 'start' : 'starts'} for them too.` },
  { text: (f) => `${f.names} ${f.many ? 'are' : 'is'} in their lineup as well.` },
  { text: (f) => `They also start ${f.names}.` },
];
