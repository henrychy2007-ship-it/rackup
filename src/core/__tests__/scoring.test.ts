import {
  attemptPoints,
  currentSkill,
  rateTest,
  scoreSkill,
  SCORING_VERSION,
} from '../scoring';
import { isTierUp, tierFor } from '../tiers';
import type { Attempt, PotResult, SkillScores, ZoneResult } from '../types';

const pot = (...r: PotResult[]): Attempt[] => r.map((result) => ({ skill: 'potting', result }));
const speed = (...r: ZoneResult[]): Attempt[] => r.map((result) => ({ skill: 'speed', result }));
const cue = (...r: ZoneResult[]): Attempt[] => r.map((result) => ({ skill: 'cueBall', result }));
const times = <T>(n: number, v: T): T[] => Array.from({ length: n }, () => v);
const skills = (potting: number, speedScore: number, cueBall: number): SkillScores => ({
  potting,
  speed: speedScore,
  cueBall,
});

const allOut = [...pot(...times(10, 'miss' as const)), ...speed(...times(10, 'out' as const)), ...cue(...times(10, 'out' as const))];
const allIn = [...pot(...times(10, 'make' as const)), ...speed(...times(10, 'in' as const)), ...cue(...times(10, 'in' as const))];

describe('rateTest', () => {
  it('all out / all miss -> 0 and Bronze', () => {
    expect(rateTest(allOut)).toEqual({
      skills: skills(0, 0, 0),
      overall: 0,
      tier: 'bronze',
      scoringVersion: SCORING_VERSION,
    });
  });

  it('all make / all in zone -> 100 and Master', () => {
    expect(rateTest(allIn)).toMatchObject({ skills: skills(100, 100, 100), overall: 100, tier: 'master' });
  });

  it('a skill at 0 blocks Master even with the other two perfect', () => {
    const r = rateTest([...pot(...times(10, 'make' as const)), ...speed(...times(10, 'in' as const)), ...cue(...times(10, 'out' as const))]);
    expect(r).toMatchObject({ skills: skills(100, 100, 0), overall: 67 });
    expect(r!.tier).not.toBe('master');
    expect(r!.tier).toBe('gold');
  });

  it('scores Close as half credit', () => {
    const r = rateTest([...pot(...times(10, 'make' as const)), ...speed(...times(10, 'close' as const)), ...cue(...times(5, 'in' as const), ...times(5, 'close' as const))]);
    expect(r!.skills).toEqual(skills(100, 50, 75));
    expect(r!.overall).toBe(75);
  });

  it('is null until every skill has exactly 10 attempts', () => {
    expect(rateTest(allIn.slice(0, 29))).toBeNull();
    expect(rateTest([])).toBeNull();
  });

  it('is order-independent across skills', () => {
    expect(rateTest([...allIn].reverse())).toEqual(rateTest(allIn));
  });
});

describe('skill isolation', () => {
  it('potting-only data does not create a speed or cue ball score', () => {
    const onlyPotting = pot(...times(10, 'make' as const));
    expect(scoreSkill(onlyPotting, 'potting')).toBe(100);
    expect(scoreSkill(onlyPotting, 'speed')).toBeNull();
    expect(scoreSkill(onlyPotting, 'cueBall')).toBeNull();
    expect(rateTest(onlyPotting)).toBeNull();
  });

  it('potting never grants zone credit', () => {
    expect(() => attemptPoints({ skill: 'speed', result: 'make' } as unknown as Attempt)).toThrow();
    expect(() => attemptPoints({ skill: 'cueBall', result: 'make' } as unknown as Attempt)).toThrow();
    expect(() => attemptPoints({ skill: 'potting', result: 'in' } as unknown as Attempt)).toThrow();
  });

  it('a missed object ball logged as Out scores 0 for speed and cue ball', () => {
    expect(attemptPoints({ skill: 'speed', result: 'out' })).toBe(0);
    expect(attemptPoints({ skill: 'cueBall', result: 'out' })).toBe(0);
  });

  it('rejects more than 10 attempts for a skill', () => {
    expect(() => scoreSkill(pot(...times(11, 'make' as const)), 'potting')).toThrow();
  });
});

describe('tierFor edges', () => {
  const flat = (n: number) => skills(n, n, n);
  it.each([
    [39, 'bronze'],
    [40, 'silver'],
    [54, 'silver'],
    [55, 'gold'],
    [69, 'gold'],
    [70, 'platinum'],
    [79, 'platinum'],
    [80, 'diamond'],
    [89, 'diamond'],
    [90, 'master'],
  ] as const)('overall %i -> %s', (overall, tier) => {
    expect(tierFor(overall, flat(overall))).toBe(tier);
  });

  it('90 overall with a skill below 75 caps at Diamond', () => {
    expect(tierFor(90, skills(100, 100, 70))).toBe('diamond');
    expect(tierFor(100, skills(100, 100, 74))).toBe('diamond');
  });

  it('90 overall with the weakest skill exactly 75 is Master', () => {
    expect(tierFor(90, skills(100, 95, 75))).toBe('master');
  });

  it('equal overalls can land in different tiers because of the floor', () => {
    expect(tierFor(90, skills(90, 90, 90))).toBe('master');
    expect(tierFor(90, skills(100, 100, 70))).toBe('diamond');
  });

  it('rounds the overall before tiering so the shown number matches the tier', () => {
    // (95 + 95 + 80) / 3 = 90 exactly; (100 + 95 + 70) / 3 = 88.33 -> 88
    expect(rateTest([...pot(...times(10, 'make' as const)), ...speed(...times(9, 'in' as const), 'close'), ...cue(...times(4, 'in' as const), ...times(6, 'close' as const))])).toMatchObject({ skills: skills(100, 95, 70), overall: 88, tier: 'diamond' });
  });
});

describe('isTierUp', () => {
  it('first rating counts as up; lower or equal does not', () => {
    expect(isTierUp(null, 'bronze')).toBe(true);
    expect(isTierUp('silver', 'gold')).toBe(true);
    expect(isTierUp('gold', 'gold')).toBe(false);
    expect(isTierUp('gold', 'silver')).toBe(false);
  });
});

describe('currentSkill', () => {
  it('walks potting -> speed -> cue ball -> done', () => {
    expect(currentSkill([])).toBe('potting');
    expect(currentSkill(allIn.slice(0, 10))).toBe('speed');
    expect(currentSkill(allIn.slice(0, 25))).toBe('cueBall');
    expect(currentSkill(allIn)).toBeNull();
  });
});
