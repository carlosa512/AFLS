/**
 * Contract threads in the inbox (spec `docs/superpowers/specs/2026-12-15-contract-threads-and-agents-design.md`, §3):
 * every message from the agent or the player is filed once, as it was sent, and the inbox folds a thread's messages
 * under it (`threadKey`). Your own messages live only on the thread. Filing only: the words were written when the
 * message was sent.
 */
import { agentName } from './agents';
import { playerSender, type Draft } from './senders';
import { OFFSEASON_PHASES, type ContractThread, type League } from './types';

export const threadMailId = (t: ContractThread, i: number): string => `${t.id}:${i}`;

/** "Contract talks: QB Marcus Bell", one subject for the whole thread. */
export const threadSubject = (league: League, t: ContractThread): string => {
  const p = league.players[t.playerId];
  return `Contract talks: ${p.position} ${p.firstName} ${p.lastName}`;
};

export function threadMail(league: League, have: Set<string>): Draft[] {
  const out: Draft[] = [];
  const year = `ct:${league.season}:`;
  const week = OFFSEASON_PHASES.includes(league.phase) ? 0 : league.week;
  for (const t of league.threads ?? []) {
    const p = league.players[t.playerId];
    if (!p || !t.id.startsWith(year)) continue;
    const agent = t.agentId == null ? undefined : league.agents?.[t.agentId];
    t.entries.forEach((e, i) => {
      if (e.from === 'you') return;
      const id = threadMailId(t, i);
      if (have.has(id)) return;
      out.push({
        id,
        season: league.season,
        phase: league.phase,
        week,
        from: e.from === 'agent' && agent ? `${agentName(agent)}, agent` : playerSender(p).from,
        category: 'contracts',
        subject: threadSubject(league, t),
        body: e.text,
        actions: [{ kind: 'player', playerId: p.id }],
      });
    });
  }
  return out;
}
