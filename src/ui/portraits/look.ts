import { originOf } from '../../engine/origin';
import { isProspect } from '../../engine/scouting';
import type { League, Player } from '../../engine/types';
import { pick } from '../staffLook';
import type { TeamColors } from '../color';
import { schoolColors } from './schools';

// A player in the Hall of Fame wears its gold jacket (`hall.tsx`); nothing in the game dresses him so yet.
export type Outfit = 'college' | 'combine' | 'draft' | 'pro' | 'hall';

// A pick stops being a prospect as soon as he signs. He still belongs to
// this draft class until finishDraft clears it when camp opens.
export function outfitFor(league: Pick<League, 'phase' | 'draftClass'> | null, p: Player): Outfit {
  if (league?.phase === 'draft' && league.draftClass.includes(p.id)) return 'draft';
  if (!isProspect(p)) return 'pro';
  switch (league?.phase) {
    case 'complete':
    case 'resign':
    case 'freeAgency':
      return 'combine';
    default:
      return 'college';
  }
}

export function paletteFor(p: Player, outfit: Outfit, club: TeamColors) {
  if (outfit === 'pro' || outfit === 'hall') return club;
  const school = originOf(p);
  return (school?.kind === 'college' && schoolColors(school.name)) || { primary: '#273951', secondary: '#CBD5DD' };
}

// The expression a face wears. The name is the mouth's, but each look moves
// the brows and lids with it. A scowl and a worried look were tried in v40 and
// read too cartoony (the owner): only the easy look was kept.
export type Mouth = 'calm' | 'focused' | 'wry' | 'smile' | 'grin' | 'easy';

// A scouting label can tilt the odds but shouldn't give a whole group the
// same expression. A missing read uses only the person's stable identity.
const moods = {
  stern: ['focused', 'focused', 'calm', 'wry'],
  reserved: ['calm', 'focused', 'calm', 'smile'],
  confident: ['wry', 'smile', 'focused', 'calm'],
  warm: ['smile', 'smile', 'wry', 'calm'],
  neutral: ['calm', 'smile', 'wry', 'focused'],
} as const;
export type Mood = keyof typeof moods;
// Out of a hundred, how often each group would grin. The open grin read
// forced, then cartoony once redrawn (the owner, v39 and v40): it is drawn only
// for a face set by hand, and a face that would grin smiles instead.
const grins: Record<Mood, number> = { stern: 0, reserved: 2, confident: 6, warm: 13, neutral: 5 };
export const moodLabels: Record<Mood, readonly string[]> = {
  stern: ['Hothead', 'Fiery Competitor', 'Volatile', 'Dirty Player', 'Disciplinarian', 'True Believer'],
  reserved: ['Quiet Pro', 'Driven', 'Jittery', 'Mercenary', 'Consummate Pro', 'Hired Gun', 'Steady Hand'],
  confident: ['Diva', 'Clutch', 'Locker-Room Lawyer', 'Ring Chaser', 'Climber', 'Chameleon'],
  warm: ['Born Leader', 'Easygoing', 'Company Man', 'Player’s Coach', 'Loyal Lieutenant', 'Lifer'],
  neutral: ['Coaster', 'Even-Keeled'],
};
// A few reads show on the face itself (v40): out of a hundred faces that
// don't grin, how many wear the read's own look. The rest keep their mood's mix,
// so not every Coaster looks easy.
const LOOK_SHARE = 40;
const ownLooks: Record<string, Mouth> = { Coaster: 'easy', Easygoing: 'easy' };
const character = new Map<string, Mood>();
for (const mood of Object.keys(moodLabels) as Mood[]) for (const name of moodLabels[mood]) character.set(name, mood);

export const moodOf = (label?: string | null): Mood => character.get(label ?? '') ?? 'neutral';

/** How often a read shows each expression, as shares that add up to one. */
export function expressionOdds(label?: string | null): Record<Mouth, number> {
  const mood = moodOf(label);
  const grin = grins[mood] / 100;
  const own = ownLooks[label ?? ''];
  const odds: Record<Mouth, number> = { calm: 0, focused: 0, wry: 0, smile: grin, grin: 0, easy: 0 };
  const resting = own ? 1 - LOOK_SHARE / 100 : 1;
  if (own) odds[own] += (1 - grin) * (LOOK_SHARE / 100);
  for (const m of moods[mood]) odds[m] += ((1 - grin) * resting) / moods[mood].length;
  return odds;
}

export function expressionFor(id: string, label?: string | null): Mouth {
  const mood = moodOf(label);
  if (pick(id, 'grin', 100) < grins[mood]) return 'smile';
  const own = ownLooks[label ?? ''];
  if (own && pick(id, 'own-look', 100) < LOOK_SHARE) return own;
  return moods[mood][pick(id, 'resting-mouth', 4)];
}
