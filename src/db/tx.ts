import type { SQLiteDatabase } from 'expo-sqlite';

export type Txn = Pick<SQLiteDatabase, 'execAsync' | 'runAsync' | 'getFirstAsync' | 'getAllAsync' | 'prepareAsync'>;

/**
 * Exclusive transaction on iOS/Android. The web build (dev previews only) has no exclusive
 * transactions, so it falls back to a regular one on the same connection.
 */
export async function exclusive(db: SQLiteDatabase, task: (txn: Txn) => Promise<void>): Promise<void> {
  // EXPO_OS is inlined by babel-preset-expo; avoids pulling react-native into node tests.
  if (process.env.EXPO_OS === 'web') return db.withTransactionAsync(() => task(db));
  return db.withExclusiveTransactionAsync(task);
}
