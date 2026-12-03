/**
 * The words of SNN's college tile (`snnCollege.ts` chooses what it tells, this writes it). Every sentence is a whole
 * line written by hand with slots for facts only (a school, a name, a score, a stat), chosen by a condition on public
 * facts through `say` (`voice.ts`) and none said before this league year. Two paragraphs: what the round decided, then
 * the prospects who stood out, each with a rough draft standing from the consensus (`boardRankAt`). Buzz only: a man is
 * named for a big line or an honor he holds, never for a bad game, and no line is written for one. No real trophy, bowl
 * or conference is named: a school is its name in `ORIGINS`, an honor is one of the plain names of our own.
 */
import { boardRankAt } from './collegeBoard';
import { COLLEGE_WEEKS } from './college';
import { AWARD_LABEL } from './draftNotesVoice';
import { honorsOf } from './collegeHonors';
import { ORIGINS } from './data/origins';
import { POSITION_NAMES } from './positions';
import { referrer } from './refer';
import { lineIn, clearsBar, type CollegeFacts } from './snnCollege';
import type { Candidate } from './snnWeek';
import type { CollegeAward, CollegeLine, EditionStory, League, Player } from './types';
import { around, say, sentencesOf, type Line } from './voice';

interface Wording {
  editionId: string;
  said: string[];
}

const M = (id: number) => `{M:${id}}`;
const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** Small counts in words, the rest in digits. */
const w = (n: number) => (Number.isInteger(n) && n >= 0 && n < SMALL.length ? SMALL[n] : String(n));
const plural = (n: number, one: string, many: string) => `${w(n)} ${n === 1 ? one : many}`;
const school = (origin: number) => ORIGINS[origin].name;
const posWord = (p: Player) => (p.position === 'OL' ? 'offensive lineman' : POSITION_NAMES[p.position].toLowerCase());

/** A rough draft standing from the consensus rank, in words: never a number. */
export function standing(rank: number): string {
  if (rank <= 10) return 'a likely top-ten pick';
  if (rank <= 32) return 'a likely first-round pick';
  if (rank <= 64) return 'a likely second-round pick';
  if (rank <= 96) return 'a likely third-round pick';
  if (rank <= 160) return 'a mid-round prospect';
  return 'a late-round prospect';
}

/** What his line says in a clause, from the stats his position's bar reads. Empty when the line holds none of them. */
export function lineClause(p: Player, x: CollegeLine): string {
  const n = (k: keyof CollegeLine) => x[k] ?? 0;
  const tds = (k: keyof CollegeLine) => (n(k) > 0 ? ` and ${plural(n(k), 'touchdown', 'touchdowns')}` : '');
  switch (p.position) {
    case 'QB':
      return n('passYds') ? `threw for ${n('passYds')} yards${tds('passTd')}` : '';
    case 'RB':
      return n('rushYds') ? `ran for ${n('rushYds')} yards${tds('rushTd')}` : '';
    case 'WR':
    case 'TE':
      return n('rec') && n('recYds')
        ? `caught ${plural(n('rec'), 'pass', 'passes')} for ${n('recYds')} yards${tds('recTd')}`
        : '';
    case 'EDGE':
    case 'DT':
      if (n('sacks')) return `had ${plural(n('sacks'), 'sack', 'sacks')}`;
      return n('tfl') ? `had ${plural(n('tfl'), 'tackle', 'tackles')} for loss` : '';
    case 'LB':
      if (n('tkl'))
        return `made ${n('tkl')} tackles${n('tfl') ? ` and ${plural(n('tfl'), 'tackle', 'tackles')} for loss` : ''}`;
      return n('tfl') ? `made ${plural(n('tfl'), 'tackle', 'tackles')} for loss` : '';
    case 'CB':
    case 'S':
      return n('defInt') ? `intercepted ${plural(n('defInt'), 'pass', 'passes')}` : '';
    default:
      return '';
  }
}

interface Sheet {
  school: string;
  pos: string;
  id: number;
  clause: string;
  /** The award he holds, or else the All-America team he is on ("first", "second"). */
  award: string;
  team: string;
  rank: number;
  /** His standing in words, for a line that folds it in. */
  stands: string;
}

