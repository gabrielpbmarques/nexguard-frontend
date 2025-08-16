import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from './api';
import { ApiResponse, Route, RouteWithCheckpoints } from '../types/api';

const STORAGE_KEYS = {
  ROUTES_INDEX: '@nexguard:routes:index',
  ROUTE: (id: string) => `@nexguard:route:${id}`,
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
      await AsyncStorage.setItem(STORAGE_KEYS.ROUTE(route.id), JSON.stringify(payload));
      const indexStr = await AsyncStorage.getItem(STORAGE_KEYS.ROUTES_INDEX);
      const index: Route[] = indexStr ? JSON.parse(indexStr) : [];
      const exists = index.some(r => r.id === route.id);
      const newIndex = exists ? index.map(r => (r.id === route.id ? { ...r, ...route } : r)) : [...index, route as Route];
      await AsyncStorage.setItem(STORAGE_KEYS.ROUTES_INDEX, JSON.stringify(newIndex));
      return true;
    } catch {
      return false;
    }
  }
}

export const routesService = new RoutesService();
export default routesService;
