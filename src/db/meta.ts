import type { SQLiteDatabase } from 'expo-sqlite';

export type MetaKey =
  | 'seen_tier'
  | 'active_hall'
  | 'flame_seen_week'
  | 'first_paywall_shown'
  | 'dev_entitlement'
  | 'program'
  | 'onboarding'
  | 'pro_welcomed'
  | 'locker'
  | 'player'
  | 'friends'
  | 'challenges';

export async function getMeta(db: SQLiteDatabase, key: MetaKey): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setMeta(db: SQLiteDatabase, key: MetaKey, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}
