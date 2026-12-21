/**
 * The Hall of Fame on SNN (spec `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md`, "The
 * moments"): the class voted in, a tile in the edition before the final (`hallVoteCandidates` in `snnWeek.ts`), and the
 * class receiving its jackets, a tile on cut-down day of its year (`hallCandidates` in `snnDays.ts`). A class can be
 * seven: whoever drew the most votes opens both, the players before the coaches and general managers, and the names
 * are spread over short sentences, never one long list. Written to `storyRules.ts`, from public records only.
 */
import { AWARD_KEYS, AWARD_NAMES } from './awards';
import { HALL, hallMembers, hallTeam } from './hall';
import { posWord } from './hallVoice';
import { pron } from './pronouns';
import { coachRecord, gmRecord } from './records';
import { cap, referrer, type Referrer } from './refer';
import { seasonsBeforeRecord } from './stats';
import type { Coach, EditionStory, GeneralManager, League, Player } from './types';
import { sentencesOf } from './voice';

type Member = { votes: number; year: number } & (
  | { kind: 'player'; person: Player }
  | { kind: 'coach'; person: Coach }
  | { kind: 'gm'; person: GeneralManager }
);
type Base = Pick<EditionStory, 'key' | 'angle' | 'tier' | 'clubId'>;

const HEADLINE = 70;
/** A class up to this size is named in its first sentence; a bigger one is opened by its first member alone. */
const NAMED = 3;
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = (n: number) => COUNT[n] ?? String(n);
const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const TIMES = ['never', 'once', 'twice'];
const times = (n: number) => TIMES[n] ?? `${count(n)} times`;
const seasonsWords = (n: number) => `${count(n)} season${n === 1 ? '' : 's'}`;
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const full = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;
/** The headline, with a shorter form when the long one runs over. */
const head = (long: string, shorter: string) => (long.length <= HEADLINE ? long : shorter);
const JOB = { coach: ['head coach', 'head coaches'], gm: ['general manager', 'general managers'] } as const;

/** A class as elected: its players by votes, then its coaches and general managers. */
function classMembers(l: League, classOf: number): Member[] {
  return hallMembers(l)
    .filter((m) => m.classOf === classOf)
    .flatMap((m): Member[] => {
      const { votes, year } = m;
      if (m.kind === 'player') return l.players[m.id] ? [{ kind: 'player', votes, year, person: l.players[m.id] }] : [];
      if (m.kind === 'coach')
        return l.retiredCoaches[m.id] ? [{ kind: 'coach', votes, year, person: l.retiredCoaches[m.id] }] : [];
      return l.gms[m.id] ? [{ kind: 'gm', votes, year, person: l.gms[m.id] }] : [];
    });
}

/** Members by name with what they were: a player each, the coaches together, the general managers together. */
function names(ref: Referrer, ms: Member[]): string[] {
  const staff = (kind: 'coach' | 'gm') => {
    const xs = ms.filter((m) => m.kind === kind);
    return xs.length ? [`${JOB[kind][xs.length > 1 ? 1 : 0]} ${listed(xs.map((m) => full(m.person)))}`] : [];
  };
  return [
    ...ms.flatMap((m) => (m.kind === 'player' ? [`${posWord(m.person.position)} ${ref.man(m.person.id)}`] : [])),
    ...staff('coach'),
    ...staff('gm'),
  ];
}

const seasonsOf = (p: Player) => Object.keys(p.statTeams ?? {}).map(Number);

/** What he won, as the end of a sentence: his awards, else his All-League teams, else his last title. */
function honors(l: League, p: Player): string {
  const awards = l.awards.flatMap((a) =>
    AWARD_KEYS.flatMap((k) => (a.winners[k]?.playerId === p.id ? [{ season: a.season, k }] : [])),
  );
  if (awards.length === 1) return ` and was the ${AWARD_NAMES[awards[0].k]} in ${awards[0].season}`;
  if (awards.length) return ` and won ${count(awards.length)} of the league's season awards`;
  const allLeague = l.awards.filter((a) => a.allLeague.some((t) => t.some((w) => w.playerId === p.id))).length;
  if (allLeague) return ` and was named All-League ${times(allLeague)}`;
  const titles = seasonsOf(p).filter((s) =>
    p.statTeams![s].includes(l.history.find((h) => h.season === s)?.championId ?? -1),
  );
  return titles.length ? ` and won the title in ${Math.max(...titles)}` : '';
}

