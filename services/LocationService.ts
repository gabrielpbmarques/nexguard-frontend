import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { UpdateUserLocationDto } from '../types/api';
import { apiService } from './api';

const LOCATION_TASK_NAME = 'background-location-task';
const LOCATION_UPDATE_INTERVAL = 30000;

interface LocationAccuracyStrategy {
  accuracy: Location.Accuracy;
  timeout: number;
}

interface CachedLocation {
  location: Location.LocationObject;
  timestamp: number;
  accuracy: number;
}

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: any) => {
  if (error) {
    console.error('❌ Erro no background task:', error);
    return;
  }
  if (data) {
    const { locations } = data;
    if (locations && locations.length > 0) {
      const location = locations[0];
      console.log('📍 Background update:', location.coords);

      const isAuthenticated = await apiService.isAuthenticatedWithStorage();
      if (!isAuthenticated) return;

      try {
        const locationData: UpdateUserLocationDto = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy || 0,
          altitude: location.coords.altitude || 0,
          altitudeAccuracy: location.coords.altitudeAccuracy || 0,
          heading: location.coords.heading || 0,
          speed: location.coords.speed || 0,
        };
        await apiService.updateUserLocation(locationData);
        console.log('✅ Localização enviada em background');
      } catch (err) {
        console.error('❌ Erro ao enviar localização background:', err);
      }
    }
  }
});

class LocationService {
  private isMonitoring = false;
  private watchSubscription: Location.LocationSubscription | null = null;
  private lastUpdateTime = 0;
  private cachedLocations: Map<string, CachedLocation> = new Map();
  private pendingRequests: Map<string, Promise<Location.LocationObject | null>> = new Map();
  private readonly CACHE_DURATIONS = {
    emergency: 10000,
    normal: 60000,
    background: 300000
  };

  private readonly ACCURACY_STRATEGIES: Record<string, LocationAccuracyStrategy> = {
    emergency: {
      accuracy: Location.Accuracy.High,
      timeout: 8000,
    },
    normal: {
      accuracy: Location.Accuracy.Balanced,
      timeout: 12000,
    },
    background: {
      accuracy: Location.Accuracy.Low,
      timeout: 15000,
    }
  };

  async initialize(): Promise<boolean> {
    const hasServices = await Location.hasServicesEnabledAsync();
    if (!hasServices) return false;

    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  }

