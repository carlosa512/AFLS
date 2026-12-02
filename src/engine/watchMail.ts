/**
 * The director's alert when a pro on your watch list becomes available (spec `docs/superpowers/specs/2026-12-02-draft-
 * class-season-design.md`, "The pro alert"): released, shopped, about to be a free agent, a free agent. One letter a
 * step with every new alert in it, each keyed (`watchAlerts`) so it is told once. His pro scouts watch the league, so
 * the facts are public ones and nothing here draws.
 */
import { employed } from './employment';
import { POSITION_NAMES } from './positions';
import { director, type Draft } from './senders';
import type { League, MailSection, Player } from './types';
import { aroundShape, markLetter, say, seasonSaid, sentencesOf, stableHash, toldKeys, type Line } from './voice';
import { watchAlerts, watchList, type WatchAlert, type WatchAlertKind } from './watch';

const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const nameOf = (p: Player) => `${p.firstName} ${p.lastName}`;

interface AlertFacts {
  name: string;
  team: string;
  position: string;
  age: number;
  /** On waivers, so a claim rather than a signing. */
  waiver: boolean;
  /** He has asked for a trade, rather than his team shopping him. */
  wantsOut: boolean;
}

const LABEL: Record<WatchAlertKind, string> = {
  released: 'Released',
  shopped: 'Shopped',
  expiring: 'Contract ending',
  freeAgent: 'Free agent',
};

const NOTE: Record<WatchAlertKind, readonly Line<AlertFacts>[]> = {
  released: [
    {
      when: (f) => f.waiver,
      reads: 1,
      text: (f) =>
        `The ${f.team} put him on waivers, so we could put in a claim for this ${f.age}-year-old ${f.position}.`,
    },
    {
      when: (f) => f.waiver,
      reads: 1,
      text: (f) => `He is on waivers after the ${f.team} let him go, and a claim would bring in a ${f.position}.`,
    },
    {
      when: (f) => !f.waiver,
      reads: 1,
      text: (f) => `The ${f.team} released him, so this ${f.age}-year-old ${f.position} is ours to sign.`,
    },
    {
      when: (f) => !f.waiver,
      reads: 1,
      text: (f) => `He is a free agent after the ${f.team} let him go, and any team can sign this ${f.position}.`,
    },
  ],
  shopped: [
    {
      when: (f) => !f.wantsOut,
      reads: 1,
      text: (f) => `The ${f.team} are shopping him, so a call to them could get a deal done for this ${f.position}.`,
    },
    {
      when: (f) => !f.wantsOut,
      reads: 1,
      text: (f) => `The ${f.team} are taking offers for him, and he is a ${f.age}-year-old ${f.position}.`,
    },
    {
      when: (f) => f.wantsOut,
      reads: 1,
      text: (f) => `He has asked the ${f.team} for a trade, and they may have to move this ${f.position}.`,
    },
    {
      when: (f) => f.wantsOut,
      reads: 1,
      text: (f) =>
        `He has asked the ${f.team} to trade him, so a deal for this ${f.age}-year-old ${f.position} is possible.`,
    },
  ],
  expiring: [
    {
      text: (f) => `His deal with the ${f.team} is up and they have not re-signed him, so he will be a free agent.`,
    },
    {
      text: (f) =>
        `The ${f.team} have not re-signed this ${f.age}-year-old ${f.position}, and his contract is about to end.`,
    },
  ],
  freeAgent: [
    { text: (f) => `He is a ${f.age}-year-old ${f.position} and any team can sign him now.` },
    { text: (f) => `Free agency is open and this ${f.position} is a free agent at ${f.age}.` },
  ],
};

const OPENER: Record<WatchAlertKind, (f: AlertFacts) => string> = {
  released: (f) => `${f.name} was ${f.waiver ? 'put on waivers' : 'released'} by the ${f.team}.`,
  shopped: (f) =>
    f.wantsOut ? `${f.name} has asked the ${f.team} for a trade.` : `The ${f.team} are shopping ${f.name}.`,
  expiring: (f) => `${f.name}'s contract with the ${f.team} is ending and they have not re-signed him.`,
  freeAgent: (f) => `${f.name} is a free agent now.`,
};

