/**
 * LocationContext - Contexto global para gerenciar estado de localização
 * Fornece estado de monitoramento de localização para toda a aplicação
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { locationService } from '../services/LocationService';
import { useAuth } from './AuthContext';

interface LocationContextData {
  isTracking: boolean;
  isInitialized: boolean;
  hasPermission: boolean;
  backgroundEnabled: boolean;
  error: string | null;
  lastUpdate: Date | null;
  
  // Actions
  startTracking: () => Promise<boolean>;
  stopTracking: () => Promise<void>;
  enableBackground: () => Promise<boolean>;
  requestPermissions: () => Promise<boolean>;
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

  // Inicializar contexto apenas quando autenticado
  useEffect(() => {
    if (isAuthenticated && user) {
      initializeLocationContext();
    } else {
      // Se não está autenticado, parar monitoramento
      handleLogout();
    }
  }, [isAuthenticated, user]);

  // Monitorar mudanças no estado do app
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App voltou para primeiro plano
        handleAppBecameActive();
      } else if (nextAppState === 'background') {
        // App foi para segundo plano
        handleAppWentToBackground();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [state.isTracking]);

  const initializeLocationContext = async () => {
    try {
      // Verificar configurações salvas
      const [trackingEnabled, backgroundEnabled] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.TRACKING_ENABLED),
        AsyncStorage.getItem(STORAGE_KEYS.BACKGROUND_ENABLED),
      ]);

      // Inicializar serviço com timeout
      const initialized = await Promise.race([
        locationService.initialize(),
        new Promise<boolean>((_, reject) => 
          setTimeout(() => reject(new Error('Location initialization timeout')), 5000)
        )
      ]);
      
      setState(prev => ({
        ...prev,
        isInitialized: initialized,
        hasPermission: initialized,
        backgroundEnabled: backgroundEnabled === 'true',
      }));

      // Restaurar ou ativar automaticamente após autenticação
      if (initialized && isAuthenticated && user) {
        if (trackingEnabled === 'true') {
          await startTrackingInternal();
          if (backgroundEnabled === 'true') {
            const bgOk = await locationService.enableBackgroundLocation();
            if (bgOk) {
              setState(prev => ({ ...prev, backgroundEnabled: true }));
            }
          }
        } else {
          const started = await startTrackingInternal();
          if (started) {
            const bgOk = await locationService.enableBackgroundLocation();
            if (bgOk) {
              await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'true');
              await AsyncStorage.setItem(STORAGE_KEYS.BACKGROUND_ENABLED, 'true');
              setState(prev => ({ ...prev, isTracking: true, backgroundEnabled: true }));
            }
          }
        }
      }

    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Falha ao inicializar localização',
      }));
    }
  };

  const handleAppBecameActive = async () => {
    try {
      // Obter status do LocationService
      const serviceStatus = await locationService.getServiceStatus();
  
      // Se estava rastreando mas parou (por algum motivo), reinicia
      if (state.isTracking && !serviceStatus.isMonitoring) {
        await locationService.startLocationMonitoring();
      }
  
      // Se background deveria estar ativo mas não está, reinicia
      const backgroundActive = await locationService.isBackgroundLocationActive();
      if (state.backgroundEnabled && !backgroundActive) {
        await locationService.enableBackgroundLocation();
      }
  
      // Atualiza o estado com o status real
      setState((prev) => ({
        ...prev,
        isTracking: serviceStatus.isMonitoring,
        backgroundEnabled: backgroundActive,
        hasPermission: serviceStatus.hasPermissions,
        lastUpdate: new Date(),
      }));
    } catch (error) {
    }
  };
  

  const handleAppWentToBackground = () => {
    // Atualizar timestamp da última atualização
    setState(prev => ({
      ...prev,
      lastUpdate: new Date(),
    }));
  };

  const startTrackingInternal = async (): Promise<boolean> => {
    // Verificar se usuário está autenticado antes de iniciar
    if (!isAuthenticated || !user) {
      console.warn('⚠️ Tentativa de iniciar monitoramento sem autenticação');
      setState(prev => ({
        ...prev,
        error: 'Usuário não autenticado',
      }));
      return false;
    }

    try {
      const success = await locationService.startLocationMonitoring();
      
      if (success) {
        await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'true');
        setState(prev => ({
          ...prev,
          isTracking: true,
          error: null,
          lastUpdate: new Date(),
        }));
        console.log('✅ Monitoramento iniciado via contexto');
      }
      
      return success;
    } catch (error) {
      console.error('❌ Erro ao iniciar monitoramento:', error);
      setState(prev => ({
        ...prev,
        error: 'Falha ao iniciar monitoramento',
      }));
      return false;
    }
  };

  const startTracking = async (): Promise<boolean> => {
    // Verificar autenticação antes de qualquer coisa
    if (!isAuthenticated || !user) {
      setState(prev => ({
        ...prev,
        error: 'Faça login para ativar o monitoramento de localização',
      }));
      return false;
    }

    setState(prev => ({ ...prev, error: null }));
    
    if (!state.hasPermission) {
      const granted = await requestPermissions();
      if (!granted) {
        return false;
      }
    }
    
    return await startTrackingInternal();
  };

  const handleLogout = async (): Promise<void> => {
    try {
      console.log('🔐 Parando monitoramento devido ao logout');
      await locationService.stopLocationMonitoring();
      await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'false');
      
      setState(prev => ({
        ...prev,
        isTracking: false,
        error: null,
      }));
    } catch (error) {
      console.error('❌ Erro ao parar monitoramento no logout:', error);
    }
  };

  const stopTracking = async (): Promise<void> => {
    try {
      await locationService.stopLocationMonitoring();
      await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_ENABLED, 'false');
      
      setState(prev => ({
        ...prev,
        isTracking: false,
        error: null,
      }));
      
      console.log('⏹️ Monitoramento parado via contexto');
    } catch (error) {
      console.error('❌ Erro ao parar monitoramento:', error);
      setState(prev => ({
        ...prev,
        error: 'Erro ao parar monitoramento',
      }));
    }
  };

  const enableBackground = async (): Promise<boolean> => {
    try {
      const success = await locationService.enableBackgroundLocation();
      if (success) {
        setState((prev) => ({
          ...prev,
          backgroundEnabled: true,
          error: null,
        }));
        await AsyncStorage.setItem(STORAGE_KEYS.BACKGROUND_ENABLED, 'true');
      }
      return success;
    } catch (error) {
      console.error('❌ Erro ao habilitar background:', error);
      return false;
    }
  };

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const initialized = await locationService.initialize();
      setState(prev => ({
        ...prev,
        hasPermission: initialized,
        isInitialized: initialized,
        error: initialized ? null : 'Permissões negadas',
      }));
      return initialized;
    } catch (error) {
      setState(prev => ({
        ...prev,
        hasPermission: false,
        error: 'Erro ao solicitar permissões',
      }));
      return false;
    }
  };

  const clearError = () => {
    setState(prev => ({ ...prev, error: null }));
  };

  const contextValue: LocationContextData = {
    ...state,
    startTracking,
    stopTracking,
    enableBackground,
    requestPermissions,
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
