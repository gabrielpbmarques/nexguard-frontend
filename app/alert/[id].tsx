import { AlertMetaInfoRow } from '@/components/alert/AlertMetaInfoRow';
import { AlertStatusStepperCompact } from '@/components/alert/AlertStatusStepperCompact';
import { MapBox } from '@/components/map/MapBox';
import { ScreenCornerRadius } from '@iotique/react-native-screen-corner-radius';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../../components/ui';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { NexguardColors } from '../../constants/Colors';
import { apiService } from '../../services/api';
import { Alert as AlertType } from '../../types/api';

export default function AlertDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const alertId = useMemo(() => (Array.isArray(params.id) ? params.id[0] : params.id), [params.id]);

  const [data, setData] = useState<AlertType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        if (!alertId) return;
        const res = await apiService.getAlertById(alertId);
        const payload = res.data;
        setData(payload as AlertType);
      } catch (e: any) {
        setError(e?.message || 'Erro ao carregar alerta');
      } finally {
        setLoading(false);
      }
    };
    load();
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

  return (
    <>
      <ScreenContainer title="Detalhes do Alerta" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
        <StatusBar style="light" />
        <MapBox
          markerType='alert'
          data={{
            type: 'FeatureCollection',
            features: [{
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [data.longitude, data.latitude],
              },
              properties: data,
            }],
          }}
        />
        <View style={styles.fabBar}>
          <AlertStatusStepperCompact
            alertId={data.id!}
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
          <AlertMetaInfoRow
            createdAt={data.created_at}
            alertType={data.alert_details?.type}
            address={data.address}
            number={data.number}
            city={data.city}
            state={data.state}
            description={data.alert_details?.more_details}
          />
        </View>
      </ScreenContainer>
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
  fabBar: {
    position: "absolute",
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    height: '35%',
    minHeight: 300,
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 3,
    borderRadius: ScreenCornerRadius - 12,
    backgroundColor: NexguardColors.background,
    padding: 20,
    shadowColor: NexguardColors.gray300,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});
