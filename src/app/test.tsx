import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { SKILL_BRIEFS } from '@/content/ratingTest';
import { attemptsFor, currentSkill, rateTest } from '@/core/scoring';
import { SKILLS, type Attempt, type AttemptResult, type Skill } from '@/core/types';
import { addAttempt, completeTest, removeLastAttempt, resumeOrStartTest } from '@/db/ratingTests';
import { track } from '@/features/analytics/track';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { Felt } from '@/features/illustrations/Felt';
import { Logger } from '@/features/logger/Logger';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { colors, radius, space, type } from '@/ui/theme';

type Phase = 'loading' | 'brief' | 'log' | 'saving';

/** Each test skill uses the same layout as its library drill, so the drawing is shared. */
const TEST_DRILL: Record<Skill, string> = { potting: 'D02', speed: 'D04', cueBall: 'D06' };

function TestLayout({ skill, width, caption }: { skill: Skill; width: number; caption?: string }) {
  const drill = drillById(TEST_DRILL[skill]);
  if (!drill) return null;
  return (
    <Felt style={styles.visual}>
      <TableDiagram diagram={drill.diagram} width={width} animate={false} landscape />
      {caption && <Text style={styles.visualCaption}>{caption}</Text>}
    </Felt>
  );
}

export default function RatingTestScreen() {
  const db = useSQLiteContext();
  const sessionId = useRef<string | null>(null);
  // The ref is the source of truth so rapid taps never read a stale render.
  const attemptsRef = useRef<Attempt[]>([]);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<string | null>(null);

  // Serialise DB writes so undo never races the insert it is undoing.
  const enqueue = useCallback((op: () => Promise<unknown>) => {
    writes.current = writes.current.then(op).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
    });
  }, []);

  const commit = (next: Attempt[]) => {
    attemptsRef.current = next;
    setAttempts(next);
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      const { id, attempts: restored } = await resumeOrStartTest(db);
      if (!alive) return;
      sessionId.current = id;
      commit(restored);
      const skill = currentSkill(restored);
      setPhase(skill && attemptsFor(restored, skill).length > 0 ? 'log' : 'brief');
    })().catch((e: unknown) => setError(String(e)));
    return () => {
      alive = false;
    };
  }, [db]);

  const finish = async (all: Attempt[]) => {
    setPhase('saving');
    const rating = rateTest(all);
    try {
      await writes.current;
      if (!rating || !sessionId.current) throw new Error('Test is incomplete');
      await completeTest(db, sessionId.current, rating);
      const { tier, overall, skills } = rating;
      track('test_completed', { tier, overall, potting: skills.potting, speed: skills.speed, cue_ball: skills.cueBall });
      router.replace({ pathname: '/card', params: { after: 'test' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onResult = (skill: Skill, result: AttemptResult) => {
    const prev = attemptsRef.current;
    if (currentSkill(prev) !== skill || !sessionId.current) return; // stray tap after the 10th
    const next = [...prev, { skill, result } as Attempt];
    commit(next);
    const id = sessionId.current;
    enqueue(() => addAttempt(db, id, next));
    const upNext = currentSkill(next);
    if (upNext === null) void finish(next);
    else if (upNext !== skill) setPhase('brief');
  };

  const onUndo = () => {
    const prev = attemptsRef.current;
    if (prev.length === 0 || !sessionId.current) return;
    commit(prev.slice(0, -1));
    const id = sessionId.current;
    enqueue(() => removeLastAttempt(db, id));
    setPhase('log');
  };

  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const skill = currentSkill(attempts);

  if (phase === 'log' && skill) {
    return (
      <Logger
        skill={skill}
        logged={attemptsFor(attempts, skill).map((a) => a.result)}
        canUndo={attempts.length > 0}
        onResult={(r) => onResult(skill, r)}
        onUndo={onUndo}
        visual={<TestLayout skill={skill} width={300} caption={SKILL_BRIEFS[skill].short.toUpperCase()} />}
      />
    );
  }

  if (phase === 'loading' || phase === 'saving' || !skill) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={colors.felt} size="large" />}
        {error && <BigButton label="Back to home" variant="neutral" onPress={exit} />}
      </SafeAreaView>
    );
  }

  const brief = SKILL_BRIEFS[skill];
  const index = SKILLS.indexOf(skill);
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={exit} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Exit (progress saved)</Text>
        </Pressable>
        <Text style={styles.step}>
          Skill {index + 1} of {SKILLS.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>{brief.name}</Text>
        <Text style={styles.subtitle}>{brief.short} · 10 shots</Text>
        <TestLayout skill={skill} width={320} />
        <View style={styles.card}>
          {brief.setup.map((line) => (
            <Text key={line} style={styles.line}>
              • {line}
            </Text>
          ))}
        </View>
        <View style={styles.card}>
          <Text style={styles.line}>{brief.scoring}</Text>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <BigButton label={`Start ${brief.name}`} onPress={() => setPhase('log')} />
        {attempts.length > 0 && (
          <Pressable onPress={onUndo} hitSlop={12} accessibilityRole="button" style={styles.undo}>
            <Text style={styles.link}>Undo last shot</Text>
          </Pressable>
        )}
        <Disclaimer />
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
  title: { color: colors.text, fontSize: 36, fontWeight: '900' },
  subtitle: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.sm,
  },
  line: { color: colors.text, fontSize: type.body, lineHeight: 24 },
  footer: { gap: space.md, paddingBottom: space.md },
  undo: { alignSelf: 'center' },
  error: { color: colors.outText, fontSize: type.body, textAlign: 'center' },
  visual: { borderRadius: radius.md, padding: space.md, alignItems: 'center', gap: space.xs },
  visualCaption: { color: colors.text, fontSize: 14, fontWeight: '900', letterSpacing: 1, marginTop: space.xs },
});
