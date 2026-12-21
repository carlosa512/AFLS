/**
 * The Hall of Fame, for reading and tuning (a preview, not a check): every vote's ballot and class and the Hall's letters
 * to `.check/hall.md`. `--counts` heads it with each class (players, coaches and general managers, the first-ballot
 * share, positions) and the targets `HALL` (`src/engine/hall.ts`) is tuned to (spec "Tuning"): from a league's twelfth
 * season on, 2–5 players a class, about 3 on average, none over 7; 0–1 coach or general manager a class on average;
 * about half elected on their first ballot; kickers and punters rare (one a decade at most).
 *
 *   npm run hall [-- seed] [--seasons n] [--counts] [--save out.json]
 *   npm run hall -- --from save.json [--counts]
 *
 * Played, a league takes about 40 seconds a season (one CPU job at a time). `--from` replays every vote on a league
 * already played (a save), from an empty Hall with today's `HALL`, in seconds: the fast probe for tuning. `--save`
 * keeps the played league, its Hall and its mail, for `--from` and for the screens.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { employed } from '../src/engine/employment';
import { createLeague } from '../src/engine/generate';
import { HALL, coachCase, gmCase, holdVote, playerCase, type HallCandidate, type HallVote } from '../src/engine/hall';
import { hallMail } from '../src/engine/hallMail';
import { deliverMail } from '../src/engine/inbox';
import { acceptGmOffer, pendingGmOffers } from '../src/engine/leadership';
import { playWeek } from '../src/engine/league';
import { migrateLeague } from '../src/engine/migrate';
import { advanceOffseason, beginOffseason } from '../src/engine/offseason';
import type { League } from '../src/engine/types';

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args[i + 1];
};
const seed = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'hall-preview';
const seasons = Number(flag('--seasons') ?? 20);
const counts = args.includes('--counts');
const from = flag('--from');
const save = flag('--save');

interface Letter {
  id: string;
  season: number;
  subject: string;
  body: string;
  rows: string[];
}

/** Play `n` seasons as a GM who keeps a job, filing mail each step; the Hall votes as it plays. */
function play(s: string, n: number): { l: League; letters: Letter[] } {
  const l = createLeague({ seed: s });
  const first = l.season;
  const letters: Letter[] = [];
  const seen = new Set<string>();
  const t0 = Date.now();
  let last = l.season;
  const file = () => {
    deliverMail(l);
    for (const m of l.inbox ?? [])
      if ((m.id.startsWith('hallclass:') || m.id.startsWith('hall:')) && !seen.has(m.id)) {
        seen.add(m.id);
        letters.push({
          id: m.id,
          season: m.season,
          subject: m.subject,
          body: m.body,
          rows: (m.sections ?? []).flatMap((sec) => sec.rows.map((r) => r.cells.join(' · '))),
        });
      }
  };
  for (let i = 0; i < 100 * n && l.season < first + n; i++) {
    if (l.phase === 'resign' && pendingGmOffers(l)) {
      const offers = l.leadership.search!.offers;
      acceptGmOffer(l, (offers.find((o) => o.teamId === l.userTeamId) ?? offers[0]).teamId);
    } else if (l.phase === 'regular' || l.phase === 'playoffs') playWeek(l);
    else if (l.phase === 'complete') beginOffseason(l);
    else advanceOffseason(l, { autoUser: true });
    if (employed(l) || pendingGmOffers(l)) file();
    if (l.season !== last) {
      last = l.season;
      console.log(`${s}: season ${l.season} at ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  return { l, letters };
}

/** Every vote again on a played league, from an empty Hall, as each season's final week would have held it. */
function replay(l: League): Letter[] {
  const now = l.season;
  const played = Math.max(...l.awards.map((a) => a.season));
  const first = Math.min(...l.awards.map((a) => a.season));
  l.hall = [];
  const letters: Letter[] = [];
  const have = new Set<string>();
  for (let s = first; s <= played; s++) {
    l.season = s;
    holdVote(l);
    for (const d of hallMail(l, have)) {
      have.add(d.id);
      letters.push({
        id: d.id,
        season: s,
        subject: d.subject,
        body: d.body,
        rows: (d.sections ?? []).flatMap((sec) => sec.rows.map((r) => r.cells.join(' · '))),
      });
    }
  }
  l.season = now;
  return letters;
}

const nameOf = (l: League, c: HallCandidate): string => {
  if (c.kind === 'player') {
    const p = l.players[c.id];
    return p ? `${p.position} ${p.firstName} ${p.lastName}` : `player ${c.id}`;
  }
  const person = c.kind === 'coach' ? (l.retiredCoaches[c.id] ?? l.coaches[c.id]) : l.gms[c.id];
  return person ? `${c.kind === 'coach' ? 'HC' : 'GM'} ${person.firstName} ${person.lastName}` : `${c.kind} ${c.id}`;
};
const caseOf = (l: League, c: HallCandidate): number => {
  if (c.kind === 'player') return l.players[c.id] ? playerCase(l, l.players[c.id]) : 0;
  if (c.kind === 'coach') {
    const coach = l.retiredCoaches[c.id] ?? l.coaches[c.id];
    return coach ? coachCase(l, coach) : 0;
  }
  return l.gms[c.id] ? gmCase(l, l.gms[c.id]) : 0;
};
const isSpecialist = (l: League, c: HallCandidate) =>
  c.kind === 'player' && ['K', 'P'].includes(l.players[c.id]?.position ?? '');

interface Summary {
  label: string;
  classes: number;
  avg: number;
  min: number;
  max: number;
  /** Classes from season 12 on with fewer than 2 or more than 5 players. */
  outside: number;
  staffAvg: number;
  firstBallot: number;
  specialists: number;
  firstClass: number | null;
  members: number;
}

/** A league's classes against the targets, counted from its twelfth season on. */
function summarize(label: string, l: League): { summary: Summary; rows: string[] } {
  const votes = [...(l.hall ?? [])].sort((a, b) => a.season - b.season);
  const first = Math.min(...l.awards.map((a) => a.season));
  const rows: string[] = [];
  for (const v of votes) {
    const players = v.elected.filter((c) => c.kind === 'player');
    const staff = v.elected.length - players.length;
    const fb = v.elected.filter((c) => c.year === 1).length;
    const pos = players.map((c) => l.players[c.id]?.position ?? '?').join(' ');
    rows.push(
      `| ${label} | ${v.season - first + 1} | ${v.classOf} | ${players.length} | ${staff} | ${fb}/${v.elected.length} | ${v.ballot.length} | ${pos} |`,
    );
  }
  const late = votes.filter((v) => v.season - first + 1 >= 12);
  const sizes = late.map((v) => v.elected.filter((c) => c.kind === 'player').length);
  const elected = votes.flatMap((v) => v.elected);
  const summary: Summary = {
    label,
    classes: late.length,
    avg: sizes.length ? sizes.reduce((a, b) => a + b, 0) / sizes.length : 0,
    min: sizes.length ? Math.min(...sizes) : 0,
    max: sizes.length ? Math.max(...sizes) : 0,
    outside: sizes.filter((n) => n < 2 || n > 5).length,
    staffAvg: late.length
      ? late.reduce((a, v) => a + v.elected.filter((c) => c.kind !== 'player').length, 0) / late.length
      : 0,
    firstBallot: elected.length ? elected.filter((c) => c.year === 1).length / elected.length : 0,
    specialists: elected.filter((c) => isSpecialist(l, c)).length,
    firstClass: votes.find((v) => v.elected.length)?.classOf ?? null,
    members: elected.length,
  };
  return { summary, rows };
}

const mark = (ok: boolean) => (ok ? '✓' : '✗');
function verdict(s: Summary, seasonsPlayed: number): string[] {
  const decades = Math.max(1, seasonsPlayed / 10);
  return [
    `${mark(s.max <= 7 && s.outside <= 2)} players a class from season 12: ${s.min}–${s.max}, ${s.outside} of ${s.classes} outside 2–5 (2–5, none over 7)`,
    `${mark(s.avg >= 2.5 && s.avg <= 3.5)} players a class on average: ${s.avg.toFixed(2)} (about 3)`,
    `${mark(s.staffAvg <= 1)} coaches and GMs a class: ${s.staffAvg.toFixed(2)} (0–1)`,
    `${mark(s.firstBallot >= 0.35 && s.firstBallot <= 0.65)} first ballot: ${(s.firstBallot * 100).toFixed(0)}% (about half)`,
    `${mark(s.specialists <= decades)} kickers and punters: ${s.specialists} (one a decade at most)`,
    `  first voted class: ${s.firstClass ?? 'none'}; members: ${s.members}`,
  ];
}

const out: string[] = [];
let league: League;
let letters: Letter[];
if (from) {
  league = migrateLeague(JSON.parse(readFileSync(from, 'utf8')) as League)!;
  letters = replay(league);
  out.push(`# The Hall of Fame (${from}, every vote replayed)`);
} else {
  ({ l: league, letters } = play(seed, seasons));
  out.push(`# The Hall of Fame (${seed}, ${seasons} seasons)`);
  if (save) {
    writeFileSync(save, JSON.stringify(league));
    console.log(`saved ${save}`);
  }
}
const played = new Set(league.awards.map((a) => a.season)).size;
const { summary, rows } = summarize(from ?? seed, league);
const lines = verdict(summary, played);
console.log(lines.join('\n'));
if (counts) {
  out.push('\n## Against the targets\n', ...lines.map((x) => `- ${x}`));
  out.push(
    '\n## Classes\n',
    '| league | season | class | players | coaches and GMs | first ballot | ballot | positions |',
    '|---|---|---|---|---|---|---|---|',
    ...rows,
  );
}
out.push(`\n## The votes`);
for (const v of [...(league.hall ?? [])].sort((a: HallVote, b: HallVote) => a.season - b.season)) {
  const elected = new Set(v.elected.map((c) => `${c.kind}:${c.id}`));
  out.push(
    `\n### ${v.season}: the Class of ${v.classOf}\n`,
    '| name | year | votes | case | |',
    '|---|---|---|---|---|',
  );
  for (const c of [...v.ballot].sort((a, b) => b.votes - a.votes))
    out.push(
      `| ${nameOf(league, c)} | ${c.year} | ${c.votes}/${HALL.voters} | ${caseOf(league, c).toFixed(1)} | ${elected.has(`${c.kind}:${c.id}`) ? 'elected' : ''} |`,
    );
}
out.push(`\n## The letters: ${letters.length}`);
for (const m of letters) {
  out.push(`\n### ${m.season}: ${m.subject} (${m.id})`, `\n${m.body}`);
  for (const r of m.rows) out.push(`\n- ${r}`);
}
mkdirSync('.check', { recursive: true });
writeFileSync('.check/hall.md', out.join('\n') + '\n');
console.log('wrote .check/hall.md');
