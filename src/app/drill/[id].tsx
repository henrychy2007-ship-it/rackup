import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { canOpenDrill, canUse } from '@/core/entitlements';
import { CoachDeck } from '@/features/coach/CoachDeck';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { BigButton } from '@/ui/components/BigButton';
import { colors, condensed, radius, space, type } from '@/ui/theme';

export default function DrillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = drillById(id);
  const { state, loading } = useEntitlement();
  const locked = !loading && drill !== undefined && !canOpenDrill(drill, state);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/train'));
  const practice = () =>
    canUse('hall_session', state)
      ? router.push({ pathname: '/session', params: { drill: drill!.id } })
      : router.push({ pathname: '/paywall', params: { source: 'library_drill' } });

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={back} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>‹ Train</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {!drill ? (
          <Text style={styles.muted}>Drill not found.</Text>
        ) : locked ? (
          <View style={styles.locked}>
            <Text style={styles.muted}>{drill.name} is part of RackUp Pro. The 3 test-layout drills stay free.</Text>
            <BigButton label="See RackUp Pro" onPress={() => router.push({ pathname: '/paywall', params: { source: 'library_drill' } })} />
          </View>
        ) : (
          <>
            <CoachDeck drill={drill} />
            <View style={styles.card}>
              <Text style={[styles.cardTitle, condensed]}>SET IT UP</Text>
              {drill.setup.map((l, i) => (
                <View key={l} style={styles.setupRow}>
                  <Text style={styles.setupNum}>{i + 1}</Text>
                  <Text style={styles.line}>{l}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
      {drill && !locked && (
        <View style={styles.footer}>
          <BigButton label={`Practice it · ${drill.shots} shots`} onPress={practice} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.sm },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { gap: space.lg, paddingBottom: space.xl },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 24 },
  locked: { gap: space.lg, paddingTop: space.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, gap: space.sm },
  cardTitle: { color: colors.text, fontSize: 22, letterSpacing: 1 },
  setupRow: { flexDirection: 'row', gap: space.sm },
  setupNum: { color: colors.felt, fontSize: type.body, fontWeight: '900', width: 16 },
  line: { flex: 1, color: colors.text, fontSize: type.body, lineHeight: 23 },
  footer: { paddingVertical: space.sm },
});
