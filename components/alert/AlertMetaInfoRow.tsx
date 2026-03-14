import { TYPE_LABELS } from '@/components/alert/AlertCard';
import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AlertMetaInfoRowProps {
  createdAt?: string | Date;
  alertType?: string;
  address?: string;
  number?: string;
  city?: string;
  state?: string;
  description?: string;
}

function formatDate(value?: string | Date) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }

  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function formatAddress(address?: string, number?: string, city?: string, state?: string) {
  const parts = [address, number, city, state].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Endereco nao informado';
}

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  createdAt,
  alertType,
  address,
  number,
  city,
  state,
}: AlertMetaInfoRowProps) {
  return (
    <>
      <View style={styles.container}>
        <View style={styles.item}>
          <Ionicons name="alert-circle-outline" size={16} color={NexguardColors.secondary} />
          <Text style={styles.value} numberOfLines={1}>
            {TYPE_LABELS[alertType as keyof typeof TYPE_LABELS] || 'Alerta'}
          </Text>
        </View>

        <View style={[styles.item, styles.multilineItem]}>
          <Ionicons name="location-outline" size={16} color={NexguardColors.secondary} style={styles.multilineIcon} />
          <Text style={styles.value} numberOfLines={2}>
            {formatAddress(address, number, city, state)}
          </Text>
        </View>

        <View style={styles.item}>
          <Ionicons name="time-outline" size={16} color={NexguardColors.secondary} />
          <Text style={{ ...styles.value, fontWeight: '400' }} numberOfLines={1}>
            {formatDate(createdAt)}
          </Text>
        </View>
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 6,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  multilineItem: {
    alignItems: 'flex-start',
  },
  multilineIcon: {
    marginTop: 2,
  },
  value: {
    fontSize: 14,
    color: NexguardColors.secondary,
    fontWeight: '600',
    lineHeight: 20,
    flexShrink: 1,
  },
});
