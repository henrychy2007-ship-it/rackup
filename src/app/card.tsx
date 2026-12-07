import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLatestRating } from '@/db/hooks';
import { RatingCard, type CardHandle } from '@/features/card/RatingCard';
import { shareRatingCard } from '@/features/card/shareCard';
import { useTierReveal } from '@/features/rating/useTierReveal';
import { BigButton } from '@/ui/components/BigButton';
import { colors, space, type } from '@/ui/theme';

export default function CardScreen() {
  const latest = useLatestRating();
  const rating = latest.status === 'ready' ? latest.data : null;
  const shimmerKey = useTierReveal(rating?.tier ?? null);
  const cardRef = useRef<CardHandle>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const done = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const share = async () => {
    setBusy(true);
    setError(null);
    try {
      await shareRatingCard(cardRef);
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
        <RatingCard ref={cardRef} rating={rating} ratedAt={rating.createdAt} shimmerKey={shimmerKey} />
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