const SUBJECT: Record<WatchAlertKind, (f: AlertFacts) => string> = {
  released: (f) => `${f.name} was released`,
  shopped: (f) => (f.wantsOut ? `${f.name} wants out` : `${f.name} is being shopped`),
  expiring: (f) => `${f.name}'s contract is ending`,
  freeAgent: (f) => `${f.name} is a free agent`,
};

/** The release or waiver move that put him on the market, for the team that let him go. */
const releasedBy = (league: League, p: Player): number | undefined =>
  league.transactions.filter((t) => t.playerId === p.id && (t.kind === 'release' || t.kind === 'waiver')).at(-1)
    ?.teamIds[0];

function factsOf(league: League, p: Player, a: WatchAlert): AlertFacts {
  const teamId = a.kind === 'released' ? (p.waiver?.fromTeamId ?? releasedBy(league, p) ?? p.teamId) : p.teamId;
  return {
    name: nameOf(p),
    team: teamId === null || teamId === undefined ? 'last team' : league.teams[teamId].name,
    position: POSITION_NAMES[p.position].toLowerCase(),
    age: p.age,
    waiver: !!p.waiver,
    wantsOut: (league.market?.rumors ?? []).some(
      (r) => r.playerId === p.id && r.season === league.season && r.kind === 'wantsOut',
    ),
  };
}

/**
 * One letter for a step's new alerts on watched pros, from the director: none while you have no job, none for an
 * alert some filed letter already told (its keys are that letter's `covered`).
 */
export function watchAlertMail(league: League, have: Set<string>): Draft[] {
  if (!employed(league) || !watchList(league).length) return [];
  const told = toldKeys(league);
  const alerts = watchAlerts(league).filter((a) => !told.has(a.key));
  if (!alerts.length) return [];
  const id = `watchalert:${league.season}:${stableHash(alerts.map((a) => a.key).join('|'))}`;
  if (have.has(id)) return [];

  const entries = alerts.map((a) => ({ a, p: league.players[a.playerId] }));
  const facts = entries.map(({ a, p }) => factsOf(league, p, a));
  const sender = director(league);
  const said = seasonSaid(league, sender.from, 'watchalert:');
  markLetter(said);
  const write = <C>(bank: readonly Line<C>[], c: C, slot: string) => {
    const text = say(bank, c, { key: id, slot, ...aroundShape(league, said) });
    said.push(...sentencesOf(text));
    return text;
  };
  const rows: MailSection['rows'] = entries.map(({ a, p }, i) => ({
    playerId: p.id,
    cells: [nameOf(p), p.teamId === null ? 'Free agent' : league.teams[p.teamId].name, LABEL[a.kind]],
    note: write(NOTE[a.kind], facts[i], `alert:${p.id}:${a.kind}`),
    watch: { playerId: p.id },
  }));
  const one = entries.length === 1;
  const kind = alerts[0].kind;
  // A deal ending or a player on the block is news, not availability: say only what is true of every alert.
  const open = alerts.every((a) => a.kind === 'released' || a.kind === 'freeAgent');
  const count = NUMBER[entries.length] ?? entries.length;
  return [
    {
      id,
      season: league.season,
      phase: league.phase,
      week: league.phase === 'regular' || league.phase === 'playoffs' ? league.week : 0,
      ...sender,
      category: 'scouting',
      subject: one
        ? SUBJECT[kind](facts[0])
        : `${count} players on your watch list ${open ? 'are available' : 'have news'}`,
      body: one
        ? OPENER[kind](facts[0])
        : `${count} players on your watch list ${open ? 'are available now' : 'have news for us'}.`,
      sections: [{ title: 'Your watch list', layout: 'report', rows }],
      covered: alerts.map((a) => a.key),
      actions: [one && kind === 'shopped' ? { kind: 'trades' } : { kind: 'fa' }],
    },
  ];
}
