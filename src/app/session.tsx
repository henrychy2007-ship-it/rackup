import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById, drillsForRank } from '@/content/drills';
import { DRILL_RESULTS, drillScore } from '@/core/drills';
import { canUse } from '@/core/entitlements';
import { PROGRAMS, programStatus } from '@/core/programs';
import { levelFor, sessionXp, stars } from '@/core/progression';
import { outcome, recordResult, type Challenge } from '@/core/challenge';
import { bestTierOf, rewardLabel, rewardsBetween } from '@/core/rewards';
import { tierLabel } from '@/core/tiers';
import { retestStatus } from '@/core/retest';
import { buildHallPlan, type PlanSlot } from '@/core/sessionPlan';
import type { AttemptResult, TierId } from '@/core/types';
import { loadSessionLogs } from '@/db/logs';
import {
  addDrillAttempt,
  completeHallSession,
  countHallSessionsSince,
  getLastPracticed,
  getProgram,
  resumeOrStartHall,
  type ActiveHall,
  type DrillAttempt,
} from '@/db/practice';
import { getLatestRating, listRatings, removeLastAttempt, type StoredRating } from '@/db/ratingTests';
import { track } from '@/features/analytics/track';
import { CoachDeck } from '@/features/coach/CoachDeck';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { DRILL_DEFS } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { challengeKey, getFriends, getIncoming, getPlayer, saveFriends, saveIncoming, shareChallenge, type Player } from '@/features/friends/store';
import { Logger } from '@/features/logger/Logger';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { reasonLabel } from '@/features/session/reasons';
import { AnimatedSkillBars } from '@/ui/components/AnimatedSkillBars';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

type Phase = 'loading' | 'brief' | 'log' | 'saving' | 'done';

interface Summary {
  rating: StoredRating;
  bestTier: TierId | null;
  sinceTest: number;
  xpGained: number;
  levelBefore: number;
  level: ReturnType<typeof levelFor>;
  programLine: string | null;
  /** Set when this session answered a friend's challenge. */
  duel: { from: string; theirs: number; mine: number; reply: Challenge } | null;
  me: Player;
}

const SHOTS = 10;
const RUN_LABELS = { in: 'Potted + shape', close: 'Potted, no shape', out: 'Missed' } as const;
const countFor = (all: readonly DrillAttempt[], id: string) => all.filter((a) => a.drillId === id).length;
const currentIndex = (hall: ActiveHall | null, all: readonly DrillAttempt[]) =>
  hall ? hall.plan.findIndex((s) => countFor(all, s.drillId) < SHOTS) : -1;

/**
 * One flow for every logged practice: the adaptive 3-drill hall session (default), a program
 * session (?program=1), or a single drill (?drill=D05). Progress is saved per tap.
 */
