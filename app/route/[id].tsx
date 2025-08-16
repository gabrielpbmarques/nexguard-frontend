import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useLocalSearchParams } from 'expo-router';
import { routesService } from '../../services/RoutesService';
import { RouteCheckpoint, RouteWithCheckpoints } from '../../types/api';
import { NexguardColors } from '../../constants/Colors';
import { Button } from '../../components/ui/Button';

export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [route, setRoute] = useState<RouteWithCheckpoints | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const data = await routesService.getRouteDetails(id);
    setRoute(data);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const initialRegion = useMemo(() => {
    if (route?.checkpoints?.length) {
      const first = route.checkpoints[0];
      return {
        latitude: first.latitude,
        longitude: first.longitude,
        latitudeDelta: 0.2,
        longitudeDelta: 0.2,
      };
    }
    return {
      latitude: -23.4306,
      longitude: -45.0834,
      latitudeDelta: 3,
      longitudeDelta: 3,
    };
  }, [route]);

  const coordinates = useMemo(() => {
    return (route?.checkpoints || []).map((c: RouteCheckpoint) => ({ latitude: c.latitude, longitude: c.longitude }));
  }, [route]);

  const computedDistanceKm = useMemo(() => {
    const pts = route?.checkpoints || [];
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
  }, [route]);

  const handleDownload = useCallback(async () => {
    if (!route) return;
    setDownloading(true);
    await routesService.downloadOffline(route);
    setDownloading(false);
  }, [route]);

  return (
    <View style={styles.container}>
      <MapView style={styles.map} provider={PROVIDER_GOOGLE} initialRegion={initialRegion}>
        {coordinates.length > 1 && (
          <Polyline coordinates={coordinates} strokeColor={NexguardColors.primary} strokeWidth={4} />
        )}
        {(route?.checkpoints || []).map((c) => (
          <Marker key={c.id} coordinate={{ latitude: c.latitude, longitude: c.longitude }} title={c.name || `Ponto ${c.order}`} />
        ))}
      </MapView>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>{route?.name || 'Rota'}</Text>
        {!!route?.description && <Text style={styles.description}>{route.description}</Text>}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Distância</Text>
          <Text style={styles.infoValue}>
            {route?.distance && route.distance > 0
              ? `${route.distance.toFixed(1)} km`
              : computedDistanceKm > 0
              ? `${computedDistanceKm.toFixed(1)} km`
              : 'N/D'}
          </Text>
        </View>

        <Button title="Baixar offline" onPress={handleDownload} loading={downloading} fullWidth style={{ marginTop: 12 }} icon="download" />

        <Text style={styles.sectionTitle}>Checkpoints</Text>
        {(route?.checkpoints || []).map((c) => (
          <View key={c.id} style={styles.checkpointItem}>
            <Text style={styles.checkpointTitle}>{c.name || `Ponto ${c.order}`}</Text>
            <Text style={styles.checkpointSubtitle}>{`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: NexguardColors.background },
  map: { width: '100%', height: 260 },
  content: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: '700', color: NexguardColors.secondary },
  description: { marginTop: 8, fontSize: 14, color: NexguardColors.gray700, lineHeight: 20 },
  infoRow: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: 14, color: NexguardColors.gray700 },
  infoValue: { fontSize: 14, fontWeight: '600', color: NexguardColors.secondary },
  sectionTitle: { marginTop: 20, marginBottom: 8, fontSize: 16, fontWeight: '700', color: NexguardColors.secondary },
  checkpointItem: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: NexguardColors.gray200 },
  checkpointTitle: { fontSize: 14, fontWeight: '600', color: NexguardColors.secondary },
  checkpointSubtitle: { fontSize: 12, color: NexguardColors.gray600 },
});
