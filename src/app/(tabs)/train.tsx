import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DRILLS, drillById, TAG_LABELS, TAG_ORDER } from '@/content/drills';
import { PROGRAMS, programStatus, recommendedProgram, type Program } from '@/core/programs';
import type { DrillTag } from '@/core/sessionPlan';
import { TIERS, tierLabel } from '@/core/tiers';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { openDrill, useDrillLock } from '@/features/drills/useDrillAccess';
import { useHomeData, type HomeData } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { useProgramActions } from '@/features/programs/useProgramActions';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { TierMark } from '@/ui/components/TierMark';
import { Bar, Lock, SectionTitle, Stars } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

export default function Train() {
  const home = useHomeData();
  const [tag, setTag] = useState<DrillTag | null>(null);
  const { width } = useWindowDimensions();
  const lockFor = useDrillLock(home.status === 'ready' ? home.data.level.level : 1, home.status === 'ready' ? home.data.bestTier : null);
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const data = home.data;
  const shown = tag ? DRILLS.filter((d) => d.tag === tag) : DRILLS;
  const cardW = (width - space.md * 2 - space.sm) / 2;
  const recommended = recommendedProgram(data.rating?.tier ?? null);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[styles.title, condensed]}>TRAIN</Text>

        <SectionTitle title="Programs" />
        <Text style={styles.muted}>4 weeks, 2 table days a week. Each session is 3 drills picked to move you up one rank.</Text>
        {PROGRAMS.map((p) => (
          <ProgramCard key={p.id} program={p} data={data} recommended={p.id === recommended.id} />
        ))}

        <SectionTitle title="Drill library" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Filter label="All" active={tag === null} onPress={() => setTag(null)} />
          {TAG_ORDER.map((t) => (
            <Filter key={t} label={TAG_LABELS[t]} active={tag === t} onPress={() => setTag(t)} />
          ))}
        </ScrollView>
        {TIERS.map((t) => {
          const list = shown.filter((d) => d.tier === t.id);
          if (list.length === 0) return null;
          const packLock = lockFor({ ...list[0]!, testLayout: false });
          return (
            <View key={t.id} style={{ gap: space.sm }}>
              <View style={styles.tierHead}>
                <TierMark tier={t.id} size={30} />
                <Text style={[styles.tierTitle, condensed]}>{t.label.toUpperCase()}</Text>
                {packLock.kind === 'pack' ? (
                  <View style={styles.packLock}>
                    <Lock size={12} color={colors.muted} />
                    <Text style={styles.packLockText}>{packLock.label}</Text>
                  </View>
                ) : (
                  <Text style={styles.best}>{list.length} drills</Text>
                )}
              </View>
              <View style={styles.grid}>
                {list.map((d) => {
                  const lock = lockFor(d);
                  const best = data.bests[d.id];
                  return (
                    <Pressable
                      key={d.id}
                      onPress={() => openDrill(d, lock)}
                      accessibilityRole="button"
                      accessibilityLabel={`${d.name}${lock.kind === 'open' ? '' : ', locked'}`}
                      style={({ pressed }) => [styles.drill, { width: cardW }, pressed && { opacity: 0.85 }]}
                    >
                      <Felt dark style={styles.drillArt}>
                        <TableDiagram diagram={d.diagram} width={cardW - space.md * 2} animate={false} landscape />
                        {lock.kind !== 'open' && (
                          <View style={styles.lockBadge}>
                            <Lock size={12} color="#0E1013" />
                            <Text style={styles.lockText}>{lock.kind === 'pro' ? 'PRO' : 'LOCKED'}</Text>
                          </View>
                        )}
                      </Felt>
                      <View style={styles.drillInfo}>
                        <Text style={styles.drillTag}>
                          {d.scoring === 'run' ? 'RUN-OUT' : TAG_LABELS[d.tag].toUpperCase()} · {String(d.number).padStart(2, '0')}
                        </Text>
                        <Text style={[styles.drillName, condensed]} numberOfLines={2}>
                          {d.name.toUpperCase()}
                        </Text>
                        <View style={styles.rowBetween}>
                          <Stars count={best?.stars ?? 0} size={14} />
                          <Text style={[styles.best, tabular]}>{best ? `Best ${best.best}` : d.rated ? 'New' : 'Bonus'}</Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
        <Text style={styles.muted}>Stars: 50+ is one, 70+ two, 90+ three. Every star is worth 25 XP. Higher packs unlock as you level up or rank up.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProgramCard({ program, data, recommended }: { program: Program; data: HomeData; recommended: boolean }) {
  const { pro, play } = useProgramActions();
  const active = data.program?.program.id === program.id ? data.program.status : null;
  const st = active ?? programStatus(program, 0);
  const preview = (st.next ?? program.sessions[0]!).map((id) => drillById(id)).filter((d) => d !== undefined);
  const label = !pro ? 'Start free trial to begin' : active?.complete ? 'Run it again' : active ? `Continue · session ${st.done + 1}` : 'Start program';

  return (
    <Felt style={styles.program}>
      <View style={styles.programHead}>
        <TierMark tier={program.from} size={40} />
        <Text style={styles.arrow}>→</Text>
        <TierMark tier={program.to} size={40} />
        <View style={{ flex: 1 }} />
        {recommended && <Pill label="For you" tone="zone" />}
        {active && !active.complete && <Pill label="Active" tone="light" />}
      </View>
      <Text style={[styles.programTitle, condensed]}>
        {tierLabel(program.from).toUpperCase()} TO {tierLabel(program.to).toUpperCase()}
      </Text>
      <Text style={styles.programPitch}>{program.pitch}</Text>

      <View style={styles.weeks}>
        {program.focus.map((f, i) => {
          const current = active && !active.complete && active.week === i + 1;
          const done = active && (active.complete || active.week > i + 1);
          return (
            <View key={f} style={[styles.week, current && styles.weekCurrent, done && styles.weekDone]}>
              <Text style={[styles.weekNum, condensed]}>WK {i + 1}</Text>
              <Text style={styles.weekFocus} numberOfLines={2}>
                {f}
              </Text>
            </View>
          );
        })}
      </View>

      {active && (
        <View style={{ gap: 6 }}>
          <Text style={[styles.programPitch, tabular]}>
            {st.done} of {st.total} sessions
          </Text>
          <Bar value={st.done / st.total} color={lounge.zoneEdge} />
        </View>
      )}

      <Text style={styles.kicker}>{active && !active.complete ? 'NEXT SESSION' : 'SESSION 1'}</Text>
      <View style={styles.previewRow}>
        {preview.map((d, i) => (
          <View key={d.id + i} style={styles.previewItem}>
            <View style={styles.previewArt}>
              <TableDiagram diagram={d.diagram} width={56} animate={false} />
            </View>
            <Text style={styles.previewName} numberOfLines={2}>
              {d.name}
            </Text>
          </View>
        ))}
      </View>
      <BigButton label={label} onPress={() => play(program.id)} />
    </Felt>
  );
}

function Filter({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.filter, active && styles.filterActive]}>
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { gap: space.md, padding: space.md, paddingBottom: space.xl },
  title: { color: colors.text, fontSize: 40, letterSpacing: 2 },
  muted: { color: colors.muted, fontSize: type.body, lineHeight: 22 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: lounge.zoneEdge, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },

  program: { borderRadius: radius.lg, padding: space.md, gap: space.md, overflow: 'hidden' },
  programHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  arrow: { color: colors.text, fontSize: 22, fontWeight: '900' },
  programTitle: { color: colors.text, fontSize: 30, lineHeight: 32, letterSpacing: 1 },
  programPitch: { color: colors.text, fontSize: type.body, lineHeight: 22, opacity: 0.9 },
  weeks: { flexDirection: 'row', gap: 6 },
  week: { flex: 1, backgroundColor: lounge.caption, borderRadius: 10, padding: 8, gap: 2, borderWidth: 1, borderColor: 'transparent' },
  weekCurrent: { borderColor: lounge.zoneEdge },
  weekDone: { opacity: 0.55 },
  weekNum: { color: lounge.zoneEdge, fontSize: 14, letterSpacing: 1 },
  weekFocus: { color: colors.text, fontSize: 12, fontWeight: '700' },
  previewRow: { flexDirection: 'row', gap: space.sm },
  previewItem: { flex: 1, alignItems: 'center', gap: 4 },
  previewArt: { borderRadius: 6, overflow: 'hidden' },
  previewName: { color: colors.text, fontSize: 12, fontWeight: '800', textAlign: 'center' },

  filters: { gap: space.sm },
  filter: { borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 8 },
  filterActive: { backgroundColor: colors.text, borderColor: colors.text },
  filterText: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  filterTextActive: { color: '#0E1013' },
  tierHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  tierTitle: { color: colors.text, fontSize: 22, letterSpacing: 1, flex: 1 },
  packLock: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  packLockText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  drill: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  drillArt: { padding: space.md, alignItems: 'center' },
  lockBadge: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.text, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  lockText: { color: '#0E1013', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  drillInfo: { padding: space.sm + 2, gap: 4 },
  drillTag: { color: colors.muted, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  drillName: { color: colors.text, fontSize: 18, lineHeight: 20, letterSpacing: 0.5, minHeight: 40 },
  best: { color: colors.muted, fontSize: 12, fontWeight: '700' },
});
