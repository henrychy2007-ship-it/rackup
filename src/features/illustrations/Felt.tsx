import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { lounge } from '@/ui/theme';

/** Green baize surface with a soft centre light, like a lamp over the table. */
export function Felt({ children, style, dark = false }: { children?: ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  const id = `felt${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={[styles.wrap, style]}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="38%" r="75%">
            <Stop offset="0" stopColor={dark ? '#163628' : lounge.feltLight} />
            <Stop offset="0.5" stopColor={dark ? '#112C20' : '#186A45'} />
            <Stop offset="1" stopColor={dark ? '#0B1F16' : '#0F3F2A'} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { overflow: 'hidden', backgroundColor: lounge.emerald } });
