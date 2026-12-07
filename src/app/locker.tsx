import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { CLOTHS, PACK_GATES, packUnlocked, TITLES } from '@/core/rewards';
import { tierLabel } from '@/core/tiers';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { useHomeData } from '@/features/home/useHomeData';
import { useLocker } from '@/features/rewards/Locker';
import { ClothContext } from '@/features/table/bed';
import { TierMark } from '@/ui/components/TierMark';
import { Card, LevelBadge, Lock, SectionTitle } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

const sample = drillById('D06')!;

/** What levels and ranks give you, and what you have equipped. */
export default function LockerScreen() {
  const home = useHomeData();
  const locker = useLocker();
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const { level, bestTier } = home.data;
  const lv = level.level;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>‹ Back</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <LevelBadge level={lv} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, condensed]}>LOCKER</Text>
            <Text style={styles.muted}>Every level unlocks something. Equip it here.</Text>
          </View>
        </View>

        <SectionTitle title="Table cloth" />
        <View style={styles.grid}>
          {CLOTHS.map((c) => {
            const open = lv >= c.level;
            const on = locker.cloth.id === c.id;
            return (
              <Pressable
                key={c.id}
                disabled={!open}
                onPress={() => locker.equip({ cloth: c.id })}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: !open }}
                style={[styles.cloth, on && styles.on]}
              >
                <ClothContext.Provider value={c}>
                  <View style={{ opacity: open ? 1 : 0.35 }}>
                    <TableDiagram diagram={sample.diagram} width={92} animate={false} landscape />
                  </View>
                </ClothContext.Provider>
                <Text style={styles.itemName} numberOfLines={1}>
                  {c.name}
                </Text>
                <View style={styles.statusRow}>
                  {open ? <Text style={on ? styles.equipped : styles.muted}>{on ? 'Equipped' : 'Tap to equip'}</Text> : <LockLine text={`Level ${c.level}`} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <SectionTitle title="Card title" />
        <Card style={{ gap: 2, paddingVertical: space.xs }}>
          {TITLES.map((t) => {
            const open = lv >= t.level;
            const on = locker.title.id === t.id;
            return (
              <Pressable key={t.id} disabled={!open} onPress={() => locker.equip({ title: t.id })} style={styles.titleRow} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !open }}>
                <Text style={[styles.titleName, condensed, !open && { opacity: 0.4 }]}>{t.name.toUpperCase()}</Text>
                {open ? <Text style={on ? styles.equipped : styles.muted}>{on ? 'Equipped' : 'Equip'}</Text> : <LockLine text={`Level ${t.level}`} />}
              </Pressable>
            );
          })}
        </Card>
        <Text style={styles.muted}>Your title shows at the top of your rating card when you share it.</Text>

        <SectionTitle title="Drill packs" />
        <Card style={{ gap: space.sm }}>
          {PACK_GATES.map((g) => {
            const open = packUnlocked(g.tier, lv, bestTier);
            return (
              <View key={g.tier} style={styles.titleRow}>
                <TierMark tier={g.tier} size={28} />
                <Text style={[styles.packName, !open && { opacity: 0.5 }]}>{tierLabel(g.tier)} pack · 6 drills</Text>
                {open ? <Text style={styles.equipped}>Open</Text> : <LockLine text={`Lv ${g.level}${g.rank ? ` or ${tierLabel(g.rank)}` : ''}`} />}
              </View>
            );
          })}
        </Card>
        <Text style={[styles.muted, tabular]}>
          You are level {lv}. {level.needed - level.into} XP to level {lv + 1}.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function LockLine({ text }: { text: string }) {
  return (
    <View style={styles.lockLine}>
      <Lock size={12} color={colors.muted} />
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.sm },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { gap: space.md, paddingBottom: space.xl },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { color: colors.text, fontSize: 36, letterSpacing: 2 },
  muted: { color: colors.muted, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cloth: { width: '31.5%', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border, padding: space.sm, alignItems: 'center', gap: 4 },
  on: { borderColor: lounge.zoneEdge },
  itemName: { color: colors.text, fontSize: 13, fontWeight: '800' },
  statusRow: { minHeight: 18 },
  equipped: { color: lounge.zoneEdge, fontSize: 13, fontWeight: '800' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingVertical: space.sm },
  titleName: { color: colors.text, fontSize: 20, letterSpacing: 1 },
  packName: { color: colors.text, fontSize: type.body, fontWeight: '700', flex: 1 },
  lockLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
