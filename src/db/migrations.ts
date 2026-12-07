import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from './tx';

/**
 * Append-only. Each entry upgrades PRAGMA user_version from index to index + 1
 * inside one transaction. Never edit a shipped migration; add a new one.
 */
const MIGRATIONS: readonly string[] = [
  // v1: rating tests now; sessions/table days ready for Phase 3.
  `
  CREATE TABLE meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE sessions (
    id              TEXT PRIMARY KEY,
    kind            TEXT NOT NULL CHECK (kind IN ('rating_test', 'practice')),
    game            TEXT NOT NULL DEFAULT '8ball' CHECK (game IN ('8ball', '9ball', 'chinese8')),
    player_id       TEXT NOT NULL DEFAULT 'local',
    started_at      INTEGER NOT NULL,          -- epoch ms
    ended_at        INTEGER,                   -- NULL = in progress / abandoned
    local_day       TEXT NOT NULL,             -- 'YYYY-MM-DD' at play time
    iso_week        TEXT NOT NULL,             -- 'YYYY-Www'
    content_version INTEGER NOT NULL,          -- drill/test definitions version
    scoring_version INTEGER NOT NULL
  );
  CREATE INDEX idx_sessions_kind_started ON sessions(kind, started_at);
  CREATE INDEX idx_sessions_day ON sessions(player_id, local_day);

  -- Raw log is the source of truth; ratings are a cache keyed by scoring_version.
  CREATE TABLE attempts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    drill_id    TEXT NOT NULL,                 -- rating test: 'potting' | 'speed' | 'cueBall'
    shot_index  INTEGER NOT NULL,              -- 0-based within drill
    result      TEXT NOT NULL,                 -- 'make' | 'miss' | 'in' | 'close' | 'out'
    created_at  INTEGER NOT NULL,
    UNIQUE (session_id, drill_id, shot_index)
  );
  CREATE INDEX idx_attempts_session ON attempts(session_id, id);

  CREATE TABLE ratings (
    session_id      TEXT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
    potting         INTEGER NOT NULL CHECK (potting BETWEEN 0 AND 100),
    speed           INTEGER NOT NULL CHECK (speed BETWEEN 0 AND 100),
    cue_ball        INTEGER NOT NULL CHECK (cue_ball BETWEEN 0 AND 100),
    overall         INTEGER NOT NULL CHECK (overall BETWEEN 0 AND 100),
    tier            TEXT NOT NULL,
    scoring_version INTEGER NOT NULL,
    created_at      INTEGER NOT NULL
  );
  CREATE INDEX idx_ratings_created ON ratings(created_at);

  -- Derived, never stored, so it can't drift. Any finished session counts as a table day.
  CREATE VIEW table_days AS
    SELECT player_id, local_day, iso_week, COUNT(*) AS session_count, MIN(started_at) AS first_started_at
    FROM sessions
    WHERE ended_at IS NOT NULL
    GROUP BY player_id, local_day;
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version > SCHEMA_VERSION) {
    throw new Error(`Database is v${version}, app only knows v${SCHEMA_VERSION}. Update the app.`);
  }
  while (version < SCHEMA_VERSION) {
    const sql = MIGRATIONS[version]!;
    const next = version + 1;
    await exclusive(db, async (txn) => {
      await txn.execAsync(sql);
      await txn.execAsync(`PRAGMA user_version = ${next}`);
    });
    version = next;
  }
}
