import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { Button } from '../../components/ui/Button';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { NexguardColors } from '../../constants/Colors';
import { usePilgrimageSession } from '../../hooks/usePilgrimageSession';
import { routesService } from '../../services/RoutesService';
import { Route } from '../../types/api';

export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [route, setRoute] = useState<Route | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [shapeCoords, setShapeCoords] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [bbox, setBbox] = useState<[number, number, number, number] | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [loadedFull, setLoadedFull] = useState(false);
  const mapRef = useRef<MapView | null>(null);
  const [profile, setProfile] = useState<'walk' | 'run' | 'bike'>('walk');
  const session = usePilgrimageSession(shapeCoords);

  const load = useCallback(async () => {
    if (!id) return;
    const data = await routesService.getRouteDetails(id);
    setRoute(data as unknown as Route);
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

  const handleDownload = useCallback(async () => {
    if (!route) return;
    setDownloading(true);
    await routesService.downloadOffline(route);
    setDownloading(false);
  }, [route]);

  const handleEnd = useCallback(async () => {
    if (!id) return;
    try {
      await routesService.completeRoute({ routeId: id as string, endedAt: new Date().toISOString() });
    } catch {}
    session.end();
    router.back();
  }, [id, router, session]);

  const handleDevComplete = useCallback(async () => {
    if (!id) return;
    const distanceTotalM = Math.max(1, Math.round(distanceKm * 1000));
    const timeTotalS = Math.max(1, Math.round(estimatedMinutes * 60));
    try {
      await routesService.completeRoute({
        routeId: id as string,
        distanceTotalM,
        timeTotalS,
      });
    } catch {}
  }, [id, distanceKm, estimatedMinutes]);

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

  useEffect(() => {
    if (!session.active || !session.current || !mapRef.current) return;
    const { latitude, longitude } = session.current.coords;
    mapRef.current.animateToRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
  }, [session.active, session.current]);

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
          {session.active && session.current && (
            <Marker
              coordinate={{ latitude: session.current.coords.latitude, longitude: session.current.coords.longitude }}
              title="Você"
              pinColor={NexguardColors.secondary}
            />
          )}
        </MapView>
      </View>

      <View style={styles.actionBar}>
        {!session.active ? (
          <Button
            title="Iniciar Rota"
            onPress={session.start}
            fullWidth
            size="large"
            variant="primary"
            icon="walk"
          />
        ) : (
          <View style={styles.sessionPanel}>
            <View style={styles.sessionRow}>
              <Text style={styles.sessionLabel}>Restante</Text>
              <Text style={styles.sessionValue}>{(session.remainingMeters / 1000).toFixed(2)} km</Text>
            </View>
            {session.nearestDistance > 50 && (
              <Text style={styles.offRoute}>Você está a {session.nearestDistance.toFixed(0)} m do ponto mais próximo da rota.</Text>
            )}
            <View style={styles.controlsRow}>
              {!session.paused ? (
                <Button size="small" title="Pausar" onPress={session.pause} variant="outline" style={styles.controlBtn} />
              ) : (
                <Button size="small" title="Retomar" onPress={session.resume} variant="secondary" style={styles.controlBtn} />
              )}
              <Button size="small" title="Alerta" onPress={() => router.push('/(tabs)/emergency')} variant="outline" style={styles.controlBtn} />
              <Button size="small" title="Encerrar" onPress={handleEnd} variant="outline" style={styles.controlBtn} />
            </View>
          </View>
        )}
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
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
          <View style={styles.profileRow}>
            <Button
              title="Caminhar"
              onPress={() => setProfile('walk')}
              variant={profile === 'walk' ? 'primary' : 'outline'}
              size="small"
              style={styles.profileBtn}
            />
            <Button
              title="Correr"
              onPress={() => setProfile('run')}
              variant={profile === 'run' ? 'primary' : 'outline'}
              size="small"
              style={styles.profileBtn}
            />
            <Button
              title="Bicicleta"
              onPress={() => setProfile('bike')}
              variant={profile === 'bike' ? 'primary' : 'outline'}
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
          {__DEV__ && (
            <Button
              title="Criar conclusão de teste"
              onPress={handleDevComplete}
              fullWidth
              size="large"
              variant="secondary"
              icon="checkmark-circle"
              style={styles.downloadButton}
            />
          )}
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
  description: { marginTop: 8, fontSize: 16, color: NexguardColors.gray700, lineHeight: 20 },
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
  infoLabel: { fontSize: 16, color: NexguardColors.gray700 },
  infoValue: { fontSize: 16, fontWeight: '600', color: NexguardColors.secondary },
  downloadButton: { marginTop: 16 },
  profileRow: { marginTop: 12, flexDirection: 'row', gap: 8 },
  profileBtn: { flex: 1 },
  actionBar: { marginHorizontal: 16, marginTop: 12 },
  sessionPanel: { backgroundColor: NexguardColors.white, borderRadius: 12, padding: 12 },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionLabel: { fontSize: 16, color: NexguardColors.gray700 },
  sessionValue: { fontSize: 16, fontWeight: '700', color: NexguardColors.secondary },
  offRoute: { marginTop: 8, color: NexguardColors.warning },
  controlsRow: { marginTop: 12, flexDirection: 'row', gap: 8 },
  controlBtn: { flex: 1 },
});
