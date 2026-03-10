import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { MapModal, type MapModalMarkerBase } from '../components/ui/MapModal';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { UserMarker } from '../components/ui/UserMarker';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';
import {
  ReceivedInvite,
  TutoradosResponse,
} from '../types/api';

interface TutoradoMapMarker extends MapModalMarkerBase {
  tutoradoId: string;
  userId: string;
  userName: string;
  userEmail: string;
  accuracy?: number;
  updatedAt: string;
}

export default function TutoradosScreen() {
  const router = useRouter();
  const [tutoradosData, setTutoradosData] = useState<TutoradosResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTutoradoId, setSelectedTutoradoId] = useState<string | null>(null);
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);

  const pendingInvites = tutoradosData?.receivedInvites ?? [];

  const tutoradoMarkers = useMemo<TutoradoMapMarker[]>(() => {
    if (!tutoradosData?.tutorados?.length) {
      return [];
    }

    return tutoradosData.tutorados.reduce<TutoradoMapMarker[]>((acc, tutorado) => {
      if (!tutorado.lastLocation) {
        return acc;
      }

      acc.push({
        id: tutorado.id,
        tutoradoId: tutorado.id,
        userId: tutorado.user.id,
        userName: tutorado.user.name,
        userEmail: tutorado.user.email,
        title: tutorado.user.name,
        subtitle: tutorado.user.email,
        latitude: tutorado.lastLocation.latitude,
        longitude: tutorado.lastLocation.longitude,
        accuracy: tutorado.lastLocation.accuracy,
        updatedAt: tutorado.lastLocation.updatedAt,
      });

      return acc;
    }, []);
  }, [tutoradosData?.tutorados]);

  useEffect(() => {
    loadTutorados();
  }, []);

  const loadTutorados = async () => {
    try {
      const data = await apiService.getTutorados();
      setTutoradosData(data);
    } catch (error: any) {
      console.error('Error loading tutorados:', error);
      Alert.alert('Erro', 'Nao foi possivel carregar os tutorados', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRespondToInvite = async (inviteId: string, action: 'accept' | 'reject') => {
    try {
      setRespondingInviteId(inviteId);
      await apiService.respondToTutorInvite({ senderId: inviteId, action });
      await loadTutorados();
      const actionText = action === 'accept' ? 'aceito' : 'rejeitado';
      Alert.alert('Sucesso', `Convite ${actionText}.`, [{ text: 'OK' }], { type: 'success' });
    } catch (error: any) {
      Alert.alert('Erro', error?.message || 'Erro ao responder convite', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setRespondingInviteId(null);
    }
  };

  const handleViewAlerts = (marker: TutoradoMapMarker) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/tutorado-alerts/${marker.userId}?name=${encodeURIComponent(marker.userName)}`);
  };

  const getTutoradoStatus = (updatedAt: string) => {
    const lastUpdate = new Date(updatedAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60));

    if (diffMinutes < 5) {
      return {
        label: 'Online',
        color: NexguardColors.success,
      };
    }

    return {
      label: 'Offline',
      color: NexguardColors.gray500,
    };
  };

  const getRelativeCaptureTime = (updatedAt: string) => {
    const diffMs = Date.now() - new Date(updatedAt).getTime();
    const diffSeconds = Math.max(0, Math.floor(diffMs / 1000));

    if (diffSeconds < 10) {
      return 'Agora';
    }

    if (diffSeconds < 60) {
      return 'ha menos de um minuto';
    }

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
      return `ha ${diffMinutes} minuto${diffMinutes === 1 ? '' : 's'}`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `ha ${diffHours} hora${diffHours === 1 ? '' : 's'}`;
    }

    const diffDays = Math.floor(diffHours / 24);
    return `ha ${diffDays} dia${diffDays === 1 ? '' : 's'}`;
  };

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
      <StatusBar style="light" />
      <MapModal<TutoradoMapMarker>
        visible={true}
        onClose={() => router.back()}
        title="Tutorados"
        markers={tutoradoMarkers}
        autoSelectFirstMarker={false}
        initialSelectedMarkerId={selectedTutoradoId ?? undefined}
        onMarkerSelect={(marker) => {
          setSelectedTutoradoId(marker.id);
        }}
        onSelectionClear={() => {
          setSelectedTutoradoId(null);
        }}
        renderMarker={({ marker, isSelected, onSelect }) => (
          <UserMarker
            userId={marker.userId}
            name={marker.userName}
            latitude={marker.latitude}
            longitude={marker.longitude}
            isSelected={isSelected}
            onPress={onSelect}
          />
        )}
        renderBottomPanel={({ markers, selectedMarker, selectMarker, clearSelection }) => {
          if (!selectedMarker) {
            return (
              <View style={styles.mapPanelContent}>
                <View style={styles.mapPanelHeaderRow}>
                  <Text style={styles.mapPanelTitle}>Meus tutorados</Text>
                  <Text style={styles.mapPanelCounter}>{markers.length}</Text>
                </View>

                {markers.length === 0 ? (
                  <Text style={styles.mapPanelHintText}>Nenhum tutorado com localizacao disponivel.</Text>
                ) : (
                  <ScrollView style={styles.compactList} showsVerticalScrollIndicator={false}>
                    {markers
                      .slice()
                      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
                      .map((marker) => {
                        const status = getTutoradoStatus(marker.updatedAt);

                        return (
                          <TouchableOpacity
                            key={marker.id}
                            style={styles.listRow}
                            activeOpacity={0.75}
                            onPress={() => {
                              Haptics.selectionAsync();
                              setSelectedTutoradoId(marker.id);
                              selectMarker(marker);
                            }}
                          >
                            <View style={styles.listRowLeft}>
                              <Text style={styles.listRowTitle}>{marker.userName}</Text>
                              <Text style={[styles.listRowSubtitle, { color: status.color }]}>{status.label}</Text>
                            </View>
                            <Text style={styles.listRowTime}>{getRelativeCaptureTime(marker.updatedAt)}</Text>
                          </TouchableOpacity>
                        );
                      })}
                  </ScrollView>
                )}

                {pendingInvites.length > 0 && (
                  <View style={styles.invitesContainer}>
                    <Text style={styles.invitesTitle}>Convites pendentes</Text>
                    {pendingInvites.map((invite: ReceivedInvite) => (
                      <View key={invite.id} style={styles.inviteRow}>
                        <Text style={styles.inviteName} numberOfLines={1}>{invite.user.name}</Text>
                        <View style={styles.inviteActions}>
                          <TouchableOpacity
                            style={[styles.inviteIconButton, styles.inviteDeclineButton]}
                            onPress={() => handleRespondToInvite(invite.user.id, 'reject')}
                            disabled={respondingInviteId === invite.user.id}
                          >
                            {respondingInviteId === invite.user.id ? (
                              <ActivityIndicator size="small" color={NexguardColors.gray700} />
                            ) : (
                              <Ionicons name="close" size={16} color={NexguardColors.gray700} />
                            )}
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.inviteIconButton, styles.inviteAcceptButton]}
                            onPress={() => handleRespondToInvite(invite.user.id, 'accept')}
                            disabled={respondingInviteId === invite.user.id}
                          >
                            {respondingInviteId === invite.user.id ? (
                              <ActivityIndicator size="small" color={NexguardColors.white} />
                            ) : (
                              <Ionicons name="checkmark" size={16} color={NexguardColors.white} />
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          }

          const status = getTutoradoStatus(selectedMarker.updatedAt);

          return (
            <View style={styles.mapPanelContent}>
              <View style={styles.mapPanelHeaderRow}>
                <Text style={styles.mapPanelTitle}>{selectedMarker.userName}</Text>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedTutoradoId(null);
                    clearSelection();
                  }}
                >
                  <Text style={styles.backToListText}>Ver lista</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.mapPanelSubtitle}>{selectedMarker.userEmail}</Text>

              <View style={styles.selectedStatusRow}>
                <View style={styles.mapPanelInfoItem}>
                  <Ionicons name="ellipse" size={10} color={status.color} />
                  <Text style={[styles.mapPanelInfoText, { color: status.color }]}>{status.label}</Text>
                </View>
                <View style={styles.mapPanelInfoItem}>
                  <Ionicons name="time" size={14} color={NexguardColors.secondary} />
                  <Text style={styles.mapPanelInfoText}>{getRelativeCaptureTime(selectedMarker.updatedAt)}</Text>
                </View>
              </View>

              {typeof selectedMarker.accuracy === 'number' && (
                <View style={styles.mapPanelInfoItem}>
                  <Ionicons
                    name="radio"
                    size={14}
                    color={NexguardColors.secondary}
                  />
                  <Text style={styles.mapPanelInfoText}>
                    Precisao {Math.round(selectedMarker.accuracy)} m
                  </Text>
                </View>
              )}

              <Button
                title="Ver alertas"
                onPress={() => handleViewAlerts(selectedMarker)}
                fullWidth
                size="large"
                variant="secondary"
                icon="alert-circle"
              />
            </View>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  mapPanelContent: {
    gap: 10,
  },
  mapPanelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  mapPanelTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  mapPanelCounter: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    overflow: 'hidden',
    textAlign: 'center',
    textAlignVertical: 'center',
    color: NexguardColors.white,
    fontWeight: '700',
    backgroundColor: NexguardColors.primary,
  },
  mapPanelSubtitle: {
    fontSize: 14,
    color: NexguardColors.gray600,
  },
  mapPanelHintText: {
    fontSize: 15,
    color: NexguardColors.gray600,
    textAlign: 'center',
  },
  compactList: {
    maxHeight: 180,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray200,
    paddingVertical: 10,
    gap: 10,
  },
  listRowLeft: {
    flex: 1,
  },
  listRowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: NexguardColors.secondary,
  },
  listRowSubtitle: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '500',
  },
  listRowTime: {
    fontSize: 13,
    color: NexguardColors.gray600,
  },
  selectedStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mapPanelInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapPanelInfoText: {
    fontSize: 14,
    color: NexguardColors.secondary,
    fontWeight: '500',
  },
  backToListText: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.primary,
  },
  invitesContainer: {
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray200,
    marginTop: 4,
    paddingTop: 10,
    gap: 8,
  },
  invitesTitle: {
    fontSize: 13,
    color: NexguardColors.gray600,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inviteName: {
    flex: 1,
    fontSize: 14,
    color: NexguardColors.secondary,
    fontWeight: '600',
  },
  inviteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inviteIconButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteAcceptButton: {
    backgroundColor: NexguardColors.success,
  },
  inviteDeclineButton: {
    backgroundColor: NexguardColors.gray200,
  },
});
