import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { drillById } from '@/content/drills';
import { recommendedProgram } from '@/core/programs';
import { tierLabel } from '@/core/tiers';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { useHomeData } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { useProgramActions } from '@/features/programs/useProgramActions';
import { TRIAL_DAYS } from '@/features/purchases/config';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { TierMark } from '@/ui/components/TierMark';
import { Card } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

const UNLOCKED = [
  ['5 four-week programs', 'Bronze to Master, one rank at a time. 8 sessions each.'],
  ['All 36 drills', 'Coaching decks, shot-by-shot videos and run-outs up to a ten-ball rack.'],
  ['Hall sessions', '3 drills built from your weakest skills, every time you play.'],
  ['Re-tests and trends', 'Move your rank after 2 sessions. See your form per skill.'],
] as const;

function Check() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M4 12.5l5 5L20 6.5" stroke={lounge.zoneEdge} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export default function ProWelcome() {
  const [trialEnds] = useState(() =>
    new Date(Date.now() + TRIAL_DAYS * 86_400_000).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }),
  );
  const home = useHomeData();
  const ent = useEntitlement();
  const { play } = useProgramActions();
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const tier = home.data.rating?.tier ?? null;
  const program = recommendedProgram(tier);
  const first = program.sessions[0]!.map((id) => drillById(id)).filter((d) => d !== undefined);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Felt style={styles.hero}>
          <Pill label={ent.state === 'trial-active' ? `${TRIAL_DAYS}-day trial started` : 'RackUp Pro'} tone="light" />
          <Text style={[styles.title, condensed]}>YOU&apos;RE IN.</Text>
          <Text style={styles.sub}>
            {ent.state === 'trial-active' ? `Everything is unlocked until ${trialEnds}. ` : 'Everything is unlocked. '}
            Here is where to start.
          </Text>
          {UNLOCKED.map(([t, d]) => (
            <View key={t} style={styles.item}>
              <Check />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{t}</Text>
                <Text style={styles.itemBody}>{d}</Text>
              </View>
            </View>
          ))}
        </Felt>

        <Card style={{ gap: space.md }}>
          <Text style={styles.kicker}>{tier ? `RECOMMENDED FOR ${tierLabel(tier).toUpperCase()}` : 'START HERE'}</Text>
          <View style={styles.progHead}>
            <TierMark tier={program.from} size={36} />
            <Text style={styles.arrow}>→</Text>
            <TierMark tier={program.to} size={36} />
            <Text style={[styles.progTitle, condensed]}>{program.title.toUpperCase()}</Text>
          </View>
          <Text style={styles.itemBody}>{program.pitch}</Text>
          <View style={styles.thumbs}>
            {first.map((d) => (
              <View key={d.id} style={styles.thumb}>
                <View style={styles.thumbArt}>
                  <TableDiagram diagram={d.diagram} width={60} animate={false} />
                </View>
                <Text style={styles.thumbName} numberOfLines={2}>
                  {d.name}
                </Text>
              </View>
            ))}
          </View>
          <BigButton label="Start session 1 now" onPress={() => play(program.id)} />
        </Card>

        {!tier && <BigButton label="Take the rating test first" variant="neutral" onPress={() => router.replace('/test')} />}
        <BigButton label="Browse every drill" variant="neutral" onPress={() => router.replace('/train')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { gap: space.md, padding: space.md, paddingBottom: space.xl },
  hero: { borderRadius: radius.lg, padding: space.md, gap: space.md, overflow: 'hidden' },
  title: { color: colors.text, fontSize: 56, lineHeight: 58, letterSpacing: 1 },
  sub: { color: colors.text, fontSize: type.label, lineHeight: 25 },
  item: { flexDirection: 'row', gap: space.sm, backgroundColor: lounge.caption, borderRadius: radius.md, padding: space.sm + 4 },
  itemTitle: { color: colors.text, fontSize: type.body, fontWeight: '800' },
  itemBody: { color: colors.text, opacity: 0.85, fontSize: 14, lineHeight: 20 },
  kicker: { color: lounge.zoneEdge, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  progHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  arrow: { color: colors.text, fontSize: 18, fontWeight: '900' },
  progTitle: { color: colors.text, fontSize: 24, letterSpacing: 1, marginLeft: space.xs },
  thumbs: { flexDirection: 'row', gap: space.sm },
  thumb: { flex: 1, alignItems: 'center', gap: 4 },
  thumbArt: { borderRadius: 6, overflow: 'hidden' },
  thumbName: { color: colors.text, fontSize: 12, fontWeight: '800', textAlign: 'center' },
});
