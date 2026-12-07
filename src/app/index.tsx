import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TEST_TIME_COPY } from '@/content/ratingTest';
import { isTierUp, tierLabel } from '@/core/tiers';
import type { TierId } from '@/core/types';
import { useLatestRating } from '@/db/hooks';
import { getMeta, setMeta } from '@/db/meta';
import type { StoredRating } from '@/db/ratingTests';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { SkillBars } from '@/ui/components/SkillBars';
import { TierMark } from '@/ui/components/TierMark';
import { colors, radius, space, tabular, type } from '@/ui/theme';

const startTest = () => router.push('/test');

export default function Home() {
  const latest = useLatestRating();
  if (latest.status === 'loading') return <SafeAreaView style={styles.screen} />;
  return latest.data ? <Tested rating={latest.data} /> : <Untested />;
}

function Untested() {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.untested}>
        <Text style={styles.brand}>RackUp</Text>
        <Text style={styles.lead}>30 shots. Potting, Speed and Cue ball. {TEST_TIME_COPY}</Text>
      </View>
      <View style={styles.footer}>
        <BigButton label="Start rating test" onPress={startTest} />
        <Disclaimer />
      </View>
    </SafeAreaView>
  );
}

/** Tier-up (or first rating) gets shimmer + success haptic once; equal or lower updates quietly. */
function useTierReveal(tier: TierId): number {
  const db = useSQLiteContext();
  const [shimmerKey, setShimmerKey] = useState(0);
  useEffect(() => {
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

function Tested({ rating }: { rating: StoredRating }) {
  const shimmerKey = useTierReveal(rating.tier);
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.tested}>
        <Text style={styles.brand}>RackUp</Text>

        <View style={styles.hero}>
          <TierMark tier={rating.tier} shimmerKey={shimmerKey} />
          <View style={styles.scoreBlock}>
            <Text style={[styles.score, tabular]} accessibilityLabel={`Overall ${rating.overall} out of 100`}>
              {rating.overall}
            </Text>
            <Text style={styles.tierName}>{tierLabel(rating.tier)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <SkillBars skills={rating.skills} />
        </View>

        <View style={[styles.card, styles.placeholder]}>
          <Text style={styles.cardTitle}>Session hub</Text>
          <Text style={styles.muted}>Practice sessions built from your weakest skill are coming next.</Text>
        </View>

        <Pressable onPress={startTest} hitSlop={12} accessibilityRole="button" style={styles.retake}>
          <Text style={styles.retakeText}>Retake rating test</Text>
        </Pressable>

        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  brand: { color: colors.text, fontSize: type.title, fontWeight: '900', letterSpacing: 0.5 },
  untested: { flex: 1, justifyContent: 'center', gap: space.md },
  lead: { color: colors.muted, fontSize: type.label, lineHeight: 26 },
  footer: { gap: space.md, paddingBottom: space.md },
  tested: { gap: space.lg, paddingVertical: space.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.xl, paddingVertical: space.lg, paddingLeft: space.lg },
  scoreBlock: { gap: space.xs },
  score: { color: colors.text, fontSize: type.hero, fontWeight: '900', lineHeight: type.hero + 4 },
  tierName: { color: colors.muted, fontSize: type.label, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
  },
  placeholder: { gap: space.sm, borderStyle: 'dashed' },
  cardTitle: { color: colors.text, fontSize: type.label, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 22 },
  retake: { alignSelf: 'center', paddingVertical: space.sm },
  retakeText: { color: colors.felt, fontSize: type.body, fontWeight: '700' },
});
