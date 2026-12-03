import { beforeAll, describe, expect, it } from 'vitest';
import { COLLEGE_WEEKS } from './college';
import { COLLEGE } from './collegeTuning';
import { honorsOf } from './collegeHonors';
import { ORIGINS } from './data/origins';
import { createLeague } from './generate';
import { playWeek } from './league';
import { collegeCandidates } from './snnCollege';
import { buildEdition } from './snnWeek';
import { ruleBreaks } from './storyRules';
import type { CollegeLine, CollegeProspect, CollegeStat, EditionStory, League, Position } from './types';

let l: League;
let semi: ReturnType<typeof buildEdition>;
let final: ReturnType<typeof buildEdition>;

const lineAt = (cp: CollegeProspect, l0: League, week: number, round: 'semi' | 'final'): CollegeLine | null => {
  const games = l0.college!.schools[cp.school].games;
  const k = games.findIndex((g) => g.week === week && g.round === round);
  return k < 0 ? null : cp.lines[k];
};
const clears = (position: Position, line: CollegeLine | null) => {
  const bar = COLLEGE.standout[position];
  return !!line && !!bar && (Object.entries(bar) as [CollegeStat, number][]).some(([s, min]) => (line[s] ?? 0) >= min);
};
const inGame = (l0: League, week: number, round: 'semi' | 'final') =>
  l0.draftClass.map((id) => l0.players[id]).filter((p) => lineAt(l0.college!.prospects[p.id], l0, week, round));
/** Everything a college story names: the cast of the tile on the edition. */
const tileOf = (e: ReturnType<typeof buildEdition>) => e!.tiles.find((s) => s.kind === 'college');
const stories = (e: ReturnType<typeof buildEdition>): EditionStory[] => [
  e!.lead,
  ...(e!.club ? [e!.club] : []),
  ...e!.tiles,
];

/** The scene: a prospect in the round's games with a line over the bar, made if the class had none of its own. */
function ensureStandout(week: number, round: 'semi' | 'final') {
  const here = inGame(l, week, round);
  if (here.some((p) => clears(p.position, lineAt(l.college!.prospects[p.id], l, week, round)))) return;
  const p =
    here.find((x) => COLLEGE.standout[x.position] && x.position === 'QB') ??
    here.find((x) => COLLEGE.standout[x.position])!;
  const cp = l.college!.prospects[p.id];
  const line = lineAt(cp, l, week, round)!;
  const bar = Object.entries(COLLEGE.standout[p.position]!)[0] as [CollegeStat, number];
  line[bar[0]] = bar[1] + 20;
}

beforeAll(() => {
  l = createLeague({ seed: 'snn-college' });
  const played = () => Math.max(0, ...l.games.filter((g) => g.season === l.season && g.result).map((g) => g.week));
  for (let i = 0; i < 40 && played() < COLLEGE_WEEKS.semi; i++) playWeek(l);
  ensureStandout(COLLEGE_WEEKS.semi, 'semi');
  semi = buildEdition(l, COLLEGE_WEEKS.semi);
  for (let i = 0; i < 5 && played() < COLLEGE_WEEKS.final; i++) playWeek(l);
  ensureStandout(COLLEGE_WEEKS.final, 'final');
  final = buildEdition(l, COLLEGE_WEEKS.final);
}, 300_000);

describe('SNN on the college semifinals and title game', () => {
  it('the wild card round’s edition carries one college tile, never the lead', () => {
    expect(semi!.lead.kind).not.toBe('college');
    expect(stories(semi).filter((s) => s.kind === 'college')).toHaveLength(1);
    expect(tileOf(semi)).toBeDefined();
  });

  it('the divisional round’s edition names the champion and a standout', () => {
    const s = tileOf(final)!;
    expect(final!.lead.kind).not.toBe('college');
    const champion = ORIGINS[l.college!.schools[l.college!.champion].origin].name;
    expect(s.headline).toContain(champion);
    expect(s.cast.length).toBeGreaterThan(0);
  });

  it('files nothing in any other week', () => {
    for (const w of [1, 5, 18, 21]) expect(collegeCandidates(l, w, new Set())).toEqual([]);
  });

  it('files no candidate when no prospect stood out', () => {
    const copy = structuredClone(l);
    const c = copy.college!;
    for (const cp of Object.values(c.prospects))
      cp.lines = cp.lines.map((x) => (x ? Object.fromEntries(Object.keys(x).map((k) => [k, 0])) : x));
    c.honors = {
      awards: { player: null, qb: null, rb: null, receiver: null, lineman: null, defense: null, kicker: null },
      allAmerica: [],
    };
    expect(collegeCandidates(copy, COLLEGE_WEEKS.semi, new Set())).toEqual([]);
    expect(collegeCandidates(copy, COLLEGE_WEEKS.final, new Set())).toEqual([]);
  });

  it('files each round once', () => {
    const c = collegeCandidates(l, COLLEGE_WEEKS.semi, new Set());
    expect(c).toHaveLength(1);
    expect(c[0].tier).toBe(3);
    expect(c[0].clubId).toBe(-1);
    expect(collegeCandidates(l, COLLEGE_WEEKS.semi, new Set([c[0].key]))).toEqual([]);
  });

  it('names only prospects who cleared the bar or hold an honor and played', () => {
    for (const [e, week, round] of [
      [semi, COLLEGE_WEEKS.semi, 'semi'],
      [final, COLLEGE_WEEKS.final, 'final'],
    ] as const) {
      for (const id of tileOf(e)!.cast) {
        const p = l.players[id];
        const line = lineAt(l.college!.prospects[id], l, week, round);
        expect(line, p.lastName).not.toBeNull();
        expect(clears(p.position, line) || honorsOf(l.college!, id).length > 0, p.lastName).toBe(true);
      }
    }
  });

  it('names men who had a big game first and at most one for an honor alone', () => {
    for (const [e, week, round] of [
      [semi, COLLEGE_WEEKS.semi, 'semi'],
      [final, COLLEGE_WEEKS.final, 'final'],
    ] as const) {
      const flags = tileOf(e)!.cast.map((id) =>
        clears(l.players[id].position, lineAt(l.college!.prospects[id], l, week, round)),
      );
      expect(flags.indexOf(false) === -1 || flags.slice(flags.indexOf(false)).every((f) => !f)).toBe(true);
      expect(flags.filter((f) => !f).length).toBeLessThanOrEqual(1);
    }
  });

  it('passes the writing rules', () => {
    for (const e of [semi, final]) expect(ruleBreaks(l, tileOf(e)!)).toEqual([]);
  });

  it('tells no poor game and no real trophy', () => {
    for (const e of [semi, final]) {
      const text = tileOf(e)!.paragraphs.join(' ');
      expect(text).not.toMatch(/struggl|poor|bad game|fumbl|dropped|Heisman|Bowl|Playoff/i);
    }
  });
});
