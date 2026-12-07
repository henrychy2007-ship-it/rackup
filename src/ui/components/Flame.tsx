import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, lounge } from '../theme';

const OUTER = 'M16 2C18 9 26 12 26 21a10 10 0 0 1-20 0c0-5 3-8 5-10 0 4 2 6 4 6-1-5 1-11 1-15z';
const INNER = 'M16 14c1 3 5 5 5 9a5 5 0 0 1-10 0c0-3 2-4 3-5 0 2 1 3 2 3 0-2-1-4 0-7z';

interface Props {
  lit: boolean;
  size?: number;
  /** Play the one-time ignite. Bounded: one scale overshoot, then still. */
  ignite?: boolean;
}

export function Flame({ lit, size = 40, ignite = false }: Props) {
  const [v] = useState(() => new Animated.Value(ignite ? 0 : 1));

  useEffect(() => {
    if (!ignite) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
  }, [ignite, v]);

  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return (
    <Animated.View style={{ transform: [{ scale }], opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }) }}>
      <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityLabel={lit ? 'Flame lit' : 'Flame not lit yet'}>
        <Path d={OUTER} fill={lit ? lounge.flame : 'none'} stroke={lit ? lounge.flame : colors.dim} strokeWidth={1.5} />
        {lit && <Path d={INNER} fill={lounge.flameCore} />}
      </Svg>
    </Animated.View>
  );
}
