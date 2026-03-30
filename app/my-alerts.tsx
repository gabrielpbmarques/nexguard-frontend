import { AlertCard } from '@/components/alert/AlertCard';
import { AlertsSummaryBento } from '@/components/alert/AlertsSummaryBento';
import { ScreenContainer } from '@/components/ui';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatAlertTimeAgo } from '@/constants/AlertPresentation';
import { getAlertTypeLabel } from '@/constants/AlertTypes';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { Alert as AlertType } from '@/types/api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export default function MyAlertsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [alerts, setAlerts] = useState<AlertType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchAlerts = useCallback(async () => {
    try {
      if (!user?.id) return;
      const response = await apiService.getMyAlerts();
      const alertsData = response.data?.features?.flatMap((collection) => {
        return {
          id: collection.id,
          ...collection.properties,
        }
      })
      setAlerts(alertsData as AlertType[]);
    } catch (e: any) {
      setError(e?.message || 'Erro ao carregar seus alertas');
    }
  }, [user?.id]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        if (!user?.id) return;
        setLoading(true);
        await fetchAlerts();
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [user?.id, fetchAlerts]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchAlerts();
    setIsRefreshing(false);
  }, [fetchAlerts]);

  const handleAlertPress = (alertId: string) => {
    router.push(`/alert/${alertId}`);
  };

  const filteredAlerts = alerts.filter(alert => alert.user_id === user?.id);

  const renderAlert = ({ item: alert }: { item: AlertType }) => {
    const title = getAlertTypeLabel(alert.alert_details?.type);

    return (
      <AlertCard
        title={title}
        alertType={alert.alert_details?.type}
        address={alert.address || undefined}
        timeAgo={formatAlertTimeAgo(alert.created_at)}
        status={alert.status}
        onPress={() => handleAlertPress(alert.id || '')}
        testID={`my-alert-${alert.id}`}
      />
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <MaterialCommunityIcons name="clipboard-list-outline" size={64} color={NexguardColors.gray400} />
      </View>
      <Text style={styles.emptyTitle}>Nenhum alerta criado</Text>
      <Text style={styles.emptyDescription}>
        Você ainda não criou nenhum alerta. Quando precisar reportar uma situação, seus alertas aparecerão aqui.
      </Text>
      <TouchableOpacity 
        style={styles.createAlertButton}
        onPress={() => router.push('/create-alert')}
      >
        <MaterialCommunityIcons name="plus" size={20} color={NexguardColors.white} />
        <Text style={styles.createAlertButtonText}>Criar Primeiro Alerta</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer 
        title="Meus Alertas"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer 
        title="Meus Alertas"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer 
      title="Meus Alertas"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      <View style={styles.container}>
        <FlatList
          data={filteredAlerts}
          renderItem={renderAlert}
          keyExtractor={(item) => item.id || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <AlertsSummaryBento alerts={filteredAlerts} />
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Atividade Recente</Text>
              </View>
            </>
          }
          ListEmptyComponent={renderEmptyState}
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          style={{ flex: 1 }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: NexguardColors.error,
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  backButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: NexguardColors.primary,
    borderRadius: 8,
  },
  backButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.on_surface,
  },

  // List
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },

  // Alert Card
  alertCard: {
    marginBottom: 12,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  statusIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alertInfo: {
    flex: 1,
  },
  alertType: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 6,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: NexguardColors.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  alertDetails: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: NexguardColors.gray600,
    lineHeight: 18,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: NexguardColors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.gray600,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  createAlertButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  createAlertButtonText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
