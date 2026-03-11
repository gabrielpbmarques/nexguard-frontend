import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert,
} from 'react-native';

import { MapBox } from '@/components/map/MapBox';
import { UserDetailsModal } from '@/components/map/UserDetailsModal';
import { User } from '@/types/api';
import { Feature, FeatureCollection } from 'geojson';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';

export default function TutoradosScreen() {
  const router = useRouter();
  const [protectedData, setProtectedData] = useState<FeatureCollection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTutorado, setSelectedTutorado] = useState<User | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    loadTutorados();
  }, []);

  const loadTutorados = async () => {
    try {
      const data = await apiService.getProtected();
      setProtectedData(data);
    } catch (error: any) {
      console.error('Error loading tutorados:', error);
      Alert.alert('Erro', 'Nao foi possivel carregar os tutorados', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkerPress = (data: Feature) => {
    const { properties: user } = data;

    console.log('Marker pressed:', user);

    setSelectedTutorado(user?.user);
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
          data={protectedData!}
          userLocation
          onMarkerPress={handleMarkerPress}
        />
        <UserDetailsModal
          open={modalOpen}
          user={{
            name: selectedTutorado?.name || '',
            email: selectedTutorado?.email || '',
            phone: selectedTutorado?.phone || '',
          }}
          onClose={() => setModalOpen(false)}
        />
      </ScreenContainer>
    </>
  );
}