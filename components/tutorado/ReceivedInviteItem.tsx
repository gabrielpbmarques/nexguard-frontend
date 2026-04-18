import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { NexguardColors } from '@/constants/Colors';
import { ReceivedInvite } from '@/types/api';

interface ReceivedInviteItemProps {
  invite: ReceivedInvite;
  onRespond: (senderId: string, action: 'accept' | 'reject') => Promise<void>;
}

export const ReceivedInviteItem: React.FC<ReceivedInviteItemProps> = ({ invite, onRespond }) => {
  const [isResponding, setIsResponding] = useState(false);

  const handleRespond = async (action: 'accept' | 'reject') => {
    setIsResponding(true);
    try {
      await onRespond(invite.user.id, action);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setIsResponding(false);
    }
  };

  const formattedDate = new Date(invite.receivedAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={22} color={NexguardColors.on_surface_variant} />
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {invite.user.name || invite.user.email}
          </Text>
          <Text style={styles.date}>{formattedDate}</Text>
        </View>
      </View>

      {!!invite.message && (
        <Text style={styles.message} numberOfLines={3}>
          {invite.message}
        </Text>
      )}

      <View style={styles.actions}>
        <Button
          title="Aceitar"
          variant="primary"
          size="small"
          loading={isResponding}
          disabled={isResponding}
          onPress={() => handleRespond('accept')}
          style={styles.actionButton}
        />
        <Button
          title="Recusar"
          variant="outline"
          size="small"
          disabled={isResponding}
          onPress={() => handleRespond('reject')}
          style={styles.actionButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 14,
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: NexguardColors.surface_container_highest,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: NexguardColors.on_surface,
  },
  date: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: NexguardColors.on_surface_variant,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
    color: NexguardColors.on_surface_variant,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
  },
});
