/**
 * The Hall of Fame's words in a letter (`hallMail.ts`): the league office naming a class, its line for each of your
 * former players on the ballot, and the plain letter of a former head coach or general manager of yours who is elected.
 * Written to the house rules (`docs/NEWS.md`, "Words in a letter"): the news first, plain sentences, two numbers at
 * most in one, no colon, dash or semicolon inside a sentence.
 */
import { POSITION_NAMES } from './positions';
import type { Position } from './types';

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const count = (n: number) => COUNT[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const seasons = (n: number) => `${count(n)} season${n === 1 ? '' : 's'}`;

/** "quarterback", "offensive lineman": the position as a word before a name. */
export const posWord = (pos: Position) => (pos === 'OL' ? 'offensive lineman' : POSITION_NAMES[pos].toLowerCase());

/**
 * The class letter's opening: who was elected and when they are enshrined, first-ballot picks named. `names` are full
 * names with a role before them ("quarterback Joe Smith"); `first` the surnames elected on their first ballot. An empty
 * class says so.
 */
export function classOpening(classOf: number, names: string[], first: string[]): string {
  if (!names.length)
    return [
      `No candidate received the 80% of the vote needed for the Hall of Fame's Class of ${classOf}.`,
      `There will be no enshrinement before the ${classOf} season.`,
    ].join(' ');
  const one = names.length === 1;
  const out = [`${cap(listed(names))} ${one ? 'was' : 'were'} elected to the Hall of Fame in the Class of ${classOf}.`];
  if (first.length === names.length && !one)
    out.push(`${names.length === 2 ? 'Both' : `All ${count(names.length)}`} were elected on their first ballot.`);
  else if (first.length)
    out.push(`${listed(first)} ${first.length === 1 ? 'was' : 'were'} elected on the first ballot.`);
  out.push(`${one ? 'He' : 'They'} will be enshrined before the ${classOf} season.`);
  return out.join(' ');
}

/** One of your former players on the ballot and not elected: his share, and whether he stays on it. */
export function ballotLine(name: string, team: string, share: string, how: 'stays' | 'drops' | 'last'): string {
  const who = `${name}, who played his last season for the ${team},`;
  return how === 'drops'
    ? `${who} received ${share} of the vote and drops off the ballot.`
    : how === 'last'
      ? `${who} received ${share} of the vote in his last year on the ballot.`
      : `${who} received ${share} of the vote and stays on the ballot.`;
}

/** A former head coach's or general manager's letter the day he is elected, in the plain voice. */
export function staffElected(role: 'coach' | 'gm', city: string, n: number): string {
  const moment =
    role === 'coach'
      ? `I coached in ${city} for ${seasons(n)}, and those seasons are part of this.`
      : `I ran the front office in ${city} for ${seasons(n)}, and that work is part of this.`;
  return [
    `I got the call today. I'm in the Hall of Fame.`,
    moment,
    `I hope you'll be there when I get my jacket.`,
  ].join('\n\n');
}
