import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { NexguardColors } from '@/constants/Colors';
import { PendingInvite } from '@/types/api';

interface PendingInviteItemProps {
  invite: PendingInvite;
  showDivider?: boolean;
}

export const PendingInviteItem: React.FC<PendingInviteItemProps> = ({ invite, showDivider = false }) => {
  return (
    <View style={[styles.item, showDivider && styles.itemBorder]}>
      <View style={styles.avatarContainer}>
        <Ionicons name="person" size={24} color={NexguardColors.on_surface_variant} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{invite.tutor.name || invite.tutor.email}</Text>
        <View style={styles.statusRow}>
          <Ionicons name="time-outline" size={12} color={NexguardColors.warning} />
          <Text style={styles.statusText}>Aguardando Resposta</Text>
        </View>
      </View>
      <View style={styles.trailingIconContainer}>
        <Ionicons name="close-circle-outline" size={24} color={NexguardColors.gray500} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
  },
  itemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: NexguardColors.outline_variant + '26',
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.surface_container_highest,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: NexguardColors.on_surface,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: NexguardColors.warning,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  trailingIconContainer: {
    padding: 8,
  },
});