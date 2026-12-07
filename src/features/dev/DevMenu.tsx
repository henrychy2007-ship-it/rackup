import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { EntitlementState } from '@/core/entitlements';
import { TIERS } from '@/core/tiers';
import { localDay } from '@/core/time';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { colors, radius, space, type } from '@/ui/theme';

import { addHallSession, fillRatingTest, resetAllData, setDevEntitlement, setWeekTableDays } from './devActions';

const today = () => localDay(Date.now(), -new Date().getTimezoneOffset());
const shiftDay = (day: string, by: number) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const t = new Date(y, m - 1, d + by, 12).getTime();
  return localDay(t, -new Date(t).getTimezoneOffset());
};

export function DevMenu() {
  const db = useSQLiteContext();
  const ent = useEntitlement();
  const [day, setDay] = useState(today());
  const [log, setLog] = useState('Ready.');

  const run = async (label: string, fn: () => Promise<string | void>, goHome = false) => {
    try {
      const msg = await fn();
      setLog(`${label}: ${msg || 'done'}`);
      if (goHome) router.dismissTo('/');
    } catch (e) {
      setLog(`${label} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Dev fast-forward</Text>
        <Pressable onPress={() => router.back()} hitSlop={16}>
          <Text style={styles.link}>Close</Text>
        </Pressable>
      </View>
      <Text style={styles.log}>{log}</Text>
      <ScrollView contentContainerStyle={styles.body}>
        <Section title="1. Fill a rating test at tier (goes Home to show the reveal)">
          <Row>
            {TIERS.map((t) => (
              <Chip key={t.id} label={t.label} onPress={() => run(`Test ${t.label}`, () => fillRatingTest(db, t.id), true)} />
            ))}
          </Row>
        </Section>

        <Section title="2. Add a finished hall session on a local date">
          <Row>
            <Chip label="−7d" onPress={() => setDay(shiftDay(day, -7))} />
            <Chip label="−1d" onPress={() => setDay(shiftDay(day, -1))} />
            <TextInput value={day} onChangeText={setDay} style={styles.input} autoCapitalize="none" autoCorrect={false} />
            <Chip label="+1d" onPress={() => setDay(shiftDay(day, 1))} />
            <Chip label="Today" onPress={() => setDay(today())} />
          </Row>
          <Chip label={`Add session on ${day}`} onPress={() => run('Hall session', () => addHallSession(db, day))} />
        </Section>

        <Section title="3. Set this week's table days (flame lights at 2)">
          <Row>
            {[0, 1, 2, 3, 5, 7].map((n) => (
              <Chip key={n} label={String(n)} onPress={() => run(`Week days ${n}`, () => setWeekTableDays(db, n))} />
            ))}
          </Row>
        </Section>

        <Section title={`4. Entitlement (now: ${ent.state}${ent.overridden ? ', forced' : ''})`}>
          <Row>
            {(['trial-active', 'trial-expired', 'subscribed', 'free'] as EntitlementState[]).map((s) => (
              <Chip
                key={s}
                label={s}
                onPress={() =>
                  run(`Entitlement ${s}`, async () => {
                    await setDevEntitlement(db, s);
                    await ent.refresh();
                  })
                }
              />
            ))}
            <Chip
              label="Use store"
              onPress={() =>
                run('Entitlement store', async () => {
                  await setDevEntitlement(db, null);
                  await ent.refresh();
                })
              }
            />
          </Row>
        </Section>

        <Section title="Danger">
          <Chip label="Reset all local data" onPress={() => run('Reset', () => resetAllData(db), true)} />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const Row = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]} accessibilityRole="button">
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1A1306', paddingHorizontal: space.md },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md },
  title: { color: colors.warn, fontSize: type.title, fontWeight: '900' },
  link: { color: colors.text, fontSize: type.body, fontWeight: '700' },
  log: { color: colors.text, fontSize: type.body, backgroundColor: '#00000055', padding: space.sm, borderRadius: radius.md },
  body: { gap: space.lg, paddingVertical: space.lg },
  section: { gap: space.sm },
  sectionTitle: { color: colors.muted, fontSize: type.body, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  chip: { borderWidth: 1, borderColor: colors.warn, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  chipPressed: { backgroundColor: '#3A2A0A' },
  chipText: { color: colors.text, fontSize: type.body, fontWeight: '700' },
  input: {
    color: colors.text,
    fontSize: type.body,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 120,
  },
});
