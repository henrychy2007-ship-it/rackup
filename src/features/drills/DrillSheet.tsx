import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { drillBadge, NOT_RATED_COPY } from '@/content/drills';
import type { Drill } from '@/core/drills';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

import { TableDiagram } from './TableDiagram';
import { TipContactCard } from './TipContactCard';

/** Coaching-card body for one drill: badges, title, table diagram, tip contact, setup, scoring. */
export function DrillSheet({ drill, kicker }: { drill: Drill; kicker?: string }) {
  const { width } = useWindowDimensions();
  const diagramWidth = Math.min(width - space.md * 4, 300);
  return (
    <View style={styles.wrap}>
      <View style={styles.badges}>
        {kicker && <Pill label={kicker} tone="light" />}
        <Pill label={drillBadge(drill)} />
        {drill.testLayout && <Pill label="Test layout" tone="muted" />}
        {!drill.rated && <Pill label={NOT_RATED_COPY} tone="muted" />}
      </View>
      <Text style={[styles.title, condensed]}>{drill.name.toUpperCase()}</Text>
      <Text style={styles.goal}>{drill.goal}</Text>

      <View style={styles.tableCard}>
        <TableDiagram diagram={drill.diagram} width={diagramWidth} />
        <View style={styles.legend}>
          <Legend color={lounge.cuePath} label="Cue ball" />
          <Legend color={lounge.objectPath} label="Object ball" />
          {drill.diagram.zone && <Pill label="Target zone" tone="zone" />}
        </View>
      </View>

      {drill.tip && <TipContactCard tip={drill.tip} />}

      <View style={styles.card}>
        <Text style={[styles.cardTitle, condensed]}>SETUP</Text>
        {drill.setup.map((l) => (
          <Text key={l} style={styles.line}>
            • {l}
          </Text>
        ))}
      </View>
      <View style={styles.card}>
        <Text style={[styles.cardTitle, condensed]}>SCORING · {drill.shots} SHOTS</Text>
        <Text style={styles.line}>{drill.scoringNote}</Text>
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  title: { color: colors.text, fontSize: 38, lineHeight: 42, letterSpacing: 0.5 },
  goal: { color: colors.text, fontSize: type.label, lineHeight: 25 },
  tableCard: {
    backgroundColor: lounge.emerald,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: lounge.emeraldRaised,
    padding: space.md,
    alignItems: 'center',
    gap: space.md,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, alignItems: 'center', justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  swatch: { width: 18, height: 3, borderRadius: 2 },
  legendText: { color: colors.text, fontSize: type.body },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.sm,
  },
  cardTitle: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  line: { color: colors.text, fontSize: type.body, lineHeight: 24 },
});
