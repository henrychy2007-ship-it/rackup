import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RESULT_LABELS, SKILL_BRIEFS } from '@/content/ratingTest';
import { ATTEMPTS_PER_SKILL, RESULT_OPTIONS } from '@/core/scoring';
import type { AttemptResult, Skill } from '@/core/types';
import { BigButton } from '@/ui/components/BigButton';
import { colors, space, tabular, type } from '@/ui/theme';

interface Props {
  /** Rating-test skill; supplies the default title and buttons. */
  skill?: Skill;
  /** Results already logged for this skill, in order. */
  logged: readonly AttemptResult[];
  canUndo: boolean;
  onResult: (r: AttemptResult) => void;
  onUndo: () => void;
  /** Overrides for drill logging; default to the rating-test skill. */
  title?: string;
  options?: readonly AttemptResult[];
  /** Small illustration between the status and the buttons (drill diagram). */
  visual?: ReactNode;
  /** Small line above the title, e.g. "Drill 2 of 3". */
  kicker?: string;
  /** Button text overrides (run-outs say "Potted + shape" instead of "In zone"). */
  labels?: Partial<Record<AttemptResult, string>>;
}

const VARIANT = { make: 'primary', in: 'primary', close: 'neutral', miss: 'out', out: 'out' } as const;

const dotColor = (r: AttemptResult | undefined) =>
  r === undefined ? colors.border : r === 'make' || r === 'in' ? colors.felt : r === 'close' ? colors.warn : colors.outText;

/** One-handed: status up top, giant targets in the bottom thumb zone, nothing else. */
export function Logger({ skill, logged, canUndo, onResult, onUndo, title, options, visual, kicker, labels }: Props) {
  // Current run of clean results (make / in zone), shown as a quiet streak counter.
  let streak = 0;
  for (let i = logged.length - 1; i >= 0 && (logged[i] === 'make' || logged[i] === 'in'); i--) streak++;
  const shot = Math.min(logged.length + 1, ATTEMPTS_PER_SKILL);

  const tap = (r: AttemptResult) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onResult(r);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <View style={styles.headRow}>
          <View style={styles.headText}>
            {kicker && <Text style={styles.kicker}>{kicker}</Text>}
            <Text style={styles.skill}>{title ?? (skill ? SKILL_BRIEFS[skill].name : '')}</Text>
            <Text style={[styles.count, tabular]} accessibilityLabel={`Shot ${shot} of ${ATTEMPTS_PER_SKILL}`}>
              {shot}/{ATTEMPTS_PER_SKILL}
            </Text>
            {streak >= 2 && <Text style={[styles.streak, tabular]}>🔥 {streak} in a row</Text>}
          </View>
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onUndo();
            }}
            disabled={!canUndo}
            hitSlop={16}
            accessibilityRole="button"
            accessibilityLabel="Undo last shot"
            style={({ pressed }) => [styles.undo, { opacity: !canUndo ? 0.3 : pressed ? 0.6 : 1 }]}
          >
            <Text style={styles.undoText}>Undo</Text>
          </Pressable>
        </View>
        <View style={styles.dots}>
          {Array.from({ length: ATTEMPTS_PER_SKILL }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: dotColor(logged[i]) },
                i === logged.length && styles.dotCurrent,
              ]}
            />
          ))}
        </View>
      </View>

      {visual && <View style={styles.visual}>{visual}</View>}

      <View style={styles.thumbZone}>
        <View style={styles.buttons}>
          {(options ?? (skill ? RESULT_OPTIONS[skill] : [])).map((r) => (
            <BigButton key={r} label={labels?.[r] ?? RESULT_LABELS[r]} variant={VARIANT[r]} fill onPress={() => tap(r)} />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  top: { paddingTop: space.md, gap: space.lg },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headText: { gap: space.xs },
  skill: { color: colors.text, fontSize: type.title, fontWeight: '800' },
  count: { color: colors.muted, fontSize: 40, fontWeight: '800' },
  undo: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  undoText: { color: colors.text, fontSize: type.label, fontWeight: '700' },
  kicker: { color: colors.felt, fontSize: 14, fontWeight: '800', letterSpacing: 1.5 },
  streak: { color: colors.warn, fontSize: type.body, fontWeight: '700' },
  visual: { alignItems: 'center', paddingTop: space.md },
  dots: { flexDirection: 'row', justifyContent: 'space-between' },
  dot: { width: 22, height: 22, borderRadius: 11 },
  dotCurrent: { borderWidth: 2, borderColor: colors.text },
  // Buttons sit in the bottom of the screen where a thumb reaches while the other hand holds the cue.
  thumbZone: { flex: 1, justifyContent: 'flex-end', paddingBottom: space.md },
  buttons: { height: '80%', maxHeight: 460, gap: space.md },
});
