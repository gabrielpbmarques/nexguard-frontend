import { AlertMetaInfoRow } from '@/components/alert/AlertMetaInfoRow';
import { AlertStatusStepperCompact } from '@/components/alert/AlertStatusStepperCompact';
import { MapModal, type MapModalMarkerBase } from '@/components/ui/MapModal';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { ScreenContainer } from '../../components/ui';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { NexguardColors } from '../../constants/Colors';
import { apiService } from '../../services/api';
import { Alert as AlertType } from '../../types/api';
import { getAlertStatusColor } from '../../utils/alertStatus';

interface AlertMapMarker extends MapModalMarkerBase {
  status: AlertType['status'];
  alertId: string;
  alertType?: string;
  createdAt?: string;
}

export default function AlertDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const alertId = useMemo(() => (Array.isArray(params.id) ? params.id[0] : params.id), [params.id]);

  const [data, setData] = useState<AlertType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        if (!alertId) return;
        const res = await apiService.getAlertById(alertId);
        const payload = (res as any).data || (res as any);
        if (mounted) setData(payload as AlertType);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Erro ao carregar alerta');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [alertId]);

  if (loading) {
    return (
      <ScreenContainer title="Detalhes do Alerta" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
        <StatusBar style="light" />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  if (error || !data) {
    return (
      <ScreenContainer title="Detalhes do Alerta" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
        <StatusBar style="light" />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || 'Alerta não encontrado'}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const hasCoords = typeof data.latitude === 'number' && typeof data.longitude === 'number';
  const resolvedAlertId = data.id || alertId || '';

  const markers: AlertMapMarker[] = hasCoords
    ? [
      {
        id: resolvedAlertId,
        alertId: resolvedAlertId,
        latitude: data.latitude as number,
        longitude: data.longitude as number,
        title: data.user_name || 'Alerta',
        subtitle: data.alert_details?.type,
        status: data.status,
        createdAt: data.created_at ? new Date(data.created_at).toISOString() : undefined,
        alertType: data.alert_details?.type,
      }
    ]
    : [];

  if (!hasCoords) {
    return (
      <ScreenContainer title="Detalhes do Alerta" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
        <StatusBar style="light" />
        <View style={styles.center}>
          <Text style={styles.errorText}>Este alerta não possui localização disponível.</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <MapModal<AlertMapMarker>
        visible={true}
        onClose={() => router.back()}
        title="Detalhes do Alerta"
        markers={markers}
        renderMarker={({ marker, onSelect }) => (
          <Marker
            coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
            title={marker.title}
            description={marker.subtitle}
            pinColor={getAlertStatusColor(marker.status)}
            onPress={onSelect}
          />
        )}
        mapProps={{
          provider: PROVIDER_GOOGLE,
        }}
        renderBottomPanel={({ selectedMarker }) => {
          if (!selectedMarker) {
            return null;
          }

          return (
            <View style={styles.fabContent}>
              <AlertMetaInfoRow
                createdAt={selectedMarker.createdAt}
                alertType={selectedMarker.alertType}
                status={selectedMarker.status}
              />
              <AlertStatusStepperCompact
                alertId={selectedMarker.alertId}
                currentStatus={selectedMarker.status}
                onStatusUpdate={(newStatus, timestamp) => {
                  setData(previous => {
                    if (!previous) {
                      return previous;
                    }

                    return {
                      ...previous,
                      status: newStatus,
                      updated_at: timestamp || new Date().toISOString(),
                    };
                  });
                }}
              />
            </View>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.background,
    padding: 24,
  },
  errorText: {
    color: NexguardColors.error,
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 12,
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
  fabContent: { gap: 8 },
});
