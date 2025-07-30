import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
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
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);
  const [removingTutorId, setRemovingTutorId] = useState<string | null>(null);
  
  // Refs para navegação entre campos
  const emailInputRef = useRef<TextInput>(null);
  const messageInputRef = useRef<TextInput>(null);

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

  const refreshListWithFeedback = async () => {
    setIsRefreshing(true);
    await loadTutors();
  };

  const handleAddTutor = async () => {
    if (!newTutorEmail.trim()) {
      Alert.alert('Atenção', 'Digite o email do tutor');
      return;
    }

    setIsAddingTutor(true);
    try {
      const tutorData: AddTutorDto = {
        tutorEmail: newTutorEmail.trim(),
        message: newTutorMessage.trim() || undefined,
      };

      const response = await apiService.addTutor(tutorData);
      
      if (response.status === 201) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Limpar formulário e fechar
        setNewTutorEmail('');
        setNewTutorMessage('');
        setShowAddForm(false);
        
        // Recarregar lista imediatamente com feedback visual
        await refreshListWithFeedback();
        
        // Mostrar feedback de sucesso após atualizar
        Alert.alert('✅ Sucesso', 'Convite enviado! A lista de tutores foi atualizada.');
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

  const handleRespondToInvite = async (inviteId: string, action: 'accept' | 'reject') => {
    try {
      setRespondingInviteId(inviteId);
      
      const response = await apiService.respondToTutorInvite({ senderId: inviteId, action });
      
      if (response.status === 200) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Recarregar lista imediatamente com feedback visual
        await refreshListWithFeedback();
        
        // Mostrar feedback de sucesso após atualizar
        const actionText = action === 'accept' ? 'aceito' : 'rejeitado';
        const emoji = action === 'accept' ? '✅' : '❌';
        Alert.alert(`${emoji} Sucesso`, `Convite ${actionText}! A lista foi atualizada.`);
      } else {
        Alert.alert('Erro', response.message || 'Erro ao responder convite');
      }
    } catch (error) {
      console.error('Erro ao responder convite:', error);
      Alert.alert('Erro', 'Erro ao responder convite');
    } finally {
      setRespondingInviteId(null);
    }
  };

  const handleRemoveTutor = async (tutorId: string, tutorName: string) => {
    Alert.alert(
      'Confirmar Remoção',
      `Deseja realmente remover ${tutorName} da sua lista de tutores?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              setRemovingTutorId(tutorId);
              
              const response = await apiService.removeTutor({ tutorId });
              
              if (response.status === 200) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                
                // Recarregar lista imediatamente com feedback visual
                await refreshListWithFeedback();
                
                // Mostrar feedback de sucesso após atualizar
                Alert.alert('🗑️ Sucesso', `${tutorName} foi removido da sua lista de tutores.`);
              } else {
                Alert.alert('Erro', response.message || 'Erro ao remover tutor');
              }
            } catch (error) {
              console.error('Erro ao remover tutor:', error);
              Alert.alert('Erro', 'Erro ao remover tutor');
            } finally {
              setRemovingTutorId(null);
            }
          }
        }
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
          style={[styles.removeButton, removingTutorId === tutor.tutor.id && styles.buttonDisabled]}
          onPress={() => handleRemoveTutor(tutor.tutor.id, tutor.tutor.name)}
          disabled={removingTutorId === tutor.tutor.id}
        >
          {removingTutorId === tutor.tutor.id ? (
            <ActivityIndicator size="small" color={NexguardColors.error} />
          ) : (
            <Ionicons name="trash-outline" size={20} color={NexguardColors.error} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPendingInvite = (invite: PendingInvite) => (
    <View key={invite.id} style={[styles.card, styles.pendingCard]}>
      <View style={styles.cardHeader}>
        <View style={[styles.avatarContainer, styles.pendingAvatar]}>
          <Ionicons name="time-outline" size={20} color={NexguardColors.warning} />
        </View>
        <View style={styles.tutorInfo}>
          <Text style={styles.tutorName}>{invite.tutor.email}</Text>
          <Text style={styles.pendingText}>Convite pendente</Text>
          <Text style={styles.addedDate}>
            Enviado em {new Date(invite.sentAt).toLocaleDateString('pt-BR')}
          </Text>
        </View>
      </View>
    </View>
  );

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

  if (isLoading) {
    return (
      <ScreenContainer 
        title="Tutores" 
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer 
      title="Tutores" 
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Summary */}
          {tutorsData && (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Resumo</Text>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryNumber}>{tutorsData.summary.totalTutors}</Text>
                  <Text style={styles.summaryLabel}>Tutores Ativos</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryNumber, { color: NexguardColors.warning }]}>
                    {tutorsData.summary.pendingInvitesSent}
                  </Text>
                  <Text style={styles.summaryLabel}>Convites Enviados</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryNumber, { color: NexguardColors.info }]}>
                    {tutorsData.summary.pendingInvitesReceived}
                  </Text>
                  <Text style={styles.summaryLabel}>Convites Recebidos</Text>
                </View>
              </View>
            </View>
          )}

          {/* Add Tutor Form */}
          {showAddForm && (
            <View style={styles.addForm}>
              <Text style={styles.sectionTitle}>Adicionar Tutor</Text>
              <Input
                ref={emailInputRef}
                label="Email do Tutor"
                value={newTutorEmail}
                onChangeText={setNewTutorEmail}
                placeholder="exemplo@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                onSubmitEditing={() => messageInputRef.current?.focus()}
                blurOnSubmit={false}
              />
              <Input
                ref={messageInputRef}
                label="Mensagem (opcional)"
                value={newTutorMessage}
                onChangeText={setNewTutorMessage}
                placeholder="Gostaria que você fosse meu tutor..."
                multiline
                numberOfLines={3}
                returnKeyType="done"
                onSubmitEditing={handleAddTutor}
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

          {/* Tutors List */}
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

          {/* Received Invites */}
          {tutorsData?.receivedInvites && tutorsData.receivedInvites.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Convites Recebidos</Text>
              {tutorsData.receivedInvites.map(renderReceivedInvite)}
            </View>
          )}

          {/* Empty State */}
          {tutorsData && 
           tutorsData.tutors.length === 0 && 
           tutorsData.pendingInvites.length === 0 && 
           tutorsData.receivedInvites.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="people-outline" size={64} color={NexguardColors.gray400} />
              </View>
              <Text style={styles.emptyTitle}>Nenhum tutor ainda</Text>
              <Text style={styles.emptyDescription}>
                Tutores são pessoas de confiança que recebem notificações quando você cria alertas. 
                Adicione familiares, amigos ou colegas como tutores para maior segurança.
              </Text>
              <TouchableOpacity 
                style={styles.emptyStateButton}
                onPress={() => setShowAddForm(true)}
              >
                <Text style={styles.emptyStateButtonText}>Adicionar Primeiro Tutor</Text>
              </TouchableOpacity>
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
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  contentContainer: {
    paddingBottom: 100, // Espaço para o FAB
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
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.primary,
  },
  summaryLabel: {
    fontSize: 12,
    color: NexguardColors.gray600,
    marginTop: 4,
    textAlign: 'center',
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
    gap: 12,
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
  },
  sendButton: {
    flex: 1,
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
    backgroundColor: NexguardColors.warning + '20',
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
    fontSize: 14,
    color: NexguardColors.warning,
    fontWeight: '600',
    marginBottom: 4,
  },
  receivedText: {
    fontSize: 14,
    color: NexguardColors.primary,
    fontWeight: '600',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 12,
    color: NexguardColors.gray600,
    fontStyle: 'italic',
    marginTop: 4,
  },
  removeButton: {
    padding: 8,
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
    fontSize: 14,
  },
  rejectButtonText: {
    color: NexguardColors.gray700,
    fontWeight: '600',
    fontSize: 14,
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
  emptyStateButton: {
    backgroundColor: NexguardColors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
  },
  emptyStateButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
    fontSize: 16,
  },
  emptyStateSecondaryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  emptyStateSecondaryText: {
    color: NexguardColors.primary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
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
