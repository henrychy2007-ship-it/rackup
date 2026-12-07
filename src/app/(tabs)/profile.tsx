import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasPro, type EntitlementState } from '@/core/entitlements';
import { tierLabel } from '@/core/tiers';
import { useHomeData } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { useLocker } from '@/features/rewards/Locker';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { Pill } from '@/ui/components/Pill';
import { TierMark } from '@/ui/components/TierMark';
import { Bar, Card, LevelBadge, SectionTitle, Stat } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

const PRO_COPY: Record<EntitlementState, string> = {
  free: 'Free plan: rating test, rating card, history and 3 drills.',
  'trial-active': 'Free trial active. Everything is unlocked.',
  'trial-expired': 'Your trial has ended. Your data and rating stay.',
  subscribed: 'RackUp Pro. Everything is unlocked.',
};

export default function Profile() {
  const home = useHomeData();
  const ent = useEntitlement();
  const locker = useLocker();
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const { level, totals, rating, bestTier } = home.data;
  const pro = hasPro(ent.state);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[styles.title, condensed]}>PROFILE</Text>

        <Felt style={styles.hero}>
          <View style={styles.heroRow}>
            <LevelBadge level={level.level} size={72} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.levelTitle, condensed]}>LEVEL {level.level}</Text>
              <Bar value={level.into / level.needed} color={lounge.zoneEdge} height={10} />
              <Text style={[styles.heroSub, tabular]}>
                {level.needed - level.into} XP to level {level.level + 1} · {totals.xp.toLocaleString()} XP total
              </Text>
            </View>
          </View>
          <View style={styles.stats}>
            <Stat value={totals.shots.toLocaleString()} label="Shots" />
            <Stat value={totals.sessions} label="Sessions" />
            <Stat value={totals.tableDays} label="Table days" />
            <Stat value={totals.tests} label="Tests" />
          </View>
        </Felt>

        {rating && (
          <Card style={styles.cardRow} onPress={() => router.push('/card')}>
            <TierMark tier={rating.tier} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Rating card</Text>
              <Text style={[styles.muted, tabular]}>
                {tierLabel(rating.tier)} · {rating.overall}
                {bestTier && bestTier !== rating.tier ? ` · best ${tierLabel(bestTier)}` : ''}
              </Text>
            </View>
            <Text style={styles.chev}>Share ›</Text>
          </Card>
        )}

        <Card style={styles.cardRow} onPress={() => router.push('/locker')}>
          <LevelBadge level={level.level} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Locker</Text>
            <Text style={styles.muted}>
              {locker.title.name} · {locker.cloth.name} cloth
            </Text>
          </View>
          <Text style={styles.chev}>Open ›</Text>
        </Card>

        <Card style={styles.cardRow} onPress={() => router.push('/friends')}>
          <View style={styles.friendIcon}>
            <Text style={styles.friendIconText}>VS</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Friends and challenges</Text>
            <Text style={styles.muted}>Send a score to beat. Keep a head-to-head record.</Text>
          </View>
          <Text style={styles.chev}>Open ›</Text>
        </Card>

        <SectionTitle title="RackUp Pro" />
        <Card style={{ gap: space.sm, borderColor: pro ? lounge.zoneEdge : colors.border }}>
          <Pill label={pro ? (ent.state === 'trial-active' ? 'Trial' : 'Pro') : ent.state === 'trial-expired' ? 'Trial ended' : 'Free'} tone={pro ? 'zone' : 'muted'} />
          <Text style={styles.rowTitle}>{PRO_COPY[ent.state]}</Text>
          {!pro && <BigButton label="See Pro plans" onPress={() => router.push({ pathname: '/paywall', params: { source: 'hall_session' } })} />}
          {ent.overridden && <Text style={styles.muted}>Dev override in effect.</Text>}
        </Card>

        <SectionTitle title="App" />
        <Card style={{ paddingVertical: space.xs }}>
          <Row label="Settings, backup and restore" onPress={() => router.push('/settings')} />
          <Row label="How the rating works" onPress={() => router.push('/onboarding')} />
          {__DEV__ && <Row label="Dev fast-forward" onPress={() => router.push('/dev')} />}
        </Card>
        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <Text style={styles.rowTitle}>{label}</Text>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { gap: space.md, padding: space.md, paddingBottom: space.xl },
  title: { color: colors.text, fontSize: 40, letterSpacing: 2 },
  hero: { borderRadius: radius.lg, padding: space.md, gap: space.lg, overflow: 'hidden' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  levelTitle: { color: colors.text, fontSize: 32, letterSpacing: 1 },
  heroSub: { color: colors.text, opacity: 0.85, fontSize: 13, fontWeight: '600' },
  stats: { flexDirection: 'row', backgroundColor: lounge.caption, borderRadius: radius.md, paddingVertical: space.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowTitle: { color: colors.text, fontSize: type.body, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14 },
  friendIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: lounge.accent, alignItems: 'center', justifyContent: 'center' },
  friendIconText: { color: colors.text, fontSize: 15, fontWeight: '900' },
  chev: { color: colors.felt, fontSize: type.body, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md },
});
