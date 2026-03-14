import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  AppStateStatus,
} from 'react-native';

import { FabBar } from '@/components/map/FabBar';
import { MapBox } from '@/components/map/MapBox';
import { UserDetailsModal } from '@/components/map/UserDetailsModal';
import { TutoradoList } from '@/components/tutor/TutoradoList';
import { User } from '@/types/api';
import { Feature, FeatureCollection } from 'geojson';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';

const POLLING_INTERVAL = 30_000;

export default function TutoradosScreen() {
  const router = useRouter();
  const [protectedData, setProtectedData] = useState<FeatureCollection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTutorado, setSelectedTutorado] = useState<User | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadTutorados = useCallback(async (silent = false) => {
    try {
      const data = await apiService.getProtected();
      setProtectedData(data);
    } catch (error: any) {
      if (!silent) {
        console.error('Error loading tutorados:', error);
        Alert.alert('Erro', 'Nao foi possivel carregar os tutorados', [{ text: 'OK' }], { type: 'error' });
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  const startPolling = useCallback(() => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(() => loadTutorados(true), POLLING_INTERVAL);
  }, [loadTutorados]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    loadTutorados();
    startPolling();

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        loadTutorados(true);
        startPolling();
      } else {
        stopPolling();
      }
    });

    return () => {
      stopPolling();
      subscription.remove();
    };
  }, [loadTutorados, startPolling, stopPolling]);

  const handleMarkerPress = (data: Feature) => {
    const { properties } = data;

    setSelectedTutorado(properties?.user);
    setModalOpen(true);
  }

  if (isLoading) {
    return (
      <ScreenContainer title="Tutorados" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
        <StatusBar style="light" />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  return (
    <>
      <ScreenContainer title="Tutorados" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
        <StatusBar style="light" />
        <MapBox
          type='multipoint'
          markerType='user'
          selectedFeatureId={selectedTutorado?.id ?? null}
          data={protectedData!}
          userLocation
          onMarkerPress={handleMarkerPress}
        />
        <FabBar
          hasFooterActions={false}
        >
          <TutoradoList tutorados={protectedData?.features.map(feature => feature.properties?.user) || []} />
        </FabBar>
        <UserDetailsModal
          open={modalOpen}
          user={{
            id: selectedTutorado?.id,
            name: selectedTutorado?.name || '',
            email: selectedTutorado?.email || '',
            phone: selectedTutorado?.phone || '',
            online_status: selectedTutorado?.online_status || 'offline',
            last_location_update: selectedTutorado?.last_location_update ? new Date(selectedTutorado.last_location_update) : null,
          }}
          onClose={() => {
            setModalOpen(false);
            setSelectedTutorado(null);
            loadTutorados();
          }}
        />
      </ScreenContainer>
    </>
  );
}