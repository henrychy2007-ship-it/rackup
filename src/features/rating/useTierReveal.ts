import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { isTierUp } from '@/core/tiers';
import type { TierId } from '@/core/types';
import { getMeta, setMeta } from '@/db/meta';

/**
 * Tier-up (or first rating) gets one shimmer + success haptic; equal or lower updates quietly.
 * Whichever screen shows the new tier first (the post-test card, else Home) claims the reveal.
 * Returns a key to pass to TierMark.shimmerKey.
 */
export function useTierReveal(tier: TierId | null): number {
  const db = useSQLiteContext();
  const [shimmerKey, setShimmerKey] = useState(0);
  useEffect(() => {
    if (!tier) return;
    let alive = true;
    (async () => {
      const seen = (await getMeta(db, 'seen_tier')) as TierId | null;
      if (seen === tier) return;
      await setMeta(db, 'seen_tier', tier);
      if (alive && isTierUp(seen, tier)) {
        setShimmerKey((k) => k + 1);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    })();
    return () => {
      alive = false;
    };
  }, [db, tier]);
  return shimmerKey;
}
