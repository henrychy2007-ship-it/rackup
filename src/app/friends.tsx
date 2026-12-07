import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { addFriend, isPlayerCode, type Friend } from '@/core/challenge';
import { useFocusQuery } from '@/db/hooks';
import { TableDiagram } from '@/features/drills/TableDiagram';
import { challengeKey, getFriends, getIncoming, getPlayer, saveFriends, setPlayerName, type Incoming, type Player } from '@/features/friends/store';
import { Felt } from '@/features/illustrations/Felt';
import { BigButton } from '@/ui/components/BigButton';
import { Card, SectionTitle } from '@/ui/kit';
import { colors, condensed, lounge, radius, space, tabular, type } from '@/ui/theme';

interface Data {
  me: Player;
  friends: Friend[];
  pending: Incoming[];
}

const load = async (db: ReturnType<typeof useSQLiteContext>): Promise<Data> => {
  const [me, friends, incoming] = await Promise.all([getPlayer(db), getFriends(db), getIncoming(db)]);
  return { me, friends: [...friends].sort((a, b) => b.lastAt - a.lastAt), pending: incoming.filter((c) => !c.reply && c.myScore === undefined).reverse() };
};

/** Friend codes and challenges. Chat and area rankings come with the beta server. */
export default function Friends() {
  const db = useSQLiteContext();
  const [rev, setRev] = useState(0);
  const q = useFocusQuery(load, String(rev));
  const [name, setName] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [friendName, setFriendName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = useCallback(() => setRev((r) => r + 1), []);
  if (q.status === 'loading') return <SafeAreaView style={styles.screen} />;
  const { me, friends, pending } = q.data;

  const saveName = async () => {
    if (name === null) return;
    await setPlayerName(db, name);
    setName(null);
    refresh();
  };
  const add = async () => {
    const c = code.trim().toUpperCase();
    if (!isPlayerCode(c)) return setMsg('Codes look like RK-7Q4M2X.');
    if (c === me.code) return setMsg("That's your own code.");
    await saveFriends(db, addFriend(friends, c, friendName, Date.now()));
    setCode('');
    setFriendName('');
    setMsg('Added. Finish any drill and tap Challenge to send them a score to beat.');
    refresh();
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>‹ Back</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, condensed]}>FRIENDS</Text>

        <Felt style={styles.me}>
          <Text style={styles.kicker}>YOUR PLAYER CODE</Text>
          <Text style={[styles.code, tabular]} selectable>
            {me.code}
          </Text>
          {name === null ? (
            <Pressable onPress={() => setName(me.name)} accessibilityRole="button">
              <Text style={styles.meName}>{me.name ? `Shown as ${me.name} · edit` : 'Set the name friends see ›'}</Text>
            </Pressable>
          ) : (
            <View style={styles.row}>
              <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.dim} style={[styles.input, { flex: 1 }]} maxLength={24} autoFocus onSubmitEditing={saveName} />
              <BigButton label="Save" onPress={saveName} />
            </View>
          )}
        </Felt>

        {pending.length > 0 && (
          <>
            <SectionTitle title={`Challenges for you · ${pending.length}`} />
            {pending.map((c) => {
              const d = drillById(c.drillId);
              if (!d) return null;
              return (
                <Card key={challengeKey(c)} style={styles.challenge} onPress={() => router.push({ pathname: '/session', params: { drill: d.id, challenge: challengeKey(c) } })}>
                  <TableDiagram diagram={d.diagram} width={44} animate={false} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{c.from} challenges you</Text>
                    <Text style={[styles.muted, tabular]}>
                      Beat {c.score} on {d.name}
                    </Text>
                  </View>
                  <Text style={styles.play}>Play ›</Text>
                </Card>
              );
            })}
          </>
        )}

        <SectionTitle title={`Your friends · ${friends.length}`} />
        {friends.length === 0 ? (
          <Text style={styles.muted}>
            No friends yet. Finish any drill and tap Challenge to send a link on WhatsApp, WeChat or anywhere. Whoever opens it is added here.
          </Text>
        ) : (
          <Card style={{ gap: space.sm }}>
            {friends.map((f) => (
              <View key={f.code} style={styles.friend}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{f.name.slice(0, 1).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{f.name}</Text>
                  <Text style={styles.muted}>{f.code}</Text>
                </View>
                <Text style={[styles.record, tabular]}>
                  {f.wins}-{f.losses}
                  {f.draws ? `-${f.draws}` : ''}
                </Text>
              </View>
            ))}
            <Text style={styles.muted}>Head-to-head: your wins - losses in challenges.</Text>
          </Card>
        )}

        <SectionTitle title="Add by code" />
        <Card style={{ gap: space.sm }}>
          <TextInput value={code} onChangeText={setCode} placeholder="RK-XXXXXX" placeholderTextColor={colors.dim} autoCapitalize="characters" style={styles.input} />
          <TextInput value={friendName} onChangeText={setFriendName} placeholder="Their name" placeholderTextColor={colors.dim} style={styles.input} maxLength={24} />
          <BigButton label="Add friend" onPress={add} disabled={!code.trim()} />
          {msg && <Text style={styles.muted}>{msg}</Text>}
        </Card>
        <Text style={styles.muted}>Chat and rankings against players near you are coming with the beta.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.sm },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { gap: space.md, paddingBottom: space.xl },
  title: { color: colors.text, fontSize: 40, letterSpacing: 2 },
  kicker: { color: lounge.zoneEdge, fontSize: 12, fontWeight: '900', letterSpacing: 1.5 },
  me: { borderRadius: radius.lg, padding: space.md, gap: space.sm, overflow: 'hidden' },
  code: { color: colors.text, fontSize: 36, fontWeight: '900', letterSpacing: 3 },
  meName: { color: colors.text, opacity: 0.85, fontSize: type.body, fontWeight: '700' },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  input: { backgroundColor: colors.bg, color: colors.text, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, paddingVertical: 12, fontSize: type.body },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderColor: lounge.zoneEdge },
  rowTitle: { color: colors.text, fontSize: type.body, fontWeight: '800' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  play: { color: lounge.zoneEdge, fontSize: type.body, fontWeight: '900' },
  friend: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: lounge.emeraldRaised, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.text, fontSize: 18, fontWeight: '900' },
  record: { color: colors.text, fontSize: 20, fontWeight: '900' },
});
