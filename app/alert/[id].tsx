import { TYPE_LABELS } from '@/components/alert/AlertCard';
import { GlassBox } from '@/components/ui/MapModal';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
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

  const ctaLabelByStatus = {
    aberto: "Atender alerta",
    em_atendimento: "Encerrar alerta",
    encerrado: "Ver detalhes",
  };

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
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={true}
          showsScale={true}
          loadingEnabled={true}
          loadingIndicatorColor={NexguardColors.primary}
          mapType="standard"
        >
          <Marker
            coordinate={{ latitude: data.latitude, longitude: data.longitude }}
            title={data.user_name}
            pinColor={NexguardColors.primary}
          />
        </MapView>

        <GlassBox
          style={styles.fabBar}
          tint="light"
          intensity={20}
          padding={10}
        >
          <View style={styles.fabContent}>
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Ionicons
                  name="time"
                  size={14}
                  color={NexguardColors.secondary}
                />
                <Text style={styles.infoText} numberOfLines={1}>
                  {new Date(data.created_at!).toLocaleString("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoText} numberOfLines={1}>
                  {ctaLabelByStatus[data.status as keyof typeof ctaLabelByStatus]}
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoText} numberOfLines={1}>
                  {TYPE_LABELS[data.alert_details?.type as keyof typeof TYPE_LABELS] || "Alerta"}
                </Text>
              </View>
            </View>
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
  glassContainer: { borderRadius: 12, overflow: "hidden", paddingHorizontal: 16 },
  glassBorder: { borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  glassShadeDark: { backgroundColor: "rgba(15, 23, 42, 0.35)" },
  glassShadeLight: { backgroundColor: "rgba(255, 255, 255, 0.28)" },
  fabContent: { gap: 10 },
  infoRow: {
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  infoText: { fontSize: 16, color: NexguardColors.secondary, opacity: 0.98 },
  fabBar: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 3,
    borderRadius: 16,
  },
  closeFab: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    zIndex: 4,
  },

  // Actions
  actionsContainer: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
});
