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
  address?: string;
  number?: string;
  city?: string;
  state?: string;
  description?: string;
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

function formatAddress(address?: string, number?: string, city?: string, state?: string) {
  const parts = [address, number, city, state].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Endereco nao informado';
}

function formatDescription(description?: string) {
  if (!description?.trim()) {
    return 'Descricao nao informada';
  }

  return description.trim();
}

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  createdAt,
  alertType,
  status,
  address,
  number,
  city,
  state,
  description,
}: AlertMetaInfoRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.item}>
        <Ionicons name="time-outline" size={16} color={NexguardColors.secondary} />
        <Text style={styles.value} numberOfLines={1}>
          {formatDate(createdAt)}
        </Text>
      </View>

      <View style={styles.item}>
        <Ionicons name="alert-circle-outline" size={16} color={NexguardColors.secondary} />
        <Text style={styles.value} numberOfLines={1}>
          {TYPE_LABELS[alertType as keyof typeof TYPE_LABELS] || 'Alerta'}
        </Text>
      </View>

      <View style={styles.item}>
        <Ionicons name="radio-button-on" size={14} color={STATUS_COLORS[status]} />
        <Text style={[styles.value, { color: STATUS_COLORS[status] }]} numberOfLines={1}>
          {STATUS_LABELS[status]}
        </Text>
      </View>

      <View style={[styles.item, styles.multilineItem]}>
        <Ionicons name="location-outline" size={16} color={NexguardColors.secondary} style={styles.multilineIcon} />
        <Text style={styles.value} numberOfLines={2}>
          {formatAddress(address, number, city, state)}
        </Text>
      </View>

      <View style={[styles.item, styles.multilineItem]}>
        <Ionicons
          name="document-text-outline"
          size={16}
          color={NexguardColors.secondary}
          style={styles.multilineIcon}
        />
        <Text style={styles.value} numberOfLines={2}>
          {formatDescription(description)}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    gap: 8,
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
