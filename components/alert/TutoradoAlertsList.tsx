import { formatAlertTimeAgo } from '@/constants/AlertPresentation';
import { getAlertTypeLabel } from '@/constants/AlertTypes';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { Alert as ApiAlert } from '@/types/api';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AlertCard } from './AlertCard';

type TutoradoAlertsListProps = {
  tutoradoId?: string;
  onBack: () => void;
};

/** Fracao da tela que a area rolavel da lista pode ocupar, no maximo. */
const LIST_MAX_HEIGHT_RATIO = 0.42;
const LIST_MIN_MAX_HEIGHT = 220;

function getAddress(alert: ApiAlert): string {
  const parts = [
    alert.address,
    alert.number,
    alert.city,
    alert.state,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(', ') : 'Endereco nao informado';
}

function getAlertTime(createdAt?: string | Date): string {
  return formatAlertTimeAgo(createdAt) || 'Agora';
}

export function TutoradoAlertsList({ tutoradoId, onBack }: TutoradoAlertsListProps) {
  const [alerts, setAlerts] = useState<ApiAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { height: windowHeight } = useWindowDimensions();
  const listMaxHeight = Math.max(
    LIST_MIN_MAX_HEIGHT,
    Math.round(windowHeight * LIST_MAX_HEIGHT_RATIO),
  );

  const fetchAlerts = useCallback(async () => {
    if (!tutoradoId) {
      setAlerts([]);
      setError('Tutorado nao encontrado.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await apiService.getAlertsByTutorado(tutoradoId);
      const alertsData = (response as any).data || (response as any) || [];
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
    } catch (e: any) {
      setError(e?.message || 'Nao foi possivel carregar os alertas.');
    } finally {
      setLoading(false);
    }
  }, [tutoradoId]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const renderItem = ({ item }: { item: ApiAlert }) => (
    <AlertCard
      title={getAlertTypeLabel(item.alert_details?.type)}
      address={getAddress(item)}
      timeAgo={getAlertTime(item.created_at)}
      status={item.status}
      testID={`tutorado-alert-${item.id}`}
      showActions={false}
    />
  );

  if (loading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="small" color={NexguardColors.primary} style={styles.stateIcon} />
        <Text style={styles.stateText}>Carregando alertas...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.stateContainer}>
        <Text style={[styles.stateText, styles.errorText]}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={fetchAlerts}>
          <Text style={styles.retryButtonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alertas</Text>
      <FlatList
        style={[styles.list, { maxHeight: listMaxHeight }]}
        data={alerts}
        keyExtractor={(item, index) => item.id || `${index}`}
        renderItem={renderItem}
        contentContainerStyle={alerts.length === 0 ? styles.emptyListContent : styles.listContent}
        showsVerticalScrollIndicator
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nenhum alerta encontrado para este tutorado.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    alignSelf: 'center',
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  listContent: {
    paddingBottom: 8,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  stateContainer: {
    width: '100%',
    flex: 1,
    marginTop: 8,
    alignItems: 'center',
  },
  stateIcon: {
    marginTop: 24,
    marginBottom: 12,
  },
  stateText: {
    color: NexguardColors.gray700,
    textAlign: 'center',
    fontSize: 14,
  },
  errorText: {
    color: NexguardColors.error,
    marginTop: 24,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: NexguardColors.secondary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryButtonText: {
    color: NexguardColors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    color: NexguardColors.gray600,
    fontSize: 14,
    textAlign: 'center',
  },
});
