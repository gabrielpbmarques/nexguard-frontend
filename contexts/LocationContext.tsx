/**
 * LocationContext - Contexto global para gerenciar estado de localização
 * Fornece estado de monitoramento de localização para toda a aplicação
 */

import { locationService } from '@/services/LocationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuth } from './AuthContext';

interface LocationContextData {
  isTracking: boolean;
  isInitialized: boolean;
  hasPermission: boolean;
  backgroundEnabled: boolean;
  error: string | null;
  lastUpdate: Date | null;
  
  startTracking: () => Promise<boolean>;
  stopTracking: () => Promise<void>;
  enableBackground: () => Promise<boolean>;
  disableBackground: () => Promise<boolean>;
  requestPermissions: () => Promise<boolean>;
  getEmergencyLocation: () => Promise<Location.LocationObject | null>;
  clearError: () => void;
}

interface LocationProviderProps {
  children: ReactNode;
}

const LocationContext = createContext<LocationContextData>({} as LocationContextData);

const STORAGE_KEYS = {
  TRACKING_ENABLED: '@nexguard:location_tracking_enabled',
  BACKGROUND_ENABLED: '@nexguard:location_background_enabled',
};

export function LocationProvider({ children }: LocationProviderProps) {
  const { isAuthenticated, user } = useAuth();
  const [state, setState] = useState({
    isTracking: false,
    isInitialized: false,
    hasPermission: false,
    backgroundEnabled: false,
    error: null as string | null,
    lastUpdate: null as Date | null,
  });

  const initializationRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  const updateState = useCallback((updates: Partial<typeof state>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  const initializeLocationContext = useCallback(async () => {
    if (initializationRef.current) return;
    initializationRef.current = true;

    try {
      const [trackingEnabled, backgroundEnabled] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.TRACKING_ENABLED),
        AsyncStorage.getItem(STORAGE_KEYS.BACKGROUND_ENABLED),
      ]);

      const [servicesEnabled, foregroundPermission, backgroundPermission] = await Promise.all([
        Location.hasServicesEnabledAsync(),
        Location.getForegroundPermissionsAsync(),
        Location.getBackgroundPermissionsAsync(),
      ]);

      const hasForegroundPermission = foregroundPermission.status === 'granted';
      const hasBackgroundPermission = backgroundPermission.status === 'granted';
      const initialized = servicesEnabled;
      
      updateState({
        isInitialized: initialized,
        hasPermission: hasForegroundPermission,
        backgroundEnabled: backgroundEnabled === 'true' && hasBackgroundPermission,
      });

      if (initialized && hasForegroundPermission && isAuthenticated && user) {
        if (trackingEnabled === 'true') {
          await startTrackingInternal();
          if (backgroundEnabled === 'true' && hasBackgroundPermission) {
            const bgOk = await locationService.enableBackgroundLocation();
            if (bgOk) {
              updateState({ backgroundEnabled: true });
            }
          }
        }
      }

    } catch {
      updateState({
        error: 'Falha ao inicializar localização',
        isInitialized: true,
      });
    } finally {
      initializationRef.current = false;
    }
  }, [isAuthenticated, user, updateState]);

  useEffect(() => {
    if (isAuthenticated && user && !state.isInitialized) {
      initializeLocationContext();
    } else if (!isAuthenticated && state.isTracking) {
      handleLogout();
    }
  }, [isAuthenticated, user, state.isInitialized, state.isTracking]);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const currentState = appStateRef.current;
      appStateRef.current = nextAppState;

      if (currentState === 'background' && nextAppState === 'active') {
        handleAppBecameActive();
      } else if (nextAppState === 'background') {
        handleAppWentToBackground();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, []);

  const handleAppBecameActive = useCallback(async () => {
    if (!state.isTracking) return;

    try {
      const serviceStatus = await locationService.getServiceStatus();
      
      if (state.isTracking && !serviceStatus.isMonitoring) {
        await locationService.startLocationMonitoring();
      }
      
      const backgroundActive = await locationService.isBackgroundLocationActive();
      if (state.backgroundEnabled && !backgroundActive) {
        await locationService.enableBackgroundLocation();
      }
      
      updateState({
        isTracking: serviceStatus.isMonitoring,
        backgroundEnabled: backgroundActive,
        hasPermission: serviceStatus.hasPermissions,
        lastUpdate: new Date(),
      });
    } catch (error: any) {
      console.error('Erro ao verificar status:', error);
    }
  }, [state.isTracking, state.backgroundEnabled, updateState]);

  const handleAppWentToBackground = useCallback(() => {
    updateState({
      lastUpdate: new Date(),
    });
  }, [updateState]);

  const startTrackingInternal = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      console.warn('⚠️ Tentativa de iniciar monitoramento sem autenticação');
      updateState({
        error: 'Usuário não autenticado',
      });
      return false;
    }

    try {
      const success = await locationService.startLocationMonitoring();
      
      if (success) {
        await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'true');
        updateState({
          isTracking: true,
          error: null,
          lastUpdate: new Date(),
        });
        console.log('✅ Monitoramento iniciado via contexto');
      }
      
      return success;
    } catch (error: any) {
      console.error('❌ Erro ao iniciar monitoramento:', error);
      updateState({
        error: 'Falha ao iniciar monitoramento',
      });
      return false;
    }
  }, [isAuthenticated, user, updateState]);

  const startTracking = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      updateState({
        error: 'Faça login para ativar o monitoramento de localização',
      });
      return false;
    }

    updateState({ error: null });
    
    if (!state.hasPermission) {
      const granted = await requestPermissions();
      if (!granted) {
        return false;
      }
    }
    
    return await startTrackingInternal();
  }, [isAuthenticated, user, state.hasPermission, updateState, startTrackingInternal]);

  const handleLogout = useCallback(async (): Promise<void> => {
    try {
      console.log('🔐 Parando monitoramento devido ao logout');
      await locationService.stopLocationMonitoring();
      await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'false');
      
      updateState({
        isTracking: false,
        error: null,
      });
    } catch (error: any) {
      console.error('❌ Erro ao parar monitoramento no logout:', error);
    }
  }, [updateState]);

  const stopTracking = useCallback(async (): Promise<void> => {
    try {
      await locationService.stopLocationMonitoring();
      await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'false');
      
      updateState({
        isTracking: false,
        error: null,
      });
      
      console.log('⏹️ Monitoramento parado via contexto');
    } catch (error: any) {
      console.error('❌ Erro ao parar monitoramento:', error);
      updateState({
        error: 'Erro ao parar monitoramento',
      });
    }
  }, [updateState]);

  const enableBackground = useCallback(async (): Promise<boolean> => {
    try {
      const success = await locationService.enableBackgroundLocation();
      if (success) {
        updateState({
          backgroundEnabled: true,
          error: null,
        });
        await AsyncStorage.setItem(STORAGE_KEYS.BACKGROUND_ENABLED, 'true');
      }
      return success;
    } catch (error: any) {
      console.error('❌ Erro ao habilitar background:', error);
      return false;
    }
  }, [updateState]);

  const disableBackground = useCallback(async (): Promise<boolean> => {
    try {
      const success = await locationService.disableBackgroundLocation();
      if (success) {
        updateState({
          backgroundEnabled: false,
          error: null,
        });
        await AsyncStorage.setItem(STORAGE_KEYS.BACKGROUND_ENABLED, 'false');
      }
      return success;
    } catch (error: any) {
      console.error('❌ Erro ao desabilitar background:', error);
      return false;
    }
  }, [updateState]);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    try {
      const initialized = await locationService.initialize();
      updateState({
        hasPermission: initialized,
        isInitialized: true,
        error: initialized ? null : 'Permissões negadas',
      });
      return initialized;
    } catch {
      updateState({
        isInitialized: true,
        hasPermission: false,
        error: 'Erro ao solicitar permissões',
      });
      return false;
    }
  }, [updateState]);

  const getEmergencyLocation = useCallback(async (): Promise<Location.LocationObject | null> => {
    try {
      const current = await locationService.getCurrentLocation('emergency');

      if (current) {
        updateState({ lastUpdate: new Date() });
        return current;
      }

      const lastKnown = await locationService.getLastKnownLocation();
      if (lastKnown) {
        updateState({ lastUpdate: new Date() });
        return lastKnown;
      }

      return null;
    } catch (error: any) {
      console.error('❌ Erro ao obter localização de emergência:', error);
      return null;
    }
  }, [updateState]);

  const clearError = useCallback(() => {
    updateState({ error: null });
  }, [updateState]);

  const contextValue: LocationContextData = {
    ...state,
    startTracking,
    stopTracking,
    enableBackground,
    disableBackground,
    requestPermissions,
    getEmergencyLocation,
    clearError,
  };

  return (
    <LocationContext.Provider value={contextValue}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation(): LocationContextData {
  const context = useContext(LocationContext);
  
  if (!context) {
    throw new Error('useLocation deve ser usado dentro de um LocationProvider');
  }
  
  return context;
}
