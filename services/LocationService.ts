/**
 * LocationService - Serviço para monitoramento contínuo de localização
 * Gerencia atualização automática da localização do usuário para tutores
 */

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { apiService } from './api';
import { UpdateUserLocationDto } from '../types/api';

const LOCATION_TASK_NAME = 'background-location-task';
const LOCATION_UPDATE_INTERVAL = 30000; // 30 segundos

interface LocationServiceConfig {
  enableBackgroundUpdates: boolean;
  updateInterval: number;
  highAccuracy: boolean;
}

class LocationService {
  private isMonitoring = false;
  private watchSubscription: Location.LocationSubscription | null = null;
  private lastUpdateTime = 0;
  private config: LocationServiceConfig = {
    enableBackgroundUpdates: false,
    updateInterval: LOCATION_UPDATE_INTERVAL,
    highAccuracy: true,
  };

  /**
   * Inicializa o serviço de localização
   */
  async initialize(): Promise<boolean> {
    try {
      // Verificar se o dispositivo suporta localização
      const hasLocationServices = await Location.hasServicesEnabledAsync();
      if (!hasLocationServices) {
        console.warn('Serviços de localização não estão habilitados');
        return false;
      }

      // Solicitar permissões
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        console.warn('Permissão de localização em primeiro plano negada');
        return false;
      }

      console.log('✅ LocationService inicializado com sucesso');
      return true;
    } catch (error) {
      console.error('❌ Erro ao inicializar LocationService:', error);
      return false;
    }
  }

  /**
   * Inicia o monitoramento de localização
   */
  async startLocationMonitoring(): Promise<boolean> {
    if (this.isMonitoring) {
      console.log('📍 Monitoramento já está ativo');
      return true;
    }

    try {
      const initialized = await this.initialize();
      if (!initialized) {
        return false;
      }

      // Iniciar monitoramento em primeiro plano
      this.watchSubscription = await Location.watchPositionAsync(
        {
          accuracy: this.config.highAccuracy 
            ? Location.Accuracy.High 
            : Location.Accuracy.Balanced,
          timeInterval: this.config.updateInterval,
          distanceInterval: 10, // Atualizar a cada 10 metros
        },
        this.handleLocationUpdate.bind(this)
      );

      this.isMonitoring = true;
      console.log('🎯 Monitoramento de localização iniciado');
      return true;
    } catch (error) {
      console.error('❌ Erro ao iniciar monitoramento:', error);
      return false;
    }
  }

  /**
   * Para o monitoramento de localização
   */
  async stopLocationMonitoring(): Promise<void> {
    if (this.watchSubscription) {
      this.watchSubscription.remove();
      this.watchSubscription = null;
    }

    if (this.config.enableBackgroundUpdates) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }

    this.isMonitoring = false;
    console.log('⏹️ Monitoramento de localização parado');
  }

  /**
   * Habilita monitoramento em segundo plano
   */
  async enableBackgroundLocation(): Promise<boolean> {
    try {
      const { status } = await Location.requestBackgroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Permissão de localização em segundo plano negada');
        return false;
      }

      // Definir tarefa em segundo plano
      TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: { data?: any; error?: any }) => {
        if (error) {
          console.error('Erro na tarefa de localização em segundo plano:', error);
          return;
        }
        if (data) {
          const { locations } = data;
          if (locations && locations.length > 0) {
            await this.handleLocationUpdate(locations[0]);
          }
        }
      });

      // Iniciar monitoramento em segundo plano
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: this.config.updateInterval * 2, // Menos frequente em segundo plano
        distanceInterval: 50, // Maior distância em segundo plano
        foregroundService: {
          notificationTitle: 'Nexguard - Monitoramento de Localização',
          notificationBody: 'Compartilhando localização com seus tutores',
        },
      });

      this.config.enableBackgroundUpdates = true;
      console.log('🔄 Monitoramento em segundo plano habilitado');
      return true;
    } catch (error) {
      console.error('❌ Erro ao habilitar segundo plano:', error);
      return false;
    }
  }

  /**
   * Manipula atualizações de localização
   */
  private async handleLocationUpdate(location: Location.LocationObject): Promise<void> {
    try {
      const now = Date.now();
      
      // Evitar atualizações muito frequentes
      if (now - this.lastUpdateTime < this.config.updateInterval) {
        return;
      }

      // Verificar se o usuário está autenticado antes de enviar localização
      if (!apiService.isAuthenticated()) {
        console.log('🔒 Usuário não autenticado - pulando atualização de localização');
        return;
      }

      const locationData: UpdateUserLocationDto = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || 0,
        altitude: location.coords.altitude || 0,
        altitudeAccuracy: location.coords.altitudeAccuracy || 0,
        heading: location.coords.heading || 0,
        speed: location.coords.speed || 0,
      };

      // Enviar para o backend
      await apiService.updateUserLocation(locationData);
      
      this.lastUpdateTime = now;
      console.log(`📍 Localização atualizada: ${location.coords.latitude}, ${location.coords.longitude}`);
    } catch (error) {
      console.error('❌ Erro ao atualizar localização:', error);
    }
  }

  /**
   * Obtém localização atual uma única vez
   */
  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      const initialized = await this.initialize();
      if (!initialized) {
        return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      return location;
    } catch (error) {
      console.error('❌ Erro ao obter localização atual:', error);
      return null;
    }
  }

  /**
   * Configura o serviço
   */
  configure(config: Partial<LocationServiceConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('⚙️ LocationService configurado:', this.config);
  }

  /**
   * Verifica se está monitorando
   */
  isLocationMonitoring(): boolean {
    return this.isMonitoring;
  }

  /**
   * Obtém configuração atual
   */
  getConfig(): LocationServiceConfig {
    return { ...this.config };
  }
}

// Instância singleton
export const locationService = new LocationService();
