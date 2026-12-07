import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { CLOTHS, TITLES, type ClothReward, type TitleReward } from '@/core/rewards';
import { getMeta, setMeta } from '@/db/meta';
import { ClothContext } from '@/features/table/bed';

interface LockerValue {
  cloth: ClothReward;
  title: TitleReward;
  equip: (sel: { cloth?: string; title?: string }) => Promise<void>;
}

const Ctx = createContext<LockerValue | null>(null);

/** Equipped cosmetics. Unlock checks live in the Locker screen; this only remembers the choice. */
export function LockerProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [sel, setSel] = useState<{ cloth: string; title: string }>({ cloth: 'green', title: 'rookie' });

  useEffect(() => {
    getMeta(db, 'locker').then((v) => {
      if (v) setSel((s) => ({ ...s, ...(JSON.parse(v) as Partial<typeof s>) }));
    });
  }, [db]);

  const equip = useCallback(
    async (next: { cloth?: string; title?: string }) => {
      const merged = { ...sel, ...next };
      setSel(merged);
      await setMeta(db, 'locker', JSON.stringify(merged));
    },
    [db, sel],
  );

  const value = useMemo<LockerValue>(
    () => ({
      cloth: CLOTHS.find((c) => c.id === sel.cloth) ?? CLOTHS[0]!,
      title: TITLES.find((t) => t.id === sel.title) ?? TITLES[0]!,
      equip,
    }),
    [sel, equip],
  );

  return (
    <Ctx.Provider value={value}>
      <ClothContext.Provider value={value.cloth}>{children}</ClothContext.Provider>
    </Ctx.Provider>
  );
}

export function useLocker(): LockerValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLocker must be used inside LockerProvider');
  return v;
}
