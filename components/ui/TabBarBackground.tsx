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
    height: 100,
    backgroundColor: NexguardColors.inverse_surface,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 24,
  },
  shadow: {
    position: 'absolute',
    top: 2,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: NexguardColors.black,
    opacity: 0.2,
  },
});
