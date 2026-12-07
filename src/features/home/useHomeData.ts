import type { SQLiteDatabase } from 'expo-sqlite';

import { DRILLS, drillsForRank, TAG_LABELS } from '@/content/drills';
import type { Drill } from '@/core/drills';
import { PROGRAMS, programStatus, type Program } from '@/core/programs';
import {
  achievements,
  drillBests,
  levelFor,
  skillForm,
  totals,
  weeklyQuests,
  type Achievement,
  type Quest,
  type Totals,
} from '@/core/progression';
import { retestStatus, type RetestStatus } from '@/core/retest';
import { buildHallPlan, skillsByWeakness, type PlanSlot } from '@/core/sessionPlan';
import { tierRank } from '@/core/tiers';
import { localDay } from '@/core/time';
import { SKILLS, type Skill, type TierId } from '@/core/types';
import { consecutiveWeeks, weekStatus, type WeekStatus } from '@/core/weekly';
import { useFocusQuery } from '@/db/hooks';
import { getMeta } from '@/db/meta';
import { getIncoming, type Incoming } from '@/features/friends/store';
import { loadSessionLogs } from '@/db/logs';
import { countHallSessionsSince, getActiveHall, getLastPracticed, getProgram, hasTestInProgress } from '@/db/practice';
import { listRatings, type StoredRating } from '@/db/ratingTests';

export const DRILL_DEFS: ReadonlyMap<string, Drill> = new Map(DRILLS.map((d) => [d.id, d]));

export interface ActiveProgram {
  program: Program;
  status: ReturnType<typeof programStatus>;
}

export interface HomeData {
  rating: StoredRating | null;
  history: StoredRating[];
  bestTier: TierId | null;
  retest: RetestStatus;
  /** Present once rated. Mirrors the in-progress session's plan if one is open. */
  plan: PlanSlot[] | null;
  hallInProgress: boolean;
  /** The open session belongs to the active program. */
  inProgressIsProgram: boolean;
  program: ActiveProgram | null;
  week: WeekStatus;
  weeksInARow: number;
  totals: Totals;
  level: ReturnType<typeof levelFor>;
  quests: Quest[];
  achievements: Achievement[];
  form: Record<Skill, ReturnType<typeof skillForm>>;
  bests: ReturnType<typeof drillBests>;
  tableDays: string[];
  weakest: Skill | null;
  /** Finished (or skipped) the first-run intro. */
  onboarded: boolean;
  /** Friend challenges not played yet. */
  challenges: Incoming[];
}

export function todayLocal(now = Date.now()): string {
  return localDay(now, -new Date(now).getTimezoneOffset());
}

async function load(db: SQLiteDatabase): Promise<HomeData> {
  const [history, active, last, testInProgress, logs, programMeta, onboarding] = await Promise.all([
    listRatings(db),
    getActiveHall(db),
    getLastPracticed(db),
    hasTestInProgress(db),
    loadSessionLogs(db),
    getProgram(db),
    getMeta(db, 'onboarding'),
  ]);
  const incoming = await getIncoming(db);
  const rating = history[0] ?? null;
  const hallSessionsSinceTest = rating ? await countHallSessionsSince(db, rating.createdAt) : 0;
  const today = todayLocal();
  const tableDays = [...new Set(logs.map((l) => l.localDay))];
  const weakest = rating ? skillsByWeakness(rating.skills, drillsForRank(rating.tier), last)[0]! : null;
  const bestTier = history.reduce<TierId | null>((m, r) => (m === null || tierRank(r.tier) > tierRank(m) ? r.tier : m), null);
  const t = totals(logs, DRILL_DEFS, today);
  const programDef = programMeta ? PROGRAMS.find((p) => p.id === programMeta.id) : undefined;

  return {
    rating,
    history,
    bestTier,
    retest: retestStatus({ hasRating: rating !== null, hallSessionsSinceTest, testInProgress }),
    plan: active?.plan ?? (rating ? buildHallPlan(rating.skills, drillsForRank(rating.tier), last) : null),
    hallInProgress: active !== null,
    inProgressIsProgram: Boolean(active?.programId),
    program: programDef && programMeta ? { program: programDef, status: programStatus(programDef, programMeta.done) } : null,
    week: weekStatus(tableDays, today),
    weeksInARow: consecutiveWeeks(tableDays, today),
    totals: t,
    level: levelFor(t.xp),
    quests: weeklyQuests(logs, today, weakest, DRILL_DEFS, TAG_LABELS),
    achievements: achievements(logs, DRILL_DEFS, bestTier, today),
    form: Object.fromEntries(SKILLS.map((s) => [s, skillForm(logs, s, DRILL_DEFS)])) as HomeData['form'],
    bests: drillBests(logs, DRILL_DEFS),
    tableDays,
    weakest,
    onboarded: onboarding !== null || history.length > 0,
    challenges: incoming.filter((c) => !c.reply && c.myScore === undefined).reverse(),
  };
}

export function useHomeData() {
  return useFocusQuery(load);
}
