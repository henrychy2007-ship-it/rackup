import { StyleSheet, Text, View } from 'react-native';

import { SKILL_BRIEFS } from '@/content/ratingTest';
import { SKILLS, type SkillScores } from '@/core/types';

import { colors, radius, space, tabular, type } from '../theme';

export function SkillBars({ skills, accent = colors.felt }: { skills: SkillScores; accent?: string }) {
  return (
    <View style={styles.wrap}>
      {SKILLS.map((s) => (
        <View key={s} style={styles.row} accessibilityLabel={`${SKILL_BRIEFS[s].name} ${skills[s]} out of 100`}>
          <View style={styles.labels}>
            <Text style={styles.name}>{SKILL_BRIEFS[s].name}</Text>
            <Text style={[styles.value, tabular]}>{skills[s]}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${skills[s]}%`, backgroundColor: accent }]} />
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
  fill: { height: '100%', borderRadius: radius.md },
});
