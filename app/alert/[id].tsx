import { AlertMetaInfoRow } from '@/components/alert/AlertMetaInfoRow';
import { AlertStatusStepperCompact } from '@/components/alert/AlertStatusStepperCompact';
import { GlassBox } from '@/components/ui/MapModal';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { ScreenContainer } from '../../components/ui';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { NexguardColors } from '../../constants/Colors';
import { apiService } from '../../services/api';
import { Alert as AlertType } from '../../types/api';
import { getAlertStatusColor } from '../../utils/alertStatus';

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
  const region = hasCoords
    ? {
      latitude: data.latitude as number,
      longitude: data.longitude as number,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }
    : undefined;

  return (
    <ScreenContainer title="Detalhes do Alerta" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
      <StatusBar style="light" />
      <View style={styles.mapWrapper}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          region={region}
          clusteringEnabled={true}
          spiralEnabled={false}
          radius={36}
          minPoints={1}
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={true}
          showsScale={true}
          loadingEnabled={true}
          loadingIndicatorColor={NexguardColors.primary}
          mapType="standard"
        >
          {hasCoords && (
            <Marker
              coordinate={{ latitude: data.latitude, longitude: data.longitude }}
              title={data.user_name}
              pinColor={getAlertStatusColor(data.status)}
            />
          )}
        </MapView>

        <GlassBox
          style={styles.fabBar}
          tint="light"
          intensity={20}
          padding={10}
        >
          <View style={styles.fabContent}>
            <AlertMetaInfoRow
              createdAt={data.created_at}
              alertType={data.alert_details?.type}
              status={data.status}
            />
            <AlertStatusStepperCompact
              alertId={resolvedAlertId}
              currentStatus={data.status}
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
        </GlassBox>
      </View>
    </ScreenContainer>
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
  mapWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: NexguardColors.white,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    position: "relative",
  },
  map: {
    flex: 1,
    borderRadius: 16,
  },
  fabContent: { gap: 8 },
  fabBar: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 3,
    borderRadius: 16,
  },
});
