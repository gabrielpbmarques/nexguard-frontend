import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useLocation } from '../contexts/LocationContext';
import { LatLng, cumulativeDistances, distanceRemainingFromIndex, nearestPointOnPath } from '../utils/geo';

interface SessionState {
  active: boolean;
  paused: boolean;
  current: Location.LocationObject | null;
  nearestIndex: number;
  nearestDistance: number;
  remainingMeters: number;
}

interface Controls {
  start: () => Promise<boolean>;
  pause: () => void;
  resume: () => void;
  end: () => void;
}

export function usePilgrimageSession(path: LatLng[]) {
  const { startTracking, stopTracking, hasPermission, requestPermissions, isTracking } = useLocation();
  const [state, setState] = useState<SessionState>({ active: false, paused: false, current: null, nearestIndex: -1, nearestDistance: 0, remainingMeters: 0 });
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const startedGlobalRef = useRef<boolean>(false);
  const cumDist = useMemo(() => cumulativeDistances(path), [path]);

  const updateFromLocation = useCallback((loc: Location.LocationObject) => {
    const point = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
    const near = nearestPointOnPath(point, path);
    const remaining = distanceRemainingFromIndex(cumDist, near.index);
    setState(prev => ({ ...prev, current: loc, nearestIndex: near.index, nearestDistance: near.distanceMeters, remainingMeters: remaining }));
  }, [path, cumDist]);

  const stopWatcher = useCallback(() => {
    if (watchRef.current) {
      watchRef.current.remove();
      watchRef.current = null;
    }
  }, []);

  const startWatcher = useCallback(async () => {
    stopWatcher();
    watchRef.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 5 }, (loc) => {
      updateFromLocation(loc);
    });
  }, [stopWatcher, updateFromLocation]);

  const start = useCallback(async (): Promise<boolean> => {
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
    const curr = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    updateFromLocation(curr);
    await startWatcher();
    const nearStart = nearestPointOnPath({ latitude: curr.coords.latitude, longitude: curr.coords.longitude }, path);
    if (nearStart.distanceMeters > 50) {
      Alert.alert(
        'Atenção',
        `Você está a ${nearStart.distanceMeters.toFixed(0)} metros do ponto mais próximo da rota. Siga até lá para iniciar corretamente.`,
        [{ text: 'OK' }],
        { type: 'warning' }
      );
    }
    setState(prev => ({ ...prev, active: true, paused: false }));
    return true;
  }, [hasPermission, requestPermissions, startTracking, startWatcher, updateFromLocation, path, isTracking]);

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
    setState({ active: false, paused: false, current: null, nearestIndex: -1, nearestDistance: 0, remainingMeters: 0 });
  }, [stopWatcher, stopTracking]);

  useEffect(() => {
    return () => {
      stopWatcher();
    };
  }, [stopWatcher]);

  return { ...state, start, pause, resume, end } as SessionState & Controls;
}
