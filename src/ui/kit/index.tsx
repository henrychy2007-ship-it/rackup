import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Polygon, Polyline } from 'react-native-svg';

import { colors, condensed, lounge, radius, space, tabular, type } from '../theme';

/** Thin track + fill. `value` is 0..1. */
export function Bar({ value, color = colors.felt, height = 8, track = 'rgba(255,255,255,0.1)' }: { value: number; color?: string; height?: number; track?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

/** 0–3 stars, drawn so they render identically on every platform. */
export function Stars({ count, size = 16 }: { count: 0 | 1 | 2 | 3; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <Polygon
            points="12,2 15,9 22,9.3 16.6,14 18.5,21 12,17 5.5,21 7.4,14 2,9.3 9,9"
            fill={i < count ? lounge.zoneEdge : 'transparent'}
            stroke={i < count ? lounge.zoneEdge : colors.dim}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </Svg>
      ))}
    </View>
  );
}

export function Lock({ size = 14, color = colors.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 10V7a5 5 0 0 1 10 0v3" stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d="M5 10h14v11H5z" fill={color} />
    </Svg>
  );
}

/** Tiny line chart; the last point is highlighted. Values 0..100. */
export function Sparkline({ values, width = 120, height = 36, color = colors.felt }: { values: number[]; width?: number; height?: number; color?: string }) {
  if (values.length === 0) return <View style={{ width, height }} />;
  const pad = 4;
  const xs = values.map((_, i) => pad + (values.length === 1 ? (width - pad * 2) / 2 : (i * (width - pad * 2)) / (values.length - 1)));
  const ys = values.map((v) => height - pad - (v / 100) * (height - pad * 2));
  const last = values.length - 1;
  return (
    <Svg width={width} height={height}>
      <Polyline points={xs.map((x, i) => `${x},${ys[i]}`).join(' ')} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={xs[last]} cy={ys[last]} r={4} fill={color} />
    </Svg>
  );
}

/** Condensed uppercase section header with an optional right-hand action. */
export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.section, condensed]}>{title.toUpperCase()}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
          <Text style={styles.action}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

/** Big number over a small label. */
export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tabular]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** Level badge: hexagon with the level number. */
export function LevelBadge({ level, size = 40 }: { level: number; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" style={StyleSheet.absoluteFill}>
        <Polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill={lounge.emeraldRaised} stroke={lounge.zoneEdge} strokeWidth={2} />
      </Svg>
      <Text style={[{ color: colors.text, fontSize: size * 0.4, fontWeight: '900' }, tabular]}>{level}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.sm },
  section: { color: colors.text, fontSize: 22, letterSpacing: 1 },
  action: { color: colors.felt, fontSize: type.body, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { color: colors.text, fontSize: 26, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
});
