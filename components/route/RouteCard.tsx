import { MaterialCommunityIcons } from '@expo/vector-icons';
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
  const distanceKm = typeof route.distance === 'number' ? route.distance / 1000 : undefined;
  const avgSpeedKmH = 4.5;
  const timeMinutes = typeof distanceKm === 'number' ? Math.round((distanceKm / avgSpeedKmH) * 60) : undefined;
  const hours = typeof timeMinutes === 'number' ? Math.floor(timeMinutes / 60) : 0;
  const minutes = typeof timeMinutes === 'number' ? timeMinutes % 60 : 0;
  const timeLabel = typeof timeMinutes === 'number' ? (hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`) : 'Tempo N/D';
  return (
    <AppCard
      title={route.name}
      description={route.description}
      iconName="map"
      color={NexguardColors.info}
      onPress={onPress}
      showChevron={true}
      right={
        route.offline_available ? (
          <View style={styles.badge}>
            <MaterialCommunityIcons name="download" size={16} color={NexguardColors.secondary} />
            <Text style={styles.badgeText}>Offline</Text>
          </View>
        ) : undefined
      }
      footer={
        <View style={styles.footer}>
          <View style={styles.meta}>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="map-marker-distance" size={18} color={NexguardColors.gray500} />
              <Text style={styles.metaText}>
                {route.distance ? `${(route.distance / 1000).toFixed(1)} km` : 'Distância N/D'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="clock-time-four-outline" size={18} color={NexguardColors.gray500} />
              <Text style={styles.metaText}>{timeLabel}</Text>
            </View>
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
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    fontWeight: '600',
    marginLeft: 6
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
    fontSize: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${NexguardColors.secondary}15`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
  },
  badgeText: {
    color: NexguardColors.secondary,
    fontWeight: '600',
    fontSize: 12,
  },
});
