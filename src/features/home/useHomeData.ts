import type { SQLiteDatabase } from 'expo-sqlite';

import { DRILLS } from '@/content/drills';
import { retestStatus, type RetestStatus } from '@/core/retest';
import { buildHallPlan, type PlanSlot } from '@/core/sessionPlan';
import { localDay } from '@/core/time';
import { consecutiveWeeks, weekStatus, type WeekStatus } from '@/core/weekly';
import { useFocusQuery } from '@/db/hooks';
import { countHallSessionsSince, getActiveHall, getLastPracticed, hasTestInProgress } from '@/db/practice';
import { getLatestRating, type StoredRating } from '@/db/ratingTests';
import { getTableDays } from '@/db/tableDays';

export interface HomeData {
  rating: StoredRating | null;
  retest: RetestStatus;
  /** Present once rated. Mirrors the in-progress session's plan if one is open. */
  plan: PlanSlot[] | null;
  hallInProgress: boolean;
  week: WeekStatus;
  weeksInARow: number;
}

export function todayLocal(now = Date.now()): string {
  return localDay(now, -new Date(now).getTimezoneOffset());
}

async function load(db: SQLiteDatabase): Promise<HomeData> {
  const [rating, active, last, testInProgress, days] = await Promise.all([
    getLatestRating(db),
    getActiveHall(db),
    getLastPracticed(db),
    hasTestInProgress(db),
    getTableDays(db, '0000-01-01'),
  ]);
  const hallSessionsSinceTest = rating ? await countHallSessionsSince(db, rating.createdAt) : 0;
  const today = todayLocal();
  const dayList = days.map((d) => d.localDay);
  return {
    rating,
    retest: retestStatus({ hasRating: rating !== null, hallSessionsSinceTest, testInProgress }),
    plan: active?.plan ?? (rating ? buildHallPlan(rating.skills, DRILLS, last) : null),
    hallInProgress: active !== null,
    week: weekStatus(dayList, today),
    weeksInARow: consecutiveWeeks(dayList, today),
  };
}

export function useHomeData() {
  return useFocusQuery(load);
}