/** A member's career in a sentence that opens on `who`. */
function career(l: League, m: Member, who: string): string {
  if (m.kind === 'player') {
    const seasons = seasonsOf(m.person);
    const teams = new Set(seasons.flatMap((s) => m.person.statTeams![s]));
    const before = seasonsBeforeRecord(l, m.person);
    const where = teams.size === 1 && !before ? ` for the ${l.teams[[...teams][0]].name}` : '';
    return `${who} played ${seasonsWords(seasons.length + before)}${where}${honors(l, m.person)}.`;
  }
  const r = m.kind === 'coach' ? coachRecord(l, m.person, ['headCoach']) : gmRecord(l, m.person);
  const last = Math.max(...r.seasons.map((s) => s.season));
  const won = r.titles ? `won ${count(r.titles)} ${r.titles === 1 ? 'title' : 'titles'}` : `won ${r.regular.w} games`;
  return `${who} ${won} as a ${JOB[m.kind][0]} and last ${m.kind === 'coach' ? 'coached' : 'worked'} in ${last}.`;
}

/** The top player's career as the vote's story has it: the team he wears in the Hall, then what he won. */
function topCareer(l: League, p: Player): string {
  const seasons = seasonsOf(p);
  const before = seasonsBeforeRecord(l, p);
  const n = seasons.length + before;
  const team = hallTeam(l, 'player', p.id);
  const there = seasons.filter((s) => team !== null && p.statTeams![s].includes(team)).length;
  // Seasons before the league's record have no team on file, so a share of them can't be told.
  const spent =
    team === null || before
      ? `played ${seasonsWords(n)}`
      : there === n
        ? `played all of his ${seasonsWords(n)} for the ${l.teams[team].name}`
        : there * 2 > n
          ? `played ${count(there)} of his ${seasonsWords(n)} for the ${l.teams[team].name}`
          : `played ${seasonsWords(n)} for ${count(new Set(seasons.flatMap((s) => p.statTeams![s])).size)} teams`;
  return `He ${spent}${honors(l, p)}.`;
}

/** One story from its parts, around the class's first member. */
function build(
  c: Base,
  kind: EditionStory['kind'],
  ref: Referrer,
  classOf: number,
  members: Member[],
  at: { said: string[] },
  x: { headline: string; paragraphs: string[][]; numbers?: EditionStory['numbers'] },
): EditionStory {
  const paragraphs = x.paragraphs.map((p) => p.filter(Boolean).join(' ')).filter(Boolean);
  at.said.push(...paragraphs.flatMap((p) => sentencesOf(p)));
  const [top] = members;
  return {
    key: c.key,
    kind,
    angle: c.angle,
    tier: c.tier,
    clubId: c.clubId,
    kicker: 'Hall of Fame',
    headline: x.headline,
    summary: sentencesOf(paragraphs[0])[0],
    picture:
      top.kind === 'player' ? { playerId: top.person.id } : top.kind === 'coach' ? { coachId: top.person.id } : {},
    cast: ref.named(),
    numbers: [
      { value: String(classOf), label: 'Class' },
      { value: String(members.length), label: members.length === 1 ? 'Member' : 'Members' },
      ...(x.numbers ?? []),
    ],
    paragraphs,
    links: members.flatMap((m) => (m.kind === 'player' ? [{ kind: 'player' as const, playerId: m.person.id }] : [])),
  };
}

/** Players elected together are named once each: the referrer knows them all, so two of a surname stay full names. */
const refer = (l: League, members: Member[]) =>
  referrer(l, { playerIds: members.flatMap((m) => (m.kind === 'player' ? [m.person.id] : [])) });

