import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors, radius } from '../theme';

type Variant = 'primary' | 'neutral' | 'out';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: Variant;
  /** Grow to fill the thumb zone instead of a fixed height. */
  fill?: boolean;
}

const BG: Record<Variant, { idle: string; pressed: string; text: string }> = {
  primary: { idle: colors.felt, pressed: colors.feltPressed, text: colors.onFelt },
  neutral: { idle: colors.card, pressed: colors.border, text: colors.text },
  out: { idle: colors.out, pressed: '#3A2225', text: colors.outText },
};

export function BigButton({ label, variant = 'primary', fill, disabled, ...rest }: Props) {
  const c = BG[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        fill && styles.fill,
        { backgroundColor: pressed ? c.pressed : c.idle, opacity: disabled ? 0.4 : 1 },
        variant === 'neutral' && styles.outlined,
      ]}
      {...rest}
    >
      <Text style={[styles.label, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 64,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  fill: { flex: 1, minHeight: 72 },
  outlined: { borderWidth: 1, borderColor: colors.border },
  label: { fontSize: 22, fontWeight: '800', letterSpacing: 0.3 },
});
