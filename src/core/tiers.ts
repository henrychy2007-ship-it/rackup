import type { SkillScores, TierId } from './types';

export const MASTER_MIN_OVERALL = 90;
export const MASTER_SKILL_FLOOR = 75;

/** Ordered low to high. `min` is the inclusive overall threshold. */
export const TIERS: readonly { id: TierId; label: string; min: number }[] = [
  { id: 'bronze', label: 'Bronze', min: 0 },
  { id: 'silver', label: 'Silver', min: 40 },
  { id: 'gold', label: 'Gold', min: 55 },
  { id: 'platinum', label: 'Platinum', min: 70 },
  { id: 'diamond', label: 'Diamond', min: 80 },
  { id: 'master', label: 'Master', min: MASTER_MIN_OVERALL },
];

export function tierRank(id: TierId): number {
  return TIERS.findIndex((t) => t.id === id);
}

const LABELS = Object.fromEntries(TIERS.map((t) => [t.id, t.label])) as Record<TierId, string>;

export function tierLabel(id: TierId): string {
  return LABELS[id];
}

/**
 * Master needs overall >= 90 AND every skill >= 75. A 90+ overall that misses
 * the floor caps at Diamond; the overall number alone never overrides it.
 */
export function tierFor(overall: number, skills: SkillScores): TierId {
  const floorMet = Object.values(skills).every((s) => s >= MASTER_SKILL_FLOOR);
  if (overall >= MASTER_MIN_OVERALL && floorMet) return 'master';
  if (overall >= 80) return 'diamond';
  if (overall >= 70) return 'platinum';
  if (overall >= 55) return 'gold';
  if (overall >= 40) return 'silver';
  return 'bronze';
}

/** Drives the shimmer + haptic. A first-ever rating counts as a tier-up. */
export function isTierUp(prev: TierId | null, next: TierId): boolean {
  return prev === null || tierRank(next) > tierRank(prev);
}
