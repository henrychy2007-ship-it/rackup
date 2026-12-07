import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, LogBox, Platform, View } from 'react-native';

import { migrate } from '@/db/migrations';
import { EntitlementProvider } from '@/features/purchases/EntitlementProvider';
import { LockerProvider } from '@/features/rewards/Locker';
import { colors } from '@/ui/theme';

// expo-router's web screens pass `collapsable={false}` through to the DOM, which React reports as an
// error and the dev overlay then covers the bottom buttons. Harmless, and web-preview only: drop it.
LogBox.ignoreLogs(['for a non-boolean attribute']);
if (__DEV__ && Platform.OS === 'web') {
  const original = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('for a non-boolean attribute')) return;
    original(...args);
  };
}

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
        <LockerProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          <Stack.Screen name="pro-welcome" options={{ gestureEnabled: false }} />
          <Stack.Screen name="watch/[id]" />
          <Stack.Screen name="locker" />
          <Stack.Screen name="friends" />
          <Stack.Screen name="challenge" />
          {/* No swipe-back mid-test; the brief screen has an explicit Exit and progress is saved per tap. */}
          <Stack.Screen name="test" options={{ gestureEnabled: false }} />
          <Stack.Screen name="card" options={{ presentation: 'modal' }} />
          <Stack.Screen name="settings" />
          <Stack.Screen name="drill/[id]" />
          <Stack.Screen name="session" options={{ gestureEnabled: false }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="dev" />
        </Stack>
        </LockerProvider>
        </EntitlementProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
