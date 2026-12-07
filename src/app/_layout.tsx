import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { migrate } from '@/db/migrations';
import { EntitlementProvider } from '@/features/purchases/EntitlementProvider';
import { colors } from '@/ui/theme';

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.felt} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <Suspense fallback={<Splash />}>
      <SQLiteProvider databaseName="rackup.db" onInit={migrate} useSuspense>
        <EntitlementProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="index" />
          {/* No swipe-back mid-test; the brief screen has an explicit Exit and progress is saved per tap. */}
          <Stack.Screen name="test" options={{ gestureEnabled: false }} />
          <Stack.Screen name="card" options={{ presentation: 'modal' }} />
          <Stack.Screen name="settings" />
          <Stack.Screen name="drills" />
          <Stack.Screen name="drill/[id]" />
          <Stack.Screen name="session" options={{ gestureEnabled: false }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="dev" />
        </Stack>
        </EntitlementProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
