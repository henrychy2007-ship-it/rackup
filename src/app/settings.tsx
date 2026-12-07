import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PRIVACY_COPY } from '@/content/ratingTest';
import { summarize, type BackupV1 } from '@/core/backup';
import { countLocal, restoreSnapshot } from '@/db/backup';
import { exportPracticeFile, pickPracticeFile } from '@/features/backup/practiceFile';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { colors, radius, space, tabular, type } from '@/ui/theme';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const formatDate = (ts: number) =>
  new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

type Status = { kind: 'idle' } | { kind: 'busy'; what: string } | { kind: 'ok' | 'error'; text: string };

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [local, setLocal] = useState<{ sessions: number; ratings: number } | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const busy = status.kind === 'busy';

  const refresh = useCallback(() => {
    void countLocal(db).then(setLocal);
  }, [db]);
  useFocusEffect(refresh);

  const onExport = async () => {
    setStatus({ kind: 'busy', what: 'Preparing file…' });
    try {
      await exportPracticeFile(db);
      setStatus({ kind: 'idle' });
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    }
  };

  const restore = async (backup: BackupV1) => {
    setStatus({ kind: 'busy', what: 'Restoring…' });
    try {
      await restoreSnapshot(db, backup);
      refresh();
      setStatus({ kind: 'ok', text: 'Practice file restored.' });
    } catch (e) {
      setStatus({ kind: 'error', text: `Restore failed. Your data was not changed. (${e instanceof Error ? e.message : String(e)})` });
    }
  };

  const onRestore = async () => {
    setStatus({ kind: 'busy', what: 'Reading file…' });
    let picked;
    try {
      picked = await pickPracticeFile();
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
      return;
    }
    if (!picked) return setStatus({ kind: 'idle' });
    if (!picked.ok) return setStatus({ kind: 'error', text: picked.error });
    setStatus({ kind: 'idle' });

    const incoming = summarize(picked.data);
    const backup = picked.data;
    Alert.alert(
      'Replace data on this phone?',
      [
        `Restoring replaces everything on this phone (${plural(local?.ratings ?? 0, 'rating')}, ${plural(local?.sessions ?? 0, 'session')}).`,
        `The file has ${plural(incoming.ratings, 'rating')} and ${plural(incoming.sessions, 'session')}, exported ${formatDate(backup.exportedAt)}.`,
        'This cannot be undone. Export first if you want to keep what is here.',
      ].join('\n\n'),
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: () => void restore(backup) },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Done</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your data</Text>
          <Text style={styles.text}>{PRIVACY_COPY}</Text>
          {local && (
            <Text style={[styles.muted, tabular]}>
              On this phone: {plural(local.ratings, 'rating')}, {plural(local.sessions, 'session')}.
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>New phone?</Text>
          <Text style={styles.text}>
            Export a practice file and save it to Files, Drive or email. On the new phone, install RackUp and restore it here.
          </Text>
          <BigButton label="Export practice file" variant="neutral" onPress={onExport} disabled={busy} />
          <BigButton label="Restore practice file" variant="neutral" onPress={onRestore} disabled={busy} />
          {status.kind === 'busy' && <Text style={styles.muted}>{status.what}</Text>}
          {status.kind === 'ok' && <Text style={styles.ok}>{status.text}</Text>}
          {status.kind === 'error' && <Text style={styles.error}>{status.text}</Text>}
        </View>

        <Disclaimer />
        {__DEV__ && (
          <Pressable onPress={() => router.push('/dev')} hitSlop={12} accessibilityRole="button" style={styles.dev}>
            <Text style={styles.devText}>Dev menu</Text>
          </Pressable>
        )}
        <Text style={[styles.version, tabular]}>RackUp {Constants.expoConfig?.version ?? ''}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingVertical: space.md },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { gap: space.lg, paddingBottom: space.xl },
  title: { color: colors.text, fontSize: 32, fontWeight: '900' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.md,
  },
  cardTitle: { color: colors.text, fontSize: type.label, fontWeight: '800' },
  text: { color: colors.text, fontSize: type.body, lineHeight: 24 },
  muted: { color: colors.muted, fontSize: type.body },
  ok: { color: colors.felt, fontSize: type.body, fontWeight: '600' },
  error: { color: colors.outText, fontSize: type.body },
  dev: { alignSelf: 'center', borderWidth: 1, borderColor: colors.warn, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  devText: { color: colors.warn, fontSize: type.body, fontWeight: '700' },
  version: { color: colors.dim, fontSize: type.body, textAlign: 'center' },
});
