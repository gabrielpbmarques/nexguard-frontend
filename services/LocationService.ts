import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { UpdateUserLocationDto } from '../types/api';
import { apiService } from './api';

const LOCATION_TASK_NAME = 'background-location-task';
const LOCATION_UPDATE_INTERVAL = 30000; // 30 segundos

// Task que roda quando o app está fechado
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
  private cachedLocation: Location.LocationObject | null = null;
  private lastLocationTime = 0;
  private readonly CACHE_DURATION = 30000; // 30 segundos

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
  
    // Foreground
    this.watchSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: LOCATION_UPDATE_INTERVAL,
        distanceInterval: 10,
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

  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      const isAuthenticated = await apiService.isAuthenticatedWithStorage();
      if (!isAuthenticated) return null;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return null;

      // Verificar cache primeiro
      const now = Date.now();
      if (this.cachedLocation && (now - this.lastLocationTime) < this.CACHE_DURATION) {
        console.log('📍 Usando localização em cache');
        return this.cachedLocation;
      }

      console.log('📍 Obtendo nova localização');
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      // Atualizar cache
      this.cachedLocation = location;
      this.lastLocationTime = now;
      
      return location;
    } catch {
      return null;
    }
  }
  
  async enableBackgroundLocation(): Promise<boolean> {
    // Pede permissões de background
    const { status } = await Location.requestBackgroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('⚠️ Permissão background negada');
      return false;
    }
  
    const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (!isRunning) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.High,
        timeInterval: LOCATION_UPDATE_INTERVAL,
        distanceInterval: Platform.OS === 'ios' ? 50 : 10,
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

    // Atualizar cache sempre que receber nova localização
    this.cachedLocation = location;
    this.lastLocationTime = now;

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
}

export const locationService = new LocationService();
