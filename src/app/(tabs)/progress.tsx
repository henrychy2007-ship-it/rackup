import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Polygon } from 'react-native-svg';

import { SKILL_BRIEFS } from '@/content/ratingTest';
import { hasPro } from '@/core/entitlements';
import { TIERS, tierLabel, tierRank } from '@/core/tiers';
import { SKILLS } from '@/core/types';
import { todayLocal, useHomeData, type HomeData } from '@/features/home/useHomeData';
import { Felt } from '@/features/illustrations/Felt';
import { useEntitlement } from '@/features/purchases/EntitlementProvider';
import { TierMark } from '@/ui/components/TierMark';
import { Card, Lock, SectionTitle, Sparkline } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

export default function Progress() {
  const home = useHomeData();
  if (home.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const data = home.data;
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[styles.title, condensed]}>PROGRESS</Text>
        <RankLadder data={data} />
        <Trends data={data} />
        <Calendar days={data.tableDays} />
        <Achievements data={data} />
        <History data={data} />
      </ScrollView>
    </SafeAreaView>
  );
}

function RankLadder({ data }: { data: HomeData }) {
  const cur = data.rating?.tier ?? null;
  return (
    <Felt style={styles.ladder}>
      <Text style={styles.kicker}>RANK LADDER</Text>
      {[...TIERS].reverse().map((t) => {
        const here = cur === t.id;
        const reached = data.bestTier !== null && tierRank(data.bestTier) >= tierRank(t.id);
        return (
          <View key={t.id} style={[styles.rung, here && styles.rungHere]}>
            <View style={{ opacity: reached || here ? 1 : 0.35 }}>
              <TierMark tier={t.id} size={34} />
            </View>
            <Text style={[styles.rungName, condensed, !(reached || here) && { opacity: 0.5 }]}>{t.label.toUpperCase()}</Text>
            <Text style={[styles.rungMin, tabular]}>{t.id === 'master' ? '90+, all skills 75+' : `${t.min}+`}</Text>
            {here && <Text style={styles.youAreHere}>YOU</Text>}
          </View>
        );
      })}
      {!cur && <Text style={styles.feltNote}>Take the rating test to place yourself on the ladder.</Text>}
    </Felt>
  );
}

function Trends({ data }: { data: HomeData }) {
  const { state } = useEntitlement();
  const pro = hasPro(state);
  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title="Skill trends" />
      <Card style={{ gap: space.md }}>
        {SKILLS.map((s) => {
          const f = data.form[s];
          return (
            <View key={s} style={styles.trendRow}>
              <View style={{ width: 92 }}>
                <Text style={styles.trendName}>{SKILL_BRIEFS[s].name}</Text>
                <Text style={[styles.trendSub, tabular]}>{data.rating ? `Rated ${data.rating.skills[s]}` : 'Not rated'}</Text>
              </View>
              <View style={{ flex: 1, alignItems: 'center' }}>
                {pro ? <Sparkline values={f?.samples ?? []} width={140} /> : <View style={styles.blur} />}
              </View>
              <View style={{ width: 70, alignItems: 'flex-end' }}>
                <Text style={[styles.trendScore, tabular]}>{pro && f ? f.score : '—'}</Text>
                <Text style={styles.trendSub}>{pro && f ? `${tierLabel(f.tier)} pace` : 'form'}</Text>
              </View>
            </View>
          );
        })}
        {!pro ? (
          <Pressable onPress={() => router.push({ pathname: '/paywall', params: { source: 'hall_session' } })} style={styles.lockRow} accessibilityRole="button">
            <Lock size={14} color={colors.felt} />
            <Text style={styles.lockText}>See your practice trends with Pro</Text>
          </Pressable>
        ) : (
          <Text style={styles.note}>Form is the average of your last 5 drill scores per skill. Only a re-test changes your rank.</Text>
        )}
      </Card>
    </View>
  );
}

const shiftDay = (day: string, by: number) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const t = new Date(y, m - 1, d + by, 12);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};

function Calendar({ days }: { days: string[] }) {
  const today = todayLocal();
  const set = new Set(days);
  const [y, m, d] = today.split('-').map(Number) as [number, number, number];
  const dow = (new Date(y, m - 1, d, 12).getDay() + 6) % 7; // Monday = 0
  const start = shiftDay(today, -dow - 7 * 7);
  const weeks = Array.from({ length: 8 }, (_, w) => Array.from({ length: 7 }, (_, i) => shiftDay(start, w * 7 + i)));
  const count = weeks.flat().filter((x) => set.has(x)).length;
  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title={`Table days · ${count}`} />
      <Card style={{ gap: 6 }}>
        <View style={styles.calRow}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => (
            <Text key={i} style={styles.calHead}>
              {l}
            </Text>
          ))}
        </View>
        {weeks.map((wk) => (
          <View key={wk[0]} style={styles.calRow}>
            {wk.map((day) => (
              <View
                key={day}
                style={[styles.calCell, set.has(day) && styles.calOn, day === today && styles.calToday, day > today && { opacity: 0.25 }]}
              />
            ))}
          </View>
        ))}
      </Card>
    </View>
  );
}

