import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NexguardColors } from '../../constants/Colors';
import { Route } from '../../types/api';

type Props = {
  route: Route;
  onPress: () => void;
};

export function RouteCard({ route, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <Text style={styles.name}>{route.name}</Text>
      </View>
      {!!route.description && (
        <Text style={styles.description} numberOfLines={3}>{route.description}</Text>
      )}
      <View style={styles.footer}>
        <View style={styles.meta}>
          <Ionicons name="walk" size={16} color={NexguardColors.gray600} />
          <Text style={styles.metaText}>{route.distance ? `${(route.distance / 1000).toFixed(1)} km` : 'Distância N/D'}</Text>
        </View>
        <View style={styles.cta}>
          <Text style={styles.ctaText}>Ver detalhes</Text>
          <Ionicons name="chevron-forward" size={18} color={NexguardColors.white} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  header: {
    marginBottom: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
  },
  description: {
    fontSize: 14,
    color: NexguardColors.gray700,
    marginBottom: 12,
    lineHeight: 20,
  },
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
