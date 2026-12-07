import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasPro } from '@/core/entitlements';
import { useLatestRating } from '@/db/hooks';
import { getMeta, setMeta } from '@/db/meta';
import { track } from '@/features/analytics/track';
import { RatingCard, type CardHandle } from '@/features/card/RatingCard';
import { useLocker } from '@/features/rewards/Locker';
import { shareRatingCard } from '@/features/card/shareCard';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { useTierReveal } from '@/features/rating/useTierReveal';
import { BigButton } from '@/ui/components/BigButton';
import { colors, space, type } from '@/ui/theme';

export default function CardScreen() {
  const latest = useLatestRating();
  const locker = useLocker();
  const rating = latest.status === 'ready' ? latest.data : null;
  const shimmerKey = useTierReveal(rating?.tier ?? null);
  const cardRef = useRef<CardHandle>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const db = useSQLiteContext();
  const { after } = useLocalSearchParams<{ after?: string }>();
  const ent = useEntitlement();

  // Rating and card first; the trial offer follows once, after the first completed test.
  const done = async () => {
    if (after === 'test' && !hasPro(ent.state) && !(await getMeta(db, 'first_paywall_shown'))) {
      await setMeta(db, 'first_paywall_shown', '1');
      router.replace({ pathname: '/paywall', params: { source: 'first_test' } });
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const share = async () => {
    setBusy(true);
    setError(null);
    try {
      await shareRatingCard(cardRef);
      if (rating) track('card_shared', { tier: rating.tier });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (latest.status === 'loading') {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.felt} />
      </SafeAreaView>
    );
  }

  if (!rating) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.muted}>Take the rating test to get your card.</Text>
        <BigButton label="Back" variant="neutral" onPress={done} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <RatingCard ref={cardRef} rating={rating} ratedAt={rating.createdAt} shimmerKey={shimmerKey} title={locker.title.name} />
      </ScrollView>
      <View style={styles.footer}>
        {error && <Text style={styles.error}>{error}</Text>}
        <BigButton label={busy ? 'Preparing…' : 'Share card'} onPress={share} disabled={busy} />
        <BigButton label="Done" variant="neutral" onPress={done} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  center: { alignItems: 'center', justifyContent: 'center', gap: space.lg },
  body: { alignItems: 'center', paddingVertical: space.lg },
  footer: { gap: space.md, paddingBottom: space.md },
  muted: { color: colors.muted, fontSize: type.body, textAlign: 'center' },
  error: { color: colors.outText, fontSize: type.body, textAlign: 'center' },
});
