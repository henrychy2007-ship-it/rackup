import { drillScore, type Drill } from './drills';
import type { DrillTag } from './sessionPlan';
import { tierFor } from './tiers';
import type { AttemptResult, Skill, TierId } from './types';
import { consecutiveWeeks, weekOfDay } from './weekly';

// Progression layer: XP and levels, drill stars, practice form per skill, weekly quests and
// achievements. Everything is derived from the raw log, so nothing can drift or be gamed by edits.

// ---------- input ----------

/** One finished session, already grouped. Tests carry skill ids as drillId. */
export interface SessionLog {
  id: string;
  kind: 'rating_test' | 'practice';
  endedAt: number;
  localDay: string;
  /** drillId -> results in tap order */
  drills: Record<string, AttemptResult[]>;
}

// ---------- XP & levels ----------

const SHOT_XP: Record<AttemptResult, number> = { make: 10, in: 10, close: 6, miss: 2, out: 2 };
export const SESSION_XP = 50;
export const TEST_XP = 100;
export const STAR_XP = 25;

export function sessionXp(s: SessionLog, drillDefs: ReadonlyMap<string, Drill>): number {
  let xp = s.kind === 'rating_test' ? TEST_XP : SESSION_XP;
  for (const [id, results] of Object.entries(s.drills)) {
    xp += results.reduce((a, r) => a + SHOT_XP[r], 0);
    const def = drillDefs.get(id);
    if (def) xp += stars(drillScore(results, def.scoring, def.shots)) * STAR_XP;
  }
  return xp;
}

/** Level n needs 150·n more XP than level n-1 did. Level 1 starts at 0. */
export function levelFor(xp: number): { level: number; into: number; needed: number } {
  let level = 1;
  let floor = 0;
  while (xp >= floor + 150 * level) {
    floor += 150 * level;
    level++;
  }
  return { level, into: xp - floor, needed: 150 * level };
}

// ---------- drill stars ----------

export function stars(score: number | null): 0 | 1 | 2 | 3 {
  if (score === null) return 0;
  if (score >= 90) return 3;
  if (score >= 70) return 2;
  if (score >= 50) return 1;
  return 0;
}

// ---------- per-skill form (practice, not the rating) ----------

export const FORM_WINDOW = 5;

/**
 * Practice form for a skill: mean of the last 5 completed drill scores tagged with it.
 * Shown as "Platinum pace" next to the rated tier. It never changes the rating itself.
 */
export function skillForm(
  logs: readonly SessionLog[],
  skill: Skill,
  drillDefs: ReadonlyMap<string, Drill>,
): { score: number; tier: TierId; samples: number[] } | null {
  const samples: number[] = [];
  for (const s of [...logs].sort((a, b) => a.endedAt - b.endedAt)) {
    if (s.kind !== 'practice') continue;
    for (const [id, results] of Object.entries(s.drills)) {
      const def = drillDefs.get(id);
      if (!def || def.tag !== skill) continue;
      const sc = drillScore(results, def.scoring, def.shots);
      if (sc !== null) samples.push(sc);
    }
  }
  if (samples.length === 0) return null;
  const recent = samples.slice(-FORM_WINDOW);
  const score = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
  const flat = { potting: score, speed: score, cueBall: score };
  return { score, tier: tierFor(score, flat), samples: samples.slice(-10) };
}

// ---------- per-drill bests ----------

export function drillBests(logs: readonly SessionLog[], drillDefs: ReadonlyMap<string, Drill>) {
  const out: Record<string, { best: number; stars: 0 | 1 | 2 | 3; plays: number }> = {};
  for (const s of logs) {
    if (s.kind !== 'practice') continue;
    for (const [id, results] of Object.entries(s.drills)) {
      const def = drillDefs.get(id);
      if (!def) continue;
      const sc = drillScore(results, def.scoring, def.shots);
      if (sc === null) continue;
      const cur = out[id] ?? { best: 0, stars: 0, plays: 0 };
      const best = Math.max(cur.best, sc);
      out[id] = { best, stars: stars(best), plays: cur.plays + 1 };
    }
  }
  return out;
}

// ---------- totals ----------

export interface Totals {
  xp: number;
  shots: number;
  sessions: number;
  tests: number;
  tableDays: number;
  weeksInARow: number;
}

