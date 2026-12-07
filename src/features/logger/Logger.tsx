import * as Haptics from 'expo-haptics';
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
}

const VARIANT = { make: 'primary', in: 'primary', close: 'neutral', miss: 'out', out: 'out' } as const;

const dotColor = (r: AttemptResult | undefined) =>
  r === undefined ? colors.border : r === 'make' || r === 'in' ? colors.felt : r === 'close' ? colors.warn : colors.outText;

/** One-handed: status up top, giant targets in the bottom thumb zone, nothing else. */
export function Logger({ skill, logged, canUndo, onResult, onUndo, title, options }: Props) {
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
            <Text style={styles.skill}>{title ?? (skill ? SKILL_BRIEFS[skill].name : '')}</Text>
            <Text style={[styles.count, tabular]} accessibilityLabel={`Shot ${shot} of ${ATTEMPTS_PER_SKILL}`}>
              {shot}/{ATTEMPTS_PER_SKILL}
            </Text>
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

      <View style={styles.thumbZone}>
        <View style={styles.buttons}>
          {(options ?? (skill ? RESULT_OPTIONS[skill] : [])).map((r) => (
            <BigButton key={r} label={RESULT_LABELS[r]} variant={VARIANT[r]} fill onPress={() => tap(r)} />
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
  dots: { flexDirection: 'row', justifyContent: 'space-between' },
  dot: { width: 22, height: 22, borderRadius: 11 },
  dotCurrent: { borderWidth: 2, borderColor: colors.text },
  // Buttons sit in the bottom of the screen where a thumb reaches while the other hand holds the cue.
  thumbZone: { flex: 1, justifyContent: 'flex-end', paddingBottom: space.md },
  buttons: { height: '80%', maxHeight: 460, gap: space.md },
});