  async startLocationMonitoring(): Promise<boolean> {
    if (this.isMonitoring) return true;
  
    const ok = await this.initialize();
    if (!ok) return false;
  
    this.watchSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: LOCATION_UPDATE_INTERVAL,
        distanceInterval: 15,
      },
      this.handleLocationUpdate.bind(this)
    );
  
    this.isMonitoring = true;
    return true;
  }

  async stopLocationMonitoring(): Promise<void> {
    if (this.watchSubscription) {
      this.watchSubscription.remove();
      this.watchSubscription = null;
    }

    const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (isRunning) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }

    this.isMonitoring = false;
  }

  isLocationMonitoring(): boolean {
    return this.isMonitoring;
  }

  async getCurrentLocation(priority: 'emergency' | 'normal' | 'background' = 'normal'): Promise<Location.LocationObject | null> {
    try {
      const isAuthenticated = await apiService.isAuthenticatedWithStorage();
      if (!isAuthenticated) return null;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return null;

      const cacheKey = `current_${priority}`;
      const cached = this.getCachedLocation(cacheKey, priority);
      if (cached) {
        console.log(`📍 Usando localização em cache (${priority})`);
        return cached;
      }

      if (this.pendingRequests.has(cacheKey)) {
        console.log(`📍 Aguardando requisição em andamento (${priority})`);
        return await this.pendingRequests.get(cacheKey)!;
      }

      const strategy = this.ACCURACY_STRATEGIES[priority];
      const locationPromise = this.fetchLocationWithStrategy(strategy);
      this.pendingRequests.set(cacheKey, locationPromise);

      try {
        const location = await locationPromise;
        if (location) {
          this.setCachedLocation(cacheKey, location, priority);
        }
        return location;
      } finally {
        this.pendingRequests.delete(cacheKey);
      }
    } catch {
      return null;
    }
  }

  private async fetchLocationWithStrategy(strategy: LocationAccuracyStrategy): Promise<Location.LocationObject | null> {
    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), strategy.timeout);
    });

    const locationPromise = Location.getCurrentPositionAsync({
      accuracy: strategy.accuracy,
    });

    console.log(`📍 Obtendo nova localização (accuracy: ${strategy.accuracy})`);
    return await Promise.race([locationPromise, timeoutPromise]);
  }

  private getCachedLocation(key: string, priority: 'emergency' | 'normal' | 'background'): Location.LocationObject | null {
    const cached = this.cachedLocations.get(key);
    if (!cached) return null;

    const now = Date.now();
    const maxAge = this.CACHE_DURATIONS[priority];
    
    if (now - cached.timestamp > maxAge) {
      this.cachedLocations.delete(key);
      return null;
    }

    return cached.location;
  }

  private setCachedLocation(key: string, location: Location.LocationObject, priority: 'emergency' | 'normal' | 'background'): void {
    this.cachedLocations.set(key, {
      location,
      timestamp: Date.now(),
      accuracy: location.coords.accuracy || 0
    });

    setTimeout(() => {
      this.cachedLocations.delete(key);
    }, this.CACHE_DURATIONS[priority] + 5000);
  }

  async getLastKnownLocation(): Promise<Location.LocationObject | null> {
    try {
      const lastLocation = await Location.getLastKnownPositionAsync({
        maxAge: 300000,
        requiredAccuracy: 1000
      });
      return lastLocation;
    } catch {
      return null;
    }
  }

  async enableBackgroundLocation(): Promise<boolean> {
    const { status } = await Location.requestBackgroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('⚠️ Permissão background negada');
      return false;
    }
  
    const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (!isRunning) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: LOCATION_UPDATE_INTERVAL,
        distanceInterval: Platform.OS === 'ios' ? 50 : 20,
        showsBackgroundLocationIndicator: Platform.OS === 'ios',
        foregroundService: {
          notificationTitle: 'Nexguard - Monitoramento Ativo',
          notificationBody: 'Compartilhando localização para sua segurança',
          notificationColor: '#00FF88',
        }
      });
    }
  
    return true;
  }

  async disableBackgroundLocation(): Promise<boolean> {
    try {
      const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
      if (isRunning) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
        console.log('✅ Background location desabilitado');
      }
      return true;
    } catch (error: any) {
      console.error('❌ Erro ao desabilitar background location:', error);
      return false;
    }
  }

  async getServiceStatus(): Promise<{
    isMonitoring: boolean;
    hasPermissions: boolean;
    backgroundActive: boolean;
  }> {
    const foreground = await Location.getForegroundPermissionsAsync();
    const background = await Location.getBackgroundPermissionsAsync();
    const backgroundActive = await this.isBackgroundLocationActive();

    return {
      isMonitoring: this.isMonitoring,
      hasPermissions: foreground.granted,
      backgroundActive,
    };
  }

  async isBackgroundLocationActive(): Promise<boolean> {
    const isDefined = TaskManager.isTaskDefined(LOCATION_TASK_NAME);
    const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    return isDefined && isRunning;
  }

  private async handleLocationUpdate(location: Location.LocationObject) {
    const now = Date.now();
    if (now - this.lastUpdateTime < LOCATION_UPDATE_INTERVAL) return;

    this.setCachedLocation('current_normal', location, 'normal');
    this.setCachedLocation('current_background', location, 'background');

    const isAuthenticated = await apiService.isAuthenticatedWithStorage();
    if (!isAuthenticated) return;

    try {
      const locationData: UpdateUserLocationDto = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || 0,
        altitude: location.coords.altitude || 0,
        altitudeAccuracy: location.coords.altitudeAccuracy || 0,
        heading: location.coords.heading || 0,
        speed: location.coords.speed || 0,
      };
      await apiService.updateUserLocation(locationData);
      this.lastUpdateTime = now;
      console.log('📍 Foreground update:', location.coords);
    } catch (err) {
      console.error('❌ Erro no foreground update:', err);
    }
  }

  clearCache(): void {
    this.cachedLocations.clear();
    this.pendingRequests.clear();
  }
}

export const locationService = new LocationService();
