import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { drillById } from '@/content/drills';
import { DrillSheet } from '@/features/drills/DrillSheet';
import { colors, space, type } from '@/ui/theme';

export default function DrillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = drillById(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/drills'));

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={back} hitSlop={16} accessibilityRole="button">
          <Text style={styles.link}>Library</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {drill ? <DrillSheet drill={drill} /> : <Text style={styles.muted}>Drill not found.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.md },
  topBar: { paddingVertical: space.md },
  link: { color: colors.felt, fontSize: type.label, fontWeight: '700' },
  body: { paddingBottom: space.xl },
  muted: { color: colors.muted, fontSize: type.body },
});
