/**
 * Contract threads over seasons, for reading the words (a preview, not a check).
 *
 *   npm run threads [-- seed] [--seasons n]
 *
 * Plays the seasons as a GM who answers threads in turn (`threadsGm.ts`: fair, lowball, stall, ignore) and writes
 * `.check/threads.md`: every entry that breaks a house rule (`letterBreaks`) first, then each thread as its chain with
 * its end. Defaults `threads1`, one season and the offseason after it.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { employed } from '../src/engine/employment';
import { createLeague } from '../src/engine/generate';
import { deliverMail } from '../src/engine/inbox';
import { acceptGmOffer, pendingGmOffers } from '../src/engine/leadership';
import { playWeek } from '../src/engine/league';
import { letterBreaks } from '../src/engine/letterRules';
import { YEAR, REGULAR } from '../src/engine/morale';
import { advanceOffseason, beginOffseason } from '../src/engine/offseason';
import { agentName } from '../src/engine/agents';
import { scriptedGm } from '../src/engine/threadsGm';
import type { ContractThread, League } from '../src/engine/types';

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const seed = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'threads1';
const seasons = Number(flag('--seasons') ?? 1);

const l: League = createLeague({ seed, userTeamId: 3 });
const start = l.season;
const kept = new Map<string, ContractThread>();
const keep = () => {
  for (const t of l.threads ?? []) kept.set(t.id, structuredClone(t));
};
deliverMail(l);
for (let i = 0; i < 120 * seasons; i++) {
  if (l.season >= start + seasons && l.phase === 'regular') break;
  if (l.phase === 'resign' && pendingGmOffers(l)) {
    const offers = l.leadership.search!.offers;
    acceptGmOffer(l, (offers.find((o) => o.teamId === l.userTeamId) ?? offers[0]).teamId);
  } else if (l.phase === 'regular' || l.phase === 'playoffs') playWeek(l);
  else if (l.phase === 'complete') beginOffseason(l);
  else advanceOffseason(l, { autoUser: true });
  if (!employed(l) && !pendingGmOffers(l)) break;
  deliverMail(l);
  scriptedGm(l, 'turns');
  deliverMail(l);
  keep();
}

/** When a message was sent, in the calendar's words. */
function when(at: number): string {
  const season = Math.floor(at / YEAR);
  const step = at - season * YEAR;
  const day =
    step === 0
      ? 'Re-sign window'
      : step < 6
        ? `Free agency day ${step}`
        : step === 6
          ? 'Draft'
          : step === 7
            ? 'Camp'
            : `Week ${Math.max(1, step - REGULAR)}`;
  return `${season} ${day}`;
}

const threads = [...kept.values()];
const out: string[] = [`# Contract threads (${seed}, ${seasons} season${seasons === 1 ? '' : 's'}): ${threads.length}`];
const breaks = threads.flatMap((t) =>
  t.entries
    .filter((e) => e.from !== 'you')
    .flatMap((e) => letterBreaks(e.text, { quotes: true }).map((why) => `- ${t.id} (${e.move}): ${why}. "${e.text}"`)),
);
out.push(`\n## Rule breaks: ${breaks.length}`, ...(breaks.length ? breaks : ['None.']));
for (const t of threads) {
  const p = l.players[t.playerId];
  const agent =
    t.agentId == null
      ? 'represents himself'
      : `agent ${agentName(l.agents![t.agentId])} (${l.agents![t.agentId].style})`;
  out.push(
    `\n## ${p.position} ${p.firstName} ${p.lastName}: ${t.kind}, opened by ${t.by}, ${agent}`,
    `_${when(t.opened)}. ${t.offers} offer${t.offers === 1 ? '' : 's'}. Ended: ${t.end ? `${t.end.how}, ${when(t.end.at)}` : 'still open'}._`,
  );
  for (const e of t.entries) out.push(`\n**${e.from}** (${e.move}, ${when(e.at)}): ${e.text}`);
}
mkdirSync('.check', { recursive: true });
writeFileSync('.check/threads.md', out.join('\n') + '\n');
console.log(`${threads.length} threads, ${breaks.length} rule breaks, in .check/threads.md`);
