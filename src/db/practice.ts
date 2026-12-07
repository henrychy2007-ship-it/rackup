import type { SQLiteDatabase } from 'expo-sqlite';

import { DRILL_CONTENT_VERSION } from '@/content/drills';
import type { LastPracticed, PlanSlot } from '@/core/sessionPlan';
import { SCORING_VERSION } from '@/core/scoring';
import { isoWeek, localDay } from '@/core/time';
import type { AttemptResult } from '@/core/types';

import { exclusive } from './tx';

// Hall sessions are `sessions.kind = 'practice'`; their drill attempts use drill_id = 'D01'..'D08'.
// The in-progress plan lives in meta so a resumed session keeps the same 3 drills.

export interface DrillAttempt {
  drillId: string;
  result: AttemptResult;
}

export interface ActiveHall {
  id: string;
  plan: PlanSlot[];
  attempts: DrillAttempt[];
  /** Set when this session is a step of a program; completing it advances the program. */
  programId?: string;
}

export interface ProgramMeta {
  id: string;
  done: number;
}

const tz = (ts: number) => -new Date(ts).getTimezoneOffset();
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

type Queryable = Pick<SQLiteDatabase, 'getFirstAsync' | 'getAllAsync' | 'runAsync'>;

export async function getActiveHall(db: Queryable): Promise<ActiveHall | null> {
  const row = await db.getFirstAsync<{ value: string }>(`SELECT value FROM meta WHERE key = 'active_hall'`);
  const raw = row?.value;
  if (!raw) return null;
  const { id, plan, programId } = JSON.parse(raw) as { id: string; plan: PlanSlot[]; programId?: string };
  const open = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM sessions WHERE id = ? AND kind = 'practice' AND ended_at IS NULL`,
    id,
  );
  if (!open) return null; // e.g. replaced by a restore
  const attempts = await db.getAllAsync<DrillAttempt>(
    'SELECT drill_id AS drillId, result FROM attempts WHERE session_id = ? ORDER BY id',
    id,
  );
  return programId ? { id, plan, attempts, programId } : { id, plan, attempts };
}

/**
 * Resume the open session, or start one with `plan`, atomically (a double mount can't open two).
 * With `replace`, an open session whose drills differ from `plan` is discarded first: used when
 * the player explicitly starts a different drill or program session.
 */
export async function resumeOrStartHall(
  db: SQLiteDatabase,
  plan: PlanSlot[],
  opts: { programId?: string; replace?: boolean } = {},
  now = Date.now(),
): Promise<ActiveHall> {
  const id = newId();
  let resumed: ActiveHall | null = null;
  await exclusive(db, async (txn) => {
    const open = await getActiveHall(txn);
    const same = open && open.plan.map((p) => p.drillId).join() === plan.map((p) => p.drillId).join();
    if (open && (!opts.replace || same)) {
      resumed = open;
      return;
    }
    if (open) await txn.runAsync('DELETE FROM sessions WHERE id = ?', open.id);
    await txn.runAsync(
      `INSERT INTO sessions (id, kind, started_at, local_day, iso_week, content_version, scoring_version)
       VALUES (?, 'practice', ?, ?, ?, ?, ?)`,
      id,
      now,
      localDay(now, tz(now)),
      isoWeek(now, tz(now)),
      DRILL_CONTENT_VERSION,
      SCORING_VERSION,
    );
    await txn.runAsync(
      `INSERT INTO meta (key, value) VALUES ('active_hall', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      JSON.stringify({ id, plan, programId: opts.programId }),
    );
  });
  if (resumed) return resumed;
  return opts.programId ? { id, plan, attempts: [], programId: opts.programId } : { id, plan, attempts: [] };
}

/** `shotIndex` is the attempt's position within its drill. */
export async function addDrillAttempt(db: SQLiteDatabase, sessionId: string, a: DrillAttempt, shotIndex: number, now = Date.now()) {
  await db.runAsync(
    'INSERT INTO attempts (session_id, drill_id, shot_index, result, created_at) VALUES (?, ?, ?, ?, ?)',
    sessionId,
    a.drillId,
    shotIndex,
    a.result,
    now,
  );
}

export async function completeHallSession(db: SQLiteDatabase, hall: Pick<ActiveHall, 'id' | 'programId'>, now = Date.now()) {
  await exclusive(db, async (txn) => {
    await txn.runAsync('UPDATE sessions SET ended_at = ? WHERE id = ?', now, hall.id);
    await txn.runAsync(`DELETE FROM meta WHERE key = 'active_hall'`);
    if (hall.programId) {
      const row = await txn.getFirstAsync<{ value: string }>(`SELECT value FROM meta WHERE key = 'program'`);
      const cur = row ? (JSON.parse(row.value) as ProgramMeta) : null;
      if (cur?.id === hall.programId) {
        await txn.runAsync(`UPDATE meta SET value = ? WHERE key = 'program'`, JSON.stringify({ ...cur, done: cur.done + 1 }));
      }
    }
  });
}

export async function getProgram(db: SQLiteDatabase): Promise<ProgramMeta | null> {
  const row = await db.getFirstAsync<{ value: string }>(`SELECT value FROM meta WHERE key = 'program'`);
  return row ? (JSON.parse(row.value) as ProgramMeta) : null;
}

/** Start (or restart) a program from session 1. */
export async function startProgram(db: SQLiteDatabase, id: string) {
  await db.runAsync(
    `INSERT INTO meta (key, value) VALUES ('program', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    JSON.stringify({ id, done: 0 }),
  );
}

export async function getLastPracticed(db: SQLiteDatabase): Promise<LastPracticed> {
  const rows = await db.getAllAsync<{ drill_id: string; last: number }>(
    `SELECT a.drill_id, MAX(s.ended_at) AS last
     FROM attempts a JOIN sessions s ON s.id = a.session_id
     WHERE s.kind = 'practice' AND s.ended_at IS NOT NULL
     GROUP BY a.drill_id`,
  );
  return Object.fromEntries(rows.map((r) => [r.drill_id, r.last]));
}

export async function countHallSessionsSince(db: SQLiteDatabase, since: number): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    // Hall sessions only (3 drills); single-drill practice doesn't count toward the re-test.
    `SELECT COUNT(*) AS n FROM sessions s
     WHERE s.kind = 'practice' AND s.ended_at IS NOT NULL AND s.ended_at > ?
       AND (SELECT COUNT(DISTINCT drill_id) FROM attempts a WHERE a.session_id = s.id) >= 3`,
    since,
  );
  return row?.n ?? 0;
}

export async function hasTestInProgress(db: SQLiteDatabase): Promise<boolean> {
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM sessions WHERE kind = 'rating_test' AND ended_at IS NULL LIMIT 1`,
  );
  return row !== null;
}
