/**
 * LocationService - Serviço para monitoramento contínuo de localização
 * Gerencia atualização automática da localização do usuário para tutores
 */

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { apiService } from './api';
import { UpdateUserLocationDto } from '../types/api';

const LOCATION_TASK_NAME = 'background-location-task';
const LOCATION_UPDATE_INTERVAL = 30000; // 30 segundos

// Definir a tarefa de background antes de qualquer outra coisa
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: { data?: any; error?: any }) => {
  if (error) {
    console.error('❌ Erro na tarefa de localização em segundo plano:', error);
    return;
  }
  
  if (data) {
    const { locations } = data;
    if (locations && locations.length > 0) {
      const location = locations[0];
      console.log('📍 Background location update:', location.coords.latitude, location.coords.longitude);
      
      // Verificar se o usuário está autenticado
      if (!apiService.isAuthenticated()) {
        console.log('🔒 Usuário não autenticado - pulando atualização de localização em background');
        return;
      }
      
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
        console.log('✅ Localização atualizada em background');
      } catch (error) {
        console.error('❌ Erro ao atualizar localização em background:', error);
      }
    }
  }
});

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
    try {
      // Parar monitoramento em primeiro plano
      if (this.watchSubscription) {
        this.watchSubscription.remove();
        this.watchSubscription = null;
        console.log('⏹️ Monitoramento em primeiro plano parado');
      }

      // Parar monitoramento em segundo plano
      if (this.config.enableBackgroundUpdates) {
        const isTaskRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
        if (isTaskRunning) {
          await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
          console.log('⏹️ Monitoramento em segundo plano parado');
        }
        this.config.enableBackgroundUpdates = false;
      }

      this.isMonitoring = false;
      console.log('✅ Monitoramento de localização completamente parado');
    } catch (error) {
      console.error('❌ Erro ao parar monitoramento:', error);
      // Forçar parada mesmo com erro
      this.isMonitoring = false;
      this.config.enableBackgroundUpdates = false;
      if (this.watchSubscription) {
        this.watchSubscription.remove();
        this.watchSubscription = null;
      }
    }
  }

  /**
   * Habilita monitoramento em segundo plano
   */
  async enableBackgroundLocation(): Promise<boolean> {
    try {
      // Verificar se já está habilitado
      if (this.config.enableBackgroundUpdates) {
        console.log('🔄 Monitoramento em segundo plano já está ativo');
        return true;
      }

      const { status } = await Location.requestBackgroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('❌ Permissão de localização em segundo plano negada');
        return false;
      }

      // Verificar se a tarefa já está definida
      const isTaskDefined = TaskManager.isTaskDefined(LOCATION_TASK_NAME);
      if (!isTaskDefined) {
        console.warn('❌ Tarefa de background não foi definida corretamente');
        return false;
      }

      // Configurar opções baseadas na plataforma
      const locationOptions: Location.LocationTaskOptions = {
        accuracy: Platform.OS === 'ios' ? Location.Accuracy.Balanced : Location.Accuracy.High,
        timeInterval: this.config.updateInterval,
        distanceInterval: Platform.OS === 'ios' ? 50 : 10,
        deferredUpdatesInterval: 60000, // 1 minuto
        showsBackgroundLocationIndicator: Platform.OS === 'ios',
        ...(Platform.OS === 'android' && {
          foregroundService: {
            notificationTitle: 'Nexguard - Monitoramento Ativo',
            notificationBody: 'Compartilhando localização para sua segurança',
            notificationColor: '#00FF88',
          },
        }),
      };

      // Iniciar monitoramento em segundo plano
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, locationOptions);

      this.config.enableBackgroundUpdates = true;
      console.log('✅ Monitoramento em segundo plano habilitado com sucesso');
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

  /**
   * Verifica se o background location está ativo
   */
  async isBackgroundLocationActive(): Promise<boolean> {
    try {
      const isTaskDefined = TaskManager.isTaskDefined(LOCATION_TASK_NAME);
      const isTaskRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
      return isTaskDefined && isTaskRunning;
    } catch (error) {
      console.error('❌ Erro ao verificar status do background:', error);
      return false;
    }
  }

  /**
   * Força reinicialização do background location
   */
  async restartBackgroundLocation(): Promise<boolean> {
    try {
      console.log('🔄 Reiniciando background location...');
      
      // Parar se estiver rodando
      const isRunning = await this.isBackgroundLocationActive();
      if (isRunning) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
        console.log('⏹️ Background location parado para reinicialização');
      }
      
      // Aguardar um pouco antes de reiniciar
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Reiniciar
      this.config.enableBackgroundUpdates = false;
      return await this.enableBackgroundLocation();
    } catch (error) {
      console.error('❌ Erro ao reiniciar background location:', error);
      return false;
    }
  }

  /**
   * Verifica status geral do serviço
   */
  async getServiceStatus(): Promise<{
    isMonitoring: boolean;
    hasPermissions: boolean;
    backgroundActive: boolean;
    foregroundActive: boolean;
  }> {
    try {
      const foregroundPermission = await Location.getForegroundPermissionsAsync();
      const backgroundPermission = await Location.getBackgroundPermissionsAsync();
      const backgroundActive = await this.isBackgroundLocationActive();
      
      return {
        isMonitoring: this.isMonitoring,
        hasPermissions: foregroundPermission.granted && backgroundPermission.granted,
        backgroundActive,
        foregroundActive: this.watchSubscription !== null,
      };
    } catch (error) {
      console.error('❌ Erro ao obter status do serviço:', error);
      return {
        isMonitoring: false,
        hasPermissions: false,
        backgroundActive: false,
        foregroundActive: false,
      };
    }
  }
}

// Instância singleton
export const locationService = new LocationService();
