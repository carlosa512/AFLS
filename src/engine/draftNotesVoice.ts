/**
 * The words of the director's draft letters (`draftNotes.ts`): his opening, the note under each prospect, and the
 * line about where we pick. Each sentence is the most specific line that fits what our scouts can see (`say`), a
 * judgment and one reason, never a rating or a number from the sim. Analytical and hedged, the way the director
 * writes everything else, and held to the house rules (`docs/NEWS.md`, "Words in a letter").
 */
import type { RiseReason } from './draftRead';
import type { CollegeAward, CollegeFinish } from './types';
import type { Line } from './voice';

/** The college awards by their plain names (ours, never a real trophy). */
export const AWARD_LABEL: Record<CollegeAward, string> = {
  player: 'Player of the Year',
  qb: 'Quarterback of the Year',
  rb: 'Running Back of the Year',
  receiver: 'Receiver of the Year',
  lineman: 'Lineman of the Year',
  defense: 'Defensive Player of the Year',
  kicker: 'Kicker of the Year',
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const ordinal = (n: number) =>
  `${n}${[11, 12, 13].includes(n % 100) ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** What a school's postseason finish says, once it reached the quarterfinals. */
export const RUN_WORDS: Partial<Record<CollegeFinish, string>> = {
  champion: 'won the title',
  final: 'reached the final',
  semi: 'reached the semifinals',
  quarter: 'reached the quarterfinals',
};

/** What a row's note reads: his position in words, his school, and the one public fact behind a move. */
export interface MoveFacts {
  call: 'real' | 'hype' | 'overdone';
  reason: RiseReason;
  position: string;
  school: string;
  /** "won the title", "reached the semifinals". */
  run: string;
  /** "Quarterback of the Year". */
  honor: string;
  /** "402 passing yards in a game". */
  stat: string;
}

export const RISER_NOTE: readonly Line<MoveFacts>[] = [
  {
    when: (f) => f.call === 'real' && f.reason === 'honor',
    reads: 3,
    text: (f) =>
      `We believe it, because he was named ${f.honor} and our film shows a stronger ${f.position} than at kickoff.`,
  },
  {
    when: (f) => f.call === 'real' && f.reason === 'honor',
    reads: 3,
    text: (f) => `This move is real, and ${f.honor} is deserved because our film shows a better ${f.position}.`,
  },
  {
    when: (f) => f.call === 'real' && f.reason === 'run',
    reads: 3,
    text: (f) =>
      `We believe it, because ${f.school} ${f.run} and our film shows a ${f.position} who has really improved.`,
  },
  {
    when: (f) => f.call === 'real' && f.reason === 'run',
    reads: 3,
    text: (f) => `This move is real, since he is a better ${f.position} on our film and ${f.school} ${f.run} with him.`,
  },
  {
    when: (f) => f.call === 'real' && f.reason === 'line',
    reads: 3,
    text: (f) => `We believe it, because he had ${f.stat} and our film shows the same improvement.`,
  },
  {
    when: (f) => f.call === 'real' && f.reason === 'line',
    reads: 3,
    text: (f) => `This move is real, since he put up ${f.stat} and our film shows a better ${f.position} behind it.`,
  },
  {
    when: (f) => f.call === 'real',
    reads: 1,
    text: (f) =>
      `We believe it, because our film shows a stronger ${f.position} than he was at kickoff, with no award behind it.`,
  },
  {
    when: (f) => f.call === 'real',
    reads: 1,
    text: (f) =>
      `This move is real, and although nothing public explains it, he is a better ${f.position} on our film.`,
  },
  {
    when: (f) => f.call === 'hype' && f.reason === 'honor',
    reads: 3,
    text: (f) =>
      `We do not buy it, since he was named ${f.honor} and the board moved him while our film shows the same ${f.position} as at kickoff.`,
  },
  {
    when: (f) => f.call === 'hype' && f.reason === 'honor',
    reads: 3,
    text: (f) => `This is hype, since he was named ${f.honor} and our film shows no change in the ${f.position}.`,
  },
  {
    when: (f) => f.call === 'hype' && f.reason === 'run',
    reads: 3,
    text: (f) =>
      `We do not buy it, since ${f.school} ${f.run} and he gets the credit while our film shows the same ${f.position}.`,
  },
  {
    when: (f) => f.call === 'hype' && f.reason === 'run',
    reads: 3,
    text: (f) => `This is hype, because the run by ${f.school} moved him up the board and his film has not changed.`,
  },
  {
    when: (f) => f.call === 'hype' && f.reason === 'line',
    reads: 3,
    text: (f) => `We do not buy it, since he had ${f.stat} but our film shows the same ${f.position} as before.`,
  },
  {
    when: (f) => f.call === 'hype' && f.reason === 'line',
    reads: 3,
    text: (f) => `This is hype, because one big game moved him up and our film shows no change in the ${f.position}.`,
  },
  {
    when: (f) => f.call === 'hype',
    reads: 1,
    text: () => 'We do not buy it, because the board moved him and our film shows no change at all.',
  },
  {
    when: (f) => f.call === 'hype',
    reads: 1,
    text: (f) => `This is hype, because others fell around him and the ${f.position} on our film has not changed.`,
  },
];

export const FALLER_NOTE: readonly Line<MoveFacts>[] = [
  {
    when: (f) => f.call === 'real',
    reads: 1,
    text: (f) => `We agree with the board, because our film shows a ${f.position} who has slipped since kickoff.`,
  },
  {
    when: (f) => f.call === 'real',
    reads: 1,
    text: (f) => `This fall is real, since he is a weaker ${f.position} on our film than he was at kickoff.`,
  },
  {
    when: (f) => f.call === 'overdone',
    reads: 1,
    text: (f) =>
      `The board dropped him more than our film supports, because our film shows the same ${f.position} we saw at kickoff.`,
  },
  {
    when: (f) => f.call === 'overdone',
    reads: 1,
    text: (f) => `This fall is overdone, since others passed him and the ${f.position} on our film has not changed.`,
  },
  {
    when: (f) => f.call === 'overdone',
    reads: 1,
    text: () => 'We would not read much into it, because he plays the way he did at kickoff.',
  },
];

/** A prospect on your list who moved and whom we barely know: no call to make. */
export const UNSEEN_MOVE: readonly Line<{ places: number; up: boolean }>[] = [
  {
    text: (f) =>
      `He moved ${f.places} places ${f.up ? 'up' : 'down'} the board, and we have not seen enough of him to say why.`,
  },
  {
    text: (f) =>
      `The board has him ${f.places} places ${f.up ? 'higher' : 'lower'}, and our scouts cannot tell you if it is deserved.`,
  },
];

/** What a row says about why he is worth following: where he sits against our picks, our needs and our schemes. */
export interface PlaceFacts {
  rank: number;
  position: string;
  /** "1st-round pick": the pick of ours he sits near, if any. */
  near: string | null;
  need: boolean;
  fits: boolean;
  /** Our scouts have seen almost nothing of him. */
  unseen: boolean;
}

export const LIST_NOTE: readonly Line<PlaceFacts>[] = [
  {
    when: (f) => !!f.near && f.need && f.fits,
    reads: 3,
    text: (f) =>
      `He is ranked ${ordinal(f.rank)}, near our ${f.near}, and he fills a need at ${f.position} and fits what our coordinators run.`,
  },
  {
    when: (f) => !!f.near && f.need,
    reads: 2,
    text: (f) => `He is ranked ${ordinal(f.rank)}, near our ${f.near}, and he fills a need at ${f.position}.`,
  },
  {
    when: (f) => !!f.near && f.need,
    reads: 2,
    text: (f) => `We start with him because he sits ${ordinal(f.rank)}, near our ${f.near}, at a position we need.`,
  },
  {
    when: (f) => !!f.near && f.fits,
    reads: 2,
    text: (f) => `He is ranked ${ordinal(f.rank)}, near our ${f.near}, and he fits what our coordinators run.`,
  },
  {
    when: (f) => !!f.near,
    reads: 1,
    text: (f) => `He is ranked ${ordinal(f.rank)}, which puts him near our ${f.near}.`,
  },
  {
    when: (f) => !f.near && f.need && f.fits,
    reads: 2,
    text: (f) => `He is a later name who fills a need at ${f.position} and fits what our coordinators run.`,
  },
  {
    when: (f) => !f.near && f.need,
    reads: 1,
    text: (f) => `He is ranked ${ordinal(f.rank)}, a later name who fills a need at ${f.position}.`,
  },
  {
    when: (f) => !f.near && f.fits,
    reads: 1,
    text: (f) => `He is ranked ${ordinal(f.rank)}, a later name who fits what our coordinators run.`,
  },
  { text: (f) => `He is ranked ${ordinal(f.rank)} and is a name our scouts want to follow all season.` },
];

export const VISIT_NOTE: readonly Line<PlaceFacts>[] = [
  {
    when: (f) => f.need && f.fits,
    reads: 3,
    text: (f) =>
      `He is ranked near our ${f.near}, fills a need at ${f.position} and fits what our coordinators run, and we know little about him.`,
  },
  {
    when: (f) => f.need && f.fits,
    reads: 3,
    text: (f) =>
      `A visit makes sense, since he sits near our ${f.near}, plays a position we need and suits our schemes, and our scouts have seen almost nothing of him.`,
  },
  {
    when: (f) => f.need,
    reads: 2,
    text: (f) => `He is ranked near our ${f.near} and fills a need at ${f.position}, but we have barely seen him play.`,
  },
  {
    when: (f) => f.need,
    reads: 2,
    text: (f) =>
      `A visit makes sense, since he sits near our ${f.near} at a position we need and we know little about him.`,
  },
  {
    when: (f) => f.fits,
    reads: 2,
    text: (f) =>
      `He is ranked near our ${f.near} and fits what our coordinators run, but we have barely seen him play.`,
  },
  {
    when: (f) => f.fits,
    reads: 2,
    text: (f) =>
      `A visit makes sense, since he sits near our ${f.near} and suits our schemes and we know little about him.`,
  },
];

export const BIG_NOTE: readonly Line<{ rank: number; position: string }>[] = [
  { text: (f) => `He is ranked ${ordinal(f.rank)} on the board and we have not scouted him yet.` },
  { text: (f) => `The board has him ${ordinal(f.rank)}, and our scouts have seen almost nothing of him.` },
  { text: (f) => `He is ranked ${ordinal(f.rank)} and we cannot tell you whether he belongs there.` },
  { text: (f) => `He is ${ordinal(f.rank)} on the board, and we need a look at this ${f.position} before the draft.` },
];

/** The class's honor winners and the champions' prospects, at the end of the season. */
export const HONOR_NOTE: readonly Line<{ rank: number; award: string; known: boolean }>[] = [
  {
    when: (f) => f.known,
    reads: 1,
    text: (f) => `He won ${f.award} and is ranked ${ordinal(f.rank)} on the board, a player our scouts know well.`,
  },
  {
    when: (f) => !f.known,
    reads: 1,
    text: (f) => `He won ${f.award} and is ranked ${ordinal(f.rank)}, but we have seen little of him.`,
  },
  {
    when: (f) => f.known,
    reads: 1,
    text: (f) => `${f.award} went to him, and he sits ${ordinal(f.rank)} on a board our scouts have studied.`,
  },
  {
    when: (f) => !f.known,
    reads: 1,
    text: (f) => `${f.award} went to him, and he sits ${ordinal(f.rank)} on a board where we have little film of him.`,
  },
];

export const CHAMPION_NOTE: readonly Line<{ rank: number; known: boolean }>[] = [
  {
    when: (f) => f.known,
    reads: 1,
    text: (f) => `He played for the champions and is ranked ${ordinal(f.rank)}, and our scouts know him well.`,
  },
  {
    when: (f) => !f.known,
    reads: 1,
    text: (f) => `He played for the champions and is ranked ${ordinal(f.rank)}, but we have seen little of him.`,
  },
  {
    when: (f) => f.known,
    reads: 1,
    text: (f) => `He is ranked ${ordinal(f.rank)} and came out of the title team, which we have studied.`,
  },
  {
    when: (f) => !f.known,
    reads: 1,
    text: (f) => `He is ranked ${ordinal(f.rank)} and came out of the title team, which we have barely watched.`,
  },
];

/** The first pick's needs, at that spot. */
export const NEEDS_NOTE: readonly Line<{ first: string; second: string | null }>[] = [
  {
    when: (f) => !!f.second,
    reads: 1,
    text: (f) => `${cap(f.first)} and ${f.second} are the biggest needs at that spot.`,
  },
  {
    when: (f) => !!f.second,
    reads: 1,
    text: (f) => `We need ${f.first} and ${f.second} most, and those are the positions we would look to fill there.`,
  },
  { when: (f) => !f.second, reads: 1, text: (f) => `${cap(f.first)} is the biggest need at that spot.` },
  {
    when: (f) => !f.second,
    reads: 1,
    text: (f) => `We need ${f.first} most, and that is the position we would look to fill there.`,
  },
];

/** The letter's opening: where we would pick, by the moment. */
export interface OpenFacts {
  moment: 'kickoff' | 'mid' | 'title';
  /** "9th", or null when we hold no pick. */
  spot: string | null;
  /** Weeks of the NFL season played. */
  weeks: number;
  champion: string;
}

export const OPEN: readonly Line<OpenFacts>[] = [
  {
    when: (f) => !f.spot,
    reads: 1,
    text: () => 'We hold no pick in this draft as things stand, so this class would be a trade market for us.',
  },
  {
    when: (f) => f.moment === 'kickoff' && !!f.spot,
    reads: 2,
    text: (f) => `The class has arrived for its senior season, and we would pick ${f.spot} if the draft were today.`,
  },
  {
    when: (f) => f.moment === 'kickoff' && !!f.spot,
    reads: 2,
    text: (f) => `Our scouts have the new class on the board, and we would pick ${f.spot} if it ended today.`,
  },
  {
    when: (f) => f.moment === 'mid' && !!f.spot,
    reads: 2,
    text: (f) => `We would pick ${f.spot} if the season ended today.`,
  },
  {
    when: (f) => f.moment === 'mid' && !!f.spot,
    reads: 2,
    text: (f) => `With ${f.weeks} weeks played, we would pick ${f.spot} if the season ended now.`,
  },
  {
    when: (f) => f.moment === 'title' && !!f.spot,
    reads: 2,
    text: (f) => `The college season is over, ${f.champion} won the title, and we would pick ${f.spot} today.`,
  },
  {
    when: (f) => f.moment === 'title' && !!f.spot,
    reads: 2,
    text: (f) => `${f.champion} won the college title, and our own pick would be ${f.spot} if the draft were held now.`,
  },
];

/** When nothing on the board moved far among the players we know. */
export const QUIET: readonly Line<{ moment: 'mid' | 'title' }>[] = [
  {
    when: (f) => f.moment === 'mid',
    reads: 1,
    text: () => 'No prospect we have scouted has moved far since my last letter.',
  },
  {
    when: (f) => f.moment === 'mid',
    reads: 1,
    text: () => 'The board held still among the players we know well this time.',
  },
  {
    when: (f) => f.moment === 'title',
    reads: 1,
    text: () => 'No prospect we have scouted ended the season far from where he began it.',
  },
];
