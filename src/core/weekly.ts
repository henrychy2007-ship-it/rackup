import { isoWeek } from './time';

// Weekly table-day flame. A table day is a distinct local date with at least one finished session.
// Nothing here ever counts a "lost" day: the only numbers are this week's days and weeks in a row.

export const FLAME_DAYS = 2;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** ISO week of a 'YYYY-MM-DD' local day. */
export function weekOfDay(day: string): string {
  const m = DAY.exec(day);
  if (!m) throw new Error(`Bad local day "${day}"`);
  return isoWeek(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12), 0);
}

/** The ISO week before `week` ('YYYY-Www'), across year boundaries. */
export function prevWeek(week: string): string {
  const m = /^(\d{4})-W(\d{2})$/.exec(week);
  if (!m) throw new Error(`Bad ISO week "${week}"`);
  const year = Number(m[1]);
  const jan4 = Date.UTC(year, 0, 4);
  const jan4Dow = new Date(jan4).getUTCDay() || 7;
  const monday = jan4 - (jan4Dow - 1) * 86_400_000 + (Number(m[2]) - 1) * 7 * 86_400_000;
  return isoWeek(monday - 3 * 86_400_000, 0); // the Friday before
}

export interface WeekStatus {
  week: string;
  tableDays: number;
  lit: boolean;
}

export function weekStatus(days: readonly string[], today: string): WeekStatus {
  const week = weekOfDay(today);
  const tableDays = new Set(days.filter((d) => weekOfDay(d) === week)).size;
  return { week, tableDays, lit: tableDays >= FLAME_DAYS };
}

/**
 * Consecutive ISO weeks with at least one table day, ending this week, or last week if this
 * week has none yet (so a quiet Monday never reads as a reset).
 */
export function consecutiveWeeks(days: readonly string[], today: string): number {
  const weeks = new Set(days.map(weekOfDay));
  let w = weekOfDay(today);
  if (!weeks.has(w)) w = prevWeek(w);
  let n = 0;
  while (weeks.has(w)) {
    n++;
    w = prevWeek(w);
  }
  return n;
}
