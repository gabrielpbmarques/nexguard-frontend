import { Linking, Platform } from "react-native";

export type LatLng = { latitude: number; longitude: number };
export type LngLat = [number, number];

export type MapViewport = {
  center: LngLat;
  zoomLevel: number;
};

const toRad = (v: number) => (v * Math.PI) / 180;

export async function openMapNavigation(lat: number, lng: number) {
    const wazeUrl = `waze://?ll=${lat},${lng}&navigate=yes`;
    const canOpenWaze = await Linking.canOpenURL(wazeUrl).catch(() => false);

    if (canOpenWaze) {
        await Linking.openURL(wazeUrl);
        return;
    }

    if (Platform.OS === 'ios') {
        await Linking.openURL(`maps://?daddr=${lat},${lng}&dirflg=d`);
        return;
    }

    const googleUrl = `google.navigation:q=${lat},${lng}`;
    const canOpenGoogle = await Linking.canOpenURL(googleUrl).catch(() => false);

    if (canOpenGoogle) {
        await Linking.openURL(googleUrl);
        return;
    }

    await Linking.openURL(`geo:${lat},${lng}?q=${lat},${lng}`);
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  return d;
}

export function cumulativeDistances(path: LatLng[]): number[] {
  const cum: number[] = [0];
  for (let i = 1; i < path.length; i++) {
    cum[i] = cum[i - 1] + haversineMeters(path[i - 1], path[i]);
  }
  return cum;
}

export function nearestPointOnPath(point: LatLng, path: LatLng[]): { index: number; distanceMeters: number } {
  if (!path.length) return { index: -1, distanceMeters: Infinity };
  let bestIdx = 0;
  let bestDist = haversineMeters(point, path[0]);
  for (let i = 1; i < path.length; i++) {
    const d = haversineMeters(point, path[i]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return { index: bestIdx, distanceMeters: bestDist };
}

export function distanceRemainingFromIndex(cumDist: number[], index: number): number {
  if (!cumDist.length || index < 0) return 0;
  const total = cumDist[cumDist.length - 1];
  const curr = cumDist[Math.min(index, cumDist.length - 1)];
  return Math.max(0, total - curr);
}

export function calculateMapViewportFromCoordinates(
  coordinates: LngLat[],
  options?: {
    minZoom?: number;
    maxZoom?: number;
    singlePointZoom?: number;
    emptyFallbackCenter?: LngLat;
  },
): MapViewport {
  const minZoom = options?.minZoom ?? 2;
  const maxZoom = options?.maxZoom ?? 16;
  const singlePointZoom = options?.singlePointZoom ?? 16;
  const emptyFallbackCenter = options?.emptyFallbackCenter ?? [0, 0];

  if (!coordinates.length) {
    return {
      center: emptyFallbackCenter,
      zoomLevel: minZoom,
    };
  }

  if (coordinates.length === 1) {
    return {
      center: coordinates[0],
      zoomLevel: Math.min(maxZoom, Math.max(minZoom, singlePointZoom)),
    };
  }

  let minLon = Number.POSITIVE_INFINITY;
  let minLat = Number.POSITIVE_INFINITY;
  let maxLon = Number.NEGATIVE_INFINITY;
  let maxLat = Number.NEGATIVE_INFINITY;

  coordinates.forEach(([lon, lat]) => {
    minLon = Math.min(minLon, lon);
    minLat = Math.min(minLat, lat);
    maxLon = Math.max(maxLon, lon);
    maxLat = Math.max(maxLat, lat);
  });

  const center: LngLat = [
    (minLon + maxLon) / 2,
    (minLat + maxLat) / 2,
  ];

  // Approximate zoom from geographic span. Bigger span => lower zoom.
  const lonSpan = Math.max(maxLon - minLon, 0.0001);
  const latSpan = Math.max(maxLat - minLat, 0.0001);
  const dominantSpan = Math.max(lonSpan, latSpan);
  const rawZoom = Math.log2(360 / dominantSpan) + 1;

  return {
    center,
    zoomLevel: Math.min(maxZoom, Math.max(minZoom, rawZoom)),
  };
}
