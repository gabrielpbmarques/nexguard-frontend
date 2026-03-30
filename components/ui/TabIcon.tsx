import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface TabIconProps {
  name: keyof typeof Ionicons.glyphMap;
  label: string;
  focused: boolean;
}

export function TabIcon({ name, label, focused }: TabIconProps) {
  if (focused) {
    return (
      <View style={styles.activeContainer}>
        <Ionicons name={name} size={24} color={NexguardColors.white} />
        <Text style={styles.activeLabel}>{label}</Text>
      </View>
    );
  }
  return (
    <View style={styles.inactiveContainer}>
      <Ionicons name={name} size={24} color={NexguardColors.gray500} />
      <Text style={styles.inactiveLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  activeContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: NexguardColors.white,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  inactiveContainer: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  inactiveLabel: {
    fontSize: 9,
    fontWeight: '500',
    color: NexguardColors.gray500,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
