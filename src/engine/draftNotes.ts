/**
 * The scouting director's draft letters (spec `docs/superpowers/specs/2026-12-02-draft-class-season-design.md`, "The
 * director's draft letter"): where we would pick today and our needs there, the moves on your list, the risers and
 * fallers we have scouted with his call on each (real, hype or overdone), who is worth a visit and the big names we
 * have not seen. Filed at kickoff, after weeks 4, 9, 13 and 16 and after the title game, never on a trade letter's
 * week. Reads only: every call is worked out when the letter is written (`riseCall`), nothing here draws or stores
 * anything but the letter, and nothing in the sim reads it. Words in `draftNotesVoice.ts`.
 */
import { COLLEGE_WEEKS } from './college';
import { boardRankAt, finishThrough } from './collegeBoard';
import { honorsOf } from './collegeHonors';
import { COLLEGE } from './collegeTuning';
import { ORIGINS } from './data/origins';
import { adviceNeeds } from './directorAdvice';
import {
  AWARD_LABEL,
  BIG_NOTE,
  CHAMPION_NOTE,
  FALLER_NOTE,
  HONOR_NOTE,
  LIST_NOTE,
  NEEDS_NOTE,
  OPEN,
  QUIET,
  RISER_NOTE,
  RUN_WORDS,
  UNSEEN_MOVE,
  VISIT_NOTE,
  type MoveFacts,
  type PlaceFacts,
} from './draftNotesVoice';
import { fillsNeed, fitsScheme, ourProjectedPicks, riseCall, type RiseCall } from './draftRead';
import { employed } from './employment';
import { MIN_KNOWLEDGE } from './minKnowledge';
import { POSITION_NAMES } from './positions';
import { knowledge } from './scouting';
import { director, type Draft } from './senders';
import type {
  CollegeAward,
  CollegeLine,
  CollegeSeason,
  CollegeStat,
  League,
  MailSection,
  Player,
  Position,
} from './types';
import { watchList } from './watch';
import { aroundShape, markLetter, say, seasonSaid, sentencesOf, type Line } from './voice';
import { ordinal } from './words';

export type DraftNoteMoment = 'kickoff' | 'w5' | 'w10' | 'w14' | 'w17' | 'title';

/** The league week each in-season letter files at: after weeks 4, 9, 13 and 16 are played (never 6 or 9, the trade letters). */
const MOMENT_WEEK: Record<Exclude<DraftNoteMoment, 'title'>, number> = { kickoff: 1, w5: 5, w10: 10, w14: 14, w17: 17 };
/** The college week each letter's moves are counted from: the week of the letter before it (the title's, the kickoff). */
const SINCE: Record<DraftNoteMoment, number> = { kickoff: 0, w5: 0, w10: 4, w14: 9, w17: 13, title: 0 };

/** The moment the league is at, if it is one the director writes at. Never while you have no job. */
export function draftNoteMoment(league: League): DraftNoteMoment | null {
  if (!employed(league) || !league.college) return null;
  if (league.phase === 'regular') {
    for (const [moment, week] of Object.entries(MOMENT_WEEK) as [DraftNoteMoment, number][])
      if (league.week === week) return moment;
  }
  // An exact week like the others: the week after the title game is revealed, so a save upgraded later never files it.
  if (
    league.phase === 'playoffs' &&
    league.week === COLLEGE_WEEKS.final + 1 &&
    league.college.revealed >= COLLEGE_WEEKS.final
  )
    return 'title';
  return null;
}

/** How far from one of our picks a prospect's rank may sit and still count as near it, by the pick's round. */
const WINDOW = (round: number) => (round === 1 ? 8 : round <= 3 ? 12 : 20);
/** Most rows a section lists. */
const MAX = { picks: 3, moves: 3, list: 6, visit: 3, big: 3, honors: 7, champions: 4 } as const;
/** A "big name": ranked this high on the board. */
const BIG_RANK = 12;

const positionName = (pos: Position) => POSITION_NAMES[pos].toLowerCase();
const positionWord = (p: Player) => positionName(p.position);
const nameOf = (p: Player) => `${p.firstName} ${p.lastName}`;
const places = (move: number) => `${move > 0 ? 'Up' : 'Down'} ${Math.abs(move)} places`;

