import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TEST_TIME_COPY } from '@/content/ratingTest';
import { tierLabel } from '@/core/tiers';
import { useLatestRating } from '@/db/hooks';
import type { StoredRating } from '@/db/ratingTests';
import { useTierReveal } from '@/features/rating/useTierReveal';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { SkillBars } from '@/ui/components/SkillBars';
import { TierMark } from '@/ui/components/TierMark';
import { colors, radius, space, tabular, type } from '@/ui/theme';

const startTest = () => router.push('/test');

function TopBar() {
  return (
    <View style={styles.topBar}>
      <Text style={styles.brand}>RackUp</Text>
      <Pressable onPress={() => router.push('/settings')} hitSlop={16} accessibilityRole="button">
        <Text style={styles.settings}>Settings</Text>
      </Pressable>
    </View>
  );
}

export default function Home() {
  const latest = useLatestRating();
  if (latest.status === 'loading') return <SafeAreaView style={styles.screen} />;
  return latest.data ? <Tested rating={latest.data} /> : <Untested />;
}

function Untested() {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <TopBar />
      <View style={styles.untested}>
        <Text style={styles.lead}>30 shots. Potting, Speed and Cue ball. {TEST_TIME_COPY}</Text>
      </View>
      <View style={styles.footer}>
        <BigButton label="Start rating test" onPress={startTest} />
        <Disclaimer />
      </View>
    </SafeAreaView>
  );
}

function Tested({ rating }: { rating: StoredRating }) {
  const shimmerKey = useTierReveal(rating.tier);
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <TopBar />
      <ScrollView contentContainerStyle={styles.tested}>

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

        <BigButton label="Share rating card" variant="neutral" onPress={() => router.push('/card')} />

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
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md },
  brand: { color: colors.text, fontSize: type.title, fontWeight: '900', letterSpacing: 0.5 },
  settings: { color: colors.muted, fontSize: type.body, fontWeight: '600' },
  untested: { flex: 1, justifyContent: 'center', gap: space.md },
  lead: { color: colors.muted, fontSize: type.label, lineHeight: 26 },
  footer: { gap: space.md, paddingBottom: space.md },
  tested: { gap: space.lg, paddingBottom: space.md },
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