export function totals(logs: readonly SessionLog[], drillDefs: ReadonlyMap<string, Drill>, today: string): Totals {
  const days = [...new Set(logs.map((l) => l.localDay))];
  return {
    xp: logs.reduce((a, l) => a + sessionXp(l, drillDefs), 0),
    shots: logs.reduce((a, l) => a + Object.values(l.drills).reduce((b, r) => b + r.length, 0), 0),
    sessions: logs.filter((l) => l.kind === 'practice').length,
    tests: logs.filter((l) => l.kind === 'rating_test').length,
    tableDays: days.length,
    weeksInARow: consecutiveWeeks(days, today),
  };
}

// ---------- weekly quests ----------

export interface Quest {
  id: string;
  title: string;
  progress: number;
  target: number;
  done: boolean;
}

/** Three quests per ISO week. Deterministic from the log; they reset quietly each Monday. */
export function weeklyQuests(
  logs: readonly SessionLog[],
  today: string,
  weakest: Skill | null,
  drillDefs: ReadonlyMap<string, Drill>,
  skillLabel: Record<DrillTag, string>,
): Quest[] {
  const week = weekOfDay(today);
  const mine = logs.filter((l) => weekOfDay(l.localDay) === week);
  const days = new Set(mine.map((l) => l.localDay)).size;
  const shots = mine.reduce((a, l) => a + Object.values(l.drills).reduce((b, r) => b + r.length, 0), 0);
  let bestWeak = 0;
  if (weakest) {
    for (const l of mine) {
      if (l.kind !== 'practice') continue;
      for (const [id, results] of Object.entries(l.drills)) {
        const def = drillDefs.get(id);
        if (def?.tag !== weakest) continue;
        bestWeak = Math.max(bestWeak, drillScore(results, def.scoring, def.shots) ?? 0);
      }
    }
  }
  const q = (id: string, title: string, progress: number, target: number): Quest => ({
    id,
    title,
    progress: Math.min(progress, target),
    target,
    done: progress >= target,
  });
  return [
    q('table-days', 'Play 2 table days', days, 2),
    q('shots', 'Log 60 shots', shots, 60),
    weakest
      ? q('weak-70', `Score 70+ on a ${skillLabel[weakest]} drill`, bestWeak >= 70 ? 1 : 0, 1)
      : q('first-test', 'Take your rating test', mine.some((l) => l.kind === 'rating_test') ? 1 : 0, 1),
  ];
}

// ---------- achievements ----------

export interface Achievement {
  id: string;
  title: string;
  detail: string;
  unlocked: boolean;
}

export function achievements(
  logs: readonly SessionLog[],
  drillDefs: ReadonlyMap<string, Drill>,
  bestTier: TierId | null,
  today: string,
): Achievement[] {
  const t = totals(logs, drillDefs, today);
  const bests = drillBests(logs, drillDefs);
  const threeStars = Object.values(bests).filter((b) => b.stars === 3).length;
  const played = Object.keys(bests).length;
  const tierAtLeast = (min: TierId) =>
    bestTier !== null && ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'master'].indexOf(bestTier) >= ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'master'].indexOf(min);
  const a = (id: string, title: string, detail: string, unlocked: boolean): Achievement => ({ id, title, detail, unlocked });
  return [
    a('first-test', 'Racked up', 'Finish your first rating test', t.tests >= 1),
    a('first-session', 'Hall regular', 'Finish your first session', t.sessions >= 1),
    a('three-star', 'Clean ten', 'Earn 3 stars on any drill', threeStars >= 1),
    a('shots-300', 'Grinder', 'Log 300 shots', t.shots >= 300),
    a('shots-1000', 'Thousand club', 'Log 1,000 shots', t.shots >= 1000),
    a('all-drills', 'Full rack', `Play all ${drillDefs.size} drills`, played >= drillDefs.size),
    a('weeks-4', 'Month on the felt', '4 weeks in a row with a table day', t.weeksInARow >= 4),
    a('gold', 'Gold standard', 'Reach Gold', tierAtLeast('gold')),
    a('diamond', 'Ice cold', 'Reach Diamond', tierAtLeast('diamond')),
    a('master', 'Master of the table', 'Reach Master', tierAtLeast('master')),
  ];
}

