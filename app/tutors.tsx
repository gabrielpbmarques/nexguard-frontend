import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';
import {
  AddTutorDto,
  PendingInvite,
  ReceivedInvite,
  RemoveTutorDto,
  RespondTutorInviteDto,
  TutorsResponse,
  TutorSummary
} from '../types/api';

export default function TutorsScreen() {
  const router = useRouter();
  const [tutorsData, setTutorsData] = useState<TutorsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTutorEmail, setNewTutorEmail] = useState('');
  const [newTutorMessage, setNewTutorMessage] = useState('');
  const [isAddingTutor, setIsAddingTutor] = useState(false);

  useEffect(() => {
    loadTutors();
  }, []);

  const loadTutors = async () => {
    try {
      const data = await apiService.getTutors();
      setTutorsData(data);
    } catch (error) {
      console.error('Error loading tutors:', error);
      Alert.alert('Erro', 'Não foi possível carregar os tutores');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadTutors();
  };

  const handleAddTutor = async () => {
    if (!newTutorEmail.trim()) {
      Alert.alert('Erro', 'Por favor, insira o email do tutor');
      return;
    }

    setIsAddingTutor(true);
    try {
      const tutorData: AddTutorDto = {
        tutorEmail: newTutorEmail.trim(),
        message: newTutorMessage.trim() || undefined,
      };

      const response = await apiService.addTutor(tutorData);
      
      if (response.status === 200) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Sucesso', response.message || 'Convite enviado com sucesso!');
        setNewTutorEmail('');
        setNewTutorMessage('');
        setShowAddForm(false);
        loadTutors(); // Recarregar lista
      } else {
        Alert.alert('Erro', response.message || 'Erro ao enviar convite');
      }
    } catch (error: any) {
      console.error('Error adding tutor:', error);
      Alert.alert('Erro', error.message || 'Erro ao enviar convite');
    } finally {
      setIsAddingTutor(false);
    }
  };

  const handleRespondToInvite = async (senderId: string, action: 'accept' | 'reject') => {
    try {
      const inviteData: RespondTutorInviteDto = {
        senderId,
        action,
      };

      const response = await apiService.respondToTutorInvite(inviteData);
      
      if (response.status === 200) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Sucesso', 
          action === 'accept' ? 'Convite aceito!' : 'Convite rejeitado!'
        );
        loadTutors(); // Recarregar lista
      } else {
        Alert.alert('Erro', response.message || 'Erro ao responder convite');
      }
    } catch (error: any) {
      console.error('Error responding to invite:', error);
      Alert.alert('Erro', error.message || 'Erro ao responder convite');
    }
  };

  const handleRemoveTutor = async (tutorId: string, tutorName: string) => {
    Alert.alert(
      'Remover Tutor',
      `Tem certeza que deseja remover ${tutorName} como tutor?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              const tutorData: RemoveTutorDto = { tutorId };
              const response = await apiService.removeTutor(tutorData);
              
              if (response.status === 200) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert('Sucesso', 'Tutor removido com sucesso!');
                loadTutors(); // Recarregar lista
              } else {
                Alert.alert('Erro', response.message || 'Erro ao remover tutor');
              }
            } catch (error: any) {
              console.error('Error removing tutor:', error);
              Alert.alert('Erro', error.message || 'Erro ao remover tutor');
            }
          },
        },
      ]
    );
  };

  const renderTutorCard = (tutor: TutorSummary) => (
    <View key={tutor.id} style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {tutor.tutor.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.tutorInfo}>
          <Text style={styles.tutorName}>{tutor.tutor.name}</Text>
          <Text style={styles.tutorEmail}>{tutor.tutor.email}</Text>
          <Text style={styles.addedDate}>
            Adicionado em {new Date(tutor.addedAt).toLocaleDateString('pt-BR')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => handleRemoveTutor(tutor.tutor.id, tutor.tutor.name)}
        >
          <Ionicons name="trash-outline" size={20} color={NexguardColors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPendingInvite = (invite: PendingInvite) => (
    <View key={invite.id} style={[styles.card, styles.pendingCard]}>
      <View style={styles.cardHeader}>
        <View style={[styles.avatarContainer, styles.pendingAvatar]}>
          <Text style={styles.avatarText}>
            {invite.tutor.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.tutorInfo}>
          <Text style={styles.tutorName}>{invite.tutor.name}</Text>
          <Text style={styles.tutorEmail}>{invite.tutor.email}</Text>
          <Text style={styles.pendingText}>Convite pendente</Text>
        </View>
        <View style={styles.pendingIcon}>
          <Ionicons name="time-outline" size={20} color={NexguardColors.warning} />
        </View>
      </View>
    </View>
  );

  const renderReceivedInvite = (invite: ReceivedInvite) => (
    <View key={invite.id} style={[styles.card, styles.receivedCard]}>
      <View style={styles.cardHeader}>
        <View style={[styles.avatarContainer, styles.receivedAvatar]}>
          <Text style={styles.avatarText}>
            {invite.user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.tutorInfo}>
          <Text style={styles.tutorName}>{invite.user.name}</Text>
          <Text style={styles.tutorEmail}>{invite.user.email}</Text>
          <Text style={styles.inviteMessage}>
            Quer que você seja tutor{invite.message ? `: "${invite.message}"` : ''}
          </Text>
        </View>
      </View>
      <View style={styles.inviteActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.rejectButton]}
          onPress={() => handleRespondToInvite(invite.user.id, 'reject')}
        >
          <Text style={styles.rejectButtonText}>Rejeitar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={() => handleRespondToInvite(invite.user.id, 'accept')}
        >
          <Text style={styles.acceptButtonText}>Aceitar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <ScreenContainer title="Tutores" onBackPress={() => router.back()}>
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer title="Tutores" onBackPress={() => router.back()}>
      
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Summary */}
        {tutorsData && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Resumo</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryText}>
                {tutorsData.summary.totalTutors} tutores ativos
              </Text>
              <Text style={styles.summaryText}>
                {tutorsData.summary.pendingInvitesSent} convites enviados
              </Text>
              <Text style={styles.summaryText}>
                {tutorsData.summary.pendingInvitesReceived} convites recebidos
              </Text>
            </View>
          </View>
        )}

        {/* Add Tutor Form */}
        {showAddForm && (
          <View style={styles.addForm}>
            <Text style={styles.sectionTitle}>Adicionar Tutor</Text>
            <Input
              label="Email do Tutor"
              value={newTutorEmail}
              onChangeText={setNewTutorEmail}
              placeholder="exemplo@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="Mensagem (opcional)"
              value={newTutorMessage}
              onChangeText={setNewTutorMessage}
              placeholder="Gostaria que você fosse meu tutor..."
              multiline
              numberOfLines={3}
            />
            <View style={styles.formActions}>
              <Button
                title="Cancelar"
                onPress={() => setShowAddForm(false)}
                variant="outline"
                style={styles.cancelButton}
              />
              <Button
                title="Enviar Convite"
                onPress={handleAddTutor}
                loading={isAddingTutor}
                style={styles.sendButton}
              />
            </View>
          </View>
        )}

        {/* Received Invites */}
        {tutorsData?.receivedInvites && tutorsData.receivedInvites.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Convites Recebidos</Text>
            {tutorsData.receivedInvites.map(renderReceivedInvite)}
          </View>
        )}

        {/* Active Tutors */}
        {tutorsData?.tutors && tutorsData.tutors.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Meus Tutores</Text>
            {tutorsData.tutors.map(renderTutorCard)}
          </View>
        )}

        {/* Pending Invites */}
        {tutorsData?.pendingInvites && tutorsData.pendingInvites.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Convites Enviados</Text>
            {tutorsData.pendingInvites.map(renderPendingInvite)}
          </View>
        )}

        {/* Empty State */}
        {tutorsData && 
         tutorsData.tutors.length === 0 && 
         tutorsData.pendingInvites.length === 0 && 
         tutorsData.receivedInvites.length === 0 && 
         !showAddForm && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="people-outline" size={64} color={NexguardColors.gray400} />
            </View>
            <Text style={styles.emptyTitle}>Nenhum tutor cadastrado</Text>
            <Text style={styles.emptyDescription}>
              Tutores recebem notificações quando você cria alertas de segurança. Isso ajuda a manter seus entes queridos informados sobre sua situação.
            </Text>
            <Button
              title="Adicionar Primeiro Tutor"
              onPress={() => setShowAddForm(true)}
              style={styles.emptyStateButton}
            />
            <TouchableOpacity 
              style={styles.emptyStateSecondaryButton}
              onPress={() => {
                Alert.alert(
                  'Como funciona?',
                  'Tutores são pessoas de confiança que recebem notificações automáticas quando você cria um alerta. Eles podem acompanhar sua localização e status de segurança em tempo real.',
                  [{ text: 'Entendi', style: 'default' }]
                );
              }}
            >
              <Text style={styles.emptyStateSecondaryText}>Como funciona?</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      {!showAddForm && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowAddForm(true)}
        >
          <Ionicons name="add" size={24} color={NexguardColors.white} />
        </TouchableOpacity>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryText: {
    fontSize: 14,
    color: NexguardColors.gray600,
    textAlign: 'center',
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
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
  pendingCard: {
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.warning,
  },
  receivedCard: {
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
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
  pendingAvatar: {
    backgroundColor: NexguardColors.warning,
  },
  receivedAvatar: {
    backgroundColor: NexguardColors.info,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  tutorInfo: {
    flex: 1,
  },
  tutorName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 4,
  },
  tutorEmail: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginBottom: 4,
  },
  addedDate: {
    fontSize: 12,
    color: NexguardColors.gray500,
  },
  pendingText: {
    fontSize: 12,
    color: NexguardColors.warning,
    fontWeight: '600',
  },
  inviteMessage: {
    fontSize: 12,
    color: NexguardColors.gray600,
    fontStyle: 'italic',
  },
  removeButton: {
    padding: 8,
  },
  pendingIcon: {
    padding: 8,
  },
  inviteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  acceptButton: {
    backgroundColor: NexguardColors.primary,
  },
  rejectButton: {
    backgroundColor: NexguardColors.gray200,
  },
  acceptButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  rejectButtonText: {
    color: NexguardColors.gray700,
    fontWeight: '600',
    fontSize: 14,
  },
  addForm: {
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
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
  },
  sendButton: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.gray600,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: NexguardColors.gray500,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
    marginBottom: 24,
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
  emptyStateButton: {
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 32,
  },
  emptyStateSecondaryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  emptyStateSecondaryText: {
    fontSize: 14,
    color: NexguardColors.primary,
    textDecorationLine: 'underline',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: NexguardColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
