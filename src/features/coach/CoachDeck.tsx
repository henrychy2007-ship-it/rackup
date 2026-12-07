import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { drillBadge, NOT_RATED_COPY } from '@/content/drills';
import type { Drill } from '@/core/drills';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { Felt } from '@/features/illustrations/Felt';
import { SideOnCue } from '@/features/illustrations/SideOnCue';
import { StrikeBall } from '@/features/illustrations/StrikeBall';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

const SPIN_TITLE = { none: 'CENTRE STRIKE', stop: 'STOP STRIKE', backspin: 'DRAW STRIKE', topspin: 'FOLLOW STRIKE', stun: 'STUN STRIKE' } as const;

/**
 * Swipeable coaching deck for one drill: cover, strike zone, mechanics, follow-through, target.
 * Each page is drawn in-app on felt; only the cover's path animates (once).
 */
export function CoachDeck({ drill, height = 600 }: { drill: Drill; height?: number }) {
  const { width } = useWindowDimensions();
  const pageW = width - space.md * 2;
  const [page, setPage] = useState(0);
  const c = drill.coach;
  const tipY = drill.tip?.y ?? 0;
  const art = pageW - space.lg * 2;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / pageW);
    if (p !== page) setPage(p);
  };

  const pages: ReactNode[] = [
    // Cover
    <Page key="cover" w={pageW} h={height}>
      <View style={styles.coverHead}>
        <View style={styles.badges}>
          <Pill label={drillBadge(drill)} tone="light" />
          {!drill.rated && <Pill label={NOT_RATED_COPY} tone="muted" />}
          {drill.testLayout && <Pill label="Test layout" tone="emerald" />}
        </View>
        <Text style={[styles.coverTitle, condensed]}>{drill.name.toUpperCase()}</Text>
        <Text style={styles.hook}>{c.hook}</Text>
      </View>
      <View style={styles.center}>
        <TableDiagram diagram={drill.diagram} width={Math.min(art * 0.72, (height - 230) / 1.82)} />
        <View style={styles.floatChip}>
          <Text style={[styles.floatChipText, condensed]}>{c.coverLabel}</Text>
        </View>
      </View>
    </Page>,

    // Step 01: strike zone
    <Page key="strike" w={pageW} h={height}>
      <StepTitle n={1} title="THE STRIKE ZONE" />
      <View style={styles.center}>
        <StrikeBall x={drill.tip?.x ?? 0} y={tipY} size={Math.min(art * 0.75, 220)} />
      </View>
      <View style={styles.chipRow}>
        <LabelChip label="Bridge hand" value={c.bridge} />
        <Pill label={SPIN_TITLE[c.spin]} tone="light" />
      </View>
      <Caption text={c.strikeCaption} />
    </Page>,

    // Step 02: mechanics
    <Page key="mech" w={pageW} h={height} dark>
      <StepTitle n={2} title="THE MECHANICS" />
      <View style={styles.center}>
        <View style={styles.scene}>
          <SideOnCue spin={c.spin} phase="contact" tipY={tipY} width={art} />
        </View>
      </View>
      <View style={styles.chipRow}>
        <LabelChip label="The ball" value={c.mechanicsTitle} />
      </View>
      <Caption text={c.mechanicsCaption} />
    </Page>,

    // Step 03: follow-through
    <Page key="through" w={pageW} h={height}>
      <StepTitle n={3} title="FOLLOW-THROUGH" />
      <Panel label="THE CUE · SIDE ON" chip={c.throughChip}>
        <SideOnCue spin={c.spin} phase="through" tipY={tipY} width={art * 0.8} label=" " />
      </Panel>
      <Panel label="THE CUE BALL · OVERHEAD">
        <View style={styles.overheadMini}>
          <TableDiagram diagram={drill.diagram} width={art * 0.8} animate={false} landscape />
        </View>
      </Panel>
      <Caption text={c.throughCaption} />
    </Page>,

    // Step 04: target
    <Page key="target" w={pageW} h={height}>
      <StepTitle n={4} title="YOUR TARGET" />
      <View style={styles.center}>
        <TableDiagram diagram={drill.diagram} width={Math.min(art * 0.55, (height - 260) / 1.82)} animate={false} />
      </View>
      <View style={styles.chipRow}>
        {drill.diagram.zone && <Pill label="Target zone" tone="zone" />}
        <Pill label={`${drill.shots} shots`} tone="light" />
        <Pill label="★ 50  ★★ 70  ★★★ 90" tone="emerald" />
      </View>
      <Caption text={c.targetCaption} />
    </Page>,
  ];

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={{ width: pageW }}
        accessibilityLabel={`${drill.name} coaching, ${pages.length} pages`}
      >
        {pages}
      </ScrollView>
      <View style={styles.dots}>
        {pages.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

function Page({ children, w, h, dark }: { children: ReactNode; w: number; h: number; dark?: boolean }) {
  return (
    <Felt dark={dark} style={[styles.page, { width: w, height: h }]}>
      <View style={styles.pageInner}>{children}</View>
    </Felt>
  );
}

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <View style={styles.stepHead}>
      <Text style={styles.stepNum}>STEP {String(n).padStart(2, '0')}</Text>
      <Text style={[styles.stepTitle, condensed]}>{title}</Text>
      <View style={styles.underline} />
    </View>
  );
}

function LabelChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.labelChip}>
      <Text style={styles.labelChipSmall}>{label.toUpperCase()}</Text>
      <Text style={[styles.labelChipValue, condensed]}>{value}</Text>
    </View>
  );
}

function Caption({ text }: { text: string }) {
  return (
    <View style={styles.caption}>
      <Text style={styles.captionText}>{text}</Text>
    </View>
  );
}

function Panel({ label, chip, children }: { label: string; chip?: string; children: ReactNode }) {
  return (
    <View style={styles.panel}>
      <View style={styles.panelHead}>
        <Text style={styles.panelLabel}>{label}</Text>
        {chip && (
          <View style={styles.panelChip}>
            <Text style={[styles.panelChipText, condensed]}>{chip}</Text>
          </View>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { borderRadius: radius.lg },
  pageInner: { flex: 1, padding: space.lg, gap: space.md, justifyContent: 'space-between' },
  coverHead: { gap: space.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  coverTitle: { color: colors.text, fontSize: 40, lineHeight: 42, letterSpacing: 0.3 },
  hook: { color: colors.text, fontSize: type.label, fontStyle: 'italic', opacity: 0.9 },
  center: { alignItems: 'center', justifyContent: 'center', flexShrink: 1 },
  floatChip: {
    position: 'absolute',
    bottom: 14,
    backgroundColor: '#111317EE',
    borderLeftWidth: 4,
    borderLeftColor: lounge.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 4,
  },
  floatChipText: { color: colors.text, fontSize: 17, letterSpacing: 0.5 },
  stepHead: { gap: 2 },
  stepNum: { color: colors.text, opacity: 0.8, fontSize: 14, fontWeight: '800', letterSpacing: 2 },
  stepTitle: { color: colors.text, fontSize: 34, letterSpacing: 0.3 },
  underline: { width: 28, height: 3, backgroundColor: lounge.accent, borderRadius: 2, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  labelChip: {
    backgroundColor: '#111317EE',
    borderLeftWidth: 4,
    borderLeftColor: lounge.accent,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  labelChipSmall: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  labelChipValue: { color: colors.text, fontSize: 20 },
  caption: { backgroundColor: lounge.caption, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 12 },
  captionText: { color: colors.text, fontSize: type.body + 1, fontWeight: '700', lineHeight: 23, textAlign: 'center' },
  scene: { borderRadius: radius.md, overflow: 'hidden' },
  panel: { alignItems: 'center', backgroundColor: '#0F1114', borderRadius: radius.md, padding: space.sm, gap: space.xs, borderWidth: 1, borderColor: '#2A2E35' },
  panelHead: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  panelLabel: { color: colors.text, opacity: 0.85, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  panelChip: { backgroundColor: '#22C55E', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  panelChipText: { color: '#06210F', fontSize: 14 },
  overheadMini: { alignItems: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: space.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { width: 22, backgroundColor: colors.felt },
});
