import type { SQLiteDatabase } from 'expo-sqlite';

import type { SessionLog } from '@/core/progression';
import type { AttemptResult } from '@/core/types';

/** Every finished session with its attempts grouped by drill, oldest first. */
export async function loadSessionLogs(db: SQLiteDatabase): Promise<SessionLog[]> {
  const rows = await db.getAllAsync<{
    id: string;
    kind: SessionLog['kind'];
    ended_at: number;
    local_day: string;
    drill_id: string | null;
    result: AttemptResult | null;
  }>(
    `SELECT s.id, s.kind, s.ended_at, s.local_day, a.drill_id, a.result
     FROM sessions s LEFT JOIN attempts a ON a.session_id = s.id
     WHERE s.ended_at IS NOT NULL
     ORDER BY s.ended_at, a.id`,
  );
  const out: SessionLog[] = [];
  const byId = new Map<string, SessionLog>();
  for (const r of rows) {
    let s = byId.get(r.id);
    if (!s) {
      s = { id: r.id, kind: r.kind, endedAt: r.ended_at, localDay: r.local_day, drills: {} };
      byId.set(r.id, s);
      out.push(s);
    }
    if (r.drill_id && r.result) (s.drills[r.drill_id] ??= []).push(r.result);
  }
  return out;
}
