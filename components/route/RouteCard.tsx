import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NexguardColors } from '../../constants/Colors';
import { Route } from '../../types/api';
import { AppCard } from '../ui/AppCard';

type Props = {
  route: Route;
  onPress: () => void;
};

export function RouteCard({ route, onPress }: Props) {
  return (
    <AppCard
      title={route.name}
      description={route.description || undefined}
      iconName="walk-outline"
      color={NexguardColors.secondary}
      onPress={onPress}
      showChevron={false}
      footer={
        <View style={styles.footer}>
          <View style={styles.meta}>
            <Ionicons name="walk" size={16} color={NexguardColors.gray600} />
            <Text style={styles.metaText}>{route.distance ? `${(route.distance / 1000).toFixed(1)} km` : 'Distância N/D'}</Text>
          </View>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: NexguardColors.gray600,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  ctaText: {
    color: NexguardColors.white,
    fontWeight: '600',
    fontSize: 12,
  },
});
