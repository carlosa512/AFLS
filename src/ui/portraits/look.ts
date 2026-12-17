import { originOf } from '../../engine/origin';
import { isProspect } from '../../engine/scouting';
import type { League, Player } from '../../engine/types';
import { pick } from '../staffLook';
import type { TeamColors } from '../color';
import { schoolColors } from './schools';

export type Outfit = 'college' | 'combine' | 'draft' | 'pro';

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
  if (outfit === 'pro') return club;
  const school = originOf(p);
  return (school?.kind === 'college' && schoolColors(school.name)) || { primary: '#273951', secondary: '#CBD5DD' };
}

export type Mouth = 'calm' | 'focused' | 'wry' | 'smile' | 'grin';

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
// Out of a hundred, how often each group grins. The open grin was left to
// the editor while it read as forced; redrawn to reach the eyes, it rolls
// again, and never for a stern read (v39).
const grins: Record<Mood, number> = { stern: 0, reserved: 2, confident: 6, warm: 13, neutral: 5 };
export const moodLabels: Record<Mood, readonly string[]> = {
  stern: ['Hothead', 'Fiery Competitor', 'Volatile', 'Dirty Player', 'Disciplinarian', 'True Believer'],
  reserved: ['Quiet Pro', 'Driven', 'Jittery', 'Mercenary', 'Consummate Pro', 'Hired Gun', 'Steady Hand'],
  confident: ['Diva', 'Clutch', 'Locker-Room Lawyer', 'Ring Chaser', 'Climber', 'Chameleon'],
  warm: ['Born Leader', 'Easygoing', 'Company Man', 'Player’s Coach', 'Loyal Lieutenant', 'Lifer'],
  neutral: ['Coaster', 'Even-Keeled'],
};
const character = new Map<string, Mood>();
for (const mood of Object.keys(moodLabels) as Mood[]) for (const name of moodLabels[mood]) character.set(name, mood);

export const moodOf = (label?: string | null): Mood => character.get(label ?? '') ?? 'neutral';

/** How often a read shows each expression, as shares that add up to one. */
export function expressionOdds(label?: string | null): Record<Mouth, number> {
  const mood = moodOf(label);
  const grin = grins[mood] / 100;
  const odds: Record<Mouth, number> = { calm: 0, focused: 0, wry: 0, smile: 0, grin };
  for (const m of moods[mood]) odds[m] += (1 - grin) / moods[mood].length;
  return odds;
}

export function expressionFor(id: string, label?: string | null): Mouth {
  const mood = moodOf(label);
  if (pick(id, 'grin', 100) < grins[mood]) return 'grin';
  return moods[mood][pick(id, 'resting-mouth', 4)];
}
