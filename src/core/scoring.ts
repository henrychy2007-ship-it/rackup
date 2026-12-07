import { tierFor } from './tiers';
import { SKILLS, type Attempt, type AttemptResult, type Rating, type Skill, type SkillScores } from './types';

/** Bump when any formula here changes; stored with every rating so history can be recomputed. */
export const SCORING_VERSION = 1;
export const ATTEMPTS_PER_SKILL = 10;
export const TOTAL_ATTEMPTS = ATTEMPTS_PER_SKILL * SKILLS.length;

export const RESULT_OPTIONS = {
  potting: ['make', 'miss'],
  speed: ['in', 'close', 'out'],
  cueBall: ['in', 'close', 'out'],
} as const satisfies Record<Skill, readonly AttemptResult[]>;

const POINTS: Record<AttemptResult, 0 | 0.5 | 1> = {
  make: 1,
  miss: 0,
  in: 1,
  close: 0.5,
  out: 0,
};

/**
 * Points for one attempt. Rejects results that don't belong to the skill, so a
 * potting "make" can never be counted as zone credit. A missed object ball on a
 * speed or cue-ball shot is logged as "out" (the logger copy tells the player).
 */
export function attemptPoints(a: Attempt): 0 | 0.5 | 1 {
  if (!(RESULT_OPTIONS[a.skill] as readonly string[]).includes(a.result)) {
    throw new Error(`Result "${a.result}" is not valid for skill "${a.skill}"`);
  }
  return POINTS[a.result];
}

export function attemptsFor(attempts: readonly Attempt[], skill: Skill): Attempt[] {
  return attempts.filter((a) => a.skill === skill);
}

/**
 * 0..100 for a completed skill, or null if the skill has fewer than 10 attempts.
 * Missing data never turns into a 0 score.
 */
export function scoreSkill(attempts: readonly Attempt[], skill: Skill): number | null {
  const mine = attemptsFor(attempts, skill);
  if (mine.length > ATTEMPTS_PER_SKILL) {
    throw new Error(`${skill} has ${mine.length} attempts; max is ${ATTEMPTS_PER_SKILL}`);
  }
  if (mine.length < ATTEMPTS_PER_SKILL) return null;
  const sum = mine.reduce((acc, a) => acc + attemptPoints(a), 0);
  // Points move in 0.5 steps over 10 shots, so this is always a multiple of 5.
  return Math.round((sum / ATTEMPTS_PER_SKILL) * 100);
}

export function overallScore(skills: SkillScores): number {
  return Math.round((skills.potting + skills.speed + skills.cueBall) / SKILLS.length);
}

/** Full rating, or null until all three skills have exactly 10 attempts. */
export function rateTest(attempts: readonly Attempt[]): Rating | null {
  const potting = scoreSkill(attempts, 'potting');
  const speed = scoreSkill(attempts, 'speed');
  const cueBall = scoreSkill(attempts, 'cueBall');
  if (potting === null || speed === null || cueBall === null) return null;
  const skills = { potting, speed, cueBall };
  const overall = overallScore(skills);
  return { skills, overall, tier: tierFor(overall, skills), scoringVersion: SCORING_VERSION };
}

/** The skill the player should be logging now, or null when the test is complete. Skills run in fixed order. */
export function currentSkill(attempts: readonly Attempt[]): Skill | null {
  return SKILLS.find((s) => attemptsFor(attempts, s).length < ATTEMPTS_PER_SKILL) ?? null;
}
