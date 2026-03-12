import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { Alert as ApiAlert } from '@/types/api';
import { timeAgo } from '@/utils/dateUtils';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { AlertCard, TYPE_LABELS } from './AlertCard';

type TutoradoAlertsListProps = {
  tutoradoId?: string;
  onBack: () => void;
};

function getTypeLabel(type?: string): string {
  if (!type) return 'Alerta';
  return TYPE_LABELS[type] || 'Alerta';
}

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
  if (!createdAt) return 'Agora';
  return timeAgo(new Date(createdAt));
}

export function TutoradoAlertsList({ tutoradoId, onBack }: TutoradoAlertsListProps) {
  const [alerts, setAlerts] = useState<ApiAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const title = useMemo(() => `Alertas (${alerts.length})`, [alerts.length]);

  const renderHeader = () => (
    <View style={styles.headerRow}>
      <Pressable style={styles.backButton} onPress={onBack}>
        <Text style={styles.backButtonText}>Voltar</Text>
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
  );

  const renderItem = ({ item }: { item: ApiAlert }) => (
    <AlertCard
        title={getTypeLabel(item.alert_details?.type)}
        address={getAddress(item)}
        timeAgo={getAlertTime(item.created_at)}
        status={item.status}
        role="citizen"
        testID={`tutorado-alert-${item.id}`}
        showActions={false}
    />
  );

  if (loading) {
    return (
      <View style={styles.stateContainer}>
        {renderHeader()}
        <ActivityIndicator size="small" color={NexguardColors.primary} style={styles.stateIcon} />
        <Text style={styles.stateText}>Carregando alertas...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.stateContainer}>
        {renderHeader()}
        <Text style={[styles.stateText, styles.errorText]}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={fetchAlerts}>
          <Text style={styles.retryButtonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}

      <FlatList
        data={alerts}
        keyExtractor={(item, index) => item.id || `${index}`}
        renderItem={renderItem}
        contentContainerStyle={alerts.length === 0 ? styles.emptyListContent : styles.listContent}
        showsVerticalScrollIndicator={false}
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
    marginTop: 8,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    backgroundColor: `${NexguardColors.secondary}15`,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backButtonText: {
    color: NexguardColors.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    color: NexguardColors.secondary,
    fontSize: 16,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 56,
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