const LINE: Line<Sheet>[] = [
  { text: (s) => `${s.school} ${s.pos} ${M(s.id)} ${s.clause}.` },
  { text: (s) => `${M(s.id)}, the ${s.school} ${s.pos}, ${s.clause}.` },
  { text: (s) => `${M(s.id)} ${s.clause} for ${s.school}.` },
];
const FOLD: Line<Sheet>[] = [
  { text: (s) => `${M(s.id)} ${s.clause} for ${s.school}, and most draft boards have him as ${s.stands}.` },
  { text: (s) => `${s.school} ${s.pos} ${M(s.id)}, ${s.stands} on most draft boards, ${s.clause}.` },
  { text: (s) => `${M(s.id)}, ${s.stands} by the draft boards, ${s.clause} for ${s.school}.` },
];
const HONORED: Line<Sheet>[] = [
  { when: (s) => !!s.award, text: (s) => `${s.school} ${s.pos} ${M(s.id)} was named ${s.award} this season.` },
  { when: (s) => !!s.award, text: (s) => `${M(s.id)}, the ${s.school} ${s.pos}, won ${s.award} this season.` },
  { when: (s) => !s.award, text: (s) => `${s.school} ${s.pos} ${M(s.id)} made the ${s.team} All-America team.` },
  {
    when: (s) => !s.award,
    text: (s) => `${M(s.id)}, the ${s.school} ${s.pos}, was named to the ${s.team} All-America team.`,
  },
];
const BOARDS: Line<Sheet>[] = [
  { text: (s) => `Draft boards have ${M(s.id)} as ${standing(s.rank)}.` },
  { text: (s) => `${M(s.id)} is ${standing(s.rank)} on most draft boards.` },
  { text: (s) => `Most draft boards list ${M(s.id)} as ${standing(s.rank)}.` },
];
const GROUP: Line<{ names: string; stands: string; both: boolean }>[] = [
  { text: (s) => `Draft boards have ${s.names} ${s.both ? 'both' : 'all'} as ${s.stands}.` },
  { text: (s) => `${s.names} are ${s.both ? 'both' : 'all'} ${s.stands} on most draft boards.` },
];
/** A standing said of a group: "a likely top-ten pick" becomes "likely top-ten picks". */
const plurally = (t: string) => `${t.replace(/^an? /, '')}s`;
const NEXT: Line<{ games: number }>[] = [
  { text: () => 'The two winners meet next week for the title.' },
  { text: () => 'Next week the two winners play for the championship.' },
];
const FINISH: Line<{ school: string; rec: string }>[] = [
  { text: (s) => `${s.school} finished the season ${s.rec}.` },
  { text: (s) => `The title gives ${s.school} a ${s.rec} year.` },
];

/** The honor he holds, the award first. An honor that went outside the class is never his. */
function honorOf(l: League, id: number): { award: string; team: string } {
  const honors = honorsOf(l.college!, id);
  const award = honors.find((h): h is { award: CollegeAward } => 'award' in h);
  const team = honors.find((h) => 'team' in h);
  return {
    award: award ? AWARD_LABEL[award.award] : '',
    team: team && 'team' in team ? (team.team === 1 ? 'first' : 'second') : '',
  };
}

/** A school's record through a week, wins and losses of every game it has played. */
function recordOf(l: League, origin: number, week: number): string {
  const s = l.college!.schools.find((x) => x.origin === origin)!;
  const done = s.games.filter((g) => g.week <= week);
  return `${done.filter((g) => g.us > g.them).length}–${done.filter((g) => g.us < g.them).length}`;
}

