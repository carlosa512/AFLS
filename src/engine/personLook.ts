import type { League, StaffEdit } from './types';

/** Whose look a card edits: a coach (on staff or retired), a scout or director, a medic, a general manager. */
export type LookOwner = { kind: 'coach' | 'scout' | 'medic' | 'gm'; id: number };

function recordOf(league: League, who: LookOwner): { look?: StaffEdit } | undefined {
  if (who.kind === 'coach') return league.coaches[who.id] ?? league.retiredCoaches[who.id];
  if (who.kind === 'scout') return league.staff[who.id];
  if (who.kind === 'medic') return league.medics[who.id];
  return league.gms[who.id];
}

/**
 * The pencil on a staff member's or GM's card saves only what you changed (spec
 * docs/superpowers/specs/2026-12-17-portraits-in-game-design.md, round 3): a copy of the edit, or nothing when it is
 * empty, so the rest of his look keeps following the generator. Screens only read it; the sim never does.
 */
export function editPersonLook(league: League, who: LookOwner, edit: StaffEdit | null): void {
  const record = recordOf(league, who);
  if (!record) throw new Error(`No ${who.kind} ${who.id} to edit.`);
  if (edit && Object.keys(edit).length) record.look = { ...edit };
  else delete record.look;
}
