import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import MapView, { Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routesService } from '../../services/RoutesService';
import { Route, RouteWithCheckpoints } from '../../types/api';
import { NexguardColors } from '../../constants/Colors';
import { Button } from '../../components/ui/Button';
import { ScreenContainer } from '../../components/ui/ScreenContainer';

export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [route, setRoute] = useState<Route | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [shapeCoords, setShapeCoords] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [bbox, setBbox] = useState<[number, number, number, number] | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [loadedFull, setLoadedFull] = useState(false);
  const mapRef = useRef<MapView | null>(null);
  const [profile, setProfile] = useState<'walk' | 'run' | 'bike'>('walk');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const data = await routesService.getRouteDetails(id);
    setRoute(data as unknown as Route);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const loadShape = useCallback(async () => {
    if (!id) return;
    const { coordinates, bbox } = await routesService.getRouteShape(id as string, false);
    setShapeCoords(coordinates);
    setBbox(bbox);
  }, [id]);

  useEffect(() => {
    loadShape();
  }, [loadShape]);

  const initialRegion = useMemo<Region>(() => {
    if (bbox) {
      const [minLng, minLat, maxLng, maxLat] = bbox;
      const latitude = (minLat + maxLat) / 2;
      const longitude = (minLng + maxLng) / 2;
      const latitudeDelta = Math.max(0.02, Math.abs(maxLat - minLat) * 1.2);
      const longitudeDelta = Math.max(0.02, Math.abs(maxLng - minLng) * 1.2);
      return { latitude, longitude, latitudeDelta, longitudeDelta };
    }
    if (shapeCoords.length) {
      const first = shapeCoords[0];
      return { latitude: first.latitude, longitude: first.longitude, latitudeDelta: 0.2, longitudeDelta: 0.2 };
    }
    return { latitude: -23.4306, longitude: -45.0834, latitudeDelta: 3, longitudeDelta: 3 };
  }, [bbox, shapeCoords]);

  const coordinates = useMemo(() => shapeCoords, [shapeCoords]);

  const computedDistanceKm = useMemo(() => {
    const pts = shapeCoords || [];
    if (pts.length < 2) return 0;
    const R = 6371;
    const toRad = (v: number) => (v * Math.PI) / 180;
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dLat = toRad(b.latitude - a.latitude);
      const dLon = toRad(b.longitude - a.longitude);
      const lat1 = toRad(a.latitude);
      const lat2 = toRad(b.latitude);
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
      const d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
      total += d;
    }
    return total;
  }, [shapeCoords]);

  const distanceKm = useMemo(() => {
    if (route?.distance && route.distance > 0) return route.distance / 1000;
    return computedDistanceKm;
  }, [route?.distance, computedDistanceKm]);

  const speedKmH = useMemo(() => {
    if (profile === 'walk') return 4.5;
    if (profile === 'run') return 9;
    return 15;
  }, [profile]);

  const estimatedMinutes = useMemo(() => {
    if (!distanceKm || !speedKmH) return 0;
    return (distanceKm / speedKmH) * 60;
  }, [distanceKm, speedKmH]);

  const formatTime = useCallback((mins: number) => {
    const m = Math.round(mins);
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h <= 0) return `${r} min`;
    return `${h} h ${r} min`;
  }, []);

  const elevation = useMemo(() => {
    return {
      gain: route?.elevation_gain_m ?? null,
      loss: route?.elevation_loss_m ?? null,
      min: route?.min_elevation_m ?? null,
      max: route?.max_elevation_m ?? null,
    };
  }, [route?.elevation_gain_m, route?.elevation_loss_m, route?.min_elevation_m, route?.max_elevation_m]);

  const formatMeters = useCallback((v: number | null | undefined) => {
    if (v === null || v === undefined) return 'N/D';
    const n = Math.round(v);
    return `${n} m`;
  }, []);

  const handleDownload = useCallback(async () => {
    if (!route) return;
    setDownloading(true);
    await routesService.downloadOffline(route);
    setDownloading(false);
  }, [route]);

  useEffect(() => {
    if (!mapReady) return;
    if (bbox && mapRef.current) {
      const [minLng, minLat, maxLng, maxLat] = bbox;
      mapRef.current.fitToCoordinates(
        [
          { latitude: minLat, longitude: minLng },
          { latitude: maxLat, longitude: maxLng },
        ],
        { edgePadding: { top: 32, right: 32, bottom: 32, left: 32 }, animated: true }
      );
    } else if (shapeCoords.length > 1 && mapRef.current) {
      mapRef.current.fitToCoordinates(shapeCoords, { edgePadding: { top: 32, right: 32, bottom: 32, left: 32 }, animated: true });
    }
  }, [mapReady, bbox, shapeCoords]);

  const handleRegionChangeComplete = useCallback(async (region: Region) => {
    if (!id) return;
    if (loadedFull) return;
    if (region.latitudeDelta < 0.05) {
      const { coordinates } = await routesService.getRouteShape(id as string, true);
      if (coordinates.length) {
        setShapeCoords(coordinates);
        setLoadedFull(true);
      }
    }
  }, [id, loadedFull]);

  return (
    <ScreenContainer
      title={route?.name || 'Rota'}
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
      backgroundColor={NexguardColors.background}
      contentStyle={styles.screenContent}
    >
      <View style={styles.mapWrapper}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={initialRegion}
          onMapReady={() => setMapReady(true)}
          onRegionChangeComplete={handleRegionChangeComplete}
        >
          {coordinates.length > 1 && (
            <Polyline coordinates={coordinates} strokeColor={NexguardColors.primary} strokeWidth={5} />
          )}
        </MapView>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {!!route?.description && <Text style={styles.description}>{route.description}</Text>}

        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Distância</Text>
            <Text style={styles.infoValue}>
              {distanceKm > 0 ? `${distanceKm.toFixed(1)} km` : 'N/D'}
            </Text>
          </View>
          <View style={[styles.infoRow, { marginTop: 12 }]}>
            <Text style={styles.infoLabel}>Tempo estimado</Text>
            <Text style={styles.infoValue}>{estimatedMinutes > 0 ? formatTime(estimatedMinutes) : 'N/D'}</Text>
          </View>
          <View style={[styles.infoRow, { marginTop: 12 }]}>
            <Text style={styles.infoLabel}>Ganho de elevação</Text>
            <Text style={styles.infoValue}>{formatMeters(elevation.gain)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Perda de elevação</Text>
            <Text style={styles.infoValue}>{formatMeters(elevation.loss)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Elevação mínima</Text>
            <Text style={styles.infoValue}>{formatMeters(elevation.min)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Elevação máxima</Text>
            <Text style={styles.infoValue}>{formatMeters(elevation.max)}</Text>
          </View>
          <View style={styles.profileRow}>
            <Button
              title="Caminhar"
              onPress={() => setProfile('walk')}
              variant={profile === 'walk' ? 'secondary' : 'outline'}
              size="small"
              style={styles.profileBtn}
            />
            <Button
              title="Correr"
              onPress={() => setProfile('run')}
              variant={profile === 'run' ? 'secondary' : 'outline'}
              size="small"
              style={styles.profileBtn}
            />
            <Button
              title="Bicicleta"
              onPress={() => setProfile('bike')}
              variant={profile === 'bike' ? 'secondary' : 'outline'}
              size="small"
              style={styles.profileBtn}
            />
          </View>
          <Button
            title="Baixar para usar offline"
            onPress={handleDownload}
            loading={downloading}
            fullWidth
            size="large"
            variant="primary"
            icon="download"
            style={styles.downloadButton}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingBottom: 24 },
  mapWrapper: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: NexguardColors.white,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  map: { width: '100%', height: 380 },
  content: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 40 },
  description: { marginTop: 8, fontSize: 14, color: NexguardColors.gray700, lineHeight: 20 },
  card: {
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: NexguardColors.white,
    padding: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  infoRow: { marginTop: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: 14, color: NexguardColors.gray700 },
  infoValue: { fontSize: 14, fontWeight: '600', color: NexguardColors.secondary },
  downloadButton: { marginTop: 16 },
  profileRow: { marginTop: 12, flexDirection: 'row', gap: 8 },
  profileBtn: { flex: 1 },
});
