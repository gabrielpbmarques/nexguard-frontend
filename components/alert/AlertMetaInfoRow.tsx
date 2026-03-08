import { TYPE_LABELS } from '@/components/alert/AlertCard';
import { NexguardColors } from '@/constants/Colors';
import { AlertStatus } from '@/types/api';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AlertMetaInfoRowProps {
  createdAt?: string | Date;
  alertType?: string;
  status: AlertStatus;
}

const STATUS_LABELS: Record<AlertStatus, string> = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  encerrado: 'Encerrado',
};

const STATUS_COLORS: Record<AlertStatus, string> = {
  aberto: NexguardColors.warning,
  em_atendimento: NexguardColors.info,
  encerrado: NexguardColors.success,
};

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

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  createdAt,
  alertType,
  status,
}: AlertMetaInfoRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.item}>
        <Ionicons name="time-outline" size={14} color={NexguardColors.secondary} />
        <Text style={styles.value} numberOfLines={1}>
          {formatDate(createdAt)}
        </Text>
      </View>

      <View style={styles.item}>
        <Ionicons name="alert-circle-outline" size={14} color={NexguardColors.secondary} />
        <Text style={styles.value} numberOfLines={1}>
          {TYPE_LABELS[alertType as keyof typeof TYPE_LABELS] || 'Alerta'}
        </Text>
      </View>

      <View style={styles.item}>
        <Ionicons name="radio-button-on" size={12} color={STATUS_COLORS[status]} />
        <Text style={[styles.value, { color: STATUS_COLORS[status] }]} numberOfLines={1}>
          {STATUS_LABELS[status]}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    gap: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  value: {
    fontSize: 14,
    color: NexguardColors.secondary,
    fontWeight: '600',
    flexShrink: 1,
  },
});
