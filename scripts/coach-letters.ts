/**
 * A season of your head coach's letters at each of his three styles, for reading the words (a preview, not a check).
 *
 *   npm run coach-letters [-- seed team]
 *
 * Plays one season three times as a GM who answers every ask (`coachWeek.season.test.ts`'s way), with the head coach's
 * discipline set to 16 (terse), 10 (plain) and 4 (warm) before the first step, and writes every letter (subject,
 * opening, each row) to `.check/coach-letters.md`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { answerBench, questionOf } from '../src/engine/benching';
import { setTrait } from '../src/engine/coachTraits';
import { teamCoaches } from '../src/engine/coaching';
import { employed } from '../src/engine/employment';
import { createLeague } from '../src/engine/generate';
import { deliverMail } from '../src/engine/inbox';
import { acceptGmOffer, pendingGmOffers } from '../src/engine/leadership';
import { playWeek } from '../src/engine/league';
import { advanceOffseason } from '../src/engine/offseason';
import { answerRoomTalk, answerTalk } from '../src/engine/playerTalks';
import type { InboxMessage, League } from '../src/engine/types';

const seed = process.argv[2] ?? 'mail1';
const team = Number(process.argv[3] ?? 3);
const STYLES = [
  { name: 'Terse (a disciplinarian)', discipline: 16 },
  { name: 'Plain', discipline: 10 },
  { name: "Warm (a players' coach)", discipline: 4 },
];

/** The head coach's discipline, set on whoever holds the chair (a new one is set too). */
function setCoach(l: League, discipline: number): void {
  const hc = teamCoaches(l, l.userTeamId).find((c) => c.role === 'headCoach');
  if (hc) setTrait(hc, 'discipline', discipline);
}

function season(discipline: number): InboxMessage[] {
  const l = createLeague({ seed, userTeamId: team });
  setCoach(l, discipline);
  deliverMail(l);
  for (let i = 0; i < 100 && l.phase !== 'complete'; i++) {
    if (l.phase === 'resign' && pendingGmOffers(l)) {
      const offers = l.leadership.search!.offers;
      acceptGmOffer(l, (offers.find((o) => o.teamId === l.userTeamId) ?? offers[0]).teamId);
    } else if (l.phase === 'regular' || l.phase === 'playoffs') playWeek(l);
    else advanceOffseason(l, { autoUser: true });
    if (!employed(l) && !pendingGmOffers(l)) break;
    setCoach(l, discipline);
    deliverMail(l);
    for (const p of Object.values(l.players)) {
      const ask = p.teamId === l.userTeamId ? p.morale?.talk?.ask : undefined;
      if (!ask) continue;
      if (ask.cause === 'losing') answerRoomTalk(l, 'team', 'reassure');
      else if (ask.cause === 'benched')
        answerBench(l, p.id, questionOf(l.teams[l.userTeamId], p.id)?.holder === p.id ? 'thisWeek' : 'compete');
      else answerTalk(l, p.id, 'reassure');
    }
    deliverMail(l);
  }
  return (l.inbox ?? []).filter((m) => m.id.startsWith('coach:'));
}

const out: string[] = [`# Your head coach's letters, a season at each style (${seed}, team ${team})`];
for (const st of STYLES) {
  const letters = season(st.discipline);
  out.push(`\n## ${st.name}: ${letters.length} letters`);
  for (const m of letters) {
    out.push(`\n### Week ${m.week}: ${m.subject}`);
    if (m.body) out.push(`\n${m.body}`);
    for (const sec of m.sections ?? []) {
      if (sec.lead) out.push(`\n_${sec.lead}_`);
      for (const r of sec.rows)
        out.push(
          `\n- **${r.cells.join(' · ')}**${r.lead ? ` ${r.lead}` : ''}${r.before ? ` ${r.before}` : ''} ${r.note ?? ''}`,
        );
    }
  }
  console.log(`${st.name}: ${letters.length} letters`);
}
mkdirSync('.check', { recursive: true });
writeFileSync('.check/coach-letters.md', `${out.join('\n')}\n`);
console.log('Written to .check/coach-letters.md');