function Medal({ unlocked }: { unlocked: boolean }) {
  const c = unlocked ? lounge.zoneEdge : colors.dim;
  return (
    <Svg width={40} height={44} viewBox="0 0 40 44">
      <Path d="M12 0 L20 14 L28 0" stroke={unlocked ? lounge.accent : colors.dim} strokeWidth={5} fill="none" />
      <Polygon points="20,10 33,17.5 33,32.5 20,40 7,32.5 7,17.5" fill={unlocked ? lounge.emeraldRaised : colors.card} stroke={c} strokeWidth={2.5} />
      <Polygon points="20,18 22.4,23 28,23.6 23.8,27.2 25,32.6 20,29.8 15,32.6 16.2,27.2 12,23.6 17.6,23" fill={c} />
    </Svg>
  );
}

function Achievements({ data }: { data: HomeData }) {
  const n = data.achievements.filter((a) => a.unlocked).length;
  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title={`Achievements · ${n}/${data.achievements.length}`} />
      <View style={styles.medals}>
        {data.achievements.map((a) => (
          <View key={a.id} style={[styles.medal, !a.unlocked && { opacity: 0.6 }]} accessibilityLabel={`${a.title}: ${a.detail}${a.unlocked ? ', unlocked' : ''}`}>
            <Medal unlocked={a.unlocked} />
            <Text style={styles.medalTitle} numberOfLines={2}>
              {a.title}
            </Text>
            <Text style={styles.medalDetail} numberOfLines={2}>
              {a.detail}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function History({ data }: { data: HomeData }) {
  if (data.history.length === 0) return null;
  return (
    <View style={{ gap: space.sm }}>
      <SectionTitle title="Rating tests" />
      <Card style={{ gap: space.sm }}>
        {data.history.map((r, i) => {
          const prev = data.history[i + 1];
          const delta = prev ? r.overall - prev.overall : null;
          return (
            <View key={r.createdAt} style={styles.histRow}>
              <TierMark tier={r.tier} size={30} />
              <View style={{ flex: 1 }}>
                <Text style={styles.histTier}>{tierLabel(r.tier)}</Text>
                <Text style={styles.trendSub}>{new Date(r.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={[styles.histScore, tabular]}>{r.overall}</Text>
              {delta !== null && (
                <Text style={[styles.delta, tabular, { color: delta >= 0 ? colors.felt : colors.outText }]}>
                  {delta >= 0 ? `+${delta}` : delta}
                </Text>
              )}
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { gap: space.md, padding: space.md, paddingBottom: space.xl },
  title: { color: colors.text, fontSize: 40, letterSpacing: 2 },
  kicker: { color: lounge.zoneEdge, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  note: { color: colors.muted, fontSize: 14, lineHeight: 20 },

  ladder: { borderRadius: radius.lg, padding: space.md, gap: 6, overflow: 'hidden' },
  rung: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6, paddingHorizontal: space.sm, borderRadius: 12 },
  rungHere: { backgroundColor: lounge.caption, borderWidth: 1, borderColor: lounge.zoneEdge },
  rungName: { color: colors.text, fontSize: 22, letterSpacing: 1, flex: 1 },
  rungMin: { color: colors.text, opacity: 0.7, fontSize: 13, fontWeight: '700' },
  youAreHere: { color: '#0E1013', backgroundColor: lounge.zoneEdge, fontSize: 11, fontWeight: '900', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  feltNote: { color: colors.text, opacity: 0.85, fontSize: 14, textAlign: 'center', marginTop: space.xs },

  trendRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  trendName: { color: colors.text, fontSize: type.body, fontWeight: '800' },
  trendSub: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  trendScore: { color: colors.text, fontSize: 24, fontWeight: '900' },
  blur: { width: 140, height: 36, borderRadius: 8, backgroundColor: colors.border },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', paddingTop: space.xs },
  lockText: { color: colors.felt, fontSize: type.body, fontWeight: '700' },

  calRow: { flexDirection: 'row', gap: 6 },
  calHead: { flex: 1, textAlign: 'center', color: colors.muted, fontSize: 12, fontWeight: '800' },
  calCell: { flex: 1, aspectRatio: 1, borderRadius: 6, backgroundColor: colors.border },
  calOn: { backgroundColor: colors.felt },
  calToday: { borderWidth: 2, borderColor: lounge.zoneEdge },

  medals: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  medal: { width: '31.5%', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.sm, alignItems: 'center', gap: 4 },
  medalTitle: { color: colors.text, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  medalDetail: { color: colors.muted, fontSize: 11, textAlign: 'center', lineHeight: 14 },

  histRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  histTier: { color: colors.text, fontSize: type.body, fontWeight: '800' },
  histScore: { color: colors.text, fontSize: 24, fontWeight: '900' },
  delta: { fontSize: 14, fontWeight: '900', width: 40, textAlign: 'right' },
});
