import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import type { TipContact } from '@/core/drills';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

const S = 112;
const R = 48;
const C = S / 2;

/** Cue-ball face with centre lines and a crosshair where the tip should strike. Static. */
export function TipContactCard({ tip }: { tip: TipContact }) {
  // Keep the marker inside the miscue limit (~half the radius).
  const mx = C + tip.x * R * 0.6;
  const my = C - tip.y * R * 0.6;
  return (
    <View style={styles.card}>
      <Svg width={S} height={S} accessibilityLabel={`Tip contact: ${tip.label}`}>
        <Circle cx={C} cy={C} r={R} fill="#FAFAF7" />
        <Circle cx={C} cy={C} r={R * 0.6} fill="none" stroke="#0E101322" strokeDasharray="3 3" />
        <Line x1={C - R} y1={C} x2={C + R} y2={C} stroke="#0E101340" strokeWidth={1} />
        <Line x1={C} y1={C - R} x2={C} y2={C + R} stroke="#0E101340" strokeWidth={1} />
        <Circle cx={mx} cy={my} r={9} fill="none" stroke="#DC2626" strokeWidth={2.5} />
        <Line x1={mx - 15} y1={my} x2={mx + 15} y2={my} stroke="#DC2626" strokeWidth={2} />
        <Line x1={mx} y1={my - 15} x2={mx} y2={my + 15} stroke="#DC2626" strokeWidth={2} />
      </Svg>
      <View style={styles.text}>
        <Pill label="Tip contact" tone="light" />
        <Text style={[styles.label, condensed]}>{tip.label.toUpperCase()}</Text>
        {tip.notes.map((n) => (
          <Text key={n} style={styles.note}>
            {n}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space.md,
    backgroundColor: lounge.emerald,
    borderColor: lounge.emeraldRaised,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    alignItems: 'center',
  },
  text: { flex: 1, gap: space.xs },
  label: { color: colors.text, fontSize: 26, letterSpacing: 0.5 },
  note: { color: colors.text, fontSize: type.body, lineHeight: 22 },
});
