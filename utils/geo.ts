export type LatLng = { latitude: number; longitude: number };

const toRad = (v: number) => (v * Math.PI) / 180;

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
