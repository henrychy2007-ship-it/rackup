import { StyleSheet, Text, View } from 'react-native';

import { colors, lounge } from '../theme';

type Tone = 'light' | 'emerald' | 'zone' | 'muted';

const TONES: Record<Tone, { bg: string; fg: string; border: string }> = {
  light: { bg: colors.text, fg: '#0E1013', border: colors.text },
  emerald: { bg: lounge.emeraldRaised, fg: colors.text, border: '#2B6B4C' },
  zone: { bg: 'rgba(250, 204, 21, 0.14)', fg: lounge.zoneEdge, border: lounge.zoneEdge },
  muted: { bg: 'transparent', fg: colors.muted, border: colors.border },
};

export function Pill({ label, tone = 'emerald' }: { label: string; tone?: Tone }) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Text style={[styles.text, { color: t.fg }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 5 },
  text: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
});
