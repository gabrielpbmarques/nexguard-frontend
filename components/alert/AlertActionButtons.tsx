import apiService from '@/services/api';
import { AlertDeclineReason, AlertStatus } from '@/types/api';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getAlertCtaLabel } from '@/constants/AlertPresentation';
import { Button } from '../ui';
import { DeclineReasonModal } from './DeclineReasonModal';

interface AlertActionButtonsProps {
  alertId: string;
  alertStatus: AlertStatus;
  showDecline?: boolean;
  onStatusUpdate?: (newStatus: AlertStatus) => void;
}

export const AlertActionButtons: React.FC<AlertActionButtonsProps> = ({
  alertId,
  alertStatus,
  showDecline = true,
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
          disabled={loading || decliningLoading}
          variant='primary'
        />

        {showDecline && (
          <Button
            icon='close-circle-outline'
            title='Recusar'
            variant='primary'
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
  }
});
