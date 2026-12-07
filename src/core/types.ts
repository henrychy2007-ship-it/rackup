// Pure domain types. This folder must never import react, react-native or expo-*.

export const SKILLS = ['potting', 'speed', 'cueBall'] as const;
export type Skill = (typeof SKILLS)[number];

export type PotResult = 'make' | 'miss';
export type ZoneResult = 'in' | 'close' | 'out';

/** One logged shot. The result vocabulary is tied to the skill at the type level. */
export type Attempt =
  | { skill: 'potting'; result: PotResult }
  | { skill: 'speed' | 'cueBall'; result: ZoneResult };

export type AttemptResult = Attempt['result'];

export type SkillScores = Record<Skill, number>; // each 0..100

export type TierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';

export type Game = '8ball' | '9ball' | 'chinese8';

export interface Rating {
  skills: SkillScores;
  /** Unweighted mean of the three skills, rounded to an integer so the shown number and the tier always agree. */
  overall: number;
  tier: TierId;
  scoringVersion: number;
}
