import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { tierLabel } from '@/core/tiers';
import type { TierId } from '@/core/types';

import { tierMetal } from '../theme';

interface Props {
  tier: TierId;
  /** Increment to play the shimmer once. 0 = never. */
  shimmerKey?: number;
  /** Side of the (rotated) square plate. */
  size?: number;
}

export function TierMark({ tier, shimmerKey = 0, size = 132 }: Props) {
  const [light, base, dark] = tierMetal[tier];
  const [sweep] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!shimmerKey) return;
    sweep.setValue(0);
    Animated.sequence([
      Animated.delay(150),
      Animated.timing(sweep, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [shimmerKey, sweep]);

  const translateX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-size * 1.2, size * 1.2] });

  return (
    <View style={[styles.wrap, { width: size, height: size }]} accessibilityRole="image" accessibilityLabel={`${tierLabel(tier)} tier`}>
      <LinearGradient colors={[light, base, dark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.plate}>
        <LinearGradient
          colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.6 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View pointerEvents="none" style={[styles.band, { top: -size * 0.5, bottom: -size * 0.5, width: size * 0.35, transform: [{ translateX }, { rotate: '20deg' }] }]}>
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Text style={[styles.label, { color: dark, fontSize: Math.round(size * 0.13) }]}>{tierLabel(tier).toUpperCase()}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    transform: [{ rotate: '45deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  plate: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  band: { position: 'absolute' },
  label: { transform: [{ rotate: '-45deg' }], fontWeight: '900', letterSpacing: 1.5 },
});
