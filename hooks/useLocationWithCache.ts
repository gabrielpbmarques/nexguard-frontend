import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { locationService } from '../services/LocationService';

interface LocationState {
  current: Location.LocationObject | null;
  lastKnown: Location.LocationObject | null;
  isLoading: boolean;
  error: string | null;
}

interface UseLocationOptions {
  priority?: 'emergency' | 'normal' | 'background';
  autoFetch?: boolean;
  maxAge?: number;
  enableFallback?: boolean;
}

interface UseLocationReturn {
  location: Location.LocationObject | null;
  lastKnown: Location.LocationObject | null;
  isLoading: boolean;
  error: string | null;
  refresh: (priority?: 'emergency' | 'normal' | 'background') => Promise<Location.LocationObject | null>;
  getBestAvailable: () => Promise<Location.LocationObject | null>;
  clearCache: () => void;
  hasRecentLocation: boolean;
}

export function useLocationWithCache(options: UseLocationOptions = {}): UseLocationReturn {
  const {
    priority = 'normal',
    autoFetch = true,
    maxAge = 300000,
    enableFallback = true,
  } = options;

  const [state, setState] = useState<LocationState>({
    current: null,
    lastKnown: null,
    isLoading: false,
    error: null,
  });

  const requestInProgressRef = useRef(false);
  const lastRequestTimeRef = useRef(0);
  const MIN_REQUEST_INTERVAL = 5000;

  const updateState = useCallback((updates: Partial<LocationState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  const getLocationWithFallback = useCallback(async (
    requestPriority: 'emergency' | 'normal' | 'background' = priority
  ): Promise<Location.LocationObject | null> => {
    const now = Date.now();
    
    if (requestInProgressRef.current) {
      return state.current;
    }

    if (now - lastRequestTimeRef.current < MIN_REQUEST_INTERVAL && state.current) {
      return state.current;
    }

    requestInProgressRef.current = true;
    lastRequestTimeRef.current = now;
    updateState({ isLoading: true, error: null });

    try {
      let location = await locationService.getCurrentLocation(requestPriority);
      
      if (!location && enableFallback) {
        location = await locationService.getLastKnownLocation();
        if (location) {
          console.log('📍 Hook: Usando última localização conhecida');
        }
      }

      if (location) {
        updateState({ 
          current: location, 
          lastKnown: location, 
          isLoading: false,
          error: null
        });
        return location;
      }

      updateState({ 
        error: 'Localização não disponível',
        isLoading: false 
      });
      return null;

    } catch (error: any) {
      console.error('Hook: Erro ao obter localização:', error);
      updateState({ 
        error: 'Erro ao obter localização',
        isLoading: false 
      });
      return null;
    } finally {
      requestInProgressRef.current = false;
    }
  }, [priority, enableFallback, state.current, updateState]);

  const getBestAvailable = useCallback(async (): Promise<Location.LocationObject | null> => {
    if (state.current) {
      const age = Date.now() - state.current.timestamp;
      if (age < maxAge) {
        return state.current;
      }
    }

    if (state.lastKnown && enableFallback) {
      const age = Date.now() - state.lastKnown.timestamp;
      if (age < maxAge * 2) {
        console.log('📍 Hook: Usando localização em cache');
        return state.lastKnown;
      }
    }

    return await getLocationWithFallback('emergency');
  }, [state.current, state.lastKnown, maxAge, enableFallback, getLocationWithFallback]);

  const refresh = useCallback(async (
    refreshPriority: 'emergency' | 'normal' | 'background' = priority
  ): Promise<Location.LocationObject | null> => {
    return await getLocationWithFallback(refreshPriority);
  }, [priority, getLocationWithFallback]);

  const clearCache = useCallback(() => {
    updateState({
      current: null,
      lastKnown: null,
      error: null,
    });
    locationService.clearCache();
  }, [updateState]);

  const hasRecentLocation = useCallback((): boolean => {
    if (!state.current) return false;
    const age = Date.now() - state.current.timestamp;
    return age < 60000;
  }, [state.current]);

  useEffect(() => {
    if (autoFetch && !state.current && !requestInProgressRef.current) {
      getLocationWithFallback(priority);
    }
  }, [autoFetch, state.current, priority, getLocationWithFallback]);

  return {
    location: state.current,
    lastKnown: state.lastKnown,
    isLoading: state.isLoading,
    error: state.error,
    refresh,
    getBestAvailable,
    clearCache,
    hasRecentLocation: hasRecentLocation(),
  };
}
