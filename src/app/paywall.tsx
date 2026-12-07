import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasPro } from '@/core/entitlements';
import { FALLBACK_PRICES, TRIAL_DAYS, type PlanId } from '@/features/purchases/config';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

type Source = 'first_test' | 'hall_session' | 'library_drill' | 'retest';

const HEADLINES: Record<Source, string> = {
  first_test: 'Now train what the test found.',
  hall_session: 'Climb a rank in 4 weeks.',
  library_drill: 'Unlock every coaching deck.',
  retest: 'Prove you got better.',
};

const BENEFITS = [
  '5 four-week programs, Bronze all the way to Master',
  'All 36 drills, from Bronze to Master, incl. multi-ball run-outs',
  'Hall sessions built from your weakest skills',
  'Re-tests, skill trends, stars and XP for every drill',
];

const PLANS: { id: PlanId; title: string; period: string; trial: boolean }[] = [
  { id: 'annual', title: 'Annual', period: '/year', trial: true },
  { id: 'monthly', title: 'Monthly', period: '/month', trial: true },
  { id: 'lifetime', title: 'Lifetime', period: 'one time', trial: false },
];

export default function Paywall() {
  const { source = 'first_test' } = useLocalSearchParams<{ source?: Source }>();
  const ent = useEntitlement();
  const [plan, setPlan] = useState<PlanId>('annual');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const price = (id: PlanId) => ent.packages[id]?.product.priceString ?? FALLBACK_PRICES[id];
  const selected = PLANS.find((p) => p.id === plan)!;

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if ((await ent.purchase(plan)) === 'purchased') router.replace('/pro-welcome');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const s = await ent.restore();
      if (hasPro(s)) close();
      else setMessage('No active RackUp Pro purchase found for this account.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={close} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Not now</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Pill label="RackUp Pro" tone="light" />
        <Text style={[styles.title, condensed]}>{HEADLINES[source].toUpperCase()}</Text>
        <View style={styles.benefits}>
          {BENEFITS.map((b) => (
            <Text key={b} style={styles.benefit}>
              ✓ {b}
            </Text>
          ))}
          <Text style={styles.free}>Your rating, rating card and history stay free.</Text>
        </View>

        {PLANS.map((p) => {
          const active = p.id === plan;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPlan(p.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={[styles.plan, p.id === 'annual' && styles.planAnnual, active && styles.planActive]}
            >
              <View style={styles.planHead}>
                <Text style={[styles.planTitle, condensed]}>{p.title.toUpperCase()}</Text>
                {p.trial && <Pill label={`${TRIAL_DAYS}-day free trial`} tone={active ? 'light' : 'emerald'} />}
              </View>
              <Text style={[styles.price, tabular]}>
                {price(p.id)}
                <Text style={styles.period}> {p.period}</Text>
              </Text>
            </Pressable>
          );
        })}

        {message && <Text style={styles.error}>{message}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <BigButton
          label={busy ? 'Working…' : selected.trial ? `Start ${TRIAL_DAYS}-day free trial` : 'Buy lifetime'}
          onPress={buy}
          disabled={busy || ent.loading}
        />
        <Text style={[styles.terms, tabular]}>
          {selected.trial
            ? `Free for ${TRIAL_DAYS} days, then ${price(plan)}${selected.period}. Renews automatically until you cancel in your store account settings. Cancel at least 24 hours before the trial ends to avoid being charged.`
            : `One payment of ${price('lifetime')}. No subscription.`}
        </Text>
        <Pressable onPress={restore} disabled={busy} hitSlop={12} accessibilityRole="button" style={styles.restore}>
          <Text style={styles.link}>Restore purchases</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingVertical: space.md },
  link: { color: colors.muted, fontSize: type.body, fontWeight: '700' },
  body: { gap: space.md, paddingBottom: space.lg },
  title: { color: colors.text, fontSize: 34, lineHeight: 38, letterSpacing: 0.5 },
  benefits: {
    gap: space.sm,
    backgroundColor: lounge.emerald,
    borderColor: lounge.emeraldRaised,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
  },
  benefit: { color: colors.text, fontSize: type.body, lineHeight: 23 },
  free: { color: colors.text, opacity: 0.75, fontSize: type.body, marginTop: space.xs },
  plan: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 2,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.xs,
  },
  planAnnual: { paddingVertical: space.lg },
  planActive: { borderColor: colors.felt, backgroundColor: '#13261C' },
  planHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  planTitle: { color: colors.text, fontSize: 24, letterSpacing: 1 },
  price: { color: colors.text, fontSize: 30, fontWeight: '900' },
  period: { color: colors.muted, fontSize: type.body, fontWeight: '600' },
  footer: { gap: space.sm, paddingBottom: space.md },
  terms: { color: colors.muted, fontSize: type.body, lineHeight: 22, textAlign: 'center' },
  restore: { alignSelf: 'center', paddingVertical: space.xs },
  error: { color: colors.outText, fontSize: type.body, textAlign: 'center' },
});
