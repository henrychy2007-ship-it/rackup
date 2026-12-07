import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getLatestRating, type StoredRating } from './ratingTests';
import { getTableDays, type TableDay } from './tableDays';

export type Loadable<T> = { status: 'loading' } | { status: 'ready'; data: T };

/** Runs `load` every time the screen gains focus, so data is fresh after returning from a flow. */
export function useFocusQuery<T>(
  load: (db: ReturnType<typeof useSQLiteContext>) => Promise<T>,
  key = '',
): Loadable<T> {
  const db = useSQLiteContext();
  const [state, setState] = useState<Loadable<T>>({ status: 'loading' });
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load(db).then((data) => alive && setState({ status: 'ready', data }));
      return () => {
        alive = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, key]),
  );
  return state;
}

export function useLatestRating(): Loadable<StoredRating | null> {
  return useFocusQuery(getLatestRating);
}

/** Phase 3 (weekly flame). Ready, not yet used by any screen. */
export function useTableDays(sinceDay: string): Loadable<TableDay[]> {
  return useFocusQuery((db) => getTableDays(db, sinceDay), sinceDay);
}
