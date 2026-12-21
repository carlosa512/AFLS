/** Persistent GM identities, appointments and scouting promotions. */
import { startHabits } from './gmHabits';
import { generateGm } from './gmTraits';
import { recruitmentProblem } from './employment';
import { newIdentity } from './identity';
import { Rng } from './rng';
import { departForGm, staffWindowOpen } from './staff';
import type { CareerDate, GeneralManager, GmTraits, League } from './types';

function nameProblem(first: string, last: string): string | null {
  if (!first.trim() || !last.trim()) return 'Both names are needed.';
  if (first.trim().length > 24 || last.trim().length > 24) return 'Names are 24 letters at most.';
  return null;
}

export function gmNameProblem(league: League, gmId: number, first: string, last: string): string | null {
  if (gmId !== league.userGmId || !league.gms[gmId]) return 'Only your own GM name can be edited.';
  return nameProblem(first, last);
}

/** Who you start as. The age is yours to pick at the start only: it shows on your card and grows each year. */
export interface StartingGm {
  firstName: string;
  lastName: string;
  age: number;
}
export const GM_START_AGES = [30, 45] as const;

export function gmStartProblem(first: string, last: string, age: number): string | null {
  const [min, max] = GM_START_AGES;
  if (!Number.isInteger(age) || age < min || age > max) return `Starting ages run from ${min} to ${max}.`;
  return nameProblem(first, last);
}

/** The club's own GM, offered as the default, with the age brought into the starting range. */
export const startingGm = (gm: GeneralManager): StartingGm => ({
  firstName: gm.firstName,
  lastName: gm.lastName,
  age: Math.min(GM_START_AGES[1], Math.max(GM_START_AGES[0], gm.age)),
});

/** New careers only: set before anything has been written about the GM, so no history needs rewriting. */
export function applyStartingGm(league: League, start: StartingGm): void {
  const problem = gmStartProblem(start.firstName, start.lastName, start.age);
  if (problem) throw new Error(problem);
  const gm = league.gms[league.userGmId];
  gm.firstName = start.firstName.trim();
  gm.lastName = start.lastName.trim();
  gm.age = start.age;
  gm.nameEdited = true;
}

export function editGmName(league: League, gmId: number, first: string, last: string): void {
  const problem = gmNameProblem(league, gmId, first, last);
  if (problem) throw new Error(problem);
  const gm = league.gms[gmId],
    old = `${gm.firstName} ${gm.lastName}`;
  gm.firstName = first.trim();
  gm.lastName = last.trim();
  gm.nameEdited = true;
  if (gm.scouting) Object.assign(gm.scouting, { firstName: gm.firstName, lastName: gm.lastName });
  const renamed = `${gm.firstName} ${gm.lastName}`;
  for (const e of league.leadership.events.filter((e) => e.gmId === gmId)) {
    const prior = e.report;
    e.report = prior.replaceAll(old, renamed);
    for (const t of league.transactions) if (t.text === prior) t.text = e.report;
    for (const m of league.inbox ?? [])
      if (m.id === `leadership:${e.date.season}:${e.id}`) {
        m.subject = m.subject.replaceAll(old, renamed);
        m.body = m.body.replaceAll(old, renamed);
      }
  }
}

export const careerDate = (league: League): CareerDate => ({
  season: league.season,
  phase: league.phase,
  week: league.phase === 'regular' || league.phase === 'playoffs' ? league.week : 0,
});

export function teamGm(league: League, teamId: number): GeneralManager | undefined {
  const id = league.teams[teamId]?.gmId;
  return id == null ? undefined : league.gms[id];
}

/** Tendencies have one home: the active team, or the unemployed person's file. */
export function gmTraits(league: League, gm: GeneralManager): GmTraits {
  const traits = gm.teamId === null ? gm.traits : league.teams[gm.teamId]?.gm;
  if (!traits) throw new Error('This GM has no management tendencies on file.');
  return traits;
}

/** Isolated identity stream: adding people must never reroll players, contracts or schedules. */
export function initializeGms(league: League, newWorld = false): void {
  league.gms = {};
  league.nextGmId = 1;
  for (const team of league.teams) {
    const id = league.nextGmId++;
    const rng = new Rng(`${league.seed}:gm:identity:${team.id}`);
    league.gms[id] = {
      id,
      ...newIdentity(rng, { kind: 'scout', role: 'director' }),
      age: rng.int(40, 62),
      appearanceId: `gm:${id}`,
      teamId: team.id,
      origin: 'opening',
      appointments: [
        {
          teamId: team.id,
          start: careerDate(league),
          interim: false,
          // Opening deals end in different years, as around the NFL; all ending together put every owner's
          // renewal review in the same offseason and changed nine GMs at once. Yours runs the usual two seasons.
          through:
            league.season +
            (team.id === league.userTeamId ? 2 : new Rng(`${league.seed}:gm:contract:${team.id}`).int(0, 3)),
          ...(newWorld && team.id !== league.userTeamId ? { priorSeasons: rng.int(0, 6) } : {}),
        },
      ],
      career: [],
    };
    team.gmId = id;
    if (team.id === league.userTeamId) league.userGmId = id;
  }
  // Every AI GM starts on his archetype's first habit (the user's own is skipped).
  for (const gm of Object.values(league.gms)) startHabits(league, gm);
}

