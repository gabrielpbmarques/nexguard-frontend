import { NexguardColors } from '@/constants/Colors';
import { AlertStatus } from '@/types/api';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export type AlertListItemProps = {
  type: string;
  address: string;
  time: string;
  status: AlertStatus;
  showStatus?: boolean;
};

const STATUS_UI: Record<AlertStatus, { label: string; color: string }> = {
  aberto: { label: 'Aberto', color: NexguardColors.warning },
  em_atendimento: { label: 'Em atendimento', color: NexguardColors.info },
  encerrado: { label: 'Encerrado', color: NexguardColors.success },
};

export function AlertListItem({ type, address, time, status, showStatus = true }: AlertListItemProps) {
  const statusUI = STATUS_UI[status] ?? STATUS_UI.aberto;

  return (
    <View style={styles.itemCard}>
      <View style={styles.itemTopRow}>
        <Text style={styles.alertType}>{type}</Text>
        {showStatus && (
          <View style={[styles.statusChip, { borderColor: statusUI.color }]}>
            <Text style={[styles.statusText, { color: statusUI.color }]}>{statusUI.label}</Text>
          </View>
        )}
      </View>

      <Text style={styles.address} numberOfLines={2}>{address}</Text>

      <Text style={styles.timeText}>{time}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  itemCard: {
    backgroundColor: NexguardColors.white,
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  alertType: {
    flex: 1,
    color: NexguardColors.secondary,
    fontSize: 15,
    fontWeight: '700',
  },
  statusChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  address: {
    color: NexguardColors.gray700,
    fontSize: 13,
    marginBottom: 8,
  },
  timeText: {
    color: NexguardColors.gray500,
    fontSize: 12,
    fontWeight: '500',
  },
});
