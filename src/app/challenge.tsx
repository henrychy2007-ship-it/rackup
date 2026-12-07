import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { outcome, parseChallenge, recordResult, type Challenge } from '@/core/challenge';
import { tierLabel } from '@/core/tiers';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { challengeKey, getFriends, getIncoming, getPlayer, saveFriends, saveIncoming } from '@/features/friends/store';
import { Felt } from '@/features/illustrations/Felt';
import { BigButton } from '@/ui/components/BigButton';
import { Pill } from '@/ui/components/Pill';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

type State = { kind: 'loading' } | { kind: 'bad' } | { kind: 'self' } | { kind: 'challenge'; c: Challenge } | { kind: 'reply'; c: Challenge };

/** Opened from a shared link: a new challenge, or a friend's reply to yours. */
export default function ChallengeScreen() {
  const params = useLocalSearchParams();
  const db = useSQLiteContext();
  const { width } = useWindowDimensions();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    (async () => {
      const c = parseChallenge(params, (id) => drillById(id) !== undefined);
      if (!c) return setState({ kind: 'bad' });
      const me = await getPlayer(db);
      if (c.code === me.code) return setState({ kind: 'self' });
      if (c.vs !== undefined) {
        // Their reply: my score was c.vs, theirs is c.score. Record once per link.
        const seen = await getIncoming(db);
        if (!seen.some((x) => x.reply && challengeKey(x) === challengeKey(c))) {
          await saveFriends(db, recordResult(await getFriends(db), c.code, c.from, c.vs, c.score, Date.now()));
          await saveIncoming(db, [...seen, { ...c, reply: true, myScore: c.vs }]);
        }
        return setState({ kind: 'reply', c });
      }
      const list = await getIncoming(db);
      if (!list.some((x) => !x.reply && challengeKey(x) === challengeKey(c))) await saveIncoming(db, [...list, c]);
      const friends = await getFriends(db);
      if (!friends.some((f) => f.code === c.code)) {
        await saveFriends(db, [...friends, { code: c.code, name: c.from, wins: 0, losses: 0, draws: 0, lastAt: Date.now() }]);
      }
      setState({ kind: 'challenge', c });
    })();
    // Params are read once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db]);

  const home = () => router.replace('/');
  if (state.kind === 'loading') return <SafeAreaView style={styles.screen} />;
  if (state.kind === 'bad' || state.kind === 'self') {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.body}>{state.kind === 'self' ? "That's your own challenge. Send it to a friend instead." : 'This challenge link looks broken.'}</Text>
        <BigButton label="Go home" onPress={home} />
      </SafeAreaView>
    );
  }

  const c = state.c;
  const drill = drillById(c.drillId)!;
  if (state.kind === 'reply') {
    const res = outcome(c.vs!, c.score);
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <Felt style={styles.hero}>
          <Pill label="Challenge result" tone="light" />
          <Text style={[styles.title, condensed]}>{res === 'win' ? 'YOU WIN.' : res === 'loss' ? `${c.from.toUpperCase()} WINS.` : 'DEAD EVEN.'}</Text>
          <Text style={styles.body}>{drill.name}</Text>
          <View style={styles.vsRow}>
            <Score label="You" value={c.vs!} hi={res === 'win'} />
            <Text style={styles.vs}>vs</Text>
            <Score label={c.from} value={c.score} hi={res === 'loss'} />
          </View>
        </Felt>
        <BigButton label="Rematch: play it again" onPress={() => router.replace({ pathname: '/session', params: { drill: drill.id } })} />
        <BigButton label="See friends" variant="neutral" onPress={() => router.replace('/friends')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <Felt style={styles.hero}>
        <Pill label={`${tierLabel(drill.tier)} · challenge`} tone="light" />
        <Text style={[styles.title, condensed]}>{c.from.toUpperCase()} CHALLENGES YOU</Text>
        <Text style={styles.body}>
          Beat <Text style={[styles.big, tabular]}>{c.score}</Text> on {drill.name}.
        </Text>
        <View style={styles.art}>
          <TableDiagram diagram={drill.diagram} width={Math.min(width - space.md * 4, 300)} landscape />
        </View>
      </Felt>
      <BigButton label="Accept: play it now" onPress={() => router.replace({ pathname: '/session', params: { drill: drill.id, challenge: challengeKey(c) } })} />
      <BigButton label="Watch the shot first" variant="neutral" onPress={() => router.push({ pathname: '/watch/[id]', params: { id: drill.id } })} />
    </SafeAreaView>
  );
}

function Score({ label, value, hi }: { label: string; value: number; hi: boolean }) {
  return (
    <View style={styles.score}>
      <Text style={[styles.scoreValue, tabular, hi && { color: lounge.zoneEdge }]}>{value}</Text>
      <Text style={styles.scoreLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.md, gap: space.md, justifyContent: 'center' },
  hero: { borderRadius: radius.lg, padding: space.md, gap: space.sm, overflow: 'hidden' },
  title: { color: colors.text, fontSize: 40, lineHeight: 42, letterSpacing: 1 },
  body: { color: colors.text, fontSize: type.label, lineHeight: 26 },
  big: { fontSize: 28, fontWeight: '900', color: lounge.zoneEdge },
  art: { alignItems: 'center', paddingVertical: space.sm },
  vsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.lg, paddingVertical: space.md },
  vs: { color: colors.text, opacity: 0.6, fontSize: type.label, fontWeight: '800' },
  score: { alignItems: 'center', minWidth: 90 },
  scoreValue: { color: colors.text, fontSize: 52, fontWeight: '900' },
  scoreLabel: { color: colors.text, opacity: 0.8, fontSize: type.body, fontWeight: '700' },
});
