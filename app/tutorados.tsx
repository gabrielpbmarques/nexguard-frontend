import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  AppStateStatus,
  StyleSheet,
  View
} from 'react-native';

import { TutoradoAlertsList } from '@/components/alert/TutoradoAlertsList';
import { FabBar, FabBarNavigation, FabBarPage } from '@/components/map/FabBar';
import { MapBox } from '@/components/map/MapBox';
import { TutoradoInfo } from '@/components/tutor/TutoradoInfo';
import { TutoradoList } from '@/components/tutor/TutoradoList';
import { AppCard } from '@/components/ui/AppCard';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { User } from '@/types/api';
import { Feature, FeatureCollection } from 'geojson';

const POLLING_INTERVAL = 30_000;

export default function TutoradosScreen() {
  const router = useRouter();
  const [protectedData, setProtectedData] = useState<FeatureCollection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTutorado, setSelectedTutorado] = useState<User | null>(null);
  const [selectedCoordinate, setSelectedCoordinate] = useState<[number, number] | null>(null);
  const [fabBarHeight, setFabBarHeight] = useState(0);
  const fabBarNavigationRef = useRef<FabBarNavigation | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getTutoradoCoordinate = useCallback((tutoradoId?: string) => {
    if (!tutoradoId || !protectedData) return null;

    const selectedFeature = protectedData.features.find((feature) => {
      const user = feature.properties?.user as User | undefined;
      return user?.id === tutoradoId;
    });

    const coordinates = (selectedFeature?.geometry as any)?.coordinates;

    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return null;
    }

    return [coordinates[0], coordinates[1]] as [number, number];
  }, [protectedData]);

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

  const handleOpenTutoradoDetails = useCallback((tutorado: User, coordinate: [number, number] | null) => {
    setSelectedTutorado(tutorado);
    setSelectedCoordinate(coordinate);
    fabBarNavigationRef.current?.push('details');
  }, []);

  const handleMarkerPress = useCallback((data: Feature) => {
    const user = data.properties?.user as User | undefined;
    const coordinates = (data.geometry as any)?.coordinates;
    const markerCoordinate = Array.isArray(coordinates) && coordinates.length >= 2
      ? [coordinates[0], coordinates[1]] as [number, number]
      : null;

    if (!user) {
      return;
    }

    handleOpenTutoradoDetails(user, markerCoordinate);
  }, [handleOpenTutoradoDetails]);

  const handleTutoradoPress = useCallback((tutorado: User) => {
    handleOpenTutoradoDetails(tutorado, getTutoradoCoordinate(tutorado.id));
  }, [getTutoradoCoordinate, handleOpenTutoradoDetails]);

  const handleOpenWhatsApp = useCallback(async () => {
    if (!selectedTutorado) {
      return;
    }

    const message = 'Oi, percebi que parece que precisa de ajuda. Estou entrando em contato para verificar se esta tudo bem.';
    const sanitizedPhone = selectedTutorado.phone.replace(/\D/g, '');

    if (!sanitizedPhone) {
      Alert.alert('WhatsApp', 'Telefone do tutorado nao disponivel.');
      return;
    }

    const whatsappUrl = `whatsapp://send?phone=${sanitizedPhone}&text=${encodeURIComponent(message)}`;
    const webUrl = `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;

    try {
      const canOpenWhatsApp = await Linking.canOpenURL(whatsappUrl);

      if (canOpenWhatsApp) {
        await Linking.openURL(whatsappUrl);
        return;
      }

      await Linking.openURL(webUrl);
    } catch {
      try {
        await Linking.openURL(webUrl);
      } catch {
        Alert.alert('WhatsApp', 'Nao foi possivel abrir o WhatsApp neste dispositivo.');
      }
    }
  }, [selectedTutorado]);

  const handleDeleteTutorado = useCallback(() => {
    if (!selectedTutorado?.id) {
      return;
    }

    Alert.alert(
      'Excluir tutorado',
      'Tem certeza que deseja excluir este tutorado?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await apiService.removeProtected({ userId: selectedTutorado.id });
            await loadTutorados(true);
            fabBarNavigationRef.current?.reset('list');
          },
        },
      ],
    );
  }, [loadTutorados, selectedTutorado]);

  const fabPages = useMemo<FabBarPage[]>(() => ([
    {
      id: 'list',
      title: 'Tutorados',
      showBackButton: false,
      render: () => (
        <TutoradoList
          tutorados={protectedData?.features.map(feature => feature.properties?.user) || []}
          onTutoradoPress={handleTutoradoPress}
        />
      ),
    },
    {
      id: 'details',
      title: selectedTutorado?.name || 'Detalhes do tutorado',
      render: (navigation) => {
        if (!selectedTutorado) {
          return null;
        }

        return (
          <>
            <TutoradoInfo
              name={selectedTutorado.name}
              email={selectedTutorado.email}
              onlineStatus={selectedTutorado.online_status}
              lastUpdate={selectedTutorado.last_location_update ? new Date(selectedTutorado.last_location_update) : undefined}
              hasDivider
            />

            <View style={styles.actionsRow}>
              <View style={styles.actionCard}>
                <AppCard
                  mode='square'
                  iconName='bell-alert-outline'
                  color={NexguardColors.warning}
                  title='Alertas'
                  showChevron={false}
                  onPress={() => navigation.push('alerts')}
                />
              </View>

              <View style={styles.actionCard}>
                <AppCard
                  mode='square'
                  iconName='whatsapp'
                  color={NexguardColors.success}
                  title='WhatsApp'
                  showChevron={false}
                  onPress={handleOpenWhatsApp}
                />
              </View>
            </View>

            <Button
              title='Excluir tutorado'
              onPress={handleDeleteTutorado}
              variant='primary'
              icon='delete-outline'
              fullWidth
              style={styles.deleteButton}
              textStyle={styles.deleteButtonText}
            />
          </>
        );
      },
    },
    {
      id: 'alerts',
      title: 'Alertas do tutorado',
      showBackButton: true,
      render: (navigation) => (
        <TutoradoAlertsList
          tutoradoId={selectedTutorado?.id}
          onBack={navigation.goBack}
        />
      ),
    },
  ]), [handleDeleteTutorado, handleOpenWhatsApp, handleTutoradoPress, protectedData?.features, selectedTutorado]);

  const handleFabBarHeightChange = useCallback((height: number) => {
    setFabBarHeight((previous) => {
      if (previous === height) {
        return previous;
      }

      return height;
    });
  }, []);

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
          centerCoordinate={selectedCoordinate}
          overlayBottomInset={fabBarHeight + 12}
          data={protectedData!}
          userLocation
          onMarkerPress={handleMarkerPress}
        />
        <FabBar
          navigationMode='stack'
          pages={fabPages}
          initialPageId='list'
          onNavigationReady={(navigation) => {
            fabBarNavigationRef.current = navigation;
          }}
          onPageChange={(pageId) => {
            if (pageId !== 'list') {
              return;
            }

            setSelectedTutorado(null);
            setSelectedCoordinate(null);
          }}
          onHeightChange={handleFabBarHeightChange}
        />
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    marginBottom: 0,
  },
  deleteButton: {
    borderColor: NexguardColors.error,
    backgroundColor: NexguardColors.error,
    paddingVertical: 16,
  },
  deleteButtonText: {
    color: NexguardColors.white,
  },
});