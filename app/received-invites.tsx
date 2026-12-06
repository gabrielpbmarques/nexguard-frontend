import { Alert } from '@/utils/alert';
import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ReceivedInviteItem } from '@/components/tutorado/ReceivedInviteItem';
import { SafeHeader } from '@/components/ui';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { NexguardColors } from '@/constants/Colors';
import { useContentTopInset } from '@/hooks/useContentInsets';
import { apiService } from '@/services/api';
import { ReceivedInvite } from '@/types/api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';

export default function ReceivedInvitesScreen() {
  const navigation = useNavigation();
  const topInset = useContentTopInset();
  const [invites, setInvites] = useState<ReceivedInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadInvites = useCallback(async () => {
    try {
      const data = await apiService.getReceivedInvites();
      setInvites(data.invites);
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível carregar os convites', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInvites();
  }, [loadInvites]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadInvites();
  }, [loadInvites]);

  const handleRespond = useCallback(async (senderId: string, action: 'accept' | 'reject') => {
    await apiService.respondToTutorInvite({ senderId, action });
    await loadInvites();
  }, [loadInvites]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      header: () => <SafeHeader title="Convites recebidos" onBackPress={() => router.back()} />,
    });
  }, [navigation]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: topInset }]}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>Tutoria</Text>
          <Text style={styles.title}>Convites{'\n'}Pendentes</Text>
          <Text style={styles.subtitle}>
            Aceite ou recuse convites de pessoas que querem te adicionar como tutor.
          </Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{invites.length}</Text>
        </View>
      </View>

      {invites.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <MaterialCommunityIcons
              name="account-plus-outline"
              size={28}
              color={NexguardColors.outline}
            />
          </View>
          <Text style={styles.emptyTitle}>Nenhum convite pendente</Text>
          <Text style={styles.emptyText}>
            Quando alguém te convidar como tutor, o convite aparecerá aqui para você aceitar ou recusar.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {invites.map((invite) => (
            <ReceivedInviteItem
              key={invite.id}
              invite={invite}
              onRespond={handleRespond}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.surface,
  },
  container: {
    flex: 1,
    backgroundColor: NexguardColors.surface,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerCopy: {
    flex: 1,
    gap: 6,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: NexguardColors.primary,
  },
  title: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '800',
    color: NexguardColors.on_surface,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: NexguardColors.on_surface_variant,
  },
  countBadge: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.secondary,
  },
  countText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  list: {
    gap: 12,
  },
  emptyState: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: NexguardColors.surface_container_low,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.surface_container_lowest,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.on_surface,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    color: NexguardColors.on_surface_variant,
  },
});
