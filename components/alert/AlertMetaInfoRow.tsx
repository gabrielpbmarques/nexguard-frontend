import { formatAlertTimeAgo } from '@/constants/AlertPresentation';
import { alertTypeOptions } from '@/constants/AlertTypes';
import { NexguardColors } from '@/constants/Colors';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertAudioPlayer } from './AlertAudioPlayer';

interface AlertMetaInfoRowProps {
  createdAt?: string | Date;
  alertType?: string;
  address?: string;
  number?: string;
  city?: string;
  state?: string;
  audioUrl?: string;
}

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  createdAt,
  alertType,
  address,
  number,
  city,
  state,
  audioUrl,
}: AlertMetaInfoRowProps) {
  const alertTypeOption = alertTypeOptions.find(type => type.type === alertType);
  const formattedAddress = [address, number].filter(Boolean).join(', ');
  const formattedLocation = [city, state].filter(Boolean).join(', ');
  const timeAgo = formatAlertTimeAgo(createdAt);

  return (
    <View style={styles.container}>
      <View style={styles.metadataRow}>
        <View style={styles.metadataLeft}>
          {formattedAddress ? (
            <View style={styles.addressRow}>
              <MaterialCommunityIcons name="map-marker" size={22} color={NexguardColors.error} />
              <Text style={styles.addressText} numberOfLines={2}>{formattedAddress}</Text>
            </View>
          ) : null}
          <View style={styles.chipsRow}>
            {formattedLocation ? (
              <View style={styles.locationChip}>
                <Text style={styles.locationChipText}>{formattedLocation}</Text>
              </View>
            ) : null}
            {timeAgo ? (
              <View style={styles.timeRow}>
                <Ionicons name="time-outline" size={14} color={NexguardColors.on_surface_variant} />
                <Text style={styles.timeText}>{timeAgo}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View style={styles.typeBadge}>
          <MaterialCommunityIcons
            name={alertTypeOption?.icon || 'shield-alert'}
            size={24}
            color={NexguardColors.error}
          />
        </View>
      </View>
      {audioUrl ? <AlertAudioPlayer audioUrl={audioUrl} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 14,
    flexDirection: 'column',
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  metadataLeft: {
    flex: 1,
    gap: 8,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.on_surface,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 2,
  },
  locationChip: {
    backgroundColor: NexguardColors.surface_container,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  locationChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: NexguardColors.on_surface_variant,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '500',
    color: NexguardColors.on_surface_variant,
  },
  typeBadge: {
    backgroundColor: NexguardColors.errorLight,
    padding: 12,
    borderRadius: 16,
    marginLeft: 12,
  },
});
