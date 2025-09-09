import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from './LocationContext';
import { LatLng, cumulativeDistances, distanceRemainingFromIndex, nearestPointOnPath } from '../utils/geo';
import { routesService } from '../services/RoutesService';

interface PilgrimageState {
  active: boolean;
  paused: boolean;
  current: Location.LocationObject | null;
  nearestIndex: number;
  nearestDistance: number;
  remainingMeters: number;
  routeId: string | null;
  routeName: string | null;
}

interface PilgrimageControls {
  start: (params: { routeId: string; routeName: string; path?: LatLng[] }) => Promise<boolean>;
  pause: () => void;
  resume: () => void;
  end: () => void;
}

const PilgrimageContext = createContext<(PilgrimageState & PilgrimageControls) | null>(null);

const STORAGE_KEYS = {
  ACTIVE: '@nexguard:pilgrimage_active',
};

export function PilgrimageProvider({ children }: { children: ReactNode }) {
  const { startTracking, stopTracking, hasPermission, requestPermissions, isTracking } = useLocation();
  const [state, setState] = useState<PilgrimageState>({
    active: false,
    paused: false,
    current: null,
    nearestIndex: -1,
    nearestDistance: 0,
    remainingMeters: 0,
    routeId: null,
    routeName: null,
  });

  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const startedGlobalRef = useRef<boolean>(false);
  const pathRef = useRef<LatLng[]>([]);
  const cumDistRef = useRef<number[]>([]);

  const persistActive = useCallback(async (routeId: string, routeName: string) => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.ACTIVE,
      JSON.stringify({ routeId, routeName })
    );
  }, []);

  const clearPersisted = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE);
  }, []);

  const updateFromLocation = useCallback((loc: Location.LocationObject) => {
    const point = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
    const near = nearestPointOnPath(point, pathRef.current);
    const remaining = distanceRemainingFromIndex(cumDistRef.current, near.index);
    setState(prev => ({
      ...prev,
      current: loc,
      nearestIndex: near.index,
      nearestDistance: near.distanceMeters,
      remainingMeters: remaining,
    }));
  }, []);

  const stopWatcher = useCallback(() => {
    if (watchRef.current) {
      watchRef.current.remove();
      watchRef.current = null;
    }
  }, []);

  const startWatcher = useCallback(async () => {
    stopWatcher();
    watchRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 5 },
      (loc) => {
        updateFromLocation(loc);
      }
    );
  }, [stopWatcher, updateFromLocation]);

  const start: PilgrimageControls['start'] = useCallback(async ({ routeId, routeName, path }) => {
    if (!hasPermission) {
      const granted = await requestPermissions();
      if (!granted) return false;
    }
    if (!isTracking) {
      const ok = await startTracking();
      if (!ok) return false;
      startedGlobalRef.current = true;
    } else {
      startedGlobalRef.current = false;
    }

    let shape: LatLng[] = path || [];
    if (!shape.length) {
      try {
        const { coordinates } = await routesService.getRouteShape(routeId, false);
        shape = coordinates || [];
      } catch {}
    }
    pathRef.current = shape;
    cumDistRef.current = cumulativeDistances(shape);

    const curr = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    updateFromLocation(curr);
    await startWatcher();

    setState(prev => ({
      ...prev,
      active: true,
      paused: false,
      routeId,
      routeName,
    }));

    await persistActive(routeId, routeName);
    return true;
  }, [hasPermission, requestPermissions, isTracking, startTracking, startWatcher, updateFromLocation, persistActive]);

  const pause = useCallback(() => {
    if (!state.active || state.paused) return;
    stopWatcher();
    setState(prev => ({ ...prev, paused: true }));
  }, [state.active, state.paused, stopWatcher]);

  const resume = useCallback(() => {
    if (!state.active || !state.paused) return;
    startWatcher();
    setState(prev => ({ ...prev, paused: false }));
  }, [state.active, state.paused, startWatcher]);

  const end = useCallback(() => {
    stopWatcher();
    if (startedGlobalRef.current) {
      stopTracking();
    }
    setState({ active: false, paused: false, current: null, nearestIndex: -1, nearestDistance: 0, remainingMeters: 0, routeId: null, routeName: null });
    pathRef.current = [];
    cumDistRef.current = [];
    clearPersisted();
  }, [stopWatcher, stopTracking, clearPersisted]);

  useEffect(() => {
    (async () => {
      try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE);
        if (!data) return;
        const parsed = JSON.parse(data || '{}');
        if (parsed?.routeId && parsed?.routeName) {
          await start({ routeId: parsed.routeId, routeName: parsed.routeName });
        }
      } catch {}
    })();
  }, [start]);

  const value = useMemo(() => ({ ...state, start, pause, resume, end }), [state, start, pause, resume, end]);

  return (
    <PilgrimageContext.Provider value={value}>
      {children}
    </PilgrimageContext.Provider>
  );
}

export function usePilgrimage() {
  const ctx = useContext(PilgrimageContext);
  if (!ctx) throw new Error('usePilgrimage deve ser usado dentro de PilgrimageProvider');
  return ctx;
}
