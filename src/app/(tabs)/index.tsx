import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById, DRILLS } from '@/content/drills';
import { SKILL_BRIEFS, TEST_TIME_COPY } from '@/content/ratingTest';
import { canUse } from '@/core/entitlements';
import type { RetestStatus } from '@/core/retest';
import { nextReward, rewardLabel } from '@/core/rewards';
import { TIERS, tierLabel } from '@/core/tiers';
import { SKILLS, type SkillScores } from '@/core/types';
import { FLAME_DAYS } from '@/core/weekly';
import type { StoredRating } from '@/db/ratingTests';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { useFlameIgnite } from '@/features/home/useFlameIgnite';
import { useHomeData, type HomeData } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { challengeKey } from '@/features/friends/store';
import { useProgramActions } from '@/features/programs/useProgramActions';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { useTierReveal } from '@/features/rating/useTierReveal';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { Flame } from '@/ui/components/Flame';
import { Pill } from '@/ui/components/Pill';
import { TierMark } from '@/ui/components/TierMark';
import { Bar, Card, LevelBadge, Lock, SectionTitle } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

const startTest = () => router.push('/test');
const openPaywall = (source: 'hall_session' | 'retest') => router.push({ pathname: '/paywall', params: { source } });

/** Points to the next tier and how far through the current band the player is. */
function nextTier(overall: number) {
  const i = TIERS.findIndex((t) => t.min > overall);
  if (i < 0) return null;
  const next = TIERS[i]!;
  const cur = TIERS[i - 1]!;
  return { label: next.label, need: next.min - overall, progress: (overall - cur.min) / (next.min - cur.min) };
}

export default function Home() {
  const home = useHomeData();
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  if (!home.data.onboarded) return <Redirect href="/onboarding" />;
  const { rating } = home.data;
  return rating ? <Tested rating={rating} data={home.data} /> : <Untested />;
}

// ---------------- first run ----------------

function Untested() {
  const { width } = useWindowDimensions();
  const testLayout = DRILLS.find((d) => d.testLayout) ?? DRILLS[0]!;
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[styles.brand, condensed]}>RACKUP</Text>
        <Felt style={styles.heroFelt}>
          <Pill label="Step 01 · Rating test" tone="light" />
          <Text style={[styles.heroTitle, condensed]}>FIND YOUR RANK</Text>
          <Text style={styles.heroSub}>30 shots across 3 skills. You get a rank for each one, then a plan for your weakest.</Text>
          <View style={styles.heroArt}>
            <TableDiagram diagram={testLayout.diagram} width={width - space.md * 4} landscape />
          </View>
          <View style={styles.ladder}>
            {TIERS.map((t) => (
              <View key={t.id} style={styles.ladderItem}>
                <TierMark tier={t.id} size={34} />
              </View>
            ))}
          </View>
          <Text style={styles.ladderCaption}>Bronze → Silver → Gold → Platinum → Diamond → Master</Text>
        </Felt>

        <SectionTitle title="What you'll shoot" />
        {SKILLS.map((s, i) => (
          <Card key={s} style={styles.stepCard}>
            <Text style={[styles.stepNum, condensed]}>{String(i + 1).padStart(2, '0')}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.stepTitle, condensed]}>{SKILL_BRIEFS[s].name.toUpperCase()} · 10 SHOTS</Text>
              <Text style={styles.muted}>{SKILL_BRIEFS[s].short}</Text>
            </View>
          </Card>
        ))}
        <Text style={styles.muted}>{TEST_TIME_COPY}</Text>

        <BigButton label="Start rating test" onPress={startTest} />
        <Pressable onPress={() => router.push('/train')} hitSlop={12} accessibilityRole="button" style={styles.link}>
          <Text style={styles.linkText}>Warm up with a free drill first</Text>
        </Pressable>
        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------- rated ----------------

