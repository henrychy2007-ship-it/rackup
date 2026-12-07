import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import type { WeekStatus } from '@/core/weekly';
import { getMeta, setMeta } from '@/db/meta';

/** True once per ISO week: the first time Home sees the flame lit that week. */
export function useFlameIgnite(week: WeekStatus): boolean {
  const db = useSQLiteContext();
  const [ignite, setIgnite] = useState(false);
  useEffect(() => {
    if (!week.lit) return;
    let alive = true;
    (async () => {
      if ((await getMeta(db, 'flame_seen_week')) === week.week) return;
      await setMeta(db, 'flame_seen_week', week.week);
      if (alive) setIgnite(true);
    })();
    return () => {
      alive = false;
    };
  }, [db, week.lit, week.week]);
  return ignite;
}
