import { describe, expect, it } from 'vitest';
import { createLeague } from './generate';
import { appointDirectorAsGm, endGmAppointment, teamGm } from './gm';
import { editPersonLook } from './personLook';
import { teamStaff } from './staff';

describe("a staff member's or GM's look", () => {
  const l = createLeague({ seed: 'person-look' });
  const scout = Object.values(l.staff)[0];

  it('stores a copy of the edit', () => {
    const look = { cut: 'crew', specs: 2 };
    editPersonLook(l, { kind: 'scout', id: scout.id }, look);
    look.specs = 3;
    expect(l.staff[scout.id].look).toEqual({ cut: 'crew', specs: 2 });
  });

  it('an empty or null edit removes the look', () => {
    editPersonLook(l, { kind: 'scout', id: scout.id }, { beard: 1 });
    editPersonLook(l, { kind: 'scout', id: scout.id }, {});
    expect('look' in l.staff[scout.id]).toBe(false);
    editPersonLook(l, { kind: 'scout', id: scout.id }, { garment: 'polo' });
    editPersonLook(l, { kind: 'scout', id: scout.id }, null);
    expect('look' in l.staff[scout.id]).toBe(false);
  });

  it('finds each kind', () => {
    const coach = Object.values(l.coaches)[0];
    const medic = Object.values(l.medics)[0];
    const gm = Object.values(l.gms)[0];
    editPersonLook(l, { kind: 'coach', id: coach.id }, { mouth: 1 });
    editPersonLook(l, { kind: 'medic', id: medic.id }, { garment: 'labcoat' });
    editPersonLook(l, { kind: 'gm', id: gm.id }, { garment: 'suit', tie: 2, pin: true });
    expect(l.coaches[coach.id].look).toEqual({ mouth: 1 });
    expect(l.medics[medic.id].look).toEqual({ garment: 'labcoat' });
    expect(l.gms[gm.id].look).toEqual({ garment: 'suit', tie: 2, pin: true });
  });

  it('edits a retired coach', () => {
    const coach = Object.values(l.coaches).at(-1)!;
    delete l.coaches[coach.id];
    l.retiredCoaches[coach.id] = coach;
    editPersonLook(l, { kind: 'coach', id: coach.id }, { beard: 2 });
    expect(l.retiredCoaches[coach.id].look).toEqual({ beard: 2 });
  });

  it('throws for no one', () => {
    expect(() => editPersonLook(l, { kind: 'medic', id: 999999 }, { beard: 1 })).toThrow();
  });

  it('a director appointed GM keeps his look', () => {
    const w = createLeague({ seed: 'person-look-gm' });
    const director = teamStaff(w, 0).find((s) => s.role === 'director')!;
    editPersonLook(w, { kind: 'scout', id: director.id }, { cut: 'crew', specs: 2 });
    endGmAppointment(w, teamGm(w, 0)!.id, 'dismissed');
    const gm = appointDirectorAsGm(w, 0, director.id, { through: w.season + 2 });
    expect(gm.look).toEqual({ cut: 'crew', specs: 2 });
  });
});