function Tested({ rating, data }: { rating: StoredRating; data: HomeData }) {
  const shimmerKey = useTierReveal(rating.tier);
  const next = nextTier(rating.overall);
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <LevelHeader data={data} />

        <Felt style={styles.rankFelt}>
          <View style={styles.rankRow}>
            <TierMark tier={rating.tier} shimmerKey={shimmerKey} size={104} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.kicker}>YOUR RANK</Text>
              <Text style={[styles.tierName, condensed, tierLabel(rating.tier).length >= 7 && styles.tierNameLong]}>{tierLabel(rating.tier).toUpperCase()}</Text>
              <Text style={[styles.overall, tabular]} accessibilityLabel={`Overall ${rating.overall} out of 100`}>
                {rating.overall}
                <Text style={styles.overallOf}> / 100</Text>
              </Text>
            </View>
          </View>
          {next && (
            <View style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.nextText}>{next.need} points to {next.label}</Text>
                <Text style={[styles.nextText, tabular]}>{Math.round(next.progress * 100)}%</Text>
              </View>
              <Bar value={next.progress} color={lounge.zoneEdge} height={10} />
            </View>
          )}
        </Felt>

        {data.challenges.slice(0, 2).map((c) => {
          const d = drillById(c.drillId);
          if (!d) return null;
          return (
            <Card key={challengeKey(c)} style={styles.challenge} onPress={() => router.push({ pathname: '/session', params: { drill: d.id, challenge: challengeKey(c) } })}>
              <View style={styles.vsBadge}>
                <Text style={styles.vsText}>VS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.questTitle}>{c.from} challenged you</Text>
                <Text style={[styles.mutedSmall, tabular]}>
                  Beat {c.score} on {d.name}
                </Text>
              </View>
              <Text style={styles.linkText}>Play ›</Text>
            </Card>
          );
        })}

        <SkillCrests skills={rating.skills} data={data} />
        <NextUp data={data} />
        <Quests data={data} />
        <RetestLine status={data.retest} />
        <BigButton label="Share rating card" variant="neutral" onPress={() => router.push('/card')} />
        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}

function LevelHeader({ data }: { data: HomeData }) {
  const ignite = useFlameIgnite(data.week);
  const next = nextReward(data.level.level, data.bestTier);
  return (
    <View style={{ gap: 6 }}>
    <View style={styles.levelRow}>
      <LevelBadge level={data.level.level} size={44} />
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.rowBetween}>
          <Text style={[styles.levelText, condensed]}>LEVEL {data.level.level}</Text>
          <Text style={[styles.xpText, tabular]}>
            {data.level.into}/{data.level.needed} XP
          </Text>
        </View>
        <Bar value={data.level.into / data.level.needed} />
      </View>
      <View style={styles.flame} accessibilityLabel={`${data.weeksInARow} weeks in a row`}>
        <Flame lit={data.week.lit} ignite={ignite} size={30} />
        <Text style={[styles.flameText, tabular]}>{data.weeksInARow}</Text>
      </View>
    </View>
      {next && (
        <Pressable onPress={() => router.push('/locker')} accessibilityRole="button" style={styles.nextReward}>
          <Text style={styles.nextRewardText} numberOfLines={1}>
            🎁 Level {next.level} unlocks the {rewardLabel(next, tierLabel)}
          </Text>
          <Text style={styles.linkText}>Locker ›</Text>
        </Pressable>
      )}
    </View>
  );
}

