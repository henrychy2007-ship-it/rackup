// Local calendar helpers. The caller passes the tz offset so these stay pure and testable.
// tzOffsetMin follows the sign of UTC+X (Shanghai = +480), i.e. -Date#getTimezoneOffset().

function shifted(ts: number, tzOffsetMin: number): Date {
  return new Date(ts + tzOffsetMin * 60_000);
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** 'YYYY-MM-DD' in the player's local time at play time. */
export function localDay(ts: number, tzOffsetMin: number): string {
  const d = shifted(ts, tzOffsetMin);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** ISO-8601 week, 'YYYY-Www'. The year is the ISO week-year, which can differ from the calendar year. */
export function isoWeek(ts: number, tzOffsetMin: number): string {
  const d = shifted(ts, tzOffsetMin);
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = day.getUTCDay() || 7; // Mon=1..Sun=7
  day.setUTCDate(day.getUTCDate() + 4 - dow); // Thursday of this week decides the year
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${day.getUTCFullYear()}-W${pad(week)}`;
}
