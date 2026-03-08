import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { AppCard } from '@/components/ui/AppCard';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { SubscriptionPaywall } from '../components/ui/SubscriptionPaywall';
import { NexguardColors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { NearbyAlert } from '../types/api';
import { getAlertStatusColor, mixHexColors } from '../utils/alertStatus';

const PAYMENT_LINK_URL = process.env.EXPO_PUBLIC_STRIPE_PAYMENT_LINK_URL || '';

export default function NearbyAlertsScreen() {
  const router = useRouter();
  const { user, hasActiveSubscription } = useAuth();
  const [alerts, setAlerts] = useState<NearbyAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [visibleAlerts, setVisibleAlerts] = useState<NearbyAlert[]>([]);
  const [nearbyCount, setNearbyCount] = useState(0);
  const superClusterRef = useRef<any>(null);

  // Região padrão (Curitiba) - será atualizada com a localização do usuário
  const [mapRegion, setMapRegion] = useState({
    latitude: -25.4284,
    longitude: -49.2733,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });

  useEffect(() => {
    if (hasActiveSubscription || user?.role !== 'citizen') {
      loadNearbyAlerts();
    } else {
      loadNearbyCount();
    }
  }, [hasActiveSubscription]);

  const loadNearbyCount = async () => {
    try {
      const response = await apiService.getNearbyAlertsCount();
      setNearbyCount(response.data?.count ?? 0);
    } catch (error: any) {
      console.warn('Error loading nearby count:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadNearbyAlerts = async () => {
    try {
      const response = await apiService.getNearbyAlerts();
      const alertsData = response.data || [];
      setAlerts(alertsData);

      // Centralizar mapa baseado nos alertas
      if (alertsData.length > 0) {
        centerMapOnAlerts(alertsData);
      }
    } catch (error: any) {
      console.error('Error loading nearby alerts:', error);
      Alert.alert('Erro', 'Não foi possível carregar os alertas próximos', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const filterAlertsByRegion = (
    region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number },
    items: NearbyAlert[]
  ) => {
    const padding = 1.2;
    const latHalf = (region.latitudeDelta / 2) * padding;
    const lngHalf = (region.longitudeDelta / 2) * padding;
    const minLat = region.latitude - latHalf;
    const maxLat = region.latitude + latHalf;
    const minLng = region.longitude - lngHalf;
    const maxLng = region.longitude + lngHalf;
    const filtered = items.filter(
      (a) => a.latitude >= minLat && a.latitude <= maxLat && a.longitude >= minLng && a.longitude <= maxLng
    );
    return filtered.slice(0, 200);
  };

  const centerMapOnAlerts = (alertsData: NearbyAlert[]) => {
    if (alertsData.length === 0) return;

    const latitudes = alertsData.map(alert => alert.latitude);
    const longitudes = alertsData.map(alert => alert.longitude);

    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLng = Math.min(...longitudes);
    const maxLng = Math.max(...longitudes);

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    const deltaLat = Math.max(maxLat - minLat, 0.01) * 1.2; // Adicionar padding
    const deltaLng = Math.max(maxLng - minLng, 0.01) * 1.2;

    setMapRegion({
      latitude: centerLat,
      longitude: centerLng,
      latitudeDelta: deltaLat,
      longitudeDelta: deltaLng,
    });
  };

  useEffect(() => {
    if (alerts.length === 0) {
      setVisibleAlerts([]);
      return;
    }
    setVisibleAlerts(filterAlertsByRegion(mapRegion, alerts));
  }, [alerts, mapRegion]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadNearbyAlerts();
  };

  const getAlertTypeDisplayName = (type: string) => {
    const typeMap: { [key: string]: string } = {
      'crime-in-progress': 'Crime em Andamento',
      'traffic-accident': 'Acidente de Trânsito',
      'domestic-violence': 'Violência Doméstica',
      'disturbance': 'Perturbação da Ordem',
      'illegal-event': 'Evento Ilegal',
      'school-security': 'Segurança Escolar',
      'past-crime': 'Crime Ocorrido',
      'unknown': 'Tipo Não Especificado',
    };
    return typeMap[type] || 'Tipo Não Especificado';
  };

  const getAlertTypeIcon = (type: string) => {
    const iconMap: { [key: string]: keyof typeof MaterialCommunityIcons.glyphMap } = {
      'crime-in-progress': 'alert',
      'traffic-accident': 'car',
      'domestic-violence': 'home',
      'disturbance': 'volume-high',
      'illegal-event': 'account-group',
      'school-security': 'school',
      'past-crime': 'timer',
      'unknown': 'help-circle',
    };
    return iconMap[type] || 'help-circle';
  };

  const getStatusDisplayName = (status: string) => {
    const statusMap: { [key: string]: string } = {
      'aberto': 'Aberto',
      'em_atendimento': 'Em Atendimento',
      'encerrado': 'Encerrado',
    };
    return statusMap[status] || status;
  };

  const renderAlertCard = (alert: NearbyAlert) => (
    <AppCard
      key={alert.id}
      title={getAlertTypeDisplayName(alert.type)}
      description={alert.created_at}
      iconName={getAlertTypeIcon(alert.type)}
      color={getAlertStatusColor(alert.status)}
      right={
        <View style={[styles.statusBadge, { backgroundColor: getAlertStatusColor(alert.status) }]}>
          <Text style={styles.statusText}>{getStatusDisplayName(alert.status)}</Text>
        </View>
      }
      onPress={() => { }}
    />
  );

  const renderMapMarkers = () => {
    return visibleAlerts.map((alert) => (
      <Marker
        key={alert.id}
        coordinate={{
          latitude: alert.latitude,
          longitude: alert.longitude,
        }}
        title={getAlertTypeDisplayName(alert.type)}
        description={`Status: ${getStatusDisplayName(alert.status)} | ${alert.created_at}`}
        pinColor={getAlertStatusColor(alert.status)}
      />
    ));
  };

  const renderCluster = useCallback((cluster: any) => {
    const clusterId = cluster?.properties?.cluster_id;
    const pointCount = cluster?.properties?.point_count ?? 0;

    let clusterColor = NexguardColors.primary;
    if (clusterId && pointCount > 0 && superClusterRef.current?.getLeaves) {
      const leaves = superClusterRef.current.getLeaves(clusterId, pointCount, 0) || [];
      const pinColors = leaves
        .map((leaf: any) => leaf?.properties?.pinColor)
        .filter((color: unknown): color is string => typeof color === 'string');

      clusterColor = mixHexColors(pinColors, NexguardColors.primary);
    }

    const [longitude, latitude] = cluster.geometry.coordinates;

    return (
      <Marker
        key={`cluster-${cluster.id}`}
        coordinate={{ latitude, longitude }}
        onPress={cluster.onPress}
        tracksViewChanges={false}
      >
        <View style={[styles.clusterOuter, { backgroundColor: clusterColor }]}>
          <View style={styles.clusterInner}>
            <Text style={styles.clusterText}>{pointCount}</Text>
          </View>
        </View>
      </Marker>
    );
  }, []);

  if (isLoading) {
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

  // Show paywall for non-subscriber citizens
  if (user?.role === 'citizen' && !hasActiveSubscription) {
    const paymentUrl = PAYMENT_LINK_URL
      ? `${PAYMENT_LINK_URL}?client_reference_id=${user.id}`
      : '';

    return (
      <ScreenContainer
        title="Alertas Próximos"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <SubscriptionPaywall
          title="Alertas Próximos"
          highlight={
            nearbyCount > 0
              ? `${nearbyCount} ocorrência${nearbyCount !== 1 ? 's' : ''} na sua região (5km)`
              : 'Nenhuma ocorrência detectada na sua região'
          }
          highlightIcon="map-marker-radius"
          description="Assine o Nexguard Premium para visualizar todos os detalhes dos alertas próximos à sua localização em tempo real."
          paymentUrl={paymentUrl}
          ctaLabel="Assinar e desbloquear"
        />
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
        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Ionicons name="information-circle" size={24} color={NexguardColors.info} />
            <Text style={styles.infoTitle}>Alertas em um raio de 2km</Text>
          </View>
          <Text style={styles.infoDescription}>
            Aqui você pode visualizar alertas criados por outros usuários próximos à sua localização.
            Os dados são anonimizados para proteger a privacidade.
          </Text>
        </View>

        {/* View Toggle Controls */}
        <View style={styles.toggleContainer}>
          <View style={styles.toggleButtons}>
            <TouchableOpacity
              style={[styles.toggleButton, !showMap && styles.toggleButtonActive]}
              onPress={() => setShowMap(false)}
            >
              <Ionicons
                name="list"
                size={20}
                color={!showMap ? NexguardColors.white : NexguardColors.gray600}
              />
              <Text style={[styles.toggleButtonText, !showMap && styles.toggleButtonTextActive]}>
                Lista
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleButton, showMap && styles.toggleButtonActive]}
              onPress={() => setShowMap(true)}
            >
              <Ionicons
                name="map"
                size={20}
                color={showMap ? NexguardColors.white : NexguardColors.gray600}
              />
              <Text style={[styles.toggleButtonText, showMap && styles.toggleButtonTextActive]}>
                Mapa
              </Text>
            </TouchableOpacity>
          </View>

          {alerts.length > 0 && (
            <Text style={styles.alertCount}>
              {alerts.length} alerta{alerts.length !== 1 ? 's' : ''}
            </Text>
          )}
        </View>

        {/* Content Area */}
        {showMap ? (
          // Map View
          alerts.length > 0 ? (
            <View style={styles.mapContainer}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                region={mapRegion}
                clusteringEnabled={true}
                spiralEnabled={false}
                radius={36}
                minPoints={2}
                superClusterRef={superClusterRef}
                renderCluster={renderCluster}
                showsUserLocation={true}
                showsMyLocationButton={true}
                showsCompass={true}
                showsScale={true}
                loadingEnabled={true}
                loadingIndicatorColor={NexguardColors.primary}
                mapType="standard"
                onRegionChangeComplete={(region) => {
                  setMapRegion(region);
                }}
              >
                {renderMapMarkers()}
              </MapView>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="map-outline" size={64} color={NexguardColors.gray400} />
              </View>
              <Text style={styles.emptyTitle}>Nenhum alerta para exibir</Text>
              <Text style={styles.emptyDescription}>
                Não há alertas registrados em um raio de 2km da sua localização atual.
              </Text>
            </View>
          )
        ) : (
          // List View
          <FlatList
            style={styles.listContainer}
            data={alerts}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => renderAlertCard(item)}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={styles.emptyIconContainer}>
                  <Ionicons name="location-outline" size={64} color={NexguardColors.gray400} />
                </View>
                <Text style={styles.emptyTitle}>Nenhum alerta próximo</Text>
                <Text style={styles.emptyDescription}>
                  Não há alertas registrados em um raio de 2km da sua localização atual.
                </Text>
              </View>
            }
            contentContainerStyle={alerts.length > 0 ? styles.alertsList : undefined}
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            removeClippedSubviews
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  infoCard: {
    marginHorizontal: 12,
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginLeft: 8,
  },
  infoDescription: {
    fontSize: 16,
    color: NexguardColors.gray600,
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 16,
  },
  alertCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  alertTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alertInfo: {
    flex: 1,
  },
  alertType: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 2,
  },
  alertDate: {
    fontSize: 14,
    color: NexguardColors.gray500,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.white,
  },
  clusterOuter: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: NexguardColors.white,
  },
  clusterInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  clusterText: {
    color: NexguardColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  alertLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 14,
    color: NexguardColors.gray500,
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: NexguardColors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 20,
  },
  mapPlaceholder: {
    backgroundColor: NexguardColors.gray100,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 2,
    borderColor: NexguardColors.gray200,
    borderStyle: 'dashed',
  },
  mapPlaceholderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.gray600,
    marginTop: 12,
    marginBottom: 8,
  },
  mapPlaceholderDescription: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
    lineHeight: 20,
  },
  // New styles for map functionality
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  toggleButtons: {
    flexDirection: 'row',
    backgroundColor: NexguardColors.gray100,
    borderRadius: 8,
    padding: 2,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: NexguardColors.secondary,
  },
  toggleButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: NexguardColors.gray600,
    marginLeft: 4,
  },
  toggleButtonTextActive: {
    color: NexguardColors.white,
  },
  alertCount: {
    fontSize: 16,
    color: NexguardColors.gray600,
    fontWeight: '500',
  },
  mapContainer: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: NexguardColors.gray100,
  },
  map: {
    flex: 1,
    minHeight: 400,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  listContainer: {
    flex: 1,
  },
  alertsList: {
    paddingBottom: 20,
    paddingHorizontal: 12,
  },
});
