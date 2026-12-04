/**
 * Where are they now, for reading the words (a preview, not a check): plays seasons as a GM who keeps his job and writes
 * every one of the director's yearly letters and notes on your former players and coaches to `.check/former-letters.md`.
 * With `--counts` it plays three seeds and heads the file with a table a season (key people at the title game, the
 * letter's rows, notes filed): the figures `FORMER` (`formerPeople.ts`), `LETTER` and `NOTES` (`formerMail.ts`) are
 * tuned from.
 *
 *   npm run former-letters [-- seed] [--seasons n] [--counts]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { employed } from '../src/engine/employment';
import { keyPeople } from '../src/engine/formerPeople';
import { createLeague } from '../src/engine/generate';
import { deliverMail } from '../src/engine/inbox';
import { acceptGmOffer, pendingGmOffers } from '../src/engine/leadership';
import { playWeek } from '../src/engine/league';
import { advanceOffseason, beginOffseason } from '../src/engine/offseason';
import type { InboxMessage } from '../src/engine/types';

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args[i + 1];
};
const seed = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'former-preview';
const seasons = Number(flag('--seasons') ?? 6);
const counts = args.includes('--counts');

interface Season {
  season: number;
  keyPeople: number;
  rows: number;
  notes: number;
}

function play(s: string): { mail: InboxMessage[]; table: Season[] } {
  const l = createLeague({ seed: s });
  const first = l.season;
  const mail: InboxMessage[] = [];
  const seen = new Set<string>();
  const table: Season[] = [];
  const file = () => {
    deliverMail(l);
    for (const m of l.inbox ?? [])
      if (m.id.startsWith('former:') && !seen.has(m.id)) {
        seen.add(m.id);
        mail.push(structuredClone(m));
      }
  };
  file();
  for (let i = 0; i < 100 * seasons && l.season < first + seasons; i++) {
    if (l.phase === 'complete') {
      const letter = mail.find((m) => m.id === `former:${l.season}`);
      table.push({
        season: l.season - first + 1,
        keyPeople: keyPeople(l).length,
        rows: letter?.sections?.[0].rows.length ?? 0,
        notes: mail.filter((m) => m.season === l.season && m.id.includes(':n:')).length,
      });
    }
    if (l.phase === 'resign' && pendingGmOffers(l)) {
      const offers = l.leadership.search!.offers;
      acceptGmOffer(l, (offers.find((o) => o.teamId === l.userTeamId) ?? offers[0]).teamId);
    } else if (l.phase === 'regular' || l.phase === 'playoffs') playWeek(l);
    else if (l.phase === 'complete') beginOffseason(l);
    else advanceOffseason(l, { autoUser: true });
    if (!employed(l) && !pendingGmOffers(l)) break;
    file();
  }
  return { mail, table };
}

const out: string[] = [`# Where are they now (${seed}, ${seasons} seasons)`];
const main = play(seed);
if (counts) {
  out.push('\n## Counts a season\n', '| seed | season | key people | letter rows | notes |', '|---|---|---|---|---|');
  for (const s of [seed, `${seed}-2`, `${seed}-3`]) {
    const { table } = s === seed ? main : play(s);
    for (const r of table) out.push(`| ${s} | ${r.season} | ${r.keyPeople} | ${r.rows} | ${r.notes} |`);
    console.log(`${s}: ${table.map((r) => `${r.keyPeople}/${r.rows}/${r.notes}`).join('  ')}`);
  }
}
const { mail } = main;
out.push(`\n## The letters and notes: ${mail.length}`);
for (const m of mail) {
  out.push(`\n### ${m.season} ${m.phase}${m.week ? ` week ${m.week}` : ''}: ${m.subject}`, `\n${m.body}`);
  for (const sec of m.sections ?? [])
    for (const r of sec.rows) out.push(`\n- **${r.cells.join(' · ')}** ${r.note ?? ''}`);
}
mkdirSync('.check', { recursive: true });
writeFileSync('.check/former-letters.md', `${out.join('\n')}\n`);
console.log(`${mail.length} letters and notes written to .check/former-letters.md`);
