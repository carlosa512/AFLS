import { coachTitle } from '../engine/coaching';
import { coachCharacter } from '../engine/coachTraits';
import { coachRecord, type CoachCareerSeason } from '../engine/records';
import type { Coach, League } from '../engine/types';
import { recordText } from '../engine/words';

/**
 * A coach in two to four plain sentences, the way someone who follows the league would say it: where he coaches and
 * since when, the job before that, his record as a head coach, and what he is known for. Read only from what the card
 * already shows (his career, his public reputation), so the fog of war holds. docs/UI.md, "Words on a screen".
 */
export function coachOverview(league: League, c: Coach): string[] {
  const out: string[] = [];
  const stints = stintsOf(coachRecord(league, c).seasons);
  const teamName = (id: number) => `the ${league.teams[id].city} ${league.teams[id].name}`;
  const job = (s: Stint) => coachTitle({ role: s.role, room: s.room }).toLowerCase();
  const years = (s: Stint) => (s.from === s.to ? `in ${s.from}` : `from ${s.from} to ${s.to}`);
  const current = stints.at(-1);
  const active = c.teamId !== null && !!league.coaches[c.id];
  // A row is written only once he coaches a game in a job: between seasons his new job (a promotion, or a move to
  // another team) has none yet, so his last row is an old job.
  const newJob =
    active && (!current || current.teamId !== c.teamId || current.role !== c.role || current.room !== c.room);
  const holdsIt = active && !newJob;

  if (newJob) {
    out.push(`${c.lastName} is in his first season as ${coachTitle(c).toLowerCase()} of ${teamName(c.teamId!)}.`);
    if (current)
      out.push(
        `Before that he was ${job(current)} ${current.teamId === c.teamId ? 'there' : `of ${teamName(current.teamId)}`} ${years(current)}.`,
      );
  } else if (holdsIt && current) {
    const before = stints.at(-2);
    // Promoted on the same team: his job dates from the promotion, not from the year he joined.
    const promoted = before?.teamId === current.teamId;
    const since = promoted ? current.from : (c.since ?? current.from);
    out.push(`${c.lastName} has been ${job(current)} of ${teamName(current.teamId)} since ${since}.`);
    if (before)
      out.push(
        `Before that he was ${job(before)} ${promoted ? 'there' : `of ${teamName(before.teamId)}`} ${
          // Promoted during a season: the old job ran until that year's promotion.
          promoted && before.to === current.from && before.from < before.to
            ? `from ${before.from} until his promotion in ${before.to}`
            : years(before)
        }.`,
      );
  } else if (current) {
    out.push(`${c.lastName} was ${job(current)} of ${teamName(current.teamId)} ${years(current)}.`);
  }

  const head = coachRecord(league, c, ['headCoach']);
  if (head.seasons.length) {
    const trips = head.playoffTrips;
    const titles = head.titles;
    out.push(
      `As a head coach he is ${recordText(head.regular)}` +
        (titles ? ` with ${count(titles, 'title')}.` : trips ? ` with ${count(trips, 'playoff trip')}.` : '.'),
    );
  }

  const { name, lines } = coachCharacter(c);
  const article = /^[AEIOU]/.test(name) ? 'an' : 'a';
  const meaning = name === 'Climber' && c.role === 'headCoach' ? climbingHeadCoach(league, c) : MEANING[name];
  if (meaning) out.push(`Around the league he is known as ${article} ${name.toLowerCase()}, ${meaning}.`);
  else {
    // A label with no meaning written here yet: the label, then his reputation's own line.
    out.push(`Around the league he is known as ${article} ${name.toLowerCase()}.`);
    if (lines[0] && !/:/.test(lines[0])) out.push(aboutHim(lines[0]));
  }
  return out.slice(0, 4);
}

interface Stint {
  teamId: number;
  role: CoachCareerSeason['role'];
  room?: CoachCareerSeason['room'];
  from: number;
  to: number;
}

/** His seasons joined into jobs, oldest first: the same team and the same job in a row are one stint. */
function stintsOf(seasons: CoachCareerSeason[]): Stint[] {
  const out: Stint[] = [];
  for (const s of [...seasons].sort((a, b) => a.season - b.season)) {
    const last = out.at(-1);
    if (last && last.teamId === s.teamId && last.role === s.role && last.room === s.room) last.to = s.season;
    else out.push({ teamId: s.teamId, role: s.role, room: s.room, from: s.season, to: s.season });
  }
  return out;
}

/** What each reputation means, said plainly after its label so a reader never has to guess what "a climber" is. */
const MEANING: Record<string, string> = {
  Climber: 'a coach who wants to run his own team',
  Lifer: 'a coach who is happy where he is and does not chase the next job',
  'Loyal Lieutenant': 'a coach who follows his old boss when he calls and stays where he is wanted',
  'Hired Gun': 'a coach who goes wherever the best job is',
  Chameleon: 'a coordinator who runs whatever his head coach asks for',
  'True Believer': 'a coordinator who runs his own system wherever he goes',
  Disciplinarian: 'a coach whose teams draw few flags and keep a quiet locker room',
  'Player’s Coach': 'a coach his players love, though his teams draw more flags',
  'Steady Hand': 'with nothing extreme about him',
};

/**
 * A head coach already runs his own team, so his climbing is toward a bigger job, and one of the biggest jobs
 * (`bigJob`) is already as big as they come.
 */
function climbingHeadCoach(league: League, c: Coach): string {
  if (c.teamId === null) return 'a head coach who wants a bigger job than his last one';
  return bigJob(league, c.teamId)
    ? 'a head coach who already has one of the league’s biggest jobs and still wants more'
    : 'a head coach who is always looking for a bigger job';
}

/**
 * One of the league's biggest jobs: a big market, or a team with two titles or more in this league's history, so a
 * small market that keeps winning becomes one as the save goes on. Both are public.
 */
function bigJob(league: League, teamId: number): boolean {
  const titles = league.history.filter((h) => h.championId === teamId).length;
  return league.teams[teamId].staffBudgetMult >= 1.08 || titles >= 2;
}

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const count = (n: number, noun: string) => `${NUMBERS[n] ?? n} ${noun}${n === 1 ? '' : 's'}`;

/** A reputation line as a sentence about him: "Runs a tight ship…" becomes "He runs a tight ship…". */
function aboutHim(line: string): string {
  return /^(He|His|If)\b/.test(line) ? line : `He ${line[0].toLowerCase()}${line.slice(1)}`;
}
