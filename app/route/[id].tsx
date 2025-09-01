import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { CertificateModal } from '../../components/route/CertificateModal';
import { Button } from '../../components/ui/Button';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { NexguardColors } from '../../constants/Colors';
import { useLocation } from '../../contexts/LocationContext';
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
  const [followUser, setFollowUser] = useState(false);
  const [starting, setStarting] = useState(false);
  const [awaitingFirstFix, setAwaitingFirstFix] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const session = usePilgrimageSession(shapeCoords);
  const { hasPermission, requestPermissions, startTracking } = useLocation();

  const presentCertificate = useCallback(() => {
    setShowCertificate(true);
  }, []);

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
      const cid = await routesService.completeRoute({ routeId: id as string, endedAt: new Date().toISOString() });
      setCertificateId(cid || null);
      if (cid) {
        await AsyncStorage.setItem('@nexguard:pending_certificate_id', cid);
      }
    } catch {}
    session.end();
    router.back();
  }, [id, router, session]);

  const handleDevComplete = useCallback(async () => {
    if (!id) return;
    const distanceTotalM = Math.max(1, Math.round(distanceKm * 1000));
    const timeTotalS = Math.max(1, Math.round(estimatedMinutes * 60));
    try {
      const cid = await routesService.completeRoute({ routeId: id as string, distanceTotalM, timeTotalS });
      setCertificateId(cid || null);
      if (cid) {
        await AsyncStorage.setItem('@nexguard:pending_certificate_id', cid);
      }
    } catch {}
    setCompleted(true);
    session.end();
    presentCertificate();
  }, [id, distanceKm, estimatedMinutes, session, presentCertificate]);

  const handleStart = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    try {
      if (!hasPermission) {
        const granted = await requestPermissions();
        if (!granted) {
          setStarting(false);
          return;
        }
      }
      await startTracking();
      session.start();
      setFollowUser(true);
      setAwaitingFirstFix(true);
      if (session.current && mapRef.current) {
        const { latitude, longitude } = session.current.coords;
        mapRef.current.animateToRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
      }
    } finally {
    }
  }, [starting, hasPermission, requestPermissions, startTracking, session]);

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

  useEffect(() => {
    if (session.current) {
      setAwaitingFirstFix(false);
      setStarting(false);
    }
  }, [session.current]);

  useEffect(() => {
    if (!id) return;
    if (!session.active) return;
    if (completed) return;
    if (session.remainingMeters <= 25) {
      setCompleted(true);
      const distanceTotalM = Math.max(1, Math.round(distanceKm * 1000));
      const timeTotalS = Math.max(1, Math.round(estimatedMinutes * 60));
      (async () => {
        try {
          const cid = await routesService.completeRoute({ routeId: id as string, distanceTotalM, timeTotalS });
          setCertificateId(cid || null);
          if (cid) {
            await AsyncStorage.setItem('@nexguard:pending_certificate_id', cid);
          }
        } catch {}
        session.end();
        presentCertificate();
      })();
    }
  }, [id, session.active, session.remainingMeters, completed, distanceKm, estimatedMinutes, routesService, presentCertificate]);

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
          showsUserLocation
          showsMyLocationButton
          followsUserLocation={session.active || followUser}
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

      <CertificateModal
        visible={showCertificate}
        distanceKm={distanceKm}
        estimatedMinutes={estimatedMinutes}
        onClose={() => setShowCertificate(false)}
        onViewCertificate={() => {
          setShowCertificate(false);
          if (certificateId) {
            router.push(`/pilgrimages/${certificateId}`);
          } else {
            router.push('/pilgrimages');
          }
        }}
      />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer} pointerEvents={showCertificate ? 'none' : 'auto'}>
        <View style={styles.actionBar}>
          {!session.active || awaitingFirstFix ? (
            <Button
              title={starting || awaitingFirstFix ? "Iniciando..." : "Iniciar Rota"}
              onPress={handleStart}
              fullWidth
              size="large"
              variant="primary"
              icon="hiking"
              loading={starting || awaitingFirstFix}
              disabled={starting || awaitingFirstFix}
            />
          ) : (
            <View style={styles.sessionPanel}>
              {awaitingFirstFix && (
                <View style={styles.statusRow}>
                  <ActivityIndicator size="small" color={NexguardColors.info} />
                  <Text style={styles.statusText}>Localizando sua posição...</Text>
                </View>
              )}
              <View style={styles.sessionChipsRow}>
                <View style={[styles.chip, { backgroundColor: NexguardColors.primaryLight }] }>
                  <Text style={[styles.chipLabel, { color: NexguardColors.gray700 }]}>Restante</Text>
                  <Text style={[styles.chipValue, { color: NexguardColors.gray900 }]}>{(session.remainingMeters / 1000).toFixed(2)} km</Text>
                </View>
                <View style={[styles.chip, { backgroundColor: NexguardColors.secondaryLight }] }>
                  <Text style={[styles.chipLabel, { color: NexguardColors.white }]}>Estimado</Text>
                  <Text style={[styles.chipValue, { color: NexguardColors.white }]}>{estimatedMinutes > 0 ? formatTime(estimatedMinutes) : 'N/D'}</Text>
                </View>
              </View>
              {session.nearestDistance > 50 && (
                <Text style={styles.offRoute}>Você está a {session.nearestDistance.toFixed(0)} m do ponto mais próximo da rota.</Text>
              )}
              <View style={styles.controlsRow}>
                {!session.paused ? (
                  <Button size="small" title="Pausar" onPress={session.pause} variant="outline" style={styles.controlBtn} icon="pause" />
                ) : (
                  <Button size="small" title="Retomar" onPress={session.resume} variant="secondary" style={styles.controlBtn} icon="play" />
                )}
                <Button size="small" title="Alerta" onPress={() => router.push('/create-alert')} variant="primary" style={styles.controlBtn} icon="alert" />
                <Button size="small" title="Encerrar" onPress={handleEnd} variant="outline" style={styles.controlBtn} icon="stop" />
              </View>
            </View>
          )}
        </View>

        <View style={styles.infoPanel}>
          <View style={styles.infoChipsRow}>
            <View style={[styles.chip, { backgroundColor: NexguardColors.primaryLight }]}>
              <Text style={[styles.chipLabel, { color: NexguardColors.gray700 }]}>Distância</Text>
              <Text style={[styles.chipValue, { color: NexguardColors.gray900 }]}>
                {distanceKm > 0 ? `${distanceKm.toFixed(1)} km` : 'N/D'}
              </Text>
            </View>
            <View style={[styles.chip, { backgroundColor: NexguardColors.secondaryLight }]}>
              <Text style={[styles.chipLabel, { color: NexguardColors.white }]}>Tempo Estimado</Text>
              <Text style={[styles.chipValue, { color: NexguardColors.white }]}>
                {estimatedMinutes > 0 ? formatTime(estimatedMinutes) : 'N/D'}
              </Text>
            </View>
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
              icon="check-circle"
              style={styles.downloadButton}
            />
          )}
        </View>

        <View style={styles.card}>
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
  infoPanel: {
    marginTop: 12,
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  infoChipsRow: { flexDirection: 'row', gap: 8 },
  sessionPanel: { backgroundColor: NexguardColors.white, borderRadius: 12, padding: 12 },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionChipsRow: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  chipLabel: { fontSize: 12, opacity: 0.8 },
  chipValue: { fontSize: 16, fontWeight: '700' },
  sessionLabel: { fontSize: 16, color: NexguardColors.gray700 },
  sessionValue: { fontSize: 16, fontWeight: '700', color: NexguardColors.secondary },
  offRoute: { marginTop: 8, color: NexguardColors.warning },
  controlsRow: { marginTop: 12, flexDirection: 'row', gap: 8 },
  controlBtn: { flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  statusText: { fontSize: 14, color: NexguardColors.info },
  certificateOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 1000, elevation: 10 },
  certificateCard: { width: '86%', borderRadius: 16, backgroundColor: NexguardColors.white, padding: 20, elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  certificateTitle: { fontSize: 24, fontWeight: '800', color: NexguardColors.secondary, textAlign: 'center' },
  certificateSubtitle: { fontSize: 16, color: NexguardColors.gray600, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  certificateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  certificateLabel: { fontSize: 14, color: NexguardColors.gray700 },
  certificateValue: { fontSize: 16, fontWeight: '700', color: NexguardColors.secondary },
});
