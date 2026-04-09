import { NexguardColors } from '@/constants/Colors';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export default function TabBarBackground() {
  return (
    <View style={styles.container} />
  );
}

export function useBottomTabOverflow() {
  return 0;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
    backgroundColor: NexguardColors.inverse_surface,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
  },
});
