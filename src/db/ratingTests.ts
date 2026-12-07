import type { SQLiteDatabase } from 'expo-sqlite';

import { ATTEMPTS_PER_SKILL, attemptsFor, SCORING_VERSION } from '@/core/scoring';
import { isoWeek, localDay } from '@/core/time';
import { SKILLS, type Attempt, type Rating, type Skill, type TierId } from '@/core/types';
import { RATING_TEST_CONTENT_VERSION } from '@/content/ratingTest';

export interface StoredRating extends Rating {
  sessionId: string;
  createdAt: number;
}

interface RatingRow {
  session_id: string;
  potting: number;
  speed: number;
  cue_ball: number;
  overall: number;
  tier: TierId;
  scoring_version: number;
  created_at: number;
}

const toRating = (r: RatingRow): StoredRating => ({
  sessionId: r.session_id,
  skills: { potting: r.potting, speed: r.speed, cueBall: r.cue_ball },
  overall: r.overall,
  tier: r.tier,
  scoringVersion: r.scoring_version,
  createdAt: r.created_at,
});

const tzOffsetMin = (ts: number) => -new Date(ts).getTimezoneOffset();

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

type Queryable = Pick<SQLiteDatabase, 'getFirstAsync' | 'getAllAsync' | 'runAsync'>;

/** The unfinished rating test, if any, with its attempts in tap order. */
export async function getActiveTest(db: Queryable): Promise<{ id: string; attempts: Attempt[] } | null> {
  const s = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM sessions WHERE kind = 'rating_test' AND ended_at IS NULL ORDER BY started_at DESC LIMIT 1`,
  );
  if (!s) return null;
  const rows = await db.getAllAsync<{ drill_id: Skill; result: Attempt['result'] }>(
    'SELECT drill_id, result FROM attempts WHERE session_id = ? ORDER BY id',
    s.id,
  );
  return { id: s.id, attempts: rows.map((r) => ({ skill: r.drill_id, result: r.result }) as Attempt) };
}

async function startTest(db: Queryable, now: number): Promise<string> {
  const id = newId();
  const tz = tzOffsetMin(now);
  await db.runAsync(
    `INSERT INTO sessions (id, kind, started_at, local_day, iso_week, content_version, scoring_version)
     VALUES (?, 'rating_test', ?, ?, ?, ?, ?)`,
    id,
    now,
    localDay(now, tz),
    isoWeek(now, tz),
    RATING_TEST_CONTENT_VERSION,
    SCORING_VERSION,
  );
  return id;
}

/** Resume the unfinished test or start one, atomically, so a double mount can't create two. */
export async function resumeOrStartTest(db: SQLiteDatabase, now = Date.now()): Promise<{ id: string; attempts: Attempt[] }> {
  let out: { id: string; attempts: Attempt[] } | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    out = (await getActiveTest(txn)) ?? { id: await startTest(txn, now), attempts: [] };
  });
  return out!;
}

/** `all` is the attempt list *after* adding `a`; its position within the skill becomes shot_index. */
export async function addAttempt(db: SQLiteDatabase, sessionId: string, all: readonly Attempt[], now = Date.now()) {
  const a = all[all.length - 1]!;
  await db.runAsync(
    'INSERT INTO attempts (session_id, drill_id, shot_index, result, created_at) VALUES (?, ?, ?, ?, ?)',
    sessionId,
    a.skill,
    attemptsFor(all, a.skill).length - 1,
    a.result,
    now,
  );
}

export async function removeLastAttempt(db: SQLiteDatabase, sessionId: string) {
  await db.runAsync(
    'DELETE FROM attempts WHERE id = (SELECT MAX(id) FROM attempts WHERE session_id = ?)',
    sessionId,
  );
}

export async function completeTest(db: SQLiteDatabase, sessionId: string, rating: Rating, now = Date.now()) {
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Re-check against the stored log so a dropped write can never produce a rating.
    const counts = await txn.getAllAsync<{ drill_id: string; n: number }>(
      'SELECT drill_id, COUNT(*) AS n FROM attempts WHERE session_id = ? GROUP BY drill_id',
      sessionId,
    );
    for (const skill of SKILLS) {
      if (counts.find((c) => c.drill_id === skill)?.n !== ATTEMPTS_PER_SKILL) {
        throw new Error(`Rating test ${sessionId} has an incomplete ${skill} log`);
      }
    }
    await txn.runAsync('UPDATE sessions SET ended_at = ? WHERE id = ?', now, sessionId);
    await txn.runAsync(
      `INSERT INTO ratings (session_id, potting, speed, cue_ball, overall, tier, scoring_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      sessionId,
      rating.skills.potting,
      rating.skills.speed,
      rating.skills.cueBall,
      rating.overall,
      rating.tier,
      rating.scoringVersion,
      now,
    );
  });
}

export async function getLatestRating(db: SQLiteDatabase): Promise<StoredRating | null> {
  const row = await db.getFirstAsync<RatingRow>('SELECT * FROM ratings ORDER BY created_at DESC LIMIT 1');
  return row ? toRating(row) : null;
}

export async function listRatings(db: SQLiteDatabase): Promise<StoredRating[]> {
  const rows = await db.getAllAsync<RatingRow>('SELECT * FROM ratings ORDER BY created_at DESC');
  return rows.map(toRating);
}
