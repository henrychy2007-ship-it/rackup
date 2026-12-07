import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polygon } from 'react-native-svg';

import { DRILLS } from '@/content/drills';
import type { Drill } from '@/core/drills';
import { TIERS } from '@/core/tiers';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { Felt } from '@/features/illustrations/Felt';
import { StrikeBall } from '@/features/illustrations/StrikeBall';
import { TierMark } from '@/ui/components/TierMark';
import { Card, SectionTitle } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, type } from '@/ui/theme';

const BASICS = [
  { title: 'Centre ball', x: 0, y: 0, drill: 'D01', line: 'The straight stroke everything is built on.' },
  { title: 'Stop shot', x: 0, y: -0.3, drill: 'D04', line: 'Kill the cue ball dead on contact.' },
  { title: 'Draw', x: 0, y: -0.6, drill: 'D05', line: 'Pull the cue ball back toward you.' },
  { title: 'Follow', x: 0, y: 0.6, drill: 'D06', line: 'Roll forward after contact.' },
  { title: 'Stun', x: 0, y: -0.15, drill: 'D07', line: 'Send it off square on the tangent line.' },
] as const;

const watch = (id: string) => router.push({ pathname: '/watch/[id]', params: { id } });

function PlayBadge() {
  return (
    <View style={styles.play}>
      <Svg width={14} height={14} viewBox="0 0 14 14">
        <Polygon points="3,1 13,7 3,13" fill="#0E1013" />
      </Svg>
    </View>
  );
}

export default function Learn() {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[styles.title, condensed]}>LEARN</Text>
        <Felt style={styles.hero}>
          <Text style={styles.kicker}>FREE FOR EVERYONE</Text>
          <Text style={[styles.heroTitle, condensed]}>WATCH EVERY SHOT</Text>
          <Text style={styles.heroSub}>
            {DRILLS.length} shot-by-shot videos, from your first straight pot to a ten-ball run. Watch on the bus, then play it at the table.
          </Text>
        </Felt>

        <SectionTitle title="Cue ball basics" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {BASICS.map((b) => (
            <Pressable key={b.title} onPress={() => watch(b.drill)} accessibilityRole="button" style={({ pressed }) => [styles.basic, pressed && { opacity: 0.85 }]}>
              <StrikeBall x={b.x} y={b.y} size={96} />
              <Text style={[styles.basicTitle, condensed]}>{b.title.toUpperCase()}</Text>
              <Text style={styles.basicLine}>{b.line}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <SectionTitle title="How to read the drawings" />
        <Card style={{ gap: space.sm }}>
          <Legend color={lounge.objectPath} text="Yellow line: where the object ball goes." />
          <Legend color={lounge.cuePath} text="White line: where the cue ball goes." />
          <Legend color="#FFFFFF" dashed text="Dashed circle: where the cue ball should stop. Numbers give the order." />
          <Legend color={lounge.zoneEdge} fill text="Yellow area: your target zone." />
          <Text style={styles.muted}>Positions are in diamonds: across from the left rail, then up from the foot rail (the end you break toward).</Text>
        </Card>

        {TIERS.map((t) => {
          const list = DRILLS.filter((d) => d.tier === t.id);
          return (
            <View key={t.id} style={{ gap: space.sm }}>
              <View style={styles.tierHead}>
                <TierMark tier={t.id} size={30} />
                <Text style={[styles.tierTitle, condensed]}>{t.label.toUpperCase()}</Text>
                <Text style={styles.muted}>{list.length} videos</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {list.map((d) => (
                  <VideoCard key={d.id} drill={d} />
                ))}
              </ScrollView>
            </View>
          );
        })}
        <Text style={styles.muted}>Real filmed coaching videos will sit next to these as they are recorded.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function VideoCard({ drill }: { drill: Drill }) {
  const shots = drill.diagram.rack?.balls.length ?? 1;
  return (
    <Pressable onPress={() => watch(drill.id)} accessibilityRole="button" accessibilityLabel={`Watch ${drill.name}`} style={({ pressed }) => [styles.video, pressed && { opacity: 0.85 }]}>
      <Felt dark style={styles.videoArt}>
        <TableDiagram diagram={drill.diagram} width={150} animate={false} landscape />
        <PlayBadge />
      </Felt>
      <View style={{ padding: space.sm, gap: 2 }}>
        <Text style={styles.videoName} numberOfLines={1}>
          {drill.name}
        </Text>
        <Text style={styles.videoMeta}>{shots > 1 ? `Run-out · ${shots} shots` : drill.coach.coverLabel.toLowerCase()}</Text>
      </View>
    </Pressable>
  );
}

function Legend({ color, text, dashed, fill }: { color: string; text: string; dashed?: boolean; fill?: boolean }) {
  return (
    <View style={styles.legend}>
      <Svg width={28} height={16}>
        {fill ? (
          <Circle cx={14} cy={8} r={7} fill="rgba(250,204,21,0.22)" stroke={color} strokeWidth={1.5} strokeDasharray="3 2" />
        ) : dashed ? (
          <Circle cx={14} cy={8} r={6} fill="none" stroke={color} strokeWidth={1.5} strokeDasharray="2 2" />
        ) : (
          <Polygon points="2,7 22,7 22,4 27,8 22,12 22,9 2,9" fill={color} />
        )}
      </Svg>
      <Text style={styles.legendText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { gap: space.md, padding: space.md, paddingBottom: space.xl },
  title: { color: colors.text, fontSize: 40, letterSpacing: 2 },
  kicker: { color: lounge.zoneEdge, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  hero: { borderRadius: radius.lg, padding: space.md, gap: space.sm, overflow: 'hidden' },
  heroTitle: { color: colors.text, fontSize: 36, lineHeight: 38, letterSpacing: 1 },
  heroSub: { color: colors.text, fontSize: type.body, lineHeight: 22, opacity: 0.9 },
  basic: { width: 150, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.sm, alignItems: 'center', gap: 4 },
  basicTitle: { color: colors.text, fontSize: 18, letterSpacing: 1 },
  basicLine: { color: colors.muted, fontSize: 12, textAlign: 'center', lineHeight: 16 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  legendText: { color: colors.text, fontSize: 14, flex: 1, lineHeight: 19 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  tierHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  tierTitle: { color: colors.text, fontSize: 22, letterSpacing: 1, flex: 1 },
  video: { width: 182, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  videoArt: { padding: space.md, alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', alignSelf: 'center', top: '50%', marginTop: -6, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(250,204,21,0.92)', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  videoName: { color: colors.text, fontSize: 14, fontWeight: '800' },
  videoMeta: { color: colors.muted, fontSize: 12 },
});