/** A game line that stood out in the span, in words: his best game against the bar for his position. */
const STAT_WORDS: Partial<Record<CollegeStat, (n: number) => string>> = {
  passYds: (n) => `${n} passing yards in a game`,
  passTd: (n) => `${n} touchdown passes in a game`,
  rushYds: (n) => `${n} rushing yards in a game`,
  rushTd: (n) => `${n} rushing touchdowns in a game`,
  recYds: (n) => `${n} receiving yards in a game`,
  recTd: (n) => `${n} touchdown catches in a game`,
  sacks: (n) => `${n} sacks in a game`,
  tkl: (n) => `${n} tackles in a game`,
  tfl: (n) => `${n} tackles for loss in a game`,
  defInt: (n) => `${n} interceptions in a game`,
};

function standoutLine(league: League, p: Player, since: number, now: number): string {
  const season = league.college!;
  const bar = COLLEGE.standout[p.position];
  if (!bar) return 'a big game';
  const cp = season.prospects[p.id];
  const games = season.schools[cp.school].games;
  let best: { stat: CollegeStat; value: number; ratio: number } | null = null;
  cp.lines.forEach((line: CollegeLine | null, k: number) => {
    const wk = games[k]?.week;
    if (!line || wk === undefined || wk <= since || wk > now) return;
    for (const [stat, min] of Object.entries(bar) as [CollegeStat, number][]) {
      const value = line[stat] ?? 0;
      if (value >= min && (!best || value / min > best.ratio)) best = { stat, value, ratio: value / min };
    }
  });
  const found = best as { stat: CollegeStat; value: number } | null;
  return found ? (STAT_WORDS[found.stat]?.(found.value) ?? 'a big game') : 'a big game';
}

/** The honor a prospect holds, in words, the award first. An honor that went outside the class is never his. */
function honorWords(season: CollegeSeason, p: Player): string {
  const honors = honorsOf(season, p.id);
  const award = honors.find((h): h is { award: CollegeAward } => 'award' in h);
  if (award) return AWARD_LABEL[award.award];
  const team = honors.find((h) => 'team' in h);
  return team && 'team' in team ? `${team.team === 1 ? 'first' : 'second'}-team All-America` : 'an honor';
}

const school = (season: CollegeSeason, p: Player) => ORIGINS[season.schools[season.prospects[p.id].school].origin].name;

/** The pick of ours a rank sits near, if any: the closest by its window. */
function nearPick(picks: { round: number; overall: number }[], rank: number) {
  let best: { round: number; overall: number; gap: number } | null = null;
  for (const k of picks) {
    const gap = Math.abs(rank - k.overall) / WINDOW(k.round);
    if (gap <= 1 && (!best || gap < best.gap)) best = { ...k, gap };
  }
  return best;
}
const pickWords = (round: number) => `${ordinal(round)}-round pick`;

/**
 * The director's letter for this moment of the class's season, or none: nothing outside a moment, nothing already filed
 * (the id is checked first, so a filed letter costs nothing per click) and nothing while you have no job.
 */
