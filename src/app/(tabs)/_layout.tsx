import { Tabs } from 'expo-router/js-tabs';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors, lounge } from '@/ui/theme';

type IconName = 'home' | 'train' | 'learn' | 'progress' | 'profile';

function TabIcon({ name, color }: { name: IconName; color: string }) {
  const s = { stroke: color, strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {name === 'home' && (
        <>
          {/* rack triangle */}
          <Path d="M12 3 L21 19 H3 Z" {...s} />
          <Circle cx={12} cy={13.5} r={2.2} fill={color} />
        </>
      )}
      {name === 'train' && (
        <>
          {/* cue and ball */}
          <Path d="M3 21 L15 9" {...s} strokeWidth={2.6} />
          <Circle cx={18} cy={6} r={3} {...s} />
        </>
      )}
      {name === 'learn' && (
        <>
          <Rect x={3} y={5} width={18} height={14} rx={3} {...s} />
          <Path d="M10 9 L15 12 L10 15 Z" fill={color} />
        </>
      )}
      {name === 'progress' && (
        <>
          <Rect x={4} y={13} width={3.5} height={7} rx={1} fill={color} />
          <Rect x={10.25} y={8} width={3.5} height={12} rx={1} fill={color} />
          <Rect x={16.5} y={4} width={3.5} height={16} rx={1} fill={color} />
        </>
      )}
      {name === 'profile' && (
        <>
          <Circle cx={12} cy={8} r={4} {...s} />
          <Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" {...s} />
        </>
      )}
    </Svg>
  );
}

function icon(name: IconName) {
  const Icon = ({ color }: { color: unknown }) => <TabIcon name={name} color={String(color)} />;
  Icon.displayName = `TabIcon(${name})`;
  return Icon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: lounge.zoneEdge,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: '#0A0C0E', borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="train" options={{ title: 'Train', tabBarIcon: icon('train') }} />
      <Tabs.Screen name="learn" options={{ title: 'Learn', tabBarIcon: icon('learn') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: icon('progress') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('profile') }} />
    </Tabs>
  );
}
