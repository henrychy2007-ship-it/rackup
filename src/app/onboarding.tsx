import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DRILLS } from '@/content/drills';
import { TIERS } from '@/core/tiers';
import { setMeta } from '@/db/meta';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { Felt } from '@/features/illustrations/Felt';
import { SideOnCue } from '@/features/illustrations/SideOnCue';
import { BigButton } from '@/ui/components/BigButton';
import { Disclaimer } from '@/ui/components/Disclaimer';
import { Pill } from '@/ui/components/Pill';
import { TierMark } from '@/ui/components/TierMark';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

interface Step {
  kicker: string;
  title: string;
  body: string;
  art: (w: number) => ReactNode;
}

const showcase = DRILLS.find((d) => d.id === 'D06') ?? DRILLS[0]!;

const STEPS: Step[] = [
  {
    kicker: 'STEP 01',
    title: 'TRAIN LIKE IT COUNTS',
    body: 'Real table, real balls. Tap each shot with one thumb. No camera, no tripod.',
    art: (w) => <SideOnCue spin="backspin" phase="contact" tipY={-0.5} width={w} label="DRAW" />,
  },
  {
    kicker: 'STEP 02',
    title: 'GET YOUR RANK',
    body: 'A 30-shot test rates Potting, Speed and Cue ball. Then you climb from Bronze to Master.',
    art: () => (
      <View style={styles.tiers}>
        {TIERS.map((t, i) => (
          <View key={t.id} style={{ alignItems: 'center', gap: 6, marginTop: (TIERS.length - 1 - i) * 10 }}>
            <TierMark tier={t.id} size={44} />
            <Text style={styles.tierLabel}>{t.label.toUpperCase()}</Text>
          </View>
        ))}
      </View>
    ),
  },
  {
    kicker: 'STEP 03',
    title: 'FIX YOUR WEAK SPOT',
    body: 'Every drill comes with a step-by-step coaching card. Programs, stars, XP and weekly quests keep you coming back.',
    art: (w) => <TableDiagram diagram={showcase.diagram} width={w} landscape />,
  },
];

export default function Onboarding() {
  const db = useSQLiteContext();
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const last = i === STEPS.length - 1;
  const art = width - space.md * 4;

  const finish = async (to: '/test' | '/') => {
    await setMeta(db, 'onboarding', '1');
    router.replace('/');
    if (to === '/test') router.push('/test');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <View style={styles.dots}>
          {STEPS.map((_, k) => (
            <View key={k} style={[styles.dot, k === i && styles.dotOn]} />
          ))}
        </View>
        <Pressable onPress={() => finish('/')} hitSlop={16} accessibilityRole="button">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <Felt style={styles.card}>
        <Pill label={step.kicker} tone="light" />
        <Text style={[styles.title, condensed]}>{step.title}</Text>
        <View style={styles.art} key={i}>
          {step.art(art)}
        </View>
        <View style={styles.caption}>
          <Text style={styles.body}>{step.body}</Text>
        </View>
      </Felt>

      <View style={styles.footer}>
        {last ? (
          <>
            <BigButton label="Take the rating test" onPress={() => finish('/test')} />
            <Pressable onPress={() => finish('/')} hitSlop={12} accessibilityRole="button" style={styles.later}>
              <Text style={styles.laterText}>Look around first</Text>
            </Pressable>
          </>
        ) : (
          <BigButton label="Next" onPress={() => setI(i + 1)} />
        )}
        <Disclaimer />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.dim },
  dotOn: { width: 24, backgroundColor: lounge.zoneEdge },
  skip: { color: colors.muted, fontSize: type.body, fontWeight: '700' },
  card: { flex: 1, borderRadius: radius.lg, padding: space.md, gap: space.md, overflow: 'hidden' },
  title: { color: colors.text, fontSize: 46, lineHeight: 48, letterSpacing: 1 },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  caption: { backgroundColor: lounge.caption, borderRadius: radius.md, padding: space.md },
  body: { color: colors.text, fontSize: type.label, lineHeight: 25 },
  tiers: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  tierLabel: { color: colors.text, fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  footer: { gap: space.sm, paddingVertical: space.md },
  later: { alignSelf: 'center', paddingVertical: space.xs },
  laterText: { color: colors.felt, fontSize: type.body, fontWeight: '700' },
});
