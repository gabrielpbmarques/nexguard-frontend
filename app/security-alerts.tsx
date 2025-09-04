import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertCard } from '../components/alert/AlertCard';
import { ScreenContainer } from '../components/ui';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { NexguardColors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { locationService } from '../services/LocationService';
import { apiService } from '../services/api';
import { Alert, ListAlertsDto } from '../types/api';

export default function SecurityAlertsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const isSecurityAuthorized = useMemo(
    () => user?.role === 'security_force_central' || user?.role === 'security_force' || user?.role === 'admin',
    [user?.role]
  );

  useEffect(() => {
    let mounted = true;
    const loadAlerts = async () => {
      try {
        const location = await locationService.getCurrentLocation();
        if (location) {
          await apiService.updateUserLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy ?? 0,
            altitude: location.coords.altitude ?? 0,
            altitudeAccuracy: location.coords.altitudeAccuracy ?? 0,
            heading: location.coords.heading ?? 0,
            speed: location.coords.speed ?? 0,
          });
        }

        const filters: ListAlertsDto = location
          ? {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              radius_km: 10,
              exclude_my_alerts: true,
            }
          : { exclude_my_alerts: true } as any;

        const response = await apiService.getAlerts(filters);
        const data = (response as any).data || (response as any) || [];
        if (mounted) setAlerts(Array.isArray(data) ? data : []);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Erro ao carregar alertas próximos');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadAlerts();
    return () => {
      mounted = false;
    };
  }, []);

  // Helpers de label/severidade/timeAgo agora ficam no próprio AlertCard

  const handleChangeStatus = async (alertId: string, status: 'em_atendimento' | 'encerrado') => {
    try {
      setUpdatingId(alertId);
      await apiService.updateAlertStatus(alertId, status);
      setAlerts(prev => prev.map(a => (a.id === alertId ? { ...a, status } : a)));
    } catch (e: any) {
      setError(e?.message || 'Falha ao atualizar status do alerta');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAlertPress = (alertId: string) => {
    router.push(`/alert/${alertId}`);
  };

  const renderAlert = ({ item: alert }: { item: Alert }) => {
    const isUpdating = updatingId === alert.id;
    const role = isSecurityAuthorized ? 'security_force' : 'citizen';

    return (
      <AlertCard
        alertId={alert.id!}
        alertType={alert.alert_details?.type || 'unknown'}
        status={alert.status}
        createdAt={alert.created_at}
        role={role as any}
        onPrimaryAction={() => {
          if (!isSecurityAuthorized) {
            if (alert.id) handleAlertPress(alert.id);
            return;
          }
          if (isUpdating) return;
          if (alert.id && alert.status === 'aberto') return handleChangeStatus(alert.id, 'em_atendimento');
          if (alert.id && alert.status === 'em_atendimento') return handleChangeStatus(alert.id, 'encerrado');
          if (alert.id) handleAlertPress(alert.id);
        }}
        testID={`nearby-alert-${alert.id ?? 'unknown'}`}
      />
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <MaterialCommunityIcons name="shield-alert" size={64} color={NexguardColors.gray400} />
      </View>
      <Text style={styles.emptyTitle}>Sem alertas próximos</Text>
      <Text style={styles.emptyDescription}>
        Não encontramos alertas nas proximidades no momento.
      </Text>
      <TouchableOpacity 
        style={styles.refreshButton}
        onPress={() => {
          setLoading(true);
          setError(null);
          (async () => {
            try {
              const location = await locationService.getCurrentLocation();
              if (location) {
                await apiService.updateUserLocation({
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                  accuracy: location.coords.accuracy ?? 0,
                  altitude: location.coords.altitude ?? 0,
                  altitudeAccuracy: location.coords.altitudeAccuracy ?? 0,
                  heading: location.coords.heading ?? 0,
                  speed: location.coords.speed ?? 0,
                });
              }

              const filters: ListAlertsDto = location
                ? {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    radius_km: 10,
                    exclude_my_alerts: true,
                  }
                : { exclude_my_alerts: true } as any;

              const response = await apiService.getAlerts(filters);
              const data = (response as any).data || (response as any) || [];
              setAlerts(Array.isArray(data) ? data : []);
            } catch (e: any) {
              setError(e?.message || 'Erro ao carregar alertas próximos');
            } finally {
              setLoading(false);
            }
          })();
        }}
      >
        <MaterialCommunityIcons name="refresh" size={20} color={NexguardColors.white} />
        <Text style={styles.refreshButtonText}>Atualizar</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer 
        title="Alertas Próximos"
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
        title="Alertas Próximos"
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
      title="Alertas Próximos"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      <View style={styles.container}>
        <FlatList
          data={alerts}
          renderItem={renderAlert}
          keyExtractor={(item, index) => item.id ?? String(index)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 16,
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
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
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
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  refreshButtonText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  attendButton: {
    backgroundColor: NexguardColors.info,
  },
  closeButton: {
    backgroundColor: NexguardColors.success,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionText: {
    color: NexguardColors.white,
    marginLeft: 8,
    fontWeight: '600',
  },
});
