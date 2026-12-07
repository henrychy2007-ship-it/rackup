import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { canOpenDrill } from '@/core/entitlements';
import { DrillSheet } from '@/features/drills/DrillSheet';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { BigButton } from '@/ui/components/BigButton';
import { colors, space, type } from '@/ui/theme';

export default function DrillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = drillById(id);
  const { state, loading } = useEntitlement();
  const locked = !loading && drill !== undefined && !canOpenDrill(drill, state);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/drills'));

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={back} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Library</Text>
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
          <DrillSheet drill={drill} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.md },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { paddingBottom: space.xl },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 24 },
  locked: { gap: space.lg, paddingTop: space.lg },
});
