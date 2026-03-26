import { NexguardColors } from '@/constants/Colors';
import apiService from '@/services/api';
import { AlertDeclineReason, AlertStatus } from '@/types/api';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { DeclineReasonModal } from './DeclineReasonModal';

interface AlertActionButtonsProps {
  alertId: string;
  alertStatus: AlertStatus;
  onStatusUpdate?: (newStatus: AlertStatus) => void;
}

export const AlertActionButtons: React.FC<AlertActionButtonsProps> = ({
  alertId,
  alertStatus,
  onStatusUpdate,
}) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [declineModalVisible, setDeclineModalVisible] = useState(false);
  const [decliningLoading, setDecliningLoading] = useState(false);

  const handleAccept = useCallback(async () => {
    try {
      setLoading(true);
      const nextStatus: AlertStatus = alertStatus === 'aberto' ? 'em_atendimento' : 'encerrado';
      const response = await apiService.updateAlertStatus(alertId, nextStatus);
      onStatusUpdate?.((response as unknown as any)?.alert?.status ?? nextStatus);
    } catch {
      // Silencioso
    } finally {
      setLoading(false);
    }
  }, [alertId, alertStatus, onStatusUpdate]);

  const handleDecline = useCallback(async (reason: AlertDeclineReason) => {
    try {
      setDecliningLoading(true);
      await apiService.declineAlert(alertId, reason);
      setDeclineModalVisible(false);
      router.back();
    } catch {
      // Silencioso
    } finally {
      setDecliningLoading(false);
    }
  }, [alertId, router]);

  if (alertStatus === 'encerrado') {
    return null;
  }

  if (alertStatus === 'em_atendimento') {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={[styles.button, styles.resolveButton, loading && styles.disabled]}
          onPress={handleAccept}
          disabled={loading}
        >
          <Text style={styles.resolveButtonText}>
            {loading ? 'Encerrando...' : 'Resolver ocorrência'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <TouchableOpacity
          style={[styles.button, styles.acceptButton, loading && styles.disabled]}
          onPress={handleAccept}
          disabled={loading || decliningLoading}
        >
          <Text style={styles.acceptButtonText}>
            {loading ? 'Atendendo...' : 'Atender ocorrência'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.declineButton, decliningLoading && styles.disabled]}
          onPress={() => setDeclineModalVisible(true)}
          disabled={loading || decliningLoading}
        >
          <Text style={styles.declineButtonText}>Recusar</Text>
        </TouchableOpacity>
      </View>

      <DeclineReasonModal
        visible={declineModalVisible}
        onSelect={handleDecline}
        onClose={() => setDeclineModalVisible(false)}
        loading={decliningLoading}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  acceptButton: {
    backgroundColor: NexguardColors.success,
  },
  acceptButtonText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  declineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: NexguardColors.error,
  },
  declineButtonText: {
    color: NexguardColors.error,
    fontSize: 16,
    fontWeight: '700',
  },
  resolveButton: {
    backgroundColor: NexguardColors.info,
  },
  resolveButtonText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