function SkillCrests({ skills, data }: { skills: SkillScores; data: HomeData }) {
  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title="Your skills" action="Trends" onAction={() => router.push('/progress')} />
      <View style={styles.crests}>
        {SKILLS.map((s) => {
          const form = data.form[s];
          const weakest = data.weakest === s;
          const delta = form ? form.score - skills[s] : null;
          return (
            <View key={s} style={[styles.crest, weakest && styles.crestWeak]}>
              <Text style={styles.crestName}>{SKILL_BRIEFS[s].name.toUpperCase()}</Text>
              <Text style={[styles.crestScore, tabular]}>{skills[s]}</Text>
              <Bar value={skills[s] / 100} color={weakest ? colors.warn : colors.felt} height={6} />
              <Text style={[styles.crestForm, tabular]} numberOfLines={1}>
                {delta === null ? 'No practice yet' : `Practice ${form!.score} ${delta >= 0 ? '▲' : '▼'}`}
              </Text>
              {weakest && <Text style={styles.crestTag}>FOCUS</Text>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Program session if one is running, otherwise tonight's adaptive hall session. */
function NextUp({ data }: { data: HomeData }) {
  const { state } = useEntitlement();
  const { play } = useProgramActions();
  const pro = canUse('hall_session', state);
  const prog = data.program && !data.program.status.complete ? data.program : null;
  const drills = prog ? prog.status.next! : (data.plan ?? []).map((p) => p.drillId);
  const title = prog ? prog.program.title.toUpperCase() : "TONIGHT'S SESSION";
  const kicker = prog
    ? `WEEK ${prog.status.week} · SESSION ${prog.status.done + 1} OF ${prog.status.total}`
    : data.hallInProgress
      ? 'IN PROGRESS'
      : 'BUILT FROM YOUR WEAKEST SKILLS';
  const start = () => {
    if (!pro) return openPaywall('hall_session');
    if (prog) return play(prog.program.id);
    router.push('/session');
  };

  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title="Next up" action="All programs" onAction={() => router.push('/train')} />
      <Felt dark style={styles.nextFelt}>
        <Text style={styles.kicker}>{kicker}</Text>
        <Text style={[styles.nextTitle, condensed]}>{title}</Text>
        {prog && <Bar value={prog.status.done / prog.status.total} color={lounge.zoneEdge} />}
        <View style={styles.thumbs}>
          {drills.map((id, i) => {
            const d = drillById(id);
            if (!d) return null;
            const slot = !prog ? data.plan?.[i] : undefined;
            return (
              <Pressable key={id + i} style={styles.thumb} onPress={() => router.push({ pathname: '/drill/[id]', params: { id } })} accessibilityRole="button">
                <View style={styles.thumbArt}>
                  <TableDiagram diagram={d.diagram} width={64} animate={false} />
                </View>
                <Text style={styles.thumbName} numberOfLines={2}>
                  {d.name}
                </Text>
                {slot?.skill && <Text style={styles.thumbReason} numberOfLines={1}>{slot.reason === 'weakest' ? 'Weakest skill' : 'Next weakest'}</Text>}
              </Pressable>
            );
          })}
        </View>
        <BigButton
          label={!pro ? 'Unlock with free trial' : data.hallInProgress && (!prog || data.inProgressIsProgram) ? 'Resume session' : 'Start session'}
          onPress={start}
        />
        {!pro && (
          <View style={styles.lockRow}>
            <Lock size={14} color={colors.muted} />
            <Text style={styles.mutedSmall}>Sessions and programs are part of RackUp Pro.</Text>
          </View>
        )}
      </Felt>
    </View>
  );
}

function Quests({ data }: { data: HomeData }) {
  const done = data.quests.filter((q) => q.done).length;
  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title={`Weekly quests · ${done}/${data.quests.length}`} />
      <Card style={{ gap: space.md }}>
        {data.quests.map((q) => (
          <View key={q.id} style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.questTitle, q.done && styles.questDone]}>
                {q.done ? '✓ ' : ''}
                {q.title}
              </Text>
              <Text style={[styles.mutedSmall, tabular]}>
                {q.progress}/{q.target}
              </Text>
            </View>
            <Bar value={q.progress / q.target} color={q.done ? lounge.zoneEdge : colors.felt} height={6} />
          </View>
        ))}
        <Text style={styles.mutedSmall}>
          {Math.min(data.week.tableDays, FLAME_DAYS)}/{FLAME_DAYS} table days keeps your flame lit. Quests reset on Monday.
        </Text>
      </Card>
    </View>
  );
}

function RetestLine({ status }: { status: RetestStatus }) {
  const { state } = useEntitlement();
  if ((status.state === 'locked' || status.state === 'unlocked') && !canUse('retest', state)) {
    return (
      <Pressable onPress={() => openPaywall('retest')} hitSlop={12} accessibilityRole="button" style={styles.link}>
        <Text style={styles.linkText}>Retake rating test · Pro</Text>
      </Pressable>
    );
  }
  if (status.state === 'locked') {
    return (
      <Card style={{ gap: 6 }}>
        <View style={styles.rowBetween}>
          <Text style={styles.questTitle}>Re-test unlocks</Text>
          <Text style={[styles.mutedSmall, tabular]}>
            {status.completed}/{status.required} sessions
          </Text>
        </View>
        <Bar value={status.completed / status.required} color={colors.warn} height={6} />
      </Card>
    );
  }
  return <BigButton label={status.state === 'resume' ? 'Resume rating test' : 'Re-test now: move your rank'} onPress={startTest} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { gap: space.md, padding: space.md, paddingBottom: space.xl },
  brand: { color: colors.text, fontSize: 28, letterSpacing: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 22 },
  mutedSmall: { color: colors.muted, fontSize: 14 },
  link: { alignSelf: 'center', paddingVertical: space.sm },
  linkText: { color: colors.felt, fontSize: type.body, fontWeight: '700' },
  kicker: { color: lounge.zoneEdge, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },

  heroFelt: { borderRadius: radius.lg, padding: space.md, gap: space.sm, overflow: 'hidden' },
  heroTitle: { color: colors.text, fontSize: 44, lineHeight: 46, letterSpacing: 1 },
  heroSub: { color: colors.text, fontSize: type.body, lineHeight: 22, opacity: 0.9 },
  heroArt: { alignItems: 'center', marginVertical: space.sm },
  ladder: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs },
  ladderItem: { alignItems: 'center' },
  ladderCaption: { color: colors.text, opacity: 0.75, fontSize: 13, textAlign: 'center' },
  stepCard: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  stepNum: { color: lounge.zoneEdge, fontSize: 32 },
  stepTitle: { color: colors.text, fontSize: 20, letterSpacing: 0.5 },

  nextReward: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.sm + 4, paddingVertical: space.sm },
  nextRewardText: { color: colors.text, fontSize: 14, fontWeight: '700', flex: 1 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  levelText: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  xpText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  flame: { alignItems: 'center' },
  flameText: { color: lounge.flame, fontSize: 14, fontWeight: '900', marginTop: -4 },

  rankFelt: { borderRadius: radius.lg, padding: space.md, gap: space.md, overflow: 'hidden' },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingLeft: space.md, paddingTop: space.sm },
  tierName: { color: colors.text, fontSize: 38, lineHeight: 40, letterSpacing: 1 },
  tierNameLong: { fontSize: 30, lineHeight: 34 },
  overall: { color: colors.text, fontSize: 30, fontWeight: '900' },
  overallOf: { color: colors.text, opacity: 0.6, fontSize: type.body, fontWeight: '700' },
  nextText: { color: colors.text, fontSize: 14, fontWeight: '700' },

  crests: { flexDirection: 'row', gap: space.sm, paddingTop: 9 },
  crest: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.sm + 2, gap: 6 },
  crestWeak: { borderColor: colors.warn },
  crestName: { color: colors.muted, fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  crestScore: { color: colors.text, fontSize: 30, fontWeight: '900' },
  crestForm: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  crestTag: { position: 'absolute', top: -9, alignSelf: 'center', backgroundColor: colors.warn, color: '#0E1013', fontSize: 10, fontWeight: '900', letterSpacing: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },

  nextFelt: { borderRadius: radius.lg, padding: space.md, gap: space.md, overflow: 'hidden' },
  nextTitle: { color: colors.text, fontSize: 30, lineHeight: 32, letterSpacing: 1, marginTop: -6 },
  thumbs: { flexDirection: 'row', gap: space.sm },
  thumb: { flex: 1, gap: 4, alignItems: 'center' },
  thumbArt: { borderRadius: 8, overflow: 'hidden' },
  thumbName: { color: colors.text, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  thumbReason: { color: colors.text, opacity: 0.65, fontSize: 11, textAlign: 'center' },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' },

  challenge: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderColor: lounge.accent },
  vsBadge: { width: 40, height: 40, borderRadius: 20, backgroundColor: lounge.accent, alignItems: 'center', justifyContent: 'center' },
  vsText: { color: colors.text, fontSize: 14, fontWeight: '900' },
  questTitle: { color: colors.text, fontSize: type.body, fontWeight: '700' },
  questDone: { color: lounge.zoneEdge },
});
