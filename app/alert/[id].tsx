import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { StatusBar } from 'expo-status-bar';
import { ScreenContainer } from '../../components/ui';
import { AppCard } from '../../components/ui/AppCard';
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

  const statusColor =
    data.status === 'aberto'
      ? NexguardColors.warning
      : data.status === 'em_atendimento'
      ? NexguardColors.info
      : NexguardColors.success;
      
  const statusIcon =
    data.status === 'aberto'
      ? 'alert-circle'
      : data.status === 'em_atendimento'
      ? 'clock-outline'
      : 'check-circle';
      
  const getAlertTypeLabel = (type: string): string => {
    const typeMap: Record<string, string> = {
      'crime-in-progress': 'Crime em Andamento',
      'domestic-violence': 'Violência Doméstica',
      'disturbance': 'Perturbação da Ordem',
      'school-security': 'Segurança Escolar',
      'illegal-event': 'Evento Ilegal',
      'past-crime': 'Crime Passado',
    };
    
    return typeMap[type] || 'Tipo não identificado';
  };
  
  const typeLabel = getAlertTypeLabel(data.alert_details?.type || '');
    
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
      <ScrollView 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Header Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={[styles.statusIconContainer, { backgroundColor: `${statusColor}20` }]}>
              <MaterialCommunityIcons 
                name={statusIcon as any} 
                size={28} 
                color={statusColor} 
              />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.statusTitle}>Status do Alerta</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
                <Text style={styles.statusText}>{data.status.replace('_', ' ').toUpperCase()}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Alert Information */}
        <AppCard
          mode="custom"
          style={styles.infoCard}
          showChevron={false}
        >
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="information" size={24} color={NexguardColors.primary} />
            <Text style={styles.cardTitle}>Informações do Alerta</Text>
          </View>
          
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Reportado por</Text>
              <Text style={styles.infoValue}>{data.user_name || 'Usuário anônimo'}</Text>
            </View>
            
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Tipo de Alerta</Text>
              <Text style={styles.infoValue}>{typeLabel}</Text>
            </View>
            
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Data e Hora</Text>
              <Text style={styles.infoValue}>
                {data.created_at ? new Date(data.created_at).toLocaleString('pt-BR') : 'Não informado'}
              </Text>
            </View>
          </View>
        </AppCard>

        {/* Location Card */}
        <AppCard
          mode="custom"
          style={styles.locationCard}
          showChevron={false}
        >
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="map-marker" size={24} color={NexguardColors.error} />
            <Text style={styles.cardTitle}>Localização</Text>
          </View>
          
          <View style={styles.locationInfo}>
            <Text style={styles.addressText}>{data.address || 'Endereço não informado'}</Text>
            {[data.city, data.state].filter(Boolean).length > 0 && (
              <Text style={styles.cityStateText}>
                {[data.city, data.state].filter(Boolean).join(' - ')}
              </Text>
            )}
            {hasCoords && (
              <Text style={styles.coordinatesText}>
                📍 {(data.latitude as number).toFixed(5)}, {(data.longitude as number).toFixed(5)}
              </Text>
            )}
          </View>
          
          {hasCoords && (
            <View style={styles.mapContainer}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                initialRegion={region}
                showsUserLocation={false}
                showsMyLocationButton={false}
              >
                <Marker
                  coordinate={{ latitude: data.latitude as number, longitude: data.longitude as number }}
                  title={typeLabel}
                  description={data.address || undefined}
                />
              </MapView>
            </View>
          )}
        </AppCard>

        {/* Description Card */}
        {!!data.alert_details?.more_details && (
          <AppCard
            mode="custom"
            style={styles.descriptionCard}
            showChevron={false}
          >
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="text" size={24} color={NexguardColors.secondary} />
              <Text style={styles.cardTitle}>Descrição Detalhada</Text>
            </View>
            
            <Text style={styles.descriptionText}>{data.alert_details.more_details}</Text>
          </AppCard>
        )}
      </ScrollView>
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
  content: {
    padding: 16,
    paddingBottom: 32,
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
  
  // Status Card
  statusCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.gray700,
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: NexguardColors.white,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  
  // Card Components
  infoCard: {
    marginBottom: 16,
  },
  locationCard: {
    marginBottom: 16,
  },
  descriptionCard: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
    marginLeft: 12,
  },
  
  // Info Grid
  infoGrid: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  infoItem: {
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.gray600,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
    color: NexguardColors.secondary,
    lineHeight: 22,
  },
  
  // Location Info
  locationInfo: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  addressText: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 4,
    lineHeight: 22,
  },
  cityStateText: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginBottom: 8,
  },
  coordinatesText: {
    fontSize: 12,
    color: NexguardColors.gray500,
    fontFamily: 'monospace',
  },
  
  // Map
  mapContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: NexguardColors.gray100,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  map: {
    width: '100%',
    height: 200,
  },
  
  // Description
  descriptionText: {
    fontSize: 16,
    color: NexguardColors.secondary,
    lineHeight: 24,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  
  // Actions
  actionsContainer: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
});
