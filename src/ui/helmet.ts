import type { HelmetModel, Player, Position } from '../engine/types';
import { pick } from './staffLook';

// A player's helmet shell, as the card's gear editor lists it (a save may hold one you picked, `Gear.helmet`). The
// portraits draw no helmet; the editor's helmet row goes with the face editor (spec
// `docs/superpowers/specs/2026-12-17-portraits-in-game-design.md`, round 2). Every pick is stable from the player's id.

/** The shells by our own names, as the gear editor lists them. */
export const HELMET_LABEL: Record<HelmetModel, string> = {
  modern: 'Modern',
  modernSmooth: 'Modern, smooth',
  plated: 'Plated',
  classic: 'Classic',
  pod: 'Pod',
  podWide: 'Pod, wide',
  ridgeback: 'Ridgeback',
  retro: 'Retro',
};

type Group = 'qb' | 'skill' | 'middle' | 'line' | 'kick';
const GROUP: Record<Position, Group> = {
  QB: 'qb',
  RB: 'skill',
  WR: 'skill',
  CB: 'skill',
  S: 'skill',
  LB: 'middle',
  EDGE: 'middle',
  TE: 'middle',
  OL: 'line',
  DT: 'line',
  K: 'kick',
  P: 'kick',
};
/**
 * How often each position group wears each shell (an AFLS estimate, tuned by eye on a league's rosters): the wide pod
 * up front and in the middle, the older shapes for kickers.
 */
export const HELMET_WEIGHTS: Record<Group, Partial<Record<HelmetModel, number>>> = {
  qb: { modern: 35, modernSmooth: 20, plated: 15, pod: 20, ridgeback: 10 },
  skill: { modern: 25, modernSmooth: 15, plated: 15, pod: 20, ridgeback: 15, retro: 10 },
  middle: { modern: 25, modernSmooth: 5, plated: 20, classic: 10, pod: 15, podWide: 15, ridgeback: 10 },
  line: { modern: 20, modernSmooth: 10, plated: 20, classic: 15, podWide: 35 },
  kick: { modern: 10, modernSmooth: 20, classic: 30, pod: 15, retro: 25 },
};

/** His shell: the one you picked for him, or his own, drawn once from his id by his position's weights. */
export function helmetModelOf(player: Pick<Player, 'id' | 'position' | 'gear'>): HelmetModel {
  if (player.gear?.helmet) return player.gear.helmet;
  const options = Object.entries(HELMET_WEIGHTS[GROUP[player.position]]) as [HelmetModel, number][];
  const total = options.reduce((a, [, w]) => a + w, 0);
  let x = (pick(String(player.id), 'gear:helmet', 1_000_000) / 1_000_000) * total;
  for (const [model, weight] of options) if ((x -= weight) < 0) return model;
  return options[options.length - 1][0];
}
