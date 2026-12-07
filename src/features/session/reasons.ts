import { SKILL_BRIEFS } from '@/content/ratingTest';
import type { PlanSlot } from '@/core/sessionPlan';

export function reasonLabel(s: PlanSlot): string {
  if (s.reason === 'weakest' && s.skill) return `Weakest skill: ${SKILL_BRIEFS[s.skill].name}`;
  if (s.reason === 'second' && s.skill) return `Next weakest: ${SKILL_BRIEFS[s.skill].name}`;
  if (s.reason === 'solo') return 'Single drill';
  if (s.reason === 'program') return 'Program session';
  return 'Least recently practiced';
}