/** Close the actual spell; appointment records and tendencies remain with the person. */
export function endGmAppointment(league: League, gmId: number, reason: 'dismissed' | 'expired' | 'retired'): void {
  const gm = league.gms[gmId];
  if (!gm || gm.teamId === null) throw new Error('This GM has no active appointment.');
  const appointment = gm.appointments.at(-1);
  if (!appointment || appointment.end) throw new Error('This GM has no active appointment.');
  const team = league.teams[gm.teamId];
  gm.traits = team.gm;
  // A vacancy carries a neutral caretaker's tendencies, never the departed GM's mutable object.
  team.gm = {
    archetype: 'Balanced',
    winNow: 0.5,
    capAggression: 0.5,
    pickChart: 'johnson',
    futureDiscount: 0.25,
    loyalty: 0.5,
    stubbornness: 0.5,
  };
  team.gmId = null;
  appointment.end = careerDate(league);
  appointment.reason = reason;
  gm.teamId = null;
  if (gm.id === league.userGmId) {
    team.autoDepth = true;
    team.autoInjuries = true;
    team.training = { ...team.training, coachesDecide: true };
    league.negotiations = {};
    league.knowledge = {};
    league.scoutPoints = 0;
    if (league.market) {
      league.market.offers = [];
      league.market.status = {};
      league.market.talks = {};
      league.market.shopped = {};
      delete league.market.exam;
    }
  }
  if (reason === 'retired') gm.retired = true;
}

export interface GmOffer {
  through: number;
  interim?: boolean;
}

function offerProblem(league: League, teamId: number, offer: GmOffer): string | null {
  if (!league.teams[teamId]) return 'This team does not exist.';
  if (league.teams[teamId].gmId !== null) return 'This team already has a GM.';
  if (!Number.isInteger(offer.through) || offer.through < league.season) return 'The offer must cover this season.';
  if (offer.interim && (league.phase !== 'regular' || offer.through !== league.season))
    return 'An interim appointment starts midseason and lasts through this season only.';
  if (league.phase !== 'regular' && !staffWindowOpen(league))
    return 'GM appointments open during the season or hiring window.';
  return null;
}

export function appointGm(league: League, teamId: number, gmId: number, offer: GmOffer): void {
  const gm = league.gms[gmId];
  if (!gm || gm.retired || gm.teamId !== null) throw new Error('This GM is not available.');
  const problem = offerProblem(league, teamId, offer);
  if (problem) throw new Error(problem);
  const traits = gmTraits(league, gm);
  league.teams[teamId].gm = traits;
  league.teams[teamId].gmId = gm.id;
  delete gm.traits;
  gm.teamId = teamId;
  gm.appointments.push({
    teamId,
    start: careerDate(league),
    // The last morale step (what the meetings' `stepClock` reads): his club's meetings up to it were held before him.
    clock: league.moraleAt,
    interim: offer.interim ?? false,
    through: offer.through,
  });
  startHabits(league, gm);
}

/** Only an explicit offseason offer turns a midseason interim spell into a permanent job. */
export function makeGmPermanent(league: League, gmId: number, through: number): void {
  const gm = league.gms[gmId];
  const old = gm?.appointments.at(-1);
  if (!gm || gm.teamId === null || !old?.interim || old.end) throw new Error('This GM is not an active interim.');
  if (!staffWindowOpen(league)) throw new Error('A permanent offer is made in the offseason hiring window.');
  if (!Number.isInteger(through) || through < league.season) throw new Error('The offer must cover this season.');
  old.end = careerDate(league);
  old.reason = 'permanent';
  gm.appointments.push({ teamId: gm.teamId, start: careerDate(league), interim: false, through });
}

/** The owner extends a permanent GM in the job he holds. */
export function extendGm(league: League, gmId: number, through: number): void {
  const gm = league.gms[gmId];
  const a = gm?.appointments.at(-1);
  if (!gm || gm.teamId === null || !a || a.interim || a.end) throw new Error('This GM holds no permanent job.');
  if (!Number.isInteger(through) || through < league.season) throw new Error('The offer must cover this season.');
  a.through = through;
}

/** New entrants come from actual scouting directors, carrying their identity and observed career. */
export function appointDirectorAsGm(league: League, teamId: number, staffId: number, offer: GmOffer): GeneralManager {
  const director = league.staff[staffId];
  if (!director || director.role !== 'director') throw new Error('A new GM must be a scouting director.');
  const recruitment = recruitmentProblem(league, teamId, director.teamId);
  if (recruitment) throw new Error(recruitment);
  const problem = offerProblem(league, teamId, offer);
  if (problem) throw new Error(problem);
  const scouting = departForGm(league, staffId);
  const id = league.nextGmId++;
  const gm: GeneralManager = {
    id,
    firstName: scouting.firstName,
    lastName: scouting.lastName,
    ...(scouting.woman ? { woman: true } : {}),
    age: scouting.age,
    appearanceId: `staff:${scouting.id}`,
    ...(scouting.portraitVersion ? { portraitVersion: scouting.portraitVersion } : {}),
    // His face follows him from the scouting department, with the look you gave him there.
    ...(scouting.look ? { look: { ...scouting.look } } : {}),
    teamId: null,
    origin: 'director',
    scouting,
    traits: generateGm(new Rng(`${league.seed}:gm:director:${staffId}`)),
    appointments: [],
    career: [],
  };
  league.gms[id] = gm;
  appointGm(league, teamId, id, offer);
  return gm;
}

export function ageGms(league: League): void {
  for (const gm of Object.values(league.gms)) if (!gm.retired) gm.age++;
}
