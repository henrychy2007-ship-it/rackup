import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DISCLAIMER } from '@/content/ratingTest';
import { tierLabel } from '@/core/tiers';
import type { Rating } from '@/core/types';
import { SkillBars } from '@/ui/components/SkillBars';
import { TierMark } from '@/ui/components/TierMark';
import { colors, space, tabular, tierMetal } from '@/ui/theme';

export const CARD_WIDTH = 320;

export type CardHandle = ComponentRef<typeof View>;

interface Props {
  rating: Rating;
  ratedAt: number;
  /** Title earned in the Locker, e.g. "Shot Maker". */
  title?: string;
  shimmerKey?: number;
  /** Attach to capture the card with view-shot. */
  ref?: Ref<CardHandle>;
}

const formatDate = (ts: number) =>
  new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

/** Trading-card view of a rating. Fixed width so the exported PNG looks the same on every phone. */
export function RatingCard({ rating, ratedAt, shimmerKey, ref, title }: Props) {
  const [light, base, dark] = tierMetal[rating.tier];
  return (
    // collapsable={false} keeps the native view around on Android so view-shot can capture it.
    <View ref={ref} collapsable={false} style={styles.capture}>
      <LinearGradient colors={[light, base, dark, base]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.frame}>
        <LinearGradient colors={['#1D222A', '#12151A', '#0B0D10']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.inner}>
          <View style={styles.header}>
            <Text style={styles.brand}>RACKUP</Text>
            <Text style={styles.kicker}>{title ? title.toUpperCase() : 'RATING CARD'}</Text>
          </View>

          <View style={styles.crest}>
            <TierMark tier={rating.tier} size={104} shimmerKey={shimmerKey} />
          </View>

          <View style={styles.scoreRow}>
            <Text style={[styles.score, tabular]}>{rating.overall}</Text>
            <View>
              <Text style={[styles.tier, { color: light }]}>{tierLabel(rating.tier).toUpperCase()}</Text>
              <Text style={styles.outOf}>out of 100</Text>
            </View>
          </View>

          <View style={[styles.rule, { backgroundColor: base }]} />

          <SkillBars skills={rating.skills} accent={base} />

          <View style={styles.footer}>
            <Text style={[styles.date, tabular]}>{formatDate(ratedAt)}</Text>
            <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  // Solid background so the exported PNG has no transparent corners on dark or light chat themes.
  capture: { width: CARD_WIDTH, backgroundColor: colors.bg, padding: 10, borderRadius: 28 },
  frame: { borderRadius: 22, padding: 2 },
  inner: { borderRadius: 20, padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 3 },
  kicker: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  crest: { alignItems: 'center', paddingVertical: space.lg },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md },
  score: { color: colors.text, fontSize: 64, fontWeight: '900', lineHeight: 68 },
  tier: { fontSize: 20, fontWeight: '900', letterSpacing: 2 },
  outOf: { color: colors.muted, fontSize: 14 },
  rule: { height: 1, opacity: 0.4 },
  footer: { gap: space.xs, paddingTop: space.sm },
  date: { color: colors.muted, fontSize: 14, textAlign: 'center' },
  disclaimer: { color: colors.muted, fontSize: 14, textAlign: 'center' },
});
