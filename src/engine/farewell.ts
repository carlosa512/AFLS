/**
 * A player's farewell: the retirement letter he writes you and the note for the backups (spec
 * `docs/superpowers/specs/2026-12-19-retirement-and-hall-of-fame-design.md`, Part 1). His voice is his personality as
 * he retired, saved on him (`Player.farewell`) because he is slimmed in the same step and his traits go with it.
 * Mail-side only: nothing in the sim reads any of it.
 */
import { personalityOf, trueCharacter, type PersonalityName } from './personality';
import type { League, Player } from './types';

/** Keeps his voice and the league year he retired, before `slimRetired` takes his traits. */
export function saveFarewell(league: League, p: Player, camp = false): void {
  p.farewell = {
    voice: personalityOf(trueCharacter(p)),
    season: league.season,
    ...(camp ? { camp: true as const } : {}),
  };
}

/** The voice his letters are written in: null for an old save's retiree, who writes in the plain voice. */
export const farewellVoice = (p: Pick<Player, 'farewell'>): PersonalityName | null => p.farewell?.voice ?? null;