export function draftNotesMail(league: League, have: Set<string>): Draft[] {
  const moment = draftNoteMoment(league);
  const season = league.college;
  if (!moment || !season) return [];
  const id = `draftnotes:${season.season}:${moment}`;
  if (have.has(id)) return [];

  const sender = director(league);
  const now = season.revealed;
  const since = SINCE[moment];
  const needs = adviceNeeds(league);
  const picks = ourProjectedPicks(league);
  const said = seasonSaid(league, sender.from, 'draftnotes:');
  markLetter(said);
  const write = <C>(bank: readonly Line<C>[], c: C, slot: string) => {
    const text = say(bank, c, { key: id, slot, ...aroundShape(league, said) });
    said.push(...sentencesOf(text));
    return text;
  };

  const klass = league.draftClass
    .map((pid) => league.players[pid])
    .filter((p): p is Player => !!p && !p.retired && !!season.prospects[p.id]);
  const user = league.userTeamId;
  const known = (p: Player) => knowledge(league, user, p) >= MIN_KNOWLEDGE;
  const rankOf = (p: Player) => boardRankAt(league, p, now);
  const watched = new Set(watchList(league).map((e) => e.playerId));
  const shown = new Set<number>();
  const prospectRow = (p: Player, cells: string[], note: string, extra: { scout?: true } = {}) => {
    shown.add(p.id);
    return {
      playerId: p.id,
      cells: [nameOf(p), school(season, p), p.position, ...cells],
      note,
      watch: { playerId: p.id },
      ...(extra.scout ? { scout: { playerId: p.id } } : {}),
    };
  };
  const moveFacts = (p: Player, c: RiseCall): MoveFacts => ({
    call: c.call,
    reason: c.reason,
    position: positionWord(p),
    school: school(season, p),
    run: RUN_WORDS[finishThrough(season.schools[season.prospects[p.id].school], now)] ?? 'went far',
    honor: c.reason === 'honor' ? honorWords(season, p) : '',
    stat: c.reason === 'line' ? standoutLine(league, p, since, now) : '',
  });
  const callRow = (p: Player, c: RiseCall) =>
    prospectRow(
      p,
      [places(c.move), c.call === 'real' ? 'Real' : c.call === 'hype' ? 'Hype' : 'Overdone'],
      write(c.move > 0 ? RISER_NOTE : FALLER_NOTE, moveFacts(p, c), `move:${p.id}`),
    );

  const sections: MailSection[] = [];
  const add = (title: string, rows: MailSection['rows']) => {
    if (rows.length) sections.push({ title, layout: 'report', rows });
  };

  // 1. Where we pick: our first picks as the season stands, and the needs at the first of them.
  const first = picks[0];
  const needWords = needs.slice(0, 2).map((n) => positionName(n.position));
  add(
    'Where we pick',
    picks.slice(0, MAX.picks).map((k, i) => ({
      cells: [`${ordinal(k.round)} round`, `${ordinal(k.overall)} pick`],
      ...(i === 0 && needWords.length
        ? { note: write(NEEDS_NOTE, { first: needWords[0], second: needWords[1] ?? null }, 'needs') }
        : {}),
    })),
  );

  // The title letter sums up the class's season: its honors and the champions' prospects.
  if (moment === 'title') {
    const awards = (Object.entries(season.honors?.awards ?? {}) as [CollegeAward, number | null][])
      // An honor won outside the class has no winner here: it is never mentioned.
      .filter((entry): entry is [CollegeAward, number] => entry[1] !== null && !!league.players[entry[1]])
      .slice(0, MAX.honors);
    add(
      'Honors in the class',
      awards.map(([award, pid]) => {
        const p = league.players[pid];
        return prospectRow(
          p,
          [AWARD_LABEL[award]],
          write(HONOR_NOTE, { rank: rankOf(p), award: AWARD_LABEL[award], known: known(p) }, `honor:${p.id}`),
        );
      }),
    );
    const champion = season.schools[season.champion];
    add(
      "The champions' prospects",
      klass
        .filter((p) => season.schools[season.prospects[p.id].school] === champion && !shown.has(p.id))
        .sort((a, b) => rankOf(a) - rankOf(b) || a.id - b.id)
        .slice(0, MAX.champions)
        .map((p) =>
          prospectRow(
            p,
            [`Ranked ${ordinal(rankOf(p))}`],
            write(CHAMPION_NOTE, { rank: rankOf(p), known: known(p) }, `champ:${p.id}`),
          ),
        ),
    );
  }

  // 2. Your list: the director's starting ten at kickoff, then the moves of the prospects on it since the last letter.
  const listed = klass.filter((p) => watched.has(p.id) && !shown.has(p.id));
  const place = (p: Player): PlaceFacts => {
    const rank = rankOf(p);
    const near = nearPick(picks, rank);
    return {
      rank,
      position: positionWord(p),
      near: near ? pickWords(near.round) : null,
      need: fillsNeed(league, p, needs),
      fits: fitsScheme(league, p),
      unseen: !known(p),
    };
  };
  if (moment === 'kickoff') {
    const ours = new Set(
      (league.watch ?? [])
        .filter((e) => e.by === 'director' && e.added.season === league.season)
        .map((e) => e.playerId),
    );
    add(
      'Your list',
      listed
        .filter((p) => ours.has(p.id))
        .sort((a, b) => rankOf(a) - rankOf(b) || a.id - b.id)
        .map((p) => prospectRow(p, [`Ranked ${ordinal(rankOf(p))}`], write(LIST_NOTE, place(p), `list:${p.id}`))),
    );
  } else {
    const rows = listed
      .map((p) => ({ p, c: riseCall(league, p, since), move: boardRankAt(league, p, since) - rankOf(p) }))
      .filter((x) => x.c || (Math.abs(x.move) >= COLLEGE.call.minMove && !known(x.p)))
      .sort((a, b) => Math.abs(b.move) - Math.abs(a.move) || a.p.id - b.p.id)
      .slice(0, MAX.list)
      .map(({ p, c, move }) =>
        c
          ? callRow(p, c)
          : prospectRow(
              p,
              [places(move)],
              write(UNSEEN_MOVE, { places: Math.abs(move), up: move > 0 }, `unseen:${p.id}`),
            ),
      );
    add('Your list', rows);
  }

  // 3 and 4. Risers and fallers among the prospects we know, off your list (those are above), the biggest moves first.
  if (moment !== 'kickoff') {
    const calls = klass
      .filter((p) => !shown.has(p.id))
      .map((p) => ({ p, c: known(p) ? riseCall(league, p, since) : null }))
      .filter((x): x is { p: Player; c: RiseCall } => !!x.c);
    const top = (up: boolean) =>
      calls
        .filter((x) => x.c.move > 0 === up)
        .sort((a, b) => Math.abs(b.c.move) - Math.abs(a.c.move) || a.p.id - b.p.id)
        .slice(0, MAX.moves);
    add(
      'Risers',
      top(true).map(({ p, c }) => callRow(p, c)),
    );
    add(
      'Fallers',
      top(false).map(({ p, c }) => callRow(p, c)),
    );
  }

  // 5. Worth a visit: near one of our picks, fills a need or fits what we run, and we barely know him.
  const visits = klass
    .filter((p) => !shown.has(p.id) && !known(p))
    .map((p) => ({ p, near: nearPick(picks, rankOf(p)) }))
    .filter((x): x is { p: Player; near: NonNullable<typeof x.near> } => !!x.near)
    .sort((a, b) => a.near.gap - b.near.gap || rankOf(a.p) - rankOf(b.p) || a.p.id - b.p.id)
    .map((x) => ({ ...x, need: fillsNeed(league, x.p, needs), fits: fitsScheme(league, x.p) }))
    .filter((x) => x.need || x.fits)
    .slice(0, MAX.visit);
  add(
    'Worth a visit',
    visits.map((x) =>
      prospectRow(
        x.p,
        [`Ranked ${ordinal(rankOf(x.p))}`],
        write(
          VISIT_NOTE,
          {
            rank: rankOf(x.p),
            position: positionWord(x.p),
            near: pickWords(x.near.round),
            need: x.need,
            fits: x.fits,
            unseen: true,
          },
          `visit:${x.p.id}`,
        ),
        { scout: true },
      ),
    ),
  );

  // 6. Big names we have not seen: the consensus top of the class with no read of our own.
  add(
    "Big names we haven't seen",
    klass
      .filter((p) => !shown.has(p.id) && !known(p) && rankOf(p) <= BIG_RANK)
      .sort((a, b) => rankOf(a) - rankOf(b) || a.id - b.id)
      .slice(0, MAX.big)
      .map((p) =>
        prospectRow(
          p,
          [`Ranked ${ordinal(rankOf(p))}`],
          write(BIG_NOTE, { rank: rankOf(p), position: positionWord(p) }, `big:${p.id}`),
          { scout: true },
        ),
      ),
  );

  const moved = sections.some((s) => s.title === 'Risers' || s.title === 'Fallers' || s.title === 'Your list');
  const spot = first ? ordinal(first.overall) : null;
  const opening = write(
    OPEN,
    {
      moment: moment === 'kickoff' ? 'kickoff' : moment === 'title' ? 'title' : 'mid',
      spot,
      weeks: league.week - 1,
      champion: ORIGINS[season.schools[season.champion].origin].name,
    } as const,
    'open',
  );
  // A quiet stretch is said once, in the opening, rather than left for the reader to find out.
  const quiet =
    moment !== 'kickoff' && !moved
      ? ` ${write(QUIET, { moment: moment === 'title' ? 'title' : 'mid' } as const, 'quiet')}`
      : '';
  const subject =
    moment === 'kickoff'
      ? spot
        ? `The new draft class: we would pick ${spot}`
        : 'The new draft class'
      : moment === 'title'
        ? spot
          ? `The class after the title game: we would pick ${spot}`
          : 'The class after the title game'
        : spot
          ? `The draft class after week ${league.week - 1}: we would pick ${spot}`
          : `The draft class after week ${league.week - 1}`;

  return [
    {
      id,
      season: league.season,
      phase: league.phase,
      week: league.phase === 'regular' || league.phase === 'playoffs' ? league.week : 0,
      ...sender,
      category: 'scouting',
      subject,
      body: `${opening}${quiet}`,
      sections,
      actions: [{ kind: 'draft' }],
    },
  ];
}
