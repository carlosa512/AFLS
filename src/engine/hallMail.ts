/**
 * The Hall of Fame's letters (spec `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md`, "The
 * moments"): the league office names the class the week of the final, and a former player, head coach or general
 * manager of yours who is elected writes to you. Mail-side only: they read `League.hall` and public records, and nothing
 * in the sim reads them. The words are `hallVoice.ts` and the players' own `farewellLines.ts`.
 */
import { electedLetter, heldRole, saidIn } from './farewell';
import { ballotBar, HALL, hallMember, lastSeason, playerCase, type HallCandidate, type HallVote } from './hall';
import { ballotLine, classOpening, staffElected } from './hallVoice';
import { playerSender, type Draft } from './senders';
import type { League, MailSection, Player } from './types';
import { positionNoun } from './positions';

const share = (votes: number) => `${Math.round((votes / HALL.voters) * 100)}%`;

/** A person on a ballot as the letter and its table name him. */
function who(league: League, c: HallCandidate): { name: string; role: string; teams: number[] } | null {
  if (c.kind === 'player') {
    const p = league.players[c.id];
    if (!p) return null;
    const seasons = Object.keys(p.statTeams ?? {})
      .map(Number)
      .sort((a, b) => a - b);
    return {
      name: `${p.firstName} ${p.lastName}`,
      role: positionNoun(p.position),
      teams: [...new Set(seasons.flatMap((s) => p.statTeams![s]))],
    };
  }
  const person = c.kind === 'coach' ? league.retiredCoaches[c.id] : league.gms[c.id];
  if (!person) return null;
  const career = [...(person.career ?? [])]
    .filter((s) => c.kind === 'gm' || ('role' in s && s.role === 'headCoach'))
    .sort((a, b) => a.season - b.season);
  return {
    name: `${person.firstName} ${person.lastName}`,
    role: c.kind === 'coach' ? 'head coach' : 'general manager',
    teams: [...new Set(career.map((s) => s.teamId))],
  };
}

/** The league office's letter naming the class: who went in, your former players still on the ballot, the ballot. */
function classLetter(league: League, v: HallVote, id: string): Draft {
  const named = v.elected.flatMap((c) => {
    const w = who(league, c);
    return w ? [{ c, w }] : [];
  });
  const opening = classOpening(
    v.classOf,
    named.map(({ w }) => `${w.role} ${w.name}`),
    named.filter(({ c }) => c.year === 1).map(({ w }) => w.name.split(' ').slice(1).join(' ')),
  );
  const user = league.userTeamId;
  const elected = new Set(v.elected.map((c) => `${c.kind}:${c.id}`));
  const ours = v.ballot.flatMap((c) => {
    const p = c.kind === 'player' ? league.players[c.id] : undefined;
    if (!p || elected.has(`player:${p.id}`)) return [];
    const seasons = Object.keys(p.statTeams ?? {}).map(Number);
    if (!seasons.some((s) => p.statTeams![s].includes(user))) return [];
    const last = p.statTeams![Math.max(...seasons)].at(-1)!;
    const how = c.votes < HALL.dropBelow * HALL.voters ? 'drops' : c.year >= HALL.years ? 'last' : 'stays';
    return [ballotLine(`${p.firstName} ${p.lastName}`, league.teams[last].name, share(c.votes), how)];
  });
  const rows: MailSection['rows'] = [...v.ballot]
    .sort((a, b) => b.votes - a.votes || a.id - b.id)
    .flatMap((c) => {
      const w = who(league, c);
      if (!w) return [];
      // A player's row carries his face and position; a coach's or a GM's says his job the same way.
      const cells = [
        c.kind === 'player' ? w.name : `${c.kind === 'coach' ? 'HC' : 'GM'} ${w.name}`,
        w.teams.map((t) => league.teams[t]?.abbrev ?? '').join(', '),
        `${share(c.votes)}${elected.has(`${c.kind}:${c.id}`) ? ' · Elected' : ''}`,
      ];
      return [{ ...(c.kind === 'player' ? { playerId: c.id } : {}), cells }];
    });
  return {
    id,
    season: league.season,
    phase: league.phase,
    week: league.week,
    from: 'League office',
    category: 'league',
    subject: named.length ? `The Hall of Fame's Class of ${v.classOf}` : `No Hall of Fame class for ${v.classOf}`,
    body: [opening, ours.join(' ')].filter(Boolean).join('\n\n'),
    ...(rows.length ? { sections: [{ title: 'The ballot', columns: ['Name', 'Teams', 'Vote'], rows }] } : {}),
    actions: named.flatMap(({ c }) => (c.kind === 'player' ? [{ kind: 'player' as const, playerId: c.id }] : [])),
  };
}

