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
const character = new Map<string, keyof typeof moods>();
for (const [mood, labels] of [
  ['stern', ['Hothead', 'Fiery Competitor', 'Volatile', 'Dirty Player', 'Disciplinarian', 'True Believer']],
  ['reserved', ['Quiet Pro', 'Driven', 'Jittery', 'Mercenary', 'Consummate Pro', 'Hired Gun', 'Steady Hand']],
  ['confident', ['Diva', 'Clutch', 'Locker-Room Lawyer', 'Ring Chaser', 'Climber', 'Chameleon']],
  ['warm', ['Born Leader', 'Easygoing', 'Company Man', 'Player’s Coach', 'Loyal Lieutenant', 'Lifer']],
  ['neutral', ['Coaster', 'Even-Keeled']],
] as const) {
  for (const name of labels) character.set(name, mood);
}

export function expressionFor(id: string, label?: string | null): Mouth {
  const mood = character.get(label ?? '') ?? 'neutral';
  const chance = { stern: 0, reserved: 2, confident: 6, warm: 13, neutral: 5 }[mood];
  // The open grin is left to the editor: in review it read as forced every
  // time it was rolled, so a face that would have grinned smiles instead.
  if (pick(id, 'grin', 100) < chance) return 'smile';
  return moods[mood][pick(id, 'resting-mouth', 4)];
}
