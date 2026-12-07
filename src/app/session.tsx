import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DRILLS, drillById } from '@/content/drills';
import { DRILL_RESULTS, drillScore } from '@/core/drills';
import { canUse } from '@/core/entitlements';
import { retestStatus } from '@/core/retest';
import { buildHallPlan } from '@/core/sessionPlan';
import type { AttemptResult } from '@/core/types';
import {
  addDrillAttempt,
  completeHallSession,
  countHallSessionsSince,
  getLastPracticed,
  resumeOrStartHall,
  type ActiveHall,
  type DrillAttempt,
} from '@/db/practice';
import { getLatestRating, removeLastAttempt, type StoredRating } from '@/db/ratingTests';
import { track } from '@/features/analytics/track';
import { DrillSheet } from '@/features/drills/DrillSheet';
import { Logger } from '@/features/logger/Logger';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { reasonLabel } from '@/features/session/reasons';
import { AnimatedSkillBars } from '@/ui/components/AnimatedSkillBars';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

type Phase = 'loading' | 'brief' | 'log' | 'saving' | 'done';

const SHOTS = 10;
const countFor = (all: readonly DrillAttempt[], id: string) => all.filter((a) => a.drillId === id).length;
const currentIndex = (hall: ActiveHall | null, all: readonly DrillAttempt[]) =>
  hall ? hall.plan.findIndex((s) => countFor(all, s.drillId) < SHOTS) : -1;

