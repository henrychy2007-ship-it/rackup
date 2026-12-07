import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from './tx';

import type { BackupAttempt, BackupData, BackupRating, BackupSession, BackupTableDay, BackupV1 } from '@/core/backup';

export async function readSnapshot(db: SQLiteDatabase): Promise<BackupData> {
  const [sessions, attempts, ratings, tableDays] = await Promise.all([
    db.getAllAsync<BackupSession>(
      `SELECT id, kind, game, player_id AS playerId, started_at AS startedAt, ended_at AS endedAt,
              local_day AS localDay, iso_week AS isoWeek, content_version AS contentVersion,
              scoring_version AS scoringVersion
       FROM sessions ORDER BY started_at`,
    ),
    db.getAllAsync<BackupAttempt>(
      `SELECT session_id AS sessionId, drill_id AS drillId, shot_index AS shotIndex, result, created_at AS createdAt
       FROM attempts ORDER BY id`,
    ),
    db.getAllAsync<BackupRating>(
      `SELECT session_id AS sessionId, potting, speed, cue_ball AS cueBall, overall, tier,
              scoring_version AS scoringVersion, created_at AS createdAt
       FROM ratings ORDER BY created_at`,
    ),
    db.getAllAsync<BackupTableDay>(
      `SELECT player_id AS playerId, local_day AS localDay, iso_week AS isoWeek, session_count AS sessionCount
       FROM table_days ORDER BY local_day`,
    ),
  ]);
  return { sessions, attempts, ratings, tableDays };
}

export async function countLocal(db: SQLiteDatabase): Promise<{ sessions: number; ratings: number }> {
  const row = await db.getFirstAsync<{ sessions: number; ratings: number }>(
    'SELECT (SELECT COUNT(*) FROM sessions) AS sessions, (SELECT COUNT(*) FROM ratings) AS ratings',
  );
  return row ?? { sessions: 0, ratings: 0 };
}

/**
 * Replaces all practice data with a validated snapshot in one exclusive transaction.
 * Any failure rolls back and leaves the current data untouched.
 */
export async function restoreSnapshot(db: SQLiteDatabase, b: BackupV1): Promise<void> {
  await exclusive(db, async (txn) => {
    await txn.execAsync('DELETE FROM ratings; DELETE FROM attempts; DELETE FROM sessions;');

    const s = await txn.prepareAsync(
      `INSERT INTO sessions (id, kind, game, player_id, started_at, ended_at, local_day, iso_week, content_version, scoring_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const a = await txn.prepareAsync(
      'INSERT INTO attempts (session_id, drill_id, shot_index, result, created_at) VALUES (?, ?, ?, ?, ?)',
    );
    const r = await txn.prepareAsync(
      `INSERT INTO ratings (session_id, potting, speed, cue_ball, overall, tier, scoring_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    try {
      for (const x of b.sessions) {
        await s.executeAsync(x.id, x.kind, x.game, x.playerId, x.startedAt, x.endedAt, x.localDay, x.isoWeek, x.contentVersion, x.scoringVersion);
      }
      // File order is tap order; inserting in sequence keeps undo/resume (ORDER BY id) correct.
      for (const x of b.attempts) {
        await a.executeAsync(x.sessionId, x.drillId, x.shotIndex, x.result, x.createdAt);
      }
      for (const x of b.ratings) {
        await r.executeAsync(x.sessionId, x.potting, x.speed, x.cueBall, x.overall, x.tier, x.scoringVersion, x.createdAt);
      }
    } finally {
      await Promise.all([s.finalizeAsync(), a.finalizeAsync(), r.finalizeAsync()]);
    }

    // Restoring is not a tier-up: mark the restored tier as already seen so Home updates quietly.
    const latest = b.ratings.reduce<BackupRating | null>((m, x) => (!m || x.createdAt > m.createdAt ? x : m), null);
    if (latest) {
      await txn.runAsync(
        `INSERT INTO meta (key, value) VALUES ('seen_tier', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        latest.tier,
      );
    } else {
      await txn.runAsync(`DELETE FROM meta WHERE key = 'seen_tier'`);
    }
  });
}
