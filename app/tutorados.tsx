import { Alert } from '@/utils/alert';
import * as Linking from 'expo-linking';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  StyleSheet,
  View
} from 'react-native';

import { TutoradoAlertsList } from '@/components/alert/TutoradoAlertsList';
import { FabBar, FabBarNavigation, FabBarPage } from '@/components/map/FabBar';
import { MapBox, MapBoxRef } from '@/components/map/MapBox';
import { TutoradoList } from '@/components/tutor/TutoradoList';
import { TutoradoDetails } from '@/components/tutorado/TutoradoDetails';
import { SafeHeader } from '@/components/ui';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { User } from '@/types/api';
import { router, useNavigation } from 'expo-router';
import { Feature, FeatureCollection } from 'geojson';

const POLLING_INTERVAL = 10_000;
const EMPTY_FEATURE_COLLECTION: FeatureCollection = { type: 'FeatureCollection', features: [] };

export default function TutoradosScreen() {
  const navigation = useNavigation();
  const [protectedData, setProtectedData] = useState<FeatureCollection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTutorado, setSelectedTutorado] = useState<User | null>(null);
  const [selectedCoordinate, setSelectedCoordinate] = useState<[number, number] | null>(null);
  const [currentPageId, setCurrentPageId] = useState<'list' | 'details' | 'alerts'>('list');
  const [fabBarHeight, setFabBarHeight] = useState(0);
  const fabBarNavigationRef = useRef<FabBarNavigation | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mapRef = useRef<MapBoxRef | null>(null);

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
      const data = await apiService.getProtected(true);
      setProtectedData(data as FeatureCollection);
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

  /**
   * A camera do MapBox e declarativa: reenviar a mesma coordenada nao move o
   * mapa. Centralizar sob demanda (botao de foco, reabrir o mesmo tutorado
   * depois de arrastar o mapa) precisa ser imperativo.
   */
  const focusOnCoordinate = useCallback((coordinate: [number, number]) => {
    setSelectedCoordinate([coordinate[0], coordinate[1]]);
    mapRef.current?.focusCoordinate(coordinate);
  }, []);

  const handleOpenTutoradoDetails = useCallback((tutorado: User, coordinate: [number, number] | null) => {
    setSelectedTutorado(tutorado);

    if (coordinate) {
      focusOnCoordinate(coordinate);
    } else {
      setSelectedCoordinate(null);
    }

    fabBarNavigationRef.current?.push('details');
  }, [focusOnCoordinate]);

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
      Alert.alert(
        'Localizacao indisponivel',
        'Ainda nao recebemos a localizacao deste tutorado.',
      );
      return;
    }

    focusOnCoordinate(coordinate);
  }, [focusOnCoordinate, getTutoradoCoordinate, selectedTutorado?.id]);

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

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      header: () => (
        <SafeHeader title={headerTitle} onBackPress={handleHeaderActionPress} />
      ),
    });
  }, [navigation, headerTitle, handleHeaderActionPress]);

  const tutorados = useMemo<User[]>(() => (
    (protectedData?.features ?? [])
      .map((feature) => feature.properties?.user as User | undefined)
      .filter((user): user is User => Boolean(user))
  ), [protectedData?.features]);

  const fabPages = useMemo<FabBarPage[]>(() => ([
    {
      id: 'list',
      title: 'Tutorados',
      showBackButton: false,
      render: () => (
        <TutoradoList
          tutorados={tutorados}
          onTutoradoPress={handleTutoradoPress}
        />
      ),
    },
    {
      id: 'details',
      title: selectedTutorado?.name || 'Detalhes do tutorado',
      showBackButton: false,
      render: (navigation) => {
        return <TutoradoDetails
          selectedTutorado={selectedTutorado}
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
        <TutoradoAlertsList
          tutoradoId={selectedTutorado?.id}
          onBack={navigation.goBack}
        />
      ),
    },
  ]), [handleDeleteTutorado, handleFocusTutorado, handleOpenWhatsApp, handleTutoradoPress, tutorados, selectedTutorado]);

  const handleFabBarHeightChange = useCallback((height: number) => {
    setFabBarHeight((previous) => {
      if (previous === height) {
        return previous;
      }

      return height;
    });
  }, []);

  return (
      <View style={styles.screen}>
        <View style={styles.mapStage}>
          {isLoading ? (
            <View style={styles.loadingState}>
              <LoadingSpinner />
            </View>
          ) : (
            <>
              <MapBox
                ref={mapRef}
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
                maxHeightRatio={0.7}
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