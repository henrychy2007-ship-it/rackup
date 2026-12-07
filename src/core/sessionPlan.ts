import { SKILLS, type Skill, type SkillScores } from './types';

// Hall Session planner. Pure and date-free: the plan is a function of the rating and the
// practice history only, so it changes when a session is completed and never on a day change.

export type DrillTag = Skill | 'bank';

export interface PlanDrill {
  id: string;
  number: number;
  tag: DrillTag;
}

export type PlanReason = 'weakest' | 'second' | 'stale' | 'solo' | 'program';

export interface PlanSlot {
  drillId: string;
  reason: PlanReason;
  /** The rated skill this slot targets (slots 1 and 2 only). */
  skill?: Skill;
}

/** drillId -> epoch ms of the last *finished* practice session that included it. */
export type LastPracticed = Readonly<Record<string, number>>;

const NEVER = Number.NEGATIVE_INFINITY;

/** Least recently practiced first; never-practiced first of all; then by drill number. Deterministic. */
function byStaleness(last: LastPracticed) {
  return (a: PlanDrill, b: PlanDrill) => (last[a.id] ?? NEVER) - (last[b.id] ?? NEVER) || a.number - b.number;
}

function lastForSkill(skill: Skill, library: readonly PlanDrill[], last: LastPracticed): number {
  return library.filter((d) => d.tag === skill).reduce((m, d) => Math.max(m, last[d.id] ?? NEVER), NEVER);
}

/**
 * Skills ordered weakest first. Equal scores rotate: the skill practiced longest ago goes first,
 * then the fixed Potting / Speed / Cue ball order.
 */
export function skillsByWeakness(skills: SkillScores, library: readonly PlanDrill[], last: LastPracticed): Skill[] {
  return [...SKILLS].sort(
    (a, b) =>
      skills[a] - skills[b] ||
      lastForSkill(a, library, last) - lastForSkill(b, library, last) ||
      SKILLS.indexOf(a) - SKILLS.indexOf(b),
  );
}

/**
 * Exactly 3 distinct drills:
 *  1. the stalest drill for the weakest rated skill
 *  2. the stalest drill for the second-weakest skill
 *  3. the stalest drill in the whole library (Bank included) not already picked
 */
export function buildHallPlan(skills: SkillScores, library: readonly PlanDrill[], last: LastPracticed): PlanSlot[] {
  if (library.length < 3) throw new Error('Library needs at least 3 drills');
  const sorted = [...library].sort(byStaleness(last));
  const [weakest, second] = skillsByWeakness(skills, library, last) as [Skill, Skill, Skill];
  const taken = new Set<string>();
  const slots: PlanSlot[] = [];

  const pick = (reason: PlanReason, skill?: Skill) => {
    const d = sorted.find((x) => !taken.has(x.id) && (skill === undefined || x.tag === skill));
    if (!d) return false;
    taken.add(d.id);
    slots.push(skill ? { drillId: d.id, reason, skill } : { drillId: d.id, reason });
    return true;
  };

  // A skill with no drills (shouldn't happen with the bundled library) falls through to staleness.
  if (!pick('weakest', weakest)) pick('stale');
  if (!pick('second', second)) pick('stale');
  while (slots.length < 3) pick('stale');
  return slots;
}
