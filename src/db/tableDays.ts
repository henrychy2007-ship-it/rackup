import type { SQLiteDatabase } from 'expo-sqlite';

// Read side for the Phase 3 weekly table-day streak. Backed by the table_days view.

export interface TableDay {
  localDay: string;
  isoWeek: string;
  sessionCount: number;
}

export async function getTableDays(db: SQLiteDatabase, sinceDay: string, playerId = 'local'): Promise<TableDay[]> {
  const rows = await db.getAllAsync<{ local_day: string; iso_week: string; session_count: number }>(
    `SELECT local_day, iso_week, session_count FROM table_days
     WHERE player_id = ? AND local_day >= ? ORDER BY local_day`,
    playerId,
    sinceDay,
  );
  return rows.map((r) => ({ localDay: r.local_day, isoWeek: r.iso_week, sessionCount: r.session_count }));
}