/** The tile for the class's semifinals or title game. */
export function collegeStory(l: League, cand: Candidate, at: Wording): EditionStory {
  const x: CollegeFacts = cand.college!;
  const week = x.round === 'semi' ? COLLEGE_WEEKS.semi : COLLEGE_WEEKS.final;
  const key = cand.key;
  const base = around(l, at.said);
  const pick = <S>(bank: readonly Line<S>[], sheet: S, slot: string) => {
    const text = say(bank, sheet, { key: `${at.editionId}:${key}`, slot, skip: base.skip });
    if (text) at.said.push(...sentencesOf(text));
    return text;
  };
  const score = (g: CollegeFacts['games'][number]) => `${g.winnerScore}–${g.loserScore}`;
  const beat = (g: CollegeFacts['games'][number]) => `${school(g.winner)} beat ${school(g.loser)} ${score(g)}`;

  // What the round decided.
  const first: string[] = [];
  let headline: string;
  if (x.round === 'semi') {
    first.push(`${x.games.map(beat).join(' and ')} to reach the college title game.`);
    first.push(pick(NEXT, { games: x.games.length }, 'next'));
    const names = x.games.map((g) => school(g.winner)).join(' and ');
    headline = `${names} reach the college title game`;
    if (headline.length > 70) headline = 'Two schools reach the college title game';
  } else {
    const g = x.games[0];
    first.push(`${beat(g)} to win the college title.`);
    first.push(pick(FINISH, { school: school(g.winner), rec: recordOf(l, g.winner, week) }, 'finish'));
    headline = `${school(g.winner)} wins the college title`;
  }

  // The prospects who stood out, each with his line or his honor. The standing is said once for a group that shares it,
  // else folded into the first two men's sentences, so no ending repeats and no shape comes twice running.
  const sheets: Sheet[] = x.standouts.map((id) => {
    const p = l.players[id];
    const line = lineIn(l, id, week, x.round)!;
    const rank = boardRankAt(l, p, week) || 999;
    return {
      school: school(l.college!.schools[l.college!.prospects[id].school].origin),
      pos: posWord(p),
      id,
      clause: clearsBar(p, line) ? lineClause(p, line) : '',
      ...honorOf(l, id),
      rank,
      stands: standing(rank),
    };
  });
  const same = sheets.length > 1 && sheets.every((s) => s.stands === sheets[0].stands);
  const second: string[] = [];
  const turn = <S>(bank: readonly Line<S>[], i: number) => [bank[i % bank.length]];
  sheets.forEach((s, i) => {
    const folds = !same && i < 2;
    if (s.clause) {
      second.push(pick(folds ? turn(FOLD, i) : turn(LINE, i + 1), s, `line:${s.id}`));
    } else {
      const lede = pick(
        HONORED.filter((h) => h.when!(s))
          .slice(i % 2)
          .slice(0, 1),
        s,
        `honor:${s.id}`,
      );
      if (lede) second.push(lede);
      if (folds && lede) second.push(pick(BOARDS, s, `boards:${s.id}`));
    }
  });
  if (same) {
    const names = sheets.map((s) => M(s.id));
    const list = names.length === 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    second.push(pick(GROUP, { names: list, stands: plurally(sheets[0].stands), both: names.length === 2 }, 'group'));
  }

  const parts = [...first, ...second];
  const cast = [...new Set(parts.flatMap((t) => [...t.matchAll(/\{M:(\d+)\}/g)].map((m) => Number(m[1]))))];
  const ref = referrer(l, { playerIds: cast });
  const resolved = (t: string) =>
    t
      .replace(/\{M:(\d+)\}/g, (_, n: string) => ref.man(Number(n)))
      .replace(/(^|[.?!] )([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase());
  const paragraphs = [first, second].map((ps) => ps.map(resolved).join(' ')).filter(Boolean);
  at.said.push(...paragraphs.flatMap((t) => sentencesOf(t)));

  return {
    key,
    kind: 'college',
    angle: x.round,
    tier: cand.tier,
    clubId: -1,
    kicker: 'College',
    headline,
    summary: sentencesOf(paragraphs[0]).slice(0, 2).join(' '),
    picture: { playerId: x.standouts[0], teamIds: [] },
    cast,
    numbers: x.games
      .slice(0, 3)
      .map((g) => ({ value: score(g), label: x.round === 'semi' ? school(g.winner) : 'Title game' })),
    paragraphs,
    links: cast.map((id) => ({ kind: 'player' as const, playerId: id })),
  };
}
