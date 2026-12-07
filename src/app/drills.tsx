import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DRILLS, drillBadge, NOT_RATED_COPY, TAG_LABELS, TAG_ORDER } from '@/content/drills';
import { canOpenDrill } from '@/core/entitlements';
import type { DrillTag } from '@/core/sessionPlan';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

export default function DrillLibrary() {
  const [tag, setTag] = useState<DrillTag | null>(null);
  const { state } = useEntitlement();
  const shown = tag ? DRILLS.filter((d) => d.tag === tag) : DRILLS;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Back</Text>
        </Pressable>
      </View>
      <Text style={[styles.title, condensed]}>DRILL LIBRARY</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={styles.filterRow}>
        <Filter label="All" active={tag === null} onPress={() => setTag(null)} />
        {TAG_ORDER.map((t) => (
          <Filter key={t} label={TAG_LABELS[t]} active={tag === t} onPress={() => setTag(t)} />
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        {shown.map((d) => (
          <Pressable
            key={d.id}
            onPress={() =>
              canOpenDrill(d, state)
                ? router.push({ pathname: '/drill/[id]', params: { id: d.id } })
                : router.push({ pathname: '/paywall', params: { source: 'library_drill' } })
            }
            accessibilityRole="button"
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.badges}>
              <Pill label={drillBadge(d)} />
              {d.testLayout && <Pill label="Test layout" tone="muted" />}
              {!d.rated && <Pill label={NOT_RATED_COPY} tone="muted" />}
              {!canOpenDrill(d, state) && <Pill label="Pro" tone="light" />}
            </View>
            <Text style={[styles.name, condensed]}>{d.name.toUpperCase()}</Text>
            <Text style={styles.goal}>{d.goal}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Filter({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.filter, active && styles.filterActive]}
    >
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.md },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  title: { color: colors.text, fontSize: 36, letterSpacing: 0.5 },
  filterRow: { flexGrow: 0, marginVertical: space.md },
  filters: { gap: space.sm },
  filter: { borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 10 },
  filterActive: { backgroundColor: colors.felt, borderColor: colors.felt },
  filterText: { color: colors.text, fontSize: type.body, fontWeight: '700' },
  filterTextActive: { color: colors.onFelt },
  list: { gap: space.md, paddingBottom: space.xl },
  card: {
    backgroundColor: lounge.emerald,
    borderColor: lounge.emeraldRaised,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
  },
  pressed: { backgroundColor: lounge.emeraldRaised },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  name: { color: colors.text, fontSize: 26, letterSpacing: 0.5 },
  goal: { color: colors.text, fontSize: type.body, lineHeight: 22 },
});
