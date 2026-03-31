import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AddTutorForm } from '@/components/tutor/AddTutorForm';
import { PendingInviteItem } from '@/components/tutor/PendingInviteItem';
import { TutorCard } from '@/components/tutor/TutorCard';
import { TutorsEmptyState } from '@/components/tutor/TutorsEmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import {
  AddTutorDto,
  TutorsResponse,
} from '@/types/api';

export default function TutorsScreen() {
  const router = useRouter();
  const [tutorsData, setTutorsData] = useState<TutorsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTutorPhone, setNewTutorPhone] = useState('');
  const [newTutorMessage, setNewTutorMessage] = useState('');
  const [isAddingTutor, setIsAddingTutor] = useState(false);
  const [removingTutorId, setRemovingTutorId] = useState<string | null>(null);

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadTutors();
  }, []);

  useEffect(() => {
    if (!showAddForm) {
      return;
    }

    const scrollTimer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 150);

    return () => clearTimeout(scrollTimer);
  }, [showAddForm]);

  const loadTutors = async () => {
    try {
      const data = await apiService.getTutors();
      setTutorsData(data);
    } catch {
      Alert.alert('Erro', 'Não foi possível carregar os tutores', [{ text: 'OK' }], { type: 'error' });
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
    if (!newTutorPhone.trim()) {
      Alert.alert('Atenção', 'Digite o telefone do tutor', [{ text: 'OK' }], { type: 'warning' });
      return;
    }

    setIsAddingTutor(true);
    try {
      const tutorData: AddTutorDto = {
        tutorPhone: newTutorPhone.trim(),
        message: newTutorMessage.trim() || undefined,
      };

      await apiService.addTutor(tutorData);

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        setNewTutorPhone('');
        setNewTutorMessage('');
        setShowAddForm(false);

        await refreshListWithFeedback();

        Alert.alert('✅ Sucesso', 'Convite enviado! A lista de tutores foi atualizada.', [{ text: 'OK' }], { type: 'success' });
      } catch (error: any) {
        Alert.alert('Erro', error.message || 'Erro ao enviar convite', [{ text: 'OK' }], { type: 'error' });
      }
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao enviar convite', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsAddingTutor(false);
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
          style: 'default',
          onPress: async () => {
            try {
              setRemovingTutorId(tutorId);

              await apiService.removeTutor({ tutorId });

              try {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

                await refreshListWithFeedback();

                Alert.alert('🗑️ Sucesso', `${tutorName} foi removido da sua lista de tutores.`, [{ text: 'OK' }], { type: 'success' });
              } catch (error: any) {
                Alert.alert('Erro', error.message || 'Erro ao remover tutor', [{ text: 'OK' }], { type: 'error' });
              }
            } catch {
              Alert.alert('Erro', 'Erro ao remover tutor', [{ text: 'OK' }], { type: 'error' });
            } finally {
              setRemovingTutorId(null);
            }
          }
        }
      ],
      { type: 'warning' }
    );
  };

  const tutors = tutorsData?.tutors ?? [];
  const pendingInvites = tutorsData?.pendingInvites ?? [];
  const hasTutors = tutors.length > 0;
  const hasPendingInvites = pendingInvites.length > 0;
  const shouldShowEmptyState = !!tutorsData && !hasTutors && !hasPendingInvites;

  if (isLoading) {
    return (
      <ScreenContainer
        title="Meus Tutores"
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
      title="Meus Tutores"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.content}
          contentContainerStyle={[
            styles.contentContainer,
            !showAddForm && styles.contentContainerWithFabSpacing,
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Tutores Ativos */}
          {hasTutors && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Tutores Ativos</Text>
                <View style={styles.onlineBadge}>
                  <Text style={styles.onlineBadgeText}>
                    {tutorsData?.summary.totalTutors ?? tutors.length} Online
                  </Text>
                </View>
              </View>
              <View style={styles.tutorsList}>
                {tutors.map((tutor) => (
                  <TutorCard
                    key={tutor.id}
                    tutor={tutor}
                    isRemoving={removingTutorId === tutor.tutor.id}
                    onRemove={handleRemoveTutor}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Convites Pendentes */}
          {hasPendingInvites && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Convites Pendentes</Text>
              <View style={styles.pendingContainer}>
                {pendingInvites.map((invite, index) => (
                  <PendingInviteItem
                    key={invite.id}
                    invite={invite}
                    showDivider={index < pendingInvites.length - 1}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Empty State */}
          {shouldShowEmptyState && <TutorsEmptyState />}

          {showAddForm && (
            <AddTutorForm
              phone={newTutorPhone}
              message={newTutorMessage}
              isSubmitting={isAddingTutor}
              onPhoneChange={setNewTutorPhone}
              onMessageChange={setNewTutorMessage}
              onSubmit={handleAddTutor}
              onClose={() => setShowAddForm(false)}
            />
          )}
        </ScrollView>

        {!showAddForm && (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => setShowAddForm(true)}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel="Adicionar tutor"
          >
            <View style={styles.fabIconContainer}>
              <Text style={styles.fabPlus}>+</Text>
            </View>
            <Text style={styles.fabText}>Adicionar Tutor</Text>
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
  },
  contentContainer: {
    padding: 24,
    gap: 32,
    paddingBottom: 40,
  },
  contentContainerWithFabSpacing: {
    paddingBottom: 120,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.on_surface,
  },
  onlineBadge: {
    backgroundColor: NexguardColors.primary_container,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  onlineBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: NexguardColors.on_primary_container,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  tutorsList: {
    gap: 12,
  },
  pendingContainer: {
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 24,
    overflow: 'hidden',
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: NexguardColors.primary,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 18,
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
  fabIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: NexguardColors.primary_container,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabPlus: {
    fontSize: 18,
    lineHeight: 18,
    fontWeight: 'bold',
    color: NexguardColors.primary,
    marginTop: -1,
  },
  fabText: {
    fontSize: 15,
    fontWeight: '700',
    color: NexguardColors.white,
  },
});
