import { StyleSheet, Text } from 'react-native';

import { DISCLAIMER } from '@/content/ratingTest';

import { colors, type } from '../theme';

export function Disclaimer() {
  return <Text style={styles.text}>{DISCLAIMER}</Text>;
}

const styles = StyleSheet.create({
  text: { color: colors.muted, fontSize: type.body, textAlign: 'center' },
});
