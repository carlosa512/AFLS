import type { Coach, Medic, Staff } from '../engine/types';
import { GameFace, type FaceSize } from './portraits/GameFace';
import { staffFace } from './portraits/inGame';
import { store } from './store';

type Person = Coach | Staff | Medic;

/**
 * A staff member's picture: his Sunday Ink portrait, dressed for his job, in the team's colours (or the market's), at the
 * size the place names (`styles.css`). Decorative: the name is always shown beside it. Never pass it ratings.
 */
export function StaffAvatar({ person, size = 'row' }: { person: Person; size?: FaceSize }) {
  return <GameFace size={size} look={() => staffFace(store.get(), person)} />;
}
