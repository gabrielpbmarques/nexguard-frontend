import apiService from '@/services/api';
import { AlertDeclineReason, AlertStatus } from '@/types/api';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getAlertCtaLabel } from '@/constants/AlertPresentation';
import { NexguardColors } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '../ui';
import { DeclineReasonModal } from './DeclineReasonModal';

interface AlertActionButtonsProps {
  alertId: string;
  alertStatus?: AlertStatus;
  showDecline?: boolean;
  onStatusUpdate?: (newStatus: AlertStatus) => void;
  onDecline?: () => void;
}

export const AlertActionButtons: React.FC<AlertActionButtonsProps> = ({
  alertId,
  alertStatus = 'aberto',
  showDecline = true,
  onStatusUpdate,
  onDecline
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [declineModalVisible, setDeclineModalVisible] = useState(false);
  const [decliningLoading, setDecliningLoading] = useState(false);

  const handleAccept = useCallback(async () => {
    try {
      setLoading(true);
      const nextStatus: AlertStatus = alertStatus === 'aberto' ? 'em_atendimento' : 'encerrado';
      const response = await apiService.assignCopToAlert(alertId, user?.id!);
      onStatusUpdate?.((response as unknown as any)?.alert?.status ?? nextStatus);
    } catch {
      // Silencioso
    } finally {
      setLoading(false);
    }
  }, [alertId, alertStatus, onStatusUpdate, user?.id]);

  const handleDecline = useCallback(async (reason: AlertDeclineReason) => {
    try {
      setDecliningLoading(true);
      await apiService.declineAlert(alertId, reason);
    } catch {
      // Silencioso
    } finally {
      setDeclineModalVisible(false);
      setDecliningLoading(false);
      onDecline?.();
    }
  }, [alertId, onDecline]);

  if (alertStatus === 'encerrado') {
    return (
      <View style={styles.container}>
        <Button
          icon='information-outline'
          title={getAlertCtaLabel(alertStatus, 'security_force')}
          variant='primary'
          onPress={() => router.push(`/alert/${alertId}`)}
          disabled={loading}
        />
      </View>
    );
  }

  if (alertStatus === 'em_atendimento') {
    return (
      <View style={styles.container}>
        <Button
          icon='check-circle-outline'
          title={getAlertCtaLabel(alertStatus, 'security_force')}
          variant='primary'
          onPress={handleAccept}
          disabled={loading}
        />
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <Button
          icon='directions'
          title={getAlertCtaLabel(alertStatus, 'security_force')}
          onPress={handleAccept}
          fullWidth
          disabled={loading || decliningLoading}
          variant='primary'
        />

        {showDecline && (
          <Button
            icon='close-circle-outline'
            title='Recusar'
            variant='secondary'
            fullWidth
            style={{ backgroundColor: NexguardColors.error }}
            onPress={() => setDeclineModalVisible(true)}
            disabled={loading || decliningLoading}
          />
        )}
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
    flex: 1,
    flexDirection: 'column',
    width: '100%',
    gap: 12,
  }
});
