import { router } from 'expo-router';

import type { Drill } from '@/core/drills';
import { canOpenDrill } from '@/core/entitlements';
import { PACK_GATES, packUnlocked } from '@/core/rewards';
import { tierLabel } from '@/core/tiers';
import type { TierId } from '@/core/types';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';

export type DrillLock = { kind: 'open' } | { kind: 'pro' } | { kind: 'pack'; label: string };

/** Pro first, then the tier pack (level or rank). Watching is always free. */
export function drillLock(d: Drill, pro: boolean, level: number, bestTier: TierId | null): DrillLock {
  if (!pro) return d.testLayout ? { kind: 'open' } : { kind: 'pro' };
  if (packUnlocked(d.tier, level, bestTier)) return { kind: 'open' };
  const g = PACK_GATES.find((p) => p.tier === d.tier)!;
  return { kind: 'pack', label: `Level ${g.level}${g.rank ? ` or ${tierLabel(g.rank)} rank` : ''}` };
}

export function useDrillLock(level: number, bestTier: TierId | null) {
  const { state } = useEntitlement();
  const pro = canOpenDrill({ testLayout: false }, state);
  return (d: Drill) => drillLock(d, pro, level, bestTier);
}

export function openDrill(d: Drill, lock: DrillLock) {
  if (lock.kind === 'pro') return router.push({ pathname: '/paywall', params: { source: 'library_drill' } });
  router.push({ pathname: '/drill/[id]', params: { id: d.id } });
}
