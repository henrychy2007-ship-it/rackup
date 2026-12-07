import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById, TAG_LABELS } from '@/content/drills';
import { tierLabel } from '@/core/tiers';
import { useDrillLock } from '@/features/drills/useDrillAccess';
import { useHomeData } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { StrikeBall } from '@/features/illustrations/StrikeBall';
import { ShotPlayer } from '@/features/table/ShotPlayer';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { TierMark } from '@/ui/components/TierMark';
import { Card } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

/** Free to watch for everyone: the shot animation plus what to look for. */
export default function Watch() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = drillById(id);
  const { width } = useWindowDimensions();
  const home = useHomeData();
  const lockFor = useDrillLock(home.status === 'ready' ? home.data.level.level : 1, home.status === 'ready' ? home.data.bestTier : null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/learn'));
  if (!drill) return <SafeAreaView style={styles.screen} />;
  const lock = lockFor(drill);
  const playerW = Math.min(width - space.md * 4, 320);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={back} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>‹ Back</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <TierMark tier={drill.tier} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>
              {tierLabel(drill.tier).toUpperCase()} · {TAG_LABELS[drill.tag].toUpperCase()}
              {drill.scoring === 'run' ? ' · RUN-OUT' : ''}
            </Text>
            <Text style={[styles.title, condensed]}>{drill.name.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.hook}>{drill.coach.hook}</Text>

        <Felt style={styles.player}>
          <ShotPlayer drill={drill} width={playerW} autoPlay />
        </Felt>

        <Card style={styles.row}>
          <StrikeBall x={drill.tip?.x ?? 0} y={drill.tip?.y ?? 0} size={92} />
          <View style={{ flex: 1, gap: 4 }}>
            <Pill label={drill.tip?.label ?? 'Center'} tone="zone" />
            <Text style={styles.line}>{drill.coach.strikeCaption}</Text>
          </View>
        </Card>
        <Card style={{ gap: space.sm }}>
          <Text style={[styles.cardTitle, condensed]}>{drill.coach.mechanicsTitle}</Text>
          <Text style={styles.line}>{drill.coach.mechanicsCaption}</Text>
          <Text style={styles.line}>{drill.coach.throughCaption}</Text>
        </Card>
      </ScrollView>
      <View style={styles.footer}>
        {lock.kind === 'pack' ? (
          <Text style={styles.lockText}>Practice unlocks at {lock.label}. Watching is always free.</Text>
        ) : (
          <BigButton
            label={lock.kind === 'pro' ? 'Practice it · start free trial' : 'Practice this drill'}
            onPress={() =>
              lock.kind === 'pro'
                ? router.push({ pathname: '/paywall', params: { source: 'library_drill' } })
                : router.push({ pathname: '/drill/[id]', params: { id: drill.id } })
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.sm },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { gap: space.md, paddingBottom: space.xl },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  kicker: { color: lounge.zoneEdge, fontSize: 12, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 30, lineHeight: 32, letterSpacing: 1 },
  hook: { color: colors.muted, fontSize: type.body, fontStyle: 'italic' },
  player: { borderRadius: radius.lg, padding: space.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  line: { color: colors.text, fontSize: type.body, lineHeight: 23 },
  footer: { paddingVertical: space.sm },
  lockText: { color: colors.muted, fontSize: type.body, textAlign: 'center', paddingVertical: space.md },
});
