import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { SKILL_BRIEFS } from '@/content/ratingTest';
import { SKILLS, type SkillScores } from '@/core/types';

import { colors, radius, space, tabular, type } from '../theme';

/** Same layout as SkillBars, but each bar springs from empty to its value once on mount. */
export function AnimatedSkillBars({ skills }: { skills: SkillScores }) {
  const [anims] = useState(() => SKILLS.map(() => new Animated.Value(0)));

  useEffect(() => {
    Animated.stagger(
      120,
      SKILLS.map((s, i) =>
        Animated.spring(anims[i]!, { toValue: skills[s], friction: 7, tension: 40, useNativeDriver: false }),
      ),
    ).start();
  }, [anims, skills]);

  return (
    <View style={styles.wrap}>
      {SKILLS.map((s, i) => (
        <View key={s} style={styles.row} accessibilityLabel={`${SKILL_BRIEFS[s].name} ${skills[s]} out of 100`}>
          <View style={styles.labels}>
            <Text style={styles.name}>{SKILL_BRIEFS[s].name}</Text>
            <Text style={[styles.value, tabular]}>{skills[s]}</Text>
          </View>
          <View style={styles.track}>
            <Animated.View
              style={[
                styles.fill,
                { width: anims[i]!.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  row: { gap: space.sm },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: type.body, fontWeight: '600' },
  value: { color: colors.muted, fontSize: type.body, fontWeight: '600' },
  track: { height: 10, borderRadius: radius.md, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.md, backgroundColor: colors.felt },
});