export default function SessionScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ drill?: string; program?: string; challenge?: string }>();
  const hallRef = useRef<ActiveHall | null>(null);
  const [hall, setHall] = useState<ActiveHall | null>(null);
  const attemptsRef = useRef<DrillAttempt[]>([]);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const [attempts, setAttempts] = useState<DrillAttempt[]>([]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);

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
    // Logged practice needs Pro; entry points already route to the paywall, this guards deep links.
    if (!allowed) {
      router.replace({ pathname: '/paywall', params: { source: 'hall_session' } });
      return;
    }
    let alive = true;
    (async () => {
      const rating = await getLatestRating(db);
      let hall: ActiveHall;
      if (params.drill && drillById(params.drill)) {
        hall = await resumeOrStartHall(db, [{ drillId: params.drill, reason: 'solo' }], { replace: true });
      } else if (params.program) {
        const meta = await getProgram(db);
        const def = PROGRAMS.find((p) => p.id === meta?.id);
        const next = def && meta ? programStatus(def, meta.done).next : null;
        if (!def || !next) return router.replace('/train');
        const plan: PlanSlot[] = next.map((drillId) => ({ drillId, reason: 'program' }));
        hall = await resumeOrStartHall(db, plan, { programId: def.id, replace: true });
      } else {
        if (!rating) return router.replace('/');
        hall = await resumeOrStartHall(db, buildHallPlan(rating.skills, drillsForRank(rating.tier), await getLastPracticed(db)));
      }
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
  }, [db, ent.loading, allowed, params.drill, params.program]);

  const finish = async () => {
    const h = hallRef.current;
    if (!h) return;
    setPhase('saving');
    try {
      await writes.current;
      const before = await loadSessionLogs(db);
      const xpBefore = before.reduce((a, l) => a + sessionXp(l, DRILL_DEFS), 0);
      await completeHallSession(db, h);
      track('session_completed', {});
      const after = await loadSessionLogs(db);
      const mine = after.find((l) => l.id === h.id);
      const xpGained = mine ? sessionXp(mine, DRILL_DEFS) : 0;
      const rating = await getLatestRating(db);
      if (!rating) throw new Error('No rating found');
      let programLine: string | null = null;
      if (h.programId) {
        const meta = await getProgram(db);
        const def = PROGRAMS.find((p) => p.id === h.programId);
        if (def && meta) {
          const st = programStatus(def, meta.done);
          programLine = st.complete ? `${def.title} complete. Time for a re-test.` : `${def.title}: ${st.done} of ${st.total} sessions done`;
        }
      }
      const me = await getPlayer(db);
      let duel: Summary['duel'] = null;
      if (params.challenge && h.plan.length === 1) {
        const list = await getIncoming(db);
        const c = list.find((x) => !x.reply && challengeKey(x) === params.challenge);
        const def = drillById(h.plan[0]!.drillId);
        const mine = def ? drillScore(attemptsRef.current.filter((a) => a.drillId === def.id).map((a) => a.result), def.scoring) : null;
        if (c && mine !== null && c.myScore === undefined) {
          await saveIncoming(db, list.map((x) => (x === c ? { ...x, myScore: mine } : x)));
          await saveFriends(db, recordResult(await getFriends(db), c.code, c.from, mine, c.score, Date.now()));
          duel = {
            from: c.from,
            theirs: c.score,
            mine,
            reply: { drillId: c.drillId, score: mine, from: me.name || 'Your friend', code: me.code, at: c.at, vs: c.score },
          };
        }
      }
      setSummary({
        duel,
        me,
        rating,
        bestTier: bestTierOf((await listRatings(db)).map((r) => r.tier)),
        sinceTest: await countHallSessionsSince(db, rating.createdAt),
        xpGained,
        levelBefore: levelFor(xpBefore).level,
        level: levelFor(xpBefore + xpGained),
        programLine,
      });
      setPhase('done');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onResult = (drillId: string, result: AttemptResult) => {
    const h = hallRef.current;
    const prev = attemptsRef.current;
    const i = currentIndex(h, prev);
    if (!h || i < 0 || h.plan[i]!.drillId !== drillId) return; // stray tap after the 10th
    const shotIndex = countFor(prev, drillId);
    const next = [...prev, { drillId, result }];
    commit(next);
    enqueue(() => addDrillAttempt(db, h.id, { drillId, result }, shotIndex));
    const ni = currentIndex(h, next);
    if (ni < 0) void finish();
    else if (ni !== i) setPhase('brief');
  };

  const onUndo = () => {
    const h = hallRef.current;
    const prev = attemptsRef.current;
    if (!h || prev.length === 0) return;
    commit(prev.slice(0, -1));
    enqueue(() => removeLastAttempt(db, h.id));
    setPhase('log');
  };

  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const index = currentIndex(hall, attempts);
  const slot = hall && index >= 0 ? hall.plan[index]! : null;
  const drill = slot ? drillById(slot.drillId) : undefined;
  const multi = (hall?.plan.length ?? 0) > 1;

  if (phase === 'log' && drill && hall) {
    return (
      <Logger
        kicker={multi ? `DRILL ${index + 1} OF ${hall.plan.length}` : 'SINGLE DRILL'}
        title={drill.name}
        options={DRILL_RESULTS[drill.scoring]}
        labels={drill.scoring === 'run' ? RUN_LABELS : undefined}
        logged={attempts.filter((a) => a.drillId === drill.id).map((a) => a.result)}
        canUndo={attempts.length > 0}
        onResult={(r) => onResult(drill.id, r)}
        onUndo={onUndo}
        visual={
          <Felt style={styles.logVisual}>
            <TableDiagram diagram={drill.diagram} width={300} animate={false} landscape />
            <Text style={styles.logCaption}>
              {drill.diagram.rack
                ? (() => {
                    const rack = drill.diagram.rack;
                    const n = attempts.filter((a) => a.drillId === drill.id).length;
                    return `NOW: BALL ${rack.steps[n % rack.steps.length]!.ball} · RACK ${Math.floor(n / rack.steps.length) + 1} OF ${10 / rack.steps.length}`;
                  })()
                : drill.coach.coverLabel}
            </Text>
            <Text style={styles.logHook}>{drill.coach.hook}</Text>
          </Felt>
        }
      />
    );
  }

  if (phase === 'done' && summary && hall) {
    const retest = retestStatus({ hasRating: true, hallSessionsSinceTest: summary.sinceTest, testInProgress: false });
    const leveledUp = summary.level.level > summary.levelBefore;
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.body}>
          <Felt style={styles.hero}>
            <Pill label={multi ? 'Session complete' : 'Drill complete'} tone="light" />
            <Text style={[styles.heroTitle, condensed]}>{leveledUp ? `LEVEL ${summary.level.level}!` : 'NICE WORK'}</Text>
            <Text style={[styles.xp, tabular]}>+{summary.xpGained} XP</Text>
            <View style={styles.levelTrack}>
              <View style={[styles.levelFill, { width: `${Math.round((summary.level.into / summary.level.needed) * 100)}%` }]} />
            </View>
            <Text style={[styles.levelText, tabular]}>
              Level {summary.level.level} · {summary.level.into}/{summary.level.needed} XP
            </Text>
            {rewardsBetween(summary.levelBefore, summary.level.level, summary.bestTier).map((r) => (
              <Pressable key={`${r.kind}${r.level}`} onPress={() => router.push('/locker')} style={styles.unlock} accessibilityRole="button">
                <Text style={styles.unlockKicker}>UNLOCKED</Text>
                <Text style={styles.unlockText}>{rewardLabel(r, tierLabel)}</Text>
              </Pressable>
            ))}
          </Felt>

          {summary.duel && (
            <View style={[styles.card, styles.duel]}>
              <Text style={styles.duelKicker}>CHALLENGE FROM {summary.duel.from.toUpperCase()}</Text>
              <Text style={[styles.duelTitle, condensed]}>
                {outcome(summary.duel.mine, summary.duel.theirs) === 'win'
                  ? 'YOU BEAT IT.'
                  : outcome(summary.duel.mine, summary.duel.theirs) === 'draw'
                    ? 'DEAD EVEN.'
                    : 'NOT THIS TIME.'}
              </Text>
              <Text style={[styles.duelLine, tabular]}>
                You {summary.duel.mine} · {summary.duel.from} {summary.duel.theirs}
              </Text>
              <BigButton label={`Send your result to ${summary.duel.from}`} onPress={() => void shareChallenge(summary.duel!.reply, drillById(summary.duel!.reply.drillId)!.name)} />
            </View>
          )}

          <View style={styles.card}>
            {hall.plan.map((s) => {
              const d = drillById(s.drillId)!;
              const score = drillScore(attempts.filter((a) => a.drillId === d.id).map((a) => a.result), d.scoring);
              const st = stars(score);
              return (
                <View key={s.drillId} style={styles.resultRow}>
                  <TableDiagram diagram={d.diagram} width={34} animate={false} />
                  <View style={styles.resultText}>
                    <Text style={styles.resultName}>{d.name}</Text>
                    <Text style={styles.stars}>{'★'.repeat(st)}<Text style={styles.starsOff}>{'★'.repeat(3 - st)}</Text></Text>
                  </View>
                  <Text style={[styles.resultScore, tabular]}>{score ?? '–'}</Text>
                  {score !== null && (
                    <Pressable
                      onPress={() =>
                        void shareChallenge({ drillId: d.id, score, from: summary.me.name || 'A RackUp player', code: summary.me.code, at: Date.now() }, d.name)
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`Challenge a friend on ${d.name}`}
                      style={styles.challengeBtn}
                    >
                      <Text style={styles.challengeText}>Challenge</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>

          {summary.programLine && (
            <View style={[styles.card, styles.programCard]}>
              <Text style={styles.programText}>{summary.programLine}</Text>
            </View>
          )}

          <View style={styles.card}>
            <Text style={[styles.cardTitle, condensed]}>YOUR RATED SKILLS</Text>
            <AnimatedSkillBars skills={summary.rating.skills} />
            <Text style={styles.muted}>Practice builds your form. Your rank moves when you re-test.</Text>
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
        {multi && (
          <View style={styles.stepper}>
            {hall.plan.map((s, i) => (
              <View key={s.drillId} style={[styles.stepDot, i < index && styles.stepDone, i === index && styles.stepNow]} />
            ))}
          </View>
        )}
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.reasonRow}>
          {multi && <Text style={[styles.drillOf, condensed]}>DRILL {index + 1} OF {hall.plan.length}</Text>}
          <Pill label={reasonLabel(slot)} tone="zone" />
        </View>
        {/* key remounts the deck so each drill's diagram draws on once */}
        <CoachDeck key={drill.id} drill={drill} height={540} />
        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
      <View style={styles.footer}>
        <BigButton label={`Start · ${drill.shots} shots`} onPress={() => setPhase('log')} />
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
  link: { color: colors.muted, fontSize: type.body, fontWeight: '600' },
  stepper: { flexDirection: 'row', gap: 6 },
  stepDot: { width: 26, height: 6, borderRadius: 3, backgroundColor: colors.border },
  stepDone: { backgroundColor: colors.feltPressed },
  stepNow: { backgroundColor: colors.felt },
  body: { gap: space.md, paddingBottom: space.lg },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  drillOf: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  footer: { gap: space.md, paddingBottom: space.md },
  undo: { alignSelf: 'center' },
  logVisual: { borderRadius: radius.md, padding: space.md, alignItems: 'center', gap: space.xs },
  logCaption: { color: colors.text, fontSize: 15, fontWeight: '900', letterSpacing: 1, marginTop: space.xs },
  logHook: { color: colors.text, opacity: 0.8, fontSize: 14, fontStyle: 'italic' },
  hero: { borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  heroTitle: { color: colors.text, fontSize: 44, letterSpacing: 0.5 },
  xp: { color: lounge.zoneEdge, fontSize: 28, fontWeight: '900' },
  duel: { borderColor: lounge.zoneEdge, gap: space.sm },
  duelKicker: { color: lounge.zoneEdge, fontSize: 12, fontWeight: '900', letterSpacing: 1.5 },
  duelTitle: { color: colors.text, fontSize: 32, letterSpacing: 1 },
  duelLine: { color: colors.text, fontSize: type.label, fontWeight: '700' },
  challengeBtn: { borderWidth: 1, borderColor: lounge.zoneEdge, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginLeft: space.sm },
  challengeText: { color: lounge.zoneEdge, fontSize: 12, fontWeight: '900' },
  unlock: { backgroundColor: lounge.caption, borderRadius: radius.md, borderWidth: 1, borderColor: lounge.zoneEdge, padding: space.sm, marginTop: space.xs },
  unlockKicker: { color: lounge.zoneEdge, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  unlockText: { color: colors.text, fontSize: type.body, fontWeight: '800' },
  levelTrack: { height: 10, borderRadius: 5, backgroundColor: '#0B2E1E', overflow: 'hidden' },
  levelFill: { height: '100%', backgroundColor: lounge.zoneEdge, borderRadius: 5 },
  levelText: { color: colors.text, fontSize: type.body, opacity: 0.85 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.md,
  },
  programCard: { backgroundColor: lounge.emerald, borderColor: lounge.emeraldRaised },
  programText: { color: colors.text, fontSize: type.label, fontWeight: '700' },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  resultText: { flex: 1, gap: 2 },
  resultName: { color: colors.text, fontSize: type.body, fontWeight: '700' },
  stars: { color: lounge.zoneEdge, fontSize: 18, letterSpacing: 2 },
  starsOff: { color: colors.border },
  resultScore: { color: colors.text, fontSize: 26, fontWeight: '900' },
  cardTitle: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 22 },
  note: { color: colors.muted, fontSize: type.body, textAlign: 'center' },
  error: { color: colors.outText, fontSize: type.body, textAlign: 'center' },
});
