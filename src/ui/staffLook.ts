// Stable picks for the portraits (`src/ui/portraits/`) and the gear editor: the same person always gets the same pick,
// so nothing is saved. And which family a staff chair belongs to.
import type { CoachRole, MedicRole, StaffRole } from '../engine/types';

export type StaffFamily = 'coach' | 'strength' | 'scout' | 'director' | 'medical';

/** Which family a chair belongs to, for the portrait's outfit. Role names never repeat across coaches, scouts and medics. */
export const STAFF_FAMILY: Record<CoachRole | StaffRole | MedicRole, StaffFamily> = {
  headCoach: 'coach',
  offCoord: 'coach',
  defCoord: 'coach',
  positionCoach: 'coach',
  stCoord: 'coach',
  strengthCoach: 'strength',
  director: 'director',
  collegeScout: 'scout',
  proScout: 'scout',
  doctor: 'medical',
  physio: 'medical',
  scientist: 'medical',
};

// FNV-1a: a stable pick per person and purpose. Not randomness, so it doesn't go through Rng.
export function pick(id: string, salt: string, n: number): number {
  let h = 2166136261;
  for (const ch of salt + id) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % n;
}