/** A member who played, coached or ran the front office for your team writes you the day he is elected. */
function electedDraft(league: League, c: HallCandidate, id: string, said: string[]): Draft | null {
  const user = league.userTeamId;
  const base = {
    id,
    season: league.season,
    phase: league.phase,
    week: league.week,
    subject: "I'm in the Hall of Fame",
  };
  if (c.kind === 'player') {
    const p = league.players[c.id];
    if (!p || !heldRole(league, p, user)) return null;
    return {
      ...base,
      ...playerSender(p),
      category: 'awards',
      body: electedLetter(league, p, user, id, said),
      actions: [{ kind: 'player', playerId: p.id }],
    };
  }
  const person = c.kind === 'coach' ? league.retiredCoaches[c.id] : league.gms[c.id];
  const ours = new Set(
    (person?.career ?? [])
      .filter((s) => s.teamId === user && (c.kind === 'gm' || ('role' in s && s.role === 'headCoach')))
      .map((s) => s.season),
  );
  if (!person || !ours.size) return null;
  return {
    ...base,
    from: `${person.firstName} ${person.lastName}`,
    category: 'awards',
    body: staffElected(c.kind, league.teams[user].city, ours.size),
    actions: [],
  };
}

/**
 * The Hall's mail for the vote held this season (`holdVote`, the week of the final): the class letter
 * (`hallclass:{season}`) and a letter from each elected member who was yours (`hall:{classOf}:{kind}:{id}`).
 */
export function hallMail(league: League, have: Set<string>): Draft[] {
  const v = league.hall?.find((x) => x.season === league.season);
  // A league's first seasons have nobody eligible yet: no ballot, no letter.
  if (!v || !v.ballot.length) return [];
  const out: Draft[] = [];
  const classId = `hallclass:${v.season}`;
  if (!have.has(classId)) out.push(classLetter(league, v, classId));
  const said = saidIn(league, 'hall:');
  for (const c of v.elected) {
    const id = `hall:${v.classOf}:${c.kind}:${c.id}`;
    if (have.has(id)) continue;
    const d = electedDraft(league, c, id, said);
    if (d) out.push(d);
  }
  return out;
}

/**
 * A retired player's place in the Hall as his card and SNN say it: a member's class, the last vote's ballot, or the
 * class he is eligible for while his first vote is still to come and his case would make a ballot. Null otherwise.
 */
export function hallLine(league: League, p: Player): string | null {
  if (!p.retired) return null;
  const member = hallMember(league, 'player', p.id);
  if (member) return `Hall of Fame, Class of ${member.classOf}`;
  const latest = (league.hall ?? []).reduce<HallVote | undefined>(
    (best, v) => (!best || v.season > best.season ? v : best),
    undefined,
  );
  if (latest?.ballot.some((c) => c.kind === 'player' && c.id === p.id))
    return `On the ballot for the Class of ${latest.classOf}`;
  const last = lastSeason(league, 'player', p.id);
  if (last === null) return null;
  const firstVote = last + HALL.wait;
  if (latest && latest.season >= firstVote) return null;
  return playerCase(league, p) >= ballotBar(league) ? `Eligible for the Class of ${firstVote + 1}` : null;
}
