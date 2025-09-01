import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from './api';
import { ApiResponse, Route, RouteCheckpoint, RouteWithCheckpoints } from '../types/api';

const STORAGE_KEYS = {
  ROUTES_INDEX: '@nexguard:routes:index',
  ROUTE: (id: string) => `@nexguard:route:${id}`,
  ROUTE_SHAPE_SIMPLIFIED: (id: string) => `@nexguard:route:${id}:shape:simplified`,
  ROUTE_SHAPE_FULL: (id: string) => `@nexguard:route:${id}:shape:full`,
};

class RoutesService {
  async listRoutes(): Promise<Route[]> {
    try {
      const resp = await apiService.getRoutes();
      const data = (resp as ApiResponse<Route[]>).data || [];
      if (Array.isArray(data)) {
        await AsyncStorage.setItem(STORAGE_KEYS.ROUTES_INDEX, JSON.stringify(data));
        return data;
      }
      return [];
    } catch {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.ROUTES_INDEX);
      if (cached) {
        return JSON.parse(cached) as Route[];
      }
      return [];
    }
  }

  async getRouteDetails(id: string): Promise<RouteWithCheckpoints | null> {
    try {
      const resp = await apiService.getRouteById(id);
      const raw = resp as any;
      const data: RouteWithCheckpoints | null = (raw && raw.data) ? raw.data : (raw || null);
      if (data) {
        await AsyncStorage.setItem(STORAGE_KEYS.ROUTE(id), JSON.stringify(data));
        return data;
      }
      return null;
    } catch {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.ROUTE(id));
      if (cached) {
        return JSON.parse(cached) as RouteWithCheckpoints;
      }
      return null;
    }
  }

  async downloadOffline(route: RouteWithCheckpoints | Route): Promise<boolean> {
    try {
      const hasCheckpoints = (route as RouteWithCheckpoints).checkpoints !== undefined;
      let payload: RouteWithCheckpoints | null = null;
      if (hasCheckpoints) {
        payload = route as RouteWithCheckpoints;
      } else {
        const details = await this.getRouteDetails(route.id);
        payload = details || ({ ...route, checkpoints: [] } as RouteWithCheckpoints);
      }

      if (!payload) return false;

      if (!payload.checkpoints || payload.checkpoints.length === 0) {
        const first = await this.getRouteCheckpoints(route.id, 1, 500);
        let cps: RouteCheckpoint[] = first.data || [];
        const totalPages = first.meta?.totalPages || 1;
        if (totalPages > 1) {
          for (let p = 2; p <= totalPages; p++) {
            const page = await this.getRouteCheckpoints(route.id, p, 500);
            cps = cps.concat(page.data || []);
          }
        }
        payload = { ...(payload as RouteWithCheckpoints), checkpoints: cps };
      }

      await AsyncStorage.setItem(STORAGE_KEYS.ROUTE(route.id), JSON.stringify(payload));

      const s1 = await this.getRouteShape(route.id, false);
      const s2 = await this.getRouteShape(route.id, true);
      if (!s1 || !s2) return false;

      const indexStr = await AsyncStorage.getItem(STORAGE_KEYS.ROUTES_INDEX);
      const index: Route[] = indexStr ? JSON.parse(indexStr) : [];
      const exists = index.some(r => r.id === route.id);
      const stamp = new Date().toISOString();
      const baseMerge: Route = { ...(route as Route), offline_available: true, offline_updated_at: stamp };
      const newIndex = exists
        ? index.map(r => (r.id === route.id ? { ...r, ...baseMerge } : r))
        : [...index, baseMerge];
      await AsyncStorage.setItem(STORAGE_KEYS.ROUTES_INDEX, JSON.stringify(newIndex));

      const cachedRouteStr = await AsyncStorage.getItem(STORAGE_KEYS.ROUTE(route.id));
      if (cachedRouteStr) {
        const cachedRoute = JSON.parse(cachedRouteStr);
        const updated = { ...cachedRoute, offline_available: true, offline_updated_at: stamp };
        await AsyncStorage.setItem(STORAGE_KEYS.ROUTE(route.id), JSON.stringify(updated));
      }

      return true;
    } catch {
      return false;
    }
  }

  async getRouteCheckpoints(
    routeId: string,
    page = 1,
    limit = 500,
  ): Promise<{ data: RouteCheckpoint[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
    const resp = await apiService.getRouteCheckpoints(routeId, page, limit);
    const raw = resp as any;
    const data = raw?.data ?? [];
    const meta = raw?.meta ?? { page, limit, total: data.length, totalPages: 1 };
    return { data, meta };
  }

  async getRouteShape(
    routeId: string,
    full = false,
  ): Promise<{ coordinates: Array<{ latitude: number; longitude: number }>; bbox: [number, number, number, number] | null; points: number; simplified: boolean } > {
    const cacheKey = full ? STORAGE_KEYS.ROUTE_SHAPE_FULL(routeId) : STORAGE_KEYS.ROUTE_SHAPE_SIMPLIFIED(routeId);
    const cachedStr = await AsyncStorage.getItem(cacheKey);

    const getDecoded = (poly: string | undefined, bboxVal: any, pointsVal: any, simplifiedVal: any) => {
      const decode = (str: string): Array<{ latitude: number; longitude: number }> => {
        let index = 0;
        let lat = 0;
        let lng = 0;
        const coordinates: Array<{ latitude: number; longitude: number }> = [];
        while (index < str.length) {
          let b = 0;
          let shift = 0;
          let result = 0;
          do {
            b = str.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
          } while (b >= 0x20);
          const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
          lat += dlat;
          shift = 0;
          result = 0;
          do {
            b = str.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
          } while (b >= 0x20);
          const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
          lng += dlng;
          coordinates.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
        }
        return coordinates;
      };
      const coordinates = poly ? decode(poly) : [];
      const bbox = (bboxVal as any) || null;
      const points = Number(pointsVal || 0);
      const simplified = Boolean(simplifiedVal ?? !full);
      return { coordinates, bbox, points, simplified };
    };

    if (cachedStr) {
      try {
        const cached = JSON.parse(cachedStr) as { polyline: string; bbox: any; points: number; simplified: boolean };
        return getDecoded(cached.polyline, cached.bbox, cached.points, cached.simplified);
      } catch {}
    }

    const resp = await apiService.getRouteShape(routeId, full);
    const raw = resp as any;
    const polyline: string | undefined = raw?.polyline ?? raw?.data?.polyline;
    const bbox = (raw?.bbox ?? raw?.data?.bbox) || null;
    const points = raw?.points ?? raw?.data?.points ?? 0;
    const simplified = raw?.simplified ?? raw?.data?.simplified ?? !full;

    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify({ polyline, bbox, points, simplified }));
    } catch {}
    return getDecoded(polyline, bbox, points, simplified);
  }

  async completeRoute(input: { routeId: string; distanceTotalM?: number; timeTotalS?: number; endedAt?: string }): Promise<string | null> {
    const payload = {
      route_id: input.routeId,
      distance_total_m: input.distanceTotalM,
      time_total_s: input.timeTotalS,
      ended_at: input.endedAt,
    };
    const resp = await apiService.completePilgrimage(payload);
    const raw: any = resp as any;
    const id: string | undefined = raw?.data?.id ?? raw?.id;
    if (id && typeof id === 'string') return id;
    return null;
  }
}

export const routesService = new RoutesService();
export default routesService;
