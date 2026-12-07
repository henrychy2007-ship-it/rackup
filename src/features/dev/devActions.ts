import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from '@/db/tx';

import { RATING_TEST_CONTENT_VERSION } from '@/content/ratingTest';
import type { EntitlementState } from '@/core/entitlements';
import { rateTest, SCORING_VERSION } from '@/core/scoring';
import { isoWeek, localDay } from '@/core/time';
import type { Attempt, SkillScores, TierId } from '@/core/types';
import { setMeta } from '@/db/meta';
import { completeTest } from '@/db/ratingTests';

// Dev-only state injection. Imported only behind `__DEV__`, so release bundles never contain it.

const tz = (ts: number) => -new Date(ts).getTimezoneOffset();
const rnd = () => Math.random().toString(36).slice(2, 8);

/** Skill scores that land on each tier (Master clears the 75 floor). */
export const TIER_FIXTURES: Record<TierId, SkillScores> = {
  bronze: { potting: 20, speed: 20, cueBall: 20 },
  silver: { potting: 50, speed: 45, cueBall: 40 },
  gold: { potting: 60, speed: 60, cueBall: 60 },
  platinum: { potting: 70, speed: 75, cueBall: 80 },
  diamond: { potting: 90, speed: 85, cueBall: 80 },
  master: { potting: 100, speed: 95, cueBall: 90 },
};

export function attemptsFor(skills: SkillScores): Attempt[] {
  const out: Attempt[] = [];
  const makes = skills.potting / 10;
  for (let i = 0; i < 10; i++) out.push({ skill: 'potting', result: i < makes ? 'make' : 'miss' });
  for (const skill of ['speed', 'cueBall'] as const) {
    const halves = skills[skill] / 5; // 0..20 half-points
    const ins = Math.floor(halves / 2);
    const closes = halves % 2;
    for (let i = 0; i < 10; i++) out.push({ skill, result: i < ins ? 'in' : i < ins + closes ? 'close' : 'out' });
  }
  return out;
}

async function insertSession(
  db: SQLiteDatabase,
  s: { id: string; kind: 'rating_test' | 'practice'; at: number },
) {
  await db.runAsync(
    `INSERT INTO sessions (id, kind, started_at, ended_at, local_day, iso_week, content_version, scoring_version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    s.id,
    s.kind,
    s.at - 1,
    s.kind === 'rating_test' ? null : s.at,
    localDay(s.at, tz(s.at)),
    isoWeek(s.at, tz(s.at)),
    RATING_TEST_CONTENT_VERSION,
    SCORING_VERSION,
  );
}

/** A full 30-shot test that rates exactly `tier`, completed now through the real save path. */
export async function fillRatingTest(db: SQLiteDatabase, tier: TierId, now = Date.now()) {
  const attempts = attemptsFor(TIER_FIXTURES[tier]);
  const rating = rateTest(attempts);
  if (!rating || rating.tier !== tier) throw new Error(`Fixture for ${tier} rated ${rating?.tier}`);
  const id = `dev-test-${now}-${rnd()}`;
  await insertSession(db, { id, kind: 'rating_test', at: now });
  const index: Record<string, number> = {};
  for (const a of attempts) {
    const i = (index[a.skill] = (index[a.skill] ?? -1) + 1);
    await db.runAsync(
      'INSERT INTO attempts (session_id, drill_id, shot_index, result, created_at) VALUES (?, ?, ?, ?, ?)',
      id,
      a.skill,
      i,
      a.result,
      now,
    );
  }
  await completeTest(db, id, rating, now);
}

/** Midday on a local 'YYYY-MM-DD', or now if it's today (so it counts toward the re-test unlock). */
function timestampFor(day: string, now: number): number {
  if (day === localDay(now, tz(now))) return now;
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12).getTime();
}

/** A finished 3-drill hall session on `day`. */
export async function addHallSession(db: SQLiteDatabase, day: string, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('Use YYYY-MM-DD');
  const at = timestampFor(day, now);
  const id = `dev-hall-${at}-${rnd()}`;
  await exclusive(db, async (txn) => {
    await txn.runAsync(
      `INSERT INTO sessions (id, kind, started_at, ended_at, local_day, iso_week, content_version, scoring_version)
       VALUES (?, 'practice', ?, ?, ?, ?, 1, ?)`,
      id,
      at - 1,
      at,
      day,
      isoWeek(at, tz(at)),
      SCORING_VERSION,
    );
    // Mixed, slightly random results so stars, form and trends have something to show.
    const pick = (drill: string) => {
      const r = Math.random();
      if (drill === 'D01') return r < 0.7 ? 'make' : 'miss';
      return r < 0.5 ? 'in' : r < 0.8 ? 'close' : 'out';
    };
    for (const drill of ['D01', 'D04', 'D06']) {
      for (let i = 0; i < 10; i++) {
        const result = pick(drill);
        await txn.runAsync(
          'INSERT INTO attempts (session_id, drill_id, shot_index, result, created_at) VALUES (?, ?, ?, ?, ?)',
          id,
          drill,
          i,
          result,
          at,
        );
      }
    }
  });
}

/**
 * Makes this ISO week show exactly `n` table days by adding/removing dev marker sessions.
 * Markers are finished `rating_test` rows with no rating, so they count as table days without
 * counting as hall sessions (which would also move the re-test unlock).
 */
export async function setWeekTableDays(db: SQLiteDatabase, n: number, now = Date.now()): Promise<string> {
  const week = isoWeek(now, tz(now));
  const today = new Date(now);
  const dow = today.getDay() || 7;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (dow - 1) + i, 12);
    return localDay(d.getTime(), tz(d.getTime()));
  });
  let result = '';
  await exclusive(db, async (txn) => {
    await txn.runAsync(`DELETE FROM sessions WHERE id LIKE 'dev-day-%' AND iso_week = ?`, week);
    const real = (await txn.getAllAsync<{ local_day: string }>('SELECT local_day FROM table_days WHERE iso_week = ?', week)).map(
      (r) => r.local_day,
    );
    if (real.length > n) {
      result = `${real.length} real table days already this week; left them alone.`;
      return;
    }
    let count = real.length;
    for (const day of days) {
      if (count >= n) break;
      if (real.includes(day)) continue;
      const at = timestampFor(day, now);
      await txn.runAsync(
        `INSERT INTO sessions (id, kind, started_at, ended_at, local_day, iso_week, content_version, scoring_version)
         VALUES (?, 'rating_test', ?, ?, ?, ?, 1, ?)`,
        `dev-day-${day}-${rnd()}`,
        at - 1,
        at,
        day,
        week,
        SCORING_VERSION,
      );
      count++;
    }
    result = `This week now has ${count} table day${count === 1 ? '' : 's'}.`;
  });
  return result;
}

export async function setDevEntitlement(db: SQLiteDatabase, state: EntitlementState | null) {
  if (state) await setMeta(db, 'dev_entitlement', state);
  else await db.runAsync(`DELETE FROM meta WHERE key = 'dev_entitlement'`);
}

export async function resetAllData(db: SQLiteDatabase) {
  await db.execAsync('DELETE FROM ratings; DELETE FROM attempts; DELETE FROM sessions; DELETE FROM meta;');
}
