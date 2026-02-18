/**
 * useLocationTracking - Hook para gerenciar monitoramento de localização
 * Controla o estado do LocationService e fornece interface para componentes
 */

import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, AppStateStatus } from 'react-native';
import { locationService } from '../services/LocationService';

interface LocationTrackingState {
  isTracking: boolean;
  isInitialized: boolean;
  hasPermission: boolean;
  backgroundEnabled: boolean;
  error: string | null;
}

interface LocationTrackingControls {
  startTracking: () => Promise<boolean>;
  stopTracking: () => Promise<void>;
  enableBackground: () => Promise<boolean>;
  requestPermissions: () => Promise<boolean>;
  getCurrentLocation: () => Promise<any>;
}

export function useLocationTracking(): LocationTrackingState & LocationTrackingControls {
  const [state, setState] = useState<LocationTrackingState>({
    isTracking: false,
    isInitialized: false,
    hasPermission: false,
    backgroundEnabled: false,
    error: null,
  });

  // Monitorar mudanças no estado do app
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && state.isTracking) {
        // App voltou para primeiro plano, verificar se precisa reiniciar tracking
        checkTrackingStatus();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [state.isTracking]);

  // Inicializar serviço ao montar o hook
  useEffect(() => {
    initializeService();
  }, []);

  const initializeService = async () => {
    try {
      const initialized = await locationService.initialize();
      setState(prev => ({
        ...prev,
        isInitialized: initialized,
        hasPermission: initialized,
        error: initialized ? null : 'Falha ao inicializar serviço de localização',
      }));
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        error: 'Erro ao inicializar localização',
      }));
    }
  };

  const checkTrackingStatus = useCallback(() => {
    const isTracking = locationService.isLocationMonitoring();
    setState(prev => ({
      ...prev,
      isTracking,
    }));
  }, []);

  const startTracking = useCallback(async (): Promise<boolean> => {
    try {
      setState(prev => ({ ...prev, error: null }));
      
      const success = await locationService.startLocationMonitoring();
      
      setState(prev => ({
        ...prev,
        isTracking: success,
        error: success ? null : 'Falha ao iniciar monitoramento',
      }));

      if (success) {
        console.log('✅ Monitoramento de localização iniciado');
      }

      return success;
    } catch (error: any) {
      const errorMessage = 'Erro ao iniciar monitoramento de localização';
      setState(prev => ({
        ...prev,
        isTracking: false,
        error: errorMessage,
      }));
      console.error('❌', errorMessage, error);
      return false;
    }
  }, []);

  const stopTracking = useCallback(async (): Promise<void> => {
    try {
      await locationService.stopLocationMonitoring();
      setState(prev => ({
        ...prev,
        isTracking: false,
        error: null,
      }));
      console.log('⏹️ Monitoramento de localização parado');
    } catch (error: any) {
      console.error('❌ Erro ao parar monitoramento:', error);
    }
  }, []);

  const enableBackground = useCallback(async (): Promise<boolean> => {
    try {
      const success = await locationService.enableBackgroundLocation();
      
      setState(prev => ({
        ...prev,
        backgroundEnabled: success,
        error: success ? null : 'Falha ao habilitar localização em segundo plano',
      }));

      if (success) {
        Alert.alert(
          'Localização em Segundo Plano',
          'Agora seus tutores poderão acompanhar sua localização mesmo quando o app estiver fechado.',
          [{ text: 'OK' }],
          { type: 'success' }
        );
      } else {
        Alert.alert(
          'Permissão Necessária',
          'Para compartilhar sua localização com tutores quando o app estiver fechado, é necessário permitir o acesso à localização em segundo plano.',
          [{ text: 'OK' }],
          { type: 'warning' }
        );
      }

      return success;
    } catch (error: any) {
      const errorMessage = 'Erro ao habilitar localização em segundo plano';
      setState(prev => ({
        ...prev,
        backgroundEnabled: false,
        error: errorMessage,
      }));
      console.error('❌', errorMessage, error);
      return false;
    }
  }, []);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    try {
      const initialized = await locationService.initialize();
      setState(prev => ({
        ...prev,
        hasPermission: initialized,
        isInitialized: initialized,
        error: initialized ? null : 'Permissões de localização negadas',
      }));
      return initialized;
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        hasPermission: false,
        error: 'Erro ao solicitar permissões',
      }));
      return false;
    }
  }, []);

  const getCurrentLocation = useCallback(async () => {
    try {
      const location = await locationService.getCurrentLocation();
      return location;
    } catch (error: any) {
      console.error('❌ Erro ao obter localização atual:', error);
      return null;
    }
  }, []);

  return {
    // State
    ...state,
    
    // Controls
    startTracking,
    stopTracking,
    enableBackground,
    requestPermissions,
    getCurrentLocation,
  };
}
