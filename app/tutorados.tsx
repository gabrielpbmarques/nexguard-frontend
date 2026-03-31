import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  AppStateStatus,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { TutoradoAlertsList } from '@/components/alert/TutoradoAlertsList';
import { FabBar, FabBarNavigation, FabBarPage } from '@/components/map/FabBar';
import { MapBox } from '@/components/map/MapBox';
import { TutoradoList } from '@/components/tutor/TutoradoList';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { User } from '@/types/api';
import { timeAgo } from '@/utils/dateUtils';
import { formatPhone } from '@/utils/validation';
import { Feature, FeatureCollection } from 'geojson';

const POLLING_INTERVAL = 60_000;
const EMPTY_FEATURE_COLLECTION: FeatureCollection = { type: 'FeatureCollection', features: [] };

function getUserInitials(name?: string) {
  if (!name) {
    return 'U';
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return initials || 'U';
}

export default function TutoradosScreen() {
  const router = useRouter();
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

  const handleHeaderBackPress = useCallback(() => {
    if (fabBarNavigationRef.current?.canGoBack) {
      fabBarNavigationRef.current.goBack();
      return;
    }

    router.back();
  }, [router]);

  const handleHeaderActionPress = useCallback(() => {
    if (currentPageId === 'details') {
      handleFocusTutorado();
      return;
    }

    void loadTutorados();
  }, [currentPageId, handleFocusTutorado, loadTutorados]);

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

  const headerActionIcon = currentPageId === 'details' ? 'crosshairs-gps' : 'refresh';
  const headerActionDisabled = isLoading || (currentPageId === 'details' && !selectedCoordinate);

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
        if (!selectedTutorado) {
          return null;
        }

        const isOnline = selectedTutorado.online_status === 'online';
        const initials = getUserInitials(selectedTutorado.name);

        return (
          <ScrollView
            style={styles.detailsScroll}
            contentContainerStyle={styles.detailsContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sheetHandleWrap}>
              <View style={styles.sheetHandle} />
            </View>

            <View style={styles.profileHeaderCard}>
              <View style={styles.profileIdentityRow}>
                <View style={styles.profileIdentityBlock}>
                  <View style={styles.avatarFrame}>
                    <LinearGradient
                      colors={[NexguardColors.secondary, NexguardColors.secondaryLight]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.avatarGradient}
                    >
                      <Text style={styles.avatarInitials}>{initials}</Text>
                    </LinearGradient>
                    <View style={[styles.avatarStatusDot, isOnline ? styles.avatarStatusDotOnline : styles.avatarStatusDotOffline]} />
                  </View>

                  <View style={styles.profileCopyBlock}>
                    <Text style={styles.profileName} numberOfLines={2}>
                      {selectedTutorado.name || 'Tutorado'}
                    </Text>

                    <View style={[styles.statusBadge, isOnline ? styles.statusBadgeOnline : styles.statusBadgeOffline]}>
                      <View style={[styles.statusBadgeDot, isOnline ? styles.statusBadgeDotOnline : styles.statusBadgeDotOffline]} />
                      <Text style={[styles.statusBadgeText, isOnline ? styles.statusBadgeTextOnline : styles.statusBadgeTextOffline]}>
                        {isOnline ? 'ONLINE' : 'OFFLINE'}
                      </Text>
                    </View>

                    <Text style={styles.profileSupportText} numberOfLines={2}>
                      {selectedTutoradoStatusText}
                    </Text>
                  </View>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.floatingIconButton,
                    pressed && styles.floatingIconButtonPressed,
                  ]}
                  onPress={handleFocusTutorado}
                >
                  <MaterialCommunityIcons name='crosshairs-gps' size={22} color={NexguardColors.primary} />
                </Pressable>
              </View>
            </View>

            <View style={styles.contactGrid}>
              <View style={styles.infoCard}>
                <View style={styles.infoIconBox}>
                  <Ionicons name='mail-outline' size={20} color={NexguardColors.primary} />
                </View>
                <View style={styles.infoCopy}>
                  <Text style={styles.infoLabel}>E-mail</Text>
                  <Text style={styles.infoValue} numberOfLines={1}>
                    {selectedTutorado.email || 'Nao informado'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoCard}>
                <View style={styles.infoIconBox}>
                  <Ionicons name='call-outline' size={20} color={NexguardColors.primary} />
                </View>
                <View style={styles.infoCopy}>
                  <Text style={styles.infoLabel}>Telefone</Text>
                  <Text style={styles.infoValue} numberOfLines={1}>
                    {selectedTutorado.phone ? formatPhone(selectedTutorado.phone) : 'Nao informado'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.actionGroup}>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryActionButton,
                  pressed && styles.primaryActionButtonPressed,
                ]}
                onPress={handleOpenWhatsApp}
              >
                <MaterialCommunityIcons name='whatsapp' size={22} color={NexguardColors.white} />
                <Text style={styles.primaryActionButtonText}>Enviar WhatsApp</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.secondaryActionButton,
                  pressed && styles.secondaryActionButtonPressed,
                ]}
                onPress={() => navigation.push('alerts')}
              >
                <MaterialCommunityIcons name='history' size={22} color={NexguardColors.on_surface} />
                <Text style={styles.secondaryActionButtonText}>Historico de alertas</Text>
              </Pressable>
            </View>

            <View style={styles.dangerZone}>
              <Pressable
                style={({ pressed }) => [
                  styles.deleteAction,
                  pressed && styles.deleteActionPressed,
                ]}
                onPress={handleDeleteTutorado}
              >
                <MaterialCommunityIcons name='delete-outline' size={18} color={NexguardColors.error} />
                <Text style={styles.deleteActionText}>Remover tutorado</Text>
              </Pressable>
            </View>
          </ScrollView>
        );
      },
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
    <ScreenContainer showHeader={false} backgroundColor={NexguardColors.secondary}>
      <StatusBar style="light" />

      <View style={styles.screen}>
        <View style={styles.topBar}>
          <View style={styles.topBarSide}>
            <Pressable
              style={({ pressed }) => [
                styles.topBarIconButton,
                pressed && styles.topBarIconButtonPressed,
              ]}
              onPress={handleHeaderBackPress}
            >
              <Ionicons name='arrow-back' size={22} color={NexguardColors.white} />
            </Pressable>
          </View>

          <Text style={styles.topBarTitle} numberOfLines={1}>
            {headerTitle}
          </Text>

          <View style={styles.topBarSide}>
            <Pressable
              style={({ pressed }) => [
                styles.topBarIconButton,
                headerActionDisabled && styles.topBarIconButtonDisabled,
                pressed && !headerActionDisabled && styles.topBarIconButtonPressed,
              ]}
              onPress={handleHeaderActionPress}
              disabled={headerActionDisabled}
            >
              <MaterialCommunityIcons name={headerActionIcon} size={22} color={NexguardColors.white} />
            </Pressable>
          </View>
        </View>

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

              <View pointerEvents='none' style={styles.mapOverlay}>
                <LinearGradient
                  colors={['rgba(40,49,64,0.22)', 'rgba(40,49,64,0)']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.mapTopFade}
                />
                <LinearGradient
                  colors={['rgba(40,49,64,0)', 'rgba(40,49,64,0.18)']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.mapBottomFade}
                />
              </View>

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
  topBar: {
    height: 64,
    paddingHorizontal: 16,
    backgroundColor: NexguardColors.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarSide: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    color: NexguardColors.white,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginHorizontal: 12,
  },
  topBarIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  topBarIconButtonPressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  topBarIconButtonDisabled: {
    opacity: 0.45,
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
  mapOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  mapTopFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    height: 180,
  },
  mapBottomFade: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: 240,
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
  detailsScroll: {
    flex: 1,
  },
  detailsContent: {
    width: '100%',
    paddingBottom: 8,
    gap: 24,
  },
  profileHeaderCard: {
    backgroundColor: NexguardColors.surface_container_lowest,
    borderRadius: 28,
    padding: 4,
  },
  profileIdentityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  profileIdentityBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarFrame: {
    width: 82,
    height: 82,
    borderRadius: 24,
    position: 'relative',
    shadowColor: NexguardColors.secondary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 5,
  },
  avatarGradient: {
    flex: 1,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: NexguardColors.white,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  avatarStatusDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: NexguardColors.white,
  },
  avatarStatusDotOnline: {
    backgroundColor: NexguardColors.primary_container,
  },
  avatarStatusDotOffline: {
    backgroundColor: NexguardColors.gray500,
  },
  profileCopyBlock: {
    flex: 1,
    gap: 8,
  },
  profileName: {
    color: NexguardColors.on_surface,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  statusBadgeOnline: {
    backgroundColor: `${NexguardColors.primary_container}33`,
  },
  statusBadgeOffline: {
    backgroundColor: NexguardColors.surface_container_low,
  },
  statusBadgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusBadgeDotOnline: {
    backgroundColor: NexguardColors.primary,
  },
  statusBadgeDotOffline: {
    backgroundColor: NexguardColors.gray600,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statusBadgeTextOnline: {
    color: NexguardColors.primary,
  },
  statusBadgeTextOffline: {
    color: NexguardColors.on_surface_variant,
  },
  profileSupportText: {
    color: NexguardColors.on_surface_variant,
    fontSize: 14,
    lineHeight: 20,
  },
  floatingIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.surface_container_low,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: `${NexguardColors.outline_variant}55`,
  },
  floatingIconButtonPressed: {
    transform: [{ scale: 0.96 }],
  },
  contactGrid: {
    gap: 12,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: NexguardColors.surface_container_low,
  },
  infoIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: NexguardColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: NexguardColors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  infoCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  infoLabel: {
    color: NexguardColors.outline,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  infoValue: {
    color: NexguardColors.on_surface,
    fontSize: 15,
    fontWeight: '600',
  },
  actionGroup: {
    gap: 12,
  },
  primaryActionButton: {
    minHeight: 58,
    borderRadius: 22,
    backgroundColor: NexguardColors.primary,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: NexguardColors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 4,
  },
  primaryActionButtonPressed: {
    transform: [{ scale: 0.985 }],
  },
  primaryActionButtonText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryActionButton: {
    minHeight: 58,
    borderRadius: 22,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: NexguardColors.surface_container_lowest,
    borderWidth: 1.5,
    borderColor: NexguardColors.outline_variant,
  },
  secondaryActionButtonPressed: {
    transform: [{ scale: 0.985 }],
    backgroundColor: NexguardColors.surface_container_low,
  },
  secondaryActionButtonText: {
    color: NexguardColors.on_surface,
    fontSize: 16,
    fontWeight: '800',
  },
  dangerZone: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 8,
  },
  deleteAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  deleteActionPressed: {
    backgroundColor: `${NexguardColors.error}12`,
  },
  deleteActionText: {
    color: NexguardColors.error,
    fontSize: 15,
    fontWeight: '700',
  },
});