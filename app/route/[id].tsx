import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { CertificateModal } from '../../components/route/CertificateModal';
import { Button } from '../../components/ui/Button';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { NexguardColors } from '../../constants/Colors';
import { usePilgrimage } from '../../contexts/PilgrimageContext';
import { routesService } from '../../services/RoutesService';
import { locationService } from '../../services/LocationService';
import { Route } from '../../types/api';

function GlassBox({
  children,
  style,
  tint = 'dark' as 'light' | 'dark',
  intensity = Platform.OS === 'ios' ? 30 : 20,
  padding = 10,
  border = true,
}: {
  children: React.ReactNode;
  style?: any;
  tint?: 'light' | 'dark';
  intensity?: number;
  padding?: number;
  border?: boolean;
}) {
  return (
    <View style={[styles.glassContainer, border && styles.glassBorder, style]}>
      <BlurView intensity={intensity} tint={tint} style={StyleSheet.absoluteFill} />
      <View
        style={[
          StyleSheet.absoluteFill,
          tint === 'dark' ? styles.glassShadeDark : styles.glassShadeLight,
        ]}
      />
      <View style={{ padding }}>{children}</View>
    </View>
  );
}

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
  const didInitialFit = useRef(false);

  const [profile] = useState<'walk' | 'run' | 'bike'>('walk');
  const [followUser, setFollowUser] = useState(false);

  const [starting, setStarting] = useState(false);
  const [awaitingFirstFix, setAwaitingFirstFix] = useState(false);
  const [completed, setCompleted] = useState(false);

  const [showCertificate, setShowCertificate] = useState(false);
  const [certificateId, setCertificateId] = useState<string | null>(null);

  const pilgrimage = usePilgrimage();

  const presentCertificate = useCallback(() => setShowCertificate(true), []);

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

  const speedKmH = useMemo(() => (profile === 'walk' ? 4.5 : profile === 'run' ? 9 : 15), [profile]);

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
    } catch {}
    setCompleted(true);
    pilgrimage.end();
    presentCertificate();
  }, [id, pilgrimage, presentCertificate]);

  const handleStart = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    try {
      const ok = await pilgrimage.start({ routeId: id as string, routeName: route?.name || 'Rota', path: shapeCoords });
      if (!ok) {
        setStarting(false);
        return;
      }
      setFollowUser(true);
      setAwaitingFirstFix(true);
      if (pilgrimage.current && mapRef.current) {
        const { latitude, longitude } = pilgrimage.current.coords;
        mapRef.current.animateToRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
      }
    } finally {}
  }, [starting, pilgrimage, id, route?.name, shapeCoords]);

  useEffect(() => {
    if (!mapReady || didInitialFit.current) return;
    if (bbox && mapRef.current) {
      const [minLng, minLat, maxLng, maxLat] = bbox;
      mapRef.current.fitToCoordinates(
        [
          { latitude: minLat, longitude: minLng },
          { latitude: maxLat, longitude: maxLng },
        ],
        { edgePadding: { top: 32, right: 32, bottom: 32, left: 32 }, animated: true }
      );
      didInitialFit.current = true;
    } else if (shapeCoords.length > 1 && mapRef.current) {
      mapRef.current.fitToCoordinates(shapeCoords, {
        edgePadding: { top: 32, right: 32, bottom: 32, left: 32 },
        animated: true,
      });
      didInitialFit.current = true;
    }
  }, [mapReady, bbox, shapeCoords]);

  useEffect(() => {
    if (pilgrimage.current) {
      setAwaitingFirstFix(false);
      setStarting(false);
    }
  }, [pilgrimage.current]);

  useEffect(() => {
    if (!id) return;
    if (!pilgrimage.active) return;
    if (completed) return;
    if (pilgrimage.remainingMeters <= 25) {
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
        pilgrimage.end();
        presentCertificate();
      })();
    }
  }, [id, pilgrimage.active, pilgrimage.remainingMeters, completed, distanceKm, estimatedMinutes, routesService, presentCertificate, pilgrimage]);

  const handleRegionChangeComplete = useCallback(
    async (region: Region) => {
      if (!id) return;
      if (loadedFull) return;
      if (region.latitudeDelta < 0.05) {
        const { coordinates } = await routesService.getRouteShape(id as string, true);
        if (coordinates.length) {
          setShapeCoords(coordinates);
          setLoadedFull(true);
        }
      }
    },
    [id, loadedFull]
  );

  useEffect(() => {
    if (!followUser || !mapRef.current) return;
    if (pilgrimage.current) {
      const { latitude, longitude } = pilgrimage.current.coords;
      mapRef.current.animateToRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
      return;
    }
    (async () => {
      const last = await locationService.getLastKnownLocation();
      const loc = last || (await locationService.getCurrentLocation('normal'));
      if (loc && mapRef.current) {
        const { latitude, longitude } = loc.coords;
        mapRef.current.animateToRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
      }
    })();
  }, [followUser, pilgrimage.current]);

  const isIdle = !pilgrimage.active || awaitingFirstFix;

  return (
    <ScreenContainer
      title={route?.name || 'Rota'}
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
      backgroundColor={NexguardColors.background}
    >
      {/* MAP CARD */}
      <View style={styles.mapWrapper}>
        <View style={styles.mapTopGradient} />
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={initialRegion}
          showsUserLocation
          followsUserLocation={followUser}
          onMapReady={() => setMapReady(true)}
          onRegionChangeComplete={handleRegionChangeComplete}
        >
          {coordinates.length > 1 && (
            <Polyline coordinates={coordinates} strokeColor={NexguardColors.primary} strokeWidth={5} />
          )}
          {pilgrimage.active && pilgrimage.current && (
            <Marker
              coordinate={{ latitude: pilgrimage.current.coords.latitude, longitude: pilgrimage.current.coords.longitude }}
              title="Você"
              pinColor={NexguardColors.secondary}
            />
          )}
        </MapView>

        {/* KPIs no topo (glass) */}
        <View style={styles.overlayTopRow}>
          <GlassBox style={styles.pillGlass} tint="dark" intensity={28} padding={10}>
            <Text style={styles.pillLabel}>Distância</Text>
            <Text style={styles.pillValue}>
              {distanceKm > 0 ? `${distanceKm.toFixed(1)} km` : 'N/D'}
            </Text>
          </GlassBox>

          <GlassBox style={styles.pillGlass} tint="dark" intensity={28} padding={10}>
            <Text style={styles.pillLabel}>Tempo estimado</Text>
            <Text style={styles.pillValue}>
              {estimatedMinutes > 0 ? formatTime(estimatedMinutes) : 'N/D'}
            </Text>
          </GlassBox>
        </View>

        {/* Status (glass) */}
        {pilgrimage.active && (
          <GlassBox style={styles.overlayStatusBar} tint="dark" intensity={24} padding={10}>
            {awaitingFirstFix ? (
              <View style={styles.statusRow}>
                <ActivityIndicator size="small" color={NexguardColors.info} />
                <Text style={styles.statusText}>Localizando sua posição...</Text>
              </View>
            ) : (
              <>
                {pilgrimage.nearestDistance > 50 && (
                  <Text style={styles.offRoute}>
                    Fora da rota • {(pilgrimage.nearestDistance / 1000).toFixed(1)} km do trecho mais próximo
                  </Text>
                )}
              </>
            )}
          </GlassBox>
        )}

        {/* TOOLBAR FLUTUANTE (início/controles + download quadrado) */}
        <GlassBox style={styles.fabBar} tint="light" intensity={20} padding={10}>
          {isIdle ? (
            <View style={styles.startRow}>
              <Button
                title={starting || awaitingFirstFix ? 'Iniciando...' : 'Iniciar rota'}
                onPress={handleStart}
                fullWidth
                size="large"
                variant="secondary"
                icon="hiking"
                loading={starting || awaitingFirstFix}
                disabled={starting || awaitingFirstFix}
                style={styles.startBtn}
              />
              <Button
                title=""
                onPress={handleDownload}
                loading={downloading}
                size="small"
                variant="secondary"
                icon="download"
                style={styles.iconSquare}
              />
            </View>
          ) : (
            <View style={styles.controlsStack}>
              {/* Linha de cima: Pausar/Retomar e Parar */}
              <View style={styles.controlsRow}>
                {!pilgrimage.paused ? (
                  <Button
                    size="small"
                    title="Pausar"
                    onPress={pilgrimage.pause}
                    variant="outlineSecondary"
                    style={styles.controlBtn}
                    icon="pause"
                  />
                ) : (
                  <Button
                    size="small"
                    title="Retomar"
                    onPress={pilgrimage.resume}
                    variant="outlineSecondary"
                    style={styles.controlBtn}
                    icon="play"
                  />
                )}
                <Button
                  size="small"
                  title="Parar"
                  onPress={handleEnd}
                  variant="outlineSecondary"
                  style={styles.controlBtn}
                  icon="stop"
                />
              </View>

              {/* Linha de baixo: ALERTA (destaque vermelho, full-width) */}
              <Button
                size="large"
                title="ALERTA"
                onPress={() => router.push('/create-alert')}
                variant="secondary" // mantém ícone/texto brancos
                icon="alert"
                fullWidth
                style={styles.alertBtn}
                textStyle={styles.alertText}
              />
            </View>
          )}
        </GlassBox>

        {/* Seguir posição (glass) */}
        <GlassBox style={styles.followToggleRow} tint="dark" intensity={22} padding={0}>
          <Button
            size="small"
            variant={followUser ? 'primary' : 'secondary'}
            title={followUser ? 'Seguindo você' : 'Seguir posição'}
            icon={followUser ? 'crosshairs-gps' : 'crosshairs'}
            onPress={() => setFollowUser((v) => !v)}
          />
        </GlassBox>
      </View>

      {/* CERTIFICADO */}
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
    </ScreenContainer>
  );
}

const CARD_RADIUS = 16;

const styles = StyleSheet.create({
  // MAP WRAPPER
  mapWrapper: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
    backgroundColor: NexguardColors.white,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    position: 'relative',
    height: '100%',
  },
  map: { width: '100%', height: '100%' },

  mapTopGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    zIndex: 1,
  },

  glassContainer: { borderRadius: 12, overflow: 'hidden' },
  glassBorder: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  glassShadeDark: { backgroundColor: 'rgba(15, 23, 42, 0.35)' },
  glassShadeLight: { backgroundColor: 'rgba(255, 255, 255, 0.28)' },

  // OVERLAYS
  overlayTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    zIndex: 2,
  },
  pillGlass: { flex: 1 },
  pillLabel: { fontSize: 11, color: NexguardColors.white, opacity: 0.92 },
  pillValue: { marginTop: 2, fontSize: 15, fontWeight: '700', color: NexguardColors.white },

  overlayStatusBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 148, // deu espaço extra pro ALERTA full-width
    zIndex: 2,
    borderRadius: 10,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { fontSize: 13, color: NexguardColors.white },
  offRoute: { fontSize: 13, color: NexguardColors.warning, fontWeight: '700' },

  // FAB / TOOLBAR
  fabBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 3,
    borderRadius: CARD_RADIUS,
  },
  startRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  startBtn: { flex: 1 },
  iconSquare: {
    width: 56,
    height: 56,
    padding: 0,
    margin: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },

  controlsStack: { gap: 10 },
  controlsRow: { flexDirection: 'row', gap: 8 },
  controlBtn: { flex: 1 },

  // ALERTA destacado
  alertBtn: {
    backgroundColor: NexguardColors.error, // vermelho do tema
    borderColor: NexguardColors.error,
    // opcional: leve sombra pra “flutuar” mais
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  alertText: {
    // garante legibilidade caso seu tema mude
    color: NexguardColors.white,
    letterSpacing: 0.5,
    fontWeight: '800',
  },

  // Toggle seguir posição
  followToggleRow: {
    position: 'absolute',
    right: 12,
    top: 24 + 48,
    zIndex: 2,
    borderRadius: 12,
  },
});
