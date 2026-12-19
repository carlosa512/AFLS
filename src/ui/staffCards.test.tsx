import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { createLeague } from '../engine/generate';
import { NavContext, type Nav } from './nav';
import { CoachCard } from './screens/Coaches';
import { GmCard } from './screens/GeneralManagers';
import { MedicCard } from './screens/Medical';
import { ScoutCard } from './screens/Staff';
import { heldDraft } from './staffEditor';
import { store } from './store';

// Round 3 of the portraits in the game: the pencil is on every person's card (the owner).
const nav = {
  openPlayer: () => {},
  openTeam: () => {},
  go: () => {},
  openStaff: () => {},
  compareIds: [],
} as unknown as Nav;
const render = (el: ReactElement) => renderToStaticMarkup(<NavContext.Provider value={nav}>{el}</NavContext.Provider>);
const l = createLeague({ seed: 'staff-cards' });
store.set(l);
const close = () => {};
const pencil = (html: string, label: string) => expect(html).toContain(`aria-label="${label}"`);

describe('The pencil on every staff and GM card (round 3)', () => {
  it('a coach, a scout and a medic', () => {
    pencil(
      render(<CoachCard league={l} coach={Object.values(l.coaches)[0]} onClose={close} />),
      'Edit face and outfit',
    );
    pencil(render(<ScoutCard league={l} scout={Object.values(l.staff)[0]} onClose={close} />), 'Edit face and outfit');
    pencil(render(<MedicCard league={l} medic={Object.values(l.medics)[0]} onClose={close} />), 'Edit face and outfit');
  });
  it("another team's GM, and yours with your name", () => {
    const other = Object.values(l.gms).find((g) => g.id !== l.userGmId)!;
    pencil(render(<GmCard league={l} gm={other} onClose={close} />), 'Edit face and outfit');
    pencil(render(<GmCard league={l} gm={l.gms[l.userGmId]} onClose={close} />), 'Edit name, face and outfit');
  });
  it('a retired coach', () => {
    const coach = Object.values(l.coaches).at(-1)!;
    const retired = { ...l, coaches: { ...l.coaches }, retiredCoaches: { ...l.retiredCoaches, [coach.id]: coach } };
    delete retired.coaches[coach.id];
    pencil(render(<CoachCard league={retired} coach={coach} onClose={close} />), 'Edit face and outfit');
  });
  it('a draft belongs to the person it was opened for, not the next one the card shows', () => {
    const [a, b] = Object.values(l.coaches);
    const held = { id: a.id, draft: { garment: 'hoodie' } };
    expect(heldDraft(held, a)).toEqual({ garment: 'hoodie' });
    expect(heldDraft(held, b)).toBeNull();
    expect(heldDraft(null, a)).toBeNull();
  });
});
