import * as Linking from 'expo-linking';
// import { useRouter } from 'expo-router';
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
import { TutoradoList } from '@/components/tutor/TutoradoList';
import { TutoradoDetails } from '@/components/tutorado/TutoradoDetails';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { User } from '@/types/api';
import { timeAgo } from '@/utils/dateUtils';
import { router } from 'expo-router';
import { Feature, FeatureCollection } from 'geojson';

const POLLING_INTERVAL = 60_000;
const EMPTY_FEATURE_COLLECTION: FeatureCollection = { type: 'FeatureCollection', features: [] };

export default function TutoradosScreen() {
  const [protectedData, setProtectedData] = useState<FeatureCollection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTutorado, setSelectedTutorado] = useState<User | null>(null);
  const [selectedCoordinate, setSelectedCoordinate] = useState<[number, number] | null>(null);
  const [currentPageId, setCurrentPageId] = useState<'list' | 'details' | 'alerts'>('list');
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
    } catch {
      if (!silent) {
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

  const handleFocusTutorado = useCallback(() => {
    if (!selectedTutorado?.id) {
      return;
    }

    const coordinate = getTutoradoCoordinate(selectedTutorado.id);

    if (!coordinate) {
      return;
    }

    setSelectedCoordinate([coordinate[0], coordinate[1]]);
  }, [getTutoradoCoordinate, selectedTutorado?.id]);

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

  const handleHeaderActionPress = useCallback(() => {
    if (currentPageId === 'alerts') {
      fabBarNavigationRef.current?.goBack();
      return;
    }

    if (currentPageId === 'details') {
      fabBarNavigationRef.current?.goBack();
      void loadTutorados();
      return;
    }

    if (currentPageId === 'list') {
      router.back();
      return;
    }
  }, [
    currentPageId,
    loadTutorados,
  ]);

  const selectedTutoradoLastUpdate = useMemo(() => {
    if (!selectedTutorado?.last_location_update) {
      return null;
    }

    return new Date(selectedTutorado.last_location_update);
  }, [selectedTutorado?.last_location_update]);

  const selectedTutoradoStatusText = useMemo(() => {
    if (selectedTutorado?.online_status === 'online') {
      return 'Localizacao sendo atualizada em tempo real';
    }

    if (selectedTutoradoLastUpdate) {
      return `Ultima atualizacao ${timeAgo(selectedTutoradoLastUpdate)}`;
    }

    return 'Sem atualizacao recente';
  }, [selectedTutorado?.online_status, selectedTutoradoLastUpdate]);

  const headerTitle = useMemo(() => {
    switch (currentPageId) {
      case 'details':
        return 'Detalhes do tutorado';
      case 'alerts':
        return 'Alertas do tutorado';
      default:
        return 'Tutorados';
    }
  }, [currentPageId]);

  const fabPages = useMemo<FabBarPage[]>(() => ([
    {
      id: 'list',
      title: 'Tutorados',
      showBackButton: false,
      render: () => (
        <View style={styles.sheetPage}>
          <View style={styles.sheetHandleWrap}>
            <View style={styles.sheetHandle} />
          </View>
          <TutoradoList
            tutorados={protectedData?.features.map(feature => feature.properties?.user) || []}
            onTutoradoPress={handleTutoradoPress}
          />
        </View>
      ),
    },
    {
      id: 'details',
      title: selectedTutorado?.name || 'Detalhes do tutorado',
      showBackButton: false,
      render: (navigation) => {
        return <TutoradoDetails
          selectedTutorado={selectedTutorado}
          selectedTutoradoStatusText={selectedTutoradoStatusText}
          handleFocusTutorado={handleFocusTutorado}
          handleOpenWhatsApp={handleOpenWhatsApp}
          handleDeleteTutorado={handleDeleteTutorado}
          navigation={navigation}
        />
      }
    },
    {
      id: 'alerts',
      title: 'Alertas do tutorado',
      showBackButton: false,
      render: (navigation) => (
        <View style={styles.sheetPage}>
          <View style={styles.sheetHandleWrap}>
            <View style={styles.sheetHandle} />
          </View>
          <TutoradoAlertsList
            tutoradoId={selectedTutorado?.id}
            onBack={navigation.goBack}
          />
        </View>
      ),
    },
  ]), [handleDeleteTutorado, handleFocusTutorado, handleOpenWhatsApp, handleTutoradoPress, protectedData?.features, selectedTutorado, selectedTutoradoStatusText]);

  const handleFabBarHeightChange = useCallback((height: number) => {
    setFabBarHeight((previous) => {
      if (previous === height) {
        return previous;
      }

      return height;
    });
  }, []);

  return (
    <ScreenContainer
      title={headerTitle}
      onBackPress={handleHeaderActionPress}
      showHeader={true}
    >
      <StatusBar style="light" />

      <View style={styles.screen}>
        <View style={styles.mapStage}>
          {isLoading ? (
            <View style={styles.loadingState}>
              <LoadingSpinner />
            </View>
          ) : (
            <>
              <MapBox
                type='multipoint'
                markerType='user'
                selectedFeatureId={selectedTutorado?.id ?? null}
                centerCoordinate={selectedCoordinate}
                overlayBottomInset={fabBarHeight + 16}
                data={protectedData ?? EMPTY_FEATURE_COLLECTION}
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
                  setCurrentPageId(pageId as 'list' | 'details' | 'alerts');

                  if (pageId !== 'list') {
                    return;
                  }

                  setSelectedTutorado(null);
                  setSelectedCoordinate(null);
                }}
                onHeightChange={handleFabBarHeightChange}
              />
            </>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: NexguardColors.secondary,
  },
  mapStage: {
    flex: 1,
    position: 'relative',
    backgroundColor: NexguardColors.surface_container_high,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.surface,
  },
  sheetPage: {
    flex: 1,
  },
  sheetHandleWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetHandle: {
    width: 48,
    height: 6,
    borderRadius: 999,
    backgroundColor: `${NexguardColors.outline_variant}66`,
  },
});