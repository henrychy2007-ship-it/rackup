import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { TEST_TIME_COPY } from '@/content/ratingTest';
import { canUse } from '@/core/entitlements';
import type { RetestStatus } from '@/core/retest';
import type { PlanSlot } from '@/core/sessionPlan';
import { FLAME_DAYS, type WeekStatus } from '@/core/weekly';
import { tierLabel } from '@/core/tiers';
import type { StoredRating } from '@/db/ratingTests';
import { useFlameIgnite } from '@/features/home/useFlameIgnite';
import { useHomeData, type HomeData } from '@/features/home/useHomeData';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { useTierReveal } from '@/features/rating/useTierReveal';
import { reasonLabel } from '@/features/session/reasons';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { SkillBars } from '@/ui/components/SkillBars';
import { Flame } from '@/ui/components/Flame';
import { TierMark } from '@/ui/components/TierMark';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

const startTest = () => router.push('/test');
const openPaywall = (source: 'hall_session' | 'retest') => router.push({ pathname: '/paywall', params: { source } });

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
  const home = useHomeData();
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const { rating } = home.data;
  return rating ? <Tested rating={rating} data={home.data} /> : <Untested />;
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

function Tested({ rating, data }: { rating: StoredRating; data: HomeData }) {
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

        {data.plan && <SessionHub plan={data.plan} inProgress={data.hallInProgress} />}

        <WeekCard week={data.week} weeksInARow={data.weeksInARow} />

        <BigButton label="Share rating card" variant="neutral" onPress={() => router.push('/card')} />

        <Pressable onPress={() => router.push('/drills')} hitSlop={12} accessibilityRole="button" style={styles.retake}>
          <Text style={styles.retakeText}>Drill library</Text>
        </Pressable>

        <RetestLine status={data.retest} />

        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}

function SessionHub({ plan, inProgress }: { plan: PlanSlot[]; inProgress: boolean }) {
  const { state } = useEntitlement();
  const start = () => (canUse('hall_session', state) ? router.push('/session') : openPaywall('hall_session'));
  return (
    <View style={styles.hub}>
      <Text style={[styles.hubTitle, condensed]}>HALL SESSION</Text>
      <Text style={styles.hubSub}>3 drills, about 30 shots. Updates after each session you finish.</Text>
      {plan.map((s, i) => {
        const d = drillById(s.drillId);
        return (
          <View key={s.drillId} style={styles.planRow}>
            <Text style={[styles.planNum, tabular]}>{i + 1}</Text>
            <View style={styles.planText}>
              <Text style={styles.planName}>{d?.name ?? s.drillId}</Text>
              <Text style={styles.planReason}>{reasonLabel(s)}</Text>
            </View>
          </View>
        );
      })}
      <BigButton label={inProgress ? 'Resume this session' : 'Start this session'} onPress={start} />
    </View>
  );
}

function WeekCard({ week, weeksInARow }: { week: WeekStatus; weeksInARow: number }) {
  const ignite = useFlameIgnite(week);
  return (
    <View style={[styles.card, styles.weekCard]}>
      <Flame lit={week.lit} ignite={ignite} size={44} />
      <View style={styles.weekText}>
        <Text style={[styles.cardTitle, tabular]}>
          {Math.min(week.tableDays, FLAME_DAYS)}/{FLAME_DAYS} table days this week
        </Text>
        <Text style={[styles.muted, tabular]}>
          {weeksInARow > 0 ? `${weeksInARow} ${weeksInARow === 1 ? 'week' : 'weeks'} in a row with a table day` : 'Any finished session counts as a table day.'}
        </Text>
      </View>
    </View>
  );
}

function RetestLine({ status }: { status: RetestStatus }) {
  const { state } = useEntitlement();
  // Free / expired: a re-test opens the paywall instead of showing session progress they can't make.
  if ((status.state === 'locked' || status.state === 'unlocked') && !canUse('retest', state)) {
    return (
      <Pressable onPress={() => openPaywall('retest')} hitSlop={12} accessibilityRole="button" style={styles.retake}>
        <Text style={styles.retakeText}>Retake rating test · Pro</Text>
      </Pressable>
    );
  }
  if (status.state === 'locked') {
    return (
      <Text style={[styles.locked, tabular]}>
        {status.completed}/{status.required} sessions completed to unlock re-test
      </Text>
    );
  }
  return (
    <Pressable onPress={startTest} hitSlop={12} accessibilityRole="button" style={styles.retake}>
      <Text style={styles.retakeText}>{status.state === 'resume' ? 'Resume rating test' : 'Retake rating test'}</Text>
    </Pressable>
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
  hub: {
    backgroundColor: lounge.emerald,
    borderColor: lounge.emeraldRaised,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.md,
  },
  hubTitle: { color: colors.text, fontSize: 26, letterSpacing: 1 },
  hubSub: { color: colors.text, fontSize: type.body, opacity: 0.85 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  planNum: { color: lounge.zoneEdge, fontSize: 22, fontWeight: '900', width: 20 },
  planText: { flex: 1 },
  planName: { color: colors.text, fontSize: type.label, fontWeight: '700' },
  planReason: { color: colors.text, fontSize: type.body, opacity: 0.75 },
  weekCard: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  weekText: { flex: 1, gap: space.xs },
  locked: { color: colors.muted, fontSize: type.body, textAlign: 'center' },
  cardTitle: { color: colors.text, fontSize: type.label, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 22 },
  retake: { alignSelf: 'center', paddingVertical: space.sm },
  retakeText: { color: colors.felt, fontSize: type.body, fontWeight: '700' },
});