/** The class voted in, the week of the final: who drew the most votes and what he did, then who else was elected. */
export function hallVoteStory(l: League, c: Base, classOf: number, at: { said: string[] }): EditionStory {
  const members = classMembers(l, classOf);
  const ref = refer(l, members);
  const [top, ...rest] = members;
  const { lastName } = top.person;
  const share = `${Math.round((top.votes / HALL.voters) * 100)}%`;
  const players = rest.filter((m) => m.kind === 'player');
  const staff = rest.filter((m) => m.kind !== 'player');
  const others = players.length ? players : staff;
  const lede = `${cap(names(ref, [top])[0])} was elected to the Hall of Fame on ${top.kind === 'gm' ? pron(top.person).his : 'his'} ${ORDINAL[top.year] ?? 'last'} ballot with ${share} of the vote.`;
  return build(c, 'hall', ref, classOf, members, at, {
    headline:
      members.length === 1
        ? head(`${full(top.person)} is elected to the Hall of Fame`, `${lastName} is elected to the Hall of Fame`)
        : members.length === 2
          ? head(
              `${lastName} and ${rest[0].person.lastName} are elected to the Hall of Fame`,
              `The Hall of Fame elects its Class of ${classOf}`,
            )
          : head(
              `${full(top.person)} leads the Hall of Fame's Class of ${classOf}`,
              `${lastName} leads the Hall of Fame's Class of ${classOf}`,
            ),
    paragraphs: [
      [lede, top.kind === 'player' ? topCareer(l, top.person) : career(l, top, lastName)],
      rest.length
        ? [
            `${cap(listed(names(ref, others)))} ${others.length > 1 ? 'were' : 'was'} also elected.`,
            players.length && staff.length
              ? `So ${staff.length > 1 ? 'were' : 'was'} ${listed(names(ref, staff))}.`
              : '',
            `The ${count(members.length)} members of the Class of ${classOf} will be enshrined before next season.`,
          ]
        : [`${lastName} is the only member of the Class of ${classOf} and will be enshrined before next season.`],
    ],
    numbers: [{ value: share, label: 'Of the vote' }],
  });
}

/**
 * The class goes in, cut-down day of its year: the gold jacket named once, then a sentence each for the three who drew
 * the most votes, then the rest of a bigger class by name.
 */
export function hallJacketStory(l: League, c: Base, classOf: number, at: { said: string[] }): EditionStory {
  const members = classMembers(l, classOf);
  const ref = refer(l, members);
  const n = members.length;
  const [top] = members;
  const surnames = members.map((m) => m.person.lastName);
  // Named in the first sentence: a small class whole, a bigger one by its first member.
  const opening = n <= NAMED ? members : [top];
  const first = [
    n <= NAMED
      ? `${cap(listed(names(ref, members)))} went into the Hall of Fame today as the Class of ${classOf}.`
      : `${cap(names(ref, opening)[0])} went into the Hall of Fame today with ${count(n - 1)} others in the Class of ${classOf}.`,
    n === 1
      ? `${top.person.lastName} received the gold jacket at the ceremony.`
      : 'They received their gold jackets at the ceremony.',
  ];
  const told = members.slice(0, NAMED);
  const second = told.map((m) =>
    career(
      l,
      m,
      opening.includes(m) ? (m.kind === 'player' ? ref.man(m.person.id) : m.person.lastName) : cap(names(ref, [m])[0]),
    ),
  );
  const rest = members.slice(NAMED);
  return build(c, 'day', ref, classOf, members, at, {
    headline: head(
      n === 1
        ? `${surnames[0]} receives a gold jacket`
        : n <= NAMED
          ? `${listed(surnames)} receive their gold jackets`
          : `The Class of ${classOf} receives its gold jackets`,
      `The Class of ${classOf} receives its gold jackets`,
    ),
    paragraphs: [
      first,
      second,
      rest.length
        ? [`${cap(listed(names(ref, rest)))} ${rest.length > 1 ? 'are' : 'is'} also in the Class of ${classOf}.`]
        : [],
    ],
  });
}