export default function HallSessionScreen() {
  const db = useSQLiteContext();
  // Ref for event handlers (no stale closures); state for rendering. Set once per mount.
  const hallRef = useRef<ActiveHall | null>(null);
  const [hall, setHall] = useState<ActiveHall | null>(null);
  const attemptsRef = useRef<DrillAttempt[]>([]);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const [attempts, setAttempts] = useState<DrillAttempt[]>([]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ rating: StoredRating; sinceTest: number } | null>(null);

  const enqueue = useCallback((op: () => Promise<unknown>) => {
    writes.current = writes.current.then(op).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const commit = (next: DrillAttempt[]) => {
    attemptsRef.current = next;
    setAttempts(next);
  };

  const ent = useEntitlement();
  const allowed = canUse('hall_session', ent.state);

  useEffect(() => {
    if (ent.loading) return;
    // Starting or resuming a logged hall session needs Pro; Home already routes there, this guards deep links.
    if (!allowed) {
      router.replace({ pathname: '/paywall', params: { source: 'hall_session' } });
      return;
    }
    let alive = true;
    (async () => {
      const rating = await getLatestRating(db);
      if (!rating) return router.replace('/');
      const hall = await resumeOrStartHall(db, buildHallPlan(rating.skills, DRILLS, await getLastPracticed(db)));
      if (!alive) return;
      hallRef.current = hall;
      setHall(hall);
      commit(hall.attempts);
      const i = currentIndex(hall, hall.attempts);
      setPhase(i >= 0 && countFor(hall.attempts, hall.plan[i]!.drillId) > 0 ? 'log' : 'brief');
    })().catch((e: unknown) => setError(String(e)));
    return () => {
      alive = false;
    };
  }, [db, ent.loading, allowed]);

  const finish = async () => {
    const hall = hallRef.current;
    if (!hall) return;
    setPhase('saving');
    try {
      await writes.current;
      await completeHallSession(db, hall.id);
      track('session_completed', {});
      const rating = await getLatestRating(db);
      if (!rating) throw new Error('No rating found');
      setSummary({ rating, sinceTest: await countHallSessionsSince(db, rating.createdAt) });
      setPhase('done');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onResult = (drillId: string, result: AttemptResult) => {
    const hall = hallRef.current;
    const prev = attemptsRef.current;
    const i = currentIndex(hall, prev);
    if (!hall || i < 0 || hall.plan[i]!.drillId !== drillId) return; // stray tap after the 10th
    const shotIndex = countFor(prev, drillId);
    const next = [...prev, { drillId, result }];
    commit(next);
    enqueue(() => addDrillAttempt(db, hall.id, { drillId, result }, shotIndex));
    const ni = currentIndex(hall, next);
    if (ni < 0) void finish();
    else if (ni !== i) setPhase('brief');
  };

  const onUndo = () => {
    const hall = hallRef.current;
    const prev = attemptsRef.current;
    if (!hall || prev.length === 0) return;
    commit(prev.slice(0, -1));
    enqueue(() => removeLastAttempt(db, hall.id));
    setPhase('log');
  };

  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const index = currentIndex(hall, attempts);
  const slot = hall && index >= 0 ? hall.plan[index]! : null;
  const drill = slot ? drillById(slot.drillId) : undefined;

  if (phase === 'log' && drill) {
    return (
      <Logger
        title={drill.name}
        options={DRILL_RESULTS[drill.scoring]}
        logged={attempts.filter((a) => a.drillId === drill.id).map((a) => a.result)}
        canUndo={attempts.length > 0}
        onResult={(r) => onResult(drill.id, r)}
        onUndo={onUndo}
      />
    );
  }

  if (phase === 'done' && summary && hall) {
    const retest = retestStatus({ hasRating: true, hallSessionsSinceTest: summary.sinceTest, testInProgress: false });
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.body}>
          <Pill label="Session complete" tone="light" />
          <Text style={[styles.title, condensed]}>NICE WORK</Text>
          <View style={styles.emeraldCard}>
            {hall.plan.map((s) => {
              const d = drillById(s.drillId)!;
              const score = drillScore(attempts.filter((a) => a.drillId === d.id).map((a) => a.result), d.scoring);
              return (
                <View key={s.drillId} style={styles.resultRow}>
                  <Text style={styles.resultName}>{d.name}</Text>
                  <Text style={[styles.resultScore, tabular]}>{score ?? '–'}</Text>
                </View>
              );
            })}
          </View>
          <View style={styles.card}>
            <Text style={[styles.cardTitle, condensed]}>YOUR RATING SKILLS</Text>
            <AnimatedSkillBars skills={summary.rating.skills} />
          </View>
          <Text style={[styles.note, tabular]}>
            {retest.state === 'locked'
              ? `${retest.completed}/${retest.required} sessions completed to unlock re-test`
              : 'Re-test unlocked. Retake it from Home when you are ready.'}
          </Text>
        </ScrollView>
        <View style={styles.footer}>
          <BigButton label="Done" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  if (phase !== 'brief' || !drill || !slot || !hall) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={colors.felt} size="large" />}
        {error && <BigButton label="Back to home" variant="neutral" onPress={home} />}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={home} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Exit (progress saved)</Text>
        </Pressable>
        <Text style={[styles.step, tabular]}>
          Drill {index + 1} of {hall.plan.length}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Pill label={reasonLabel(slot)} tone="zone" />
        {/* key remounts the sheet so each drill's diagram draws on once */}
        <DrillSheet key={drill.id} drill={drill} />
        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
      <View style={styles.footer}>
        <BigButton label="Start drill" onPress={() => setPhase('log')} />
        {attempts.length > 0 && (
          <Pressable onPress={onUndo} hitSlop={12} accessibilityRole="button" style={styles.undo}>
            <Text style={styles.link}>Undo last shot</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  center: { alignItems: 'center', justifyContent: 'center', gap: space.lg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md },
  step: { color: colors.muted, fontSize: type.body },
  link: { color: colors.muted, fontSize: type.body, fontWeight: '600' },
  body: { gap: space.md, paddingBottom: space.lg },
  title: { color: colors.text, fontSize: 40, letterSpacing: 0.5 },
  footer: { gap: space.md, paddingBottom: space.md },
  undo: { alignSelf: 'center' },
  emeraldCard: {
    backgroundColor: lounge.emerald,
    borderColor: lounge.emeraldRaised,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
  },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultName: { color: colors.text, fontSize: type.body, fontWeight: '600' },
  resultScore: { color: colors.text, fontSize: 22, fontWeight: '900' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.md,
  },
  cardTitle: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  note: { color: colors.muted, fontSize: type.body, textAlign: 'center' },
  error: { color: colors.outText, fontSize: type.body, textAlign: 'center' },
});
