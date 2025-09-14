import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useLocation } from '@/contexts/LocationContext';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { MapModal } from '../components/ui/MapModal';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';
import {
  ReceivedInvite,
  TutoradosResponse,
  TutoradoSummary,
} from '../types/api';

export default function TutoradosScreen() {
  const router = useRouter();
  const { isTracking } = useLocation();
  const [tutoradosData, setTutoradosData] = useState<TutoradosResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTutorado, setSelectedTutorado] = useState<TutoradoSummary | null>(null);
  const [isMapModalVisible, setIsMapModalVisible] = useState(false);
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);

  useEffect(() => {
    loadTutorados();
  }, []);

  const loadTutorados = async () => {
    try {
      const data = await apiService.getTutorados();
      setTutoradosData(data);
    } catch (error) {
      console.error('Error loading tutorados:', error);
      Alert.alert('Erro', 'Não foi possível carregar os tutorados', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadTutorados();
  };

  const refreshListWithFeedback = () => {
    setIsRefreshing(true);
    loadTutorados();
  };

  const handleRespondToInvite = async (inviteId: string, action: 'accept' | 'reject') => {
    try {
      setRespondingInviteId(inviteId);

      await apiService.respondToTutorInvite({ senderId: inviteId, action });

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Recarregar lista imediatamente com feedback visual
        await refreshListWithFeedback();

        // Mostrar feedback de sucesso após atualizar
        const actionText = action === 'accept' ? 'aceito' : 'rejeitado';
        const emoji = action === 'accept' ? '✅' : '❌';
        Alert.alert(`${emoji} Sucesso`, `Convite ${actionText}! A lista foi atualizada.`, [{ text: 'OK' }], { type: 'success' });
      } catch (error: any) {
        Alert.alert('Erro', error.message || 'Erro ao responder convite', [{ text: 'OK' }], { type: 'error' });
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao responder convite', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setRespondingInviteId(null);
    }
  };

  const handleViewLocation = (tutorado: TutoradoSummary) => {
    if (!tutorado.lastLocation) {
      Alert.alert('Localização Indisponível', 'Este tutorado não compartilhou sua localização recentemente.', [{ text: 'OK' }], { type: 'warning' });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Abrir modal do mapa
    setSelectedTutorado(tutorado);
    setIsMapModalVisible(true);
  };

  const handleViewAlerts = (tutorado: TutoradoSummary) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/tutorado-alerts/${tutorado.user.id}?name=${encodeURIComponent(tutorado.user.name)}`);
  };

  const handleCloseMapModal = () => {
    setIsMapModalVisible(false);
    setSelectedTutorado(null);
  };

  const getLocationStatus = (tutorado: TutoradoSummary) => {
    if (!tutorado.lastLocation) {
      return { text: 'Offline', color: NexguardColors.gray500, icon: 'location-outline' as const };
    }

    const lastUpdate = new Date(tutorado.lastLocation.updatedAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60));

    if (diffMinutes < 5) {
      return { text: 'Online', color: NexguardColors.success, icon: 'location' as const };
    } else if (diffMinutes < 30) {
      return { text: `${diffMinutes}min atrás`, color: NexguardColors.warning, icon: 'location-outline' as const };
    } else {
      return { text: 'Inativo', color: NexguardColors.gray500, icon: 'location-outline' as const };
    }
  };

  const renderReceivedInvite = (invite: ReceivedInvite) => (
    <View key={invite.id} style={[styles.card, styles.receivedCard]}>
      <View style={styles.cardHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {invite.user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.tutorInfo}>
          <Text style={styles.tutorName}>{invite.user.name}</Text>
          <Text style={styles.tutorEmail}>{invite.user.email}</Text>
          <Text style={styles.receivedText}>Quer você como tutor</Text>
          {invite.message && (
            <Text style={styles.messageText}>"{invite.message}"</Text>
          )}
        </View>
      </View>
      <View style={styles.inviteActions}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.rejectButton,
            respondingInviteId === invite.user.id && styles.buttonDisabled
          ]}
          onPress={() => handleRespondToInvite(invite.user.id, 'reject')}
          disabled={respondingInviteId === invite.user.id}
        >
          {respondingInviteId === invite.user.id ? (
            <ActivityIndicator size="small" color={NexguardColors.gray700} />
          ) : (
            <Text style={styles.rejectButtonText}>Rejeitar</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.acceptButton,
            respondingInviteId === invite.user.id && styles.buttonDisabled
          ]}
          onPress={() => handleRespondToInvite(invite.user.id, 'accept')}
          disabled={respondingInviteId === invite.user.id}
        >
          {respondingInviteId === invite.user.id ? (
            <ActivityIndicator size="small" color={NexguardColors.white} />
          ) : (
            <Text style={styles.acceptButtonText}>Aceitar</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderTutoradoCard = (tutorado: TutoradoSummary) => {
    const locationStatus = getLocationStatus(tutorado);

    return (
      <TouchableOpacity
        key={tutorado.id}
        style={styles.card}
        onPress={() => handleViewLocation(tutorado)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {tutorado.user.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.tutoradoInfo}>
            <Text style={styles.tutoradoName}>{tutorado.user.name}</Text>
            <Text style={styles.tutoradoEmail}>{tutorado.user.email}</Text>
            <Text style={styles.addedDate}>
              Tutorado desde {new Date(tutorado.addedAt).toLocaleDateString('pt-BR')}
            </Text>
          </View>
          <View style={styles.statusContainer}>
            <View style={[styles.statusIndicator, { backgroundColor: locationStatus.color }]} />
            <Ionicons
              name={locationStatus.icon}
              size={20}
              color={locationStatus.color}
            />
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.statusRow}>
            <Ionicons name="location-outline" size={16} color={locationStatus.color} />
            <Text style={[styles.statusText, { color: locationStatus.color }]}>
              {locationStatus.text}
            </Text>
          </View>

          {tutorado.lastLocation && (
            <Text style={styles.accuracyText}>
              Precisão: {tutorado.lastLocation.accuracy ? `${Math.round(tutorado.lastLocation.accuracy)}m` : 'N/A'}
            </Text>
          )}
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.alertsButton}
            onPress={(e) => {
              e.stopPropagation();
              handleViewAlerts(tutorado);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="alert-circle" size={18} color={NexguardColors.white} />
            <Text style={styles.alertsButtonText}>Ver Alertas</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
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
    <ScreenContainer title="Tutorados" onBackPress={() => router.back()} headerBackgroundColor={NexguardColors.secondary}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Summary */}
        {tutoradosData && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Resumo</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{tutoradosData.summary.totalTutorados}</Text>
                <Text style={styles.summaryLabel}>Total</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: NexguardColors.success }]}>
                  {tutoradosData.summary.tutoradosWithLocation}
                </Text>
                <Text style={styles.summaryLabel}>Com Localização</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: NexguardColors.gray500 }]}>
                  {tutoradosData.summary.tutoradosOffline}
                </Text>
                <Text style={styles.summaryLabel}>Offline</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: NexguardColors.info }]}>
                  {tutoradosData?.summary.pendingInvitesReceived}
                </Text>
                <Text style={styles.summaryLabel}>Convites</Text>
              </View>
            </View>
          </View>
        )}

        {/* Tutorados List */}
        {tutoradosData?.tutorados && tutoradosData.tutorados.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Meus Tutorados</Text>
            {tutoradosData.tutorados.map(renderTutoradoCard)}
          </View>
        )}

        {/* Received Invites */}
        {tutoradosData?.receivedInvites && tutoradosData.receivedInvites.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Convites Recebidos</Text>
            {tutoradosData.receivedInvites.map(renderReceivedInvite)}
          </View>
        )}

        {/* Empty State */}
        {tutoradosData && tutoradosData.tutorados.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="people-outline" size={64} color={NexguardColors.gray400} />
            </View>
            <Text style={styles.emptyTitle}>Nenhum tutorado ainda</Text>
            <Text style={styles.emptyDescription}>
              Você ainda não foi adicionado como tutor por ninguém. Quando alguém te adicionar como tutor, eles aparecerão aqui e você poderá acompanhar a localização deles.
            </Text>
            <TouchableOpacity
              style={styles.emptyStateButton}
              onPress={() => {
                Alert.alert(
                  'Como ser um tutor?',
                  'Para ser adicionado como tutor, alguém precisa te convidar através do email. Peça para a pessoa ir em "Tutores" > "Adicionar Tutor" e inserir seu email.',
                  [{ text: 'Entendi', style: 'default' }],
                  { type: 'default' }
                );
              }}
            >
              <Text style={styles.emptyStateButtonText}>Como ser um tutor?</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Map Modal */}
      {selectedTutorado && selectedTutorado.lastLocation && (
        <MapModal
          visible={isMapModalVisible}
          onClose={handleCloseMapModal}
          latitude={selectedTutorado.lastLocation.latitude}
          longitude={selectedTutorado.lastLocation.longitude}
          title={`Localização de ${selectedTutorado.user.name}`}
          subtitle={selectedTutorado.user.email}
          accuracy={selectedTutorado.lastLocation.accuracy}
          updatedAt={selectedTutorado.lastLocation.updatedAt}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  statusBannerActive: {
    backgroundColor: NexguardColors.success + '15',
    borderWidth: 1,
    borderColor: NexguardColors.success + '30',
  },
  statusBannerInactive: {
    backgroundColor: NexguardColors.gray100,
    borderWidth: 1,
    borderColor: NexguardColors.gray200,
  },
  statusBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusBannerText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
    flex: 1,
  },
  statusBannerButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: NexguardColors.primary,
  },
  statusBannerButtonText: {
    fontSize: 14,
    color: NexguardColors.white,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 26,
    fontWeight: 'bold',
    color: NexguardColors.primary,
  },
  summaryLabel: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 16,
  },
  card: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  tutoradoInfo: {
    flex: 1,
  },
  tutoradoName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 4,
  },
  tutoradoEmail: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginBottom: 4,
  },
  addedDate: {
    fontSize: 14,
    color: NexguardColors.gray500,
  },
  statusContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    top: -2,
    right: -2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray200,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 4,
  },
  accuracyText: {
    fontSize: 14,
    color: NexguardColors.gray500,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: NexguardColors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.gray600,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyStateButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  emptyStateButtonText: {
    fontSize: 16,
    color: NexguardColors.primary,
    textDecorationLine: 'underline',
  },
  tutorInfo: {
    flex: 1,
  },
  tutorName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 4,
  },
  tutorEmail: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginBottom: 4,
  },
  receivedText: {
    fontSize: 16,
    color: NexguardColors.primary,
    fontWeight: '600',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: NexguardColors.gray600,
    fontStyle: 'italic',
    marginTop: 4,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptButton: {
    backgroundColor: NexguardColors.success,
  },
  rejectButton: {
    backgroundColor: NexguardColors.gray200,
  },
  acceptButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
    fontSize: 16,
  },
  rejectButtonText: {
    color: NexguardColors.gray700,
    fontWeight: '600',
    fontSize: 16,
  },
  receivedCard: {
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.primary,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  cardActions: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray200,
  },
  alertsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  alertsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.white,
    marginLeft: 8,
  },
});
