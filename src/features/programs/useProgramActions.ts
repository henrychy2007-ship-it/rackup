import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { hasPro } from '@/core/entitlements';
import { PROGRAMS, programStatus } from '@/core/programs';
import { getProgram, startProgram } from '@/db/practice';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';

/** Start (or switch to) a program and jump straight into its next session. Pro only. */
export function useProgramActions() {
  const db = useSQLiteContext();
  const { state } = useEntitlement();
  const pro = hasPro(state);

  const play = useCallback(
    async (programId: string) => {
      if (!pro) return router.push({ pathname: '/paywall', params: { source: 'hall_session' } });
      const cur = await getProgram(db);
      const def = PROGRAMS.find((p) => p.id === programId);
      // Switching programs, or replaying a finished one, starts from session 1.
      if (cur?.id !== programId || (def && programStatus(def, cur.done).complete)) await startProgram(db, programId);
      router.push({ pathname: '/session', params: { program: '1' } });
    },
    [db, pro],
  );

  return { pro, play };
}
