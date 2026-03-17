import { ScreenContainer } from '@/components/ui';
import { AppCard } from '@/components/ui/AppCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { CommunityAlertNotification } from '@/types/api';
import { formatDate, formatTime } from '@/utils/dateUtils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function CommunityAlertNotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<CommunityAlertNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchNotifications = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setError(null);
      }

      const response = await apiService.getMyAlertNotifications();
      const data = (response as any)?.data || [];
      setNotifications(Array.isArray(data) ? data : []);
    } catch (e: any) {
      if (!silent) {
        setError(e?.message || 'Erro ao carregar notificações comunitárias');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications(false);
      return () => {};
    }, [fetchNotifications])
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchNotifications(true);
    setIsRefreshing(false);
  }, [fetchNotifications]);

  const renderItem = ({ item }: { item: CommunityAlertNotification }) => {
    const createdAt = new Date(item.created_at);

    return (
      <AppCard
        title={item.title || 'Ocorrência próxima na sua região'}
        description={`${item.body || 'Mantenha atenção e evite exposição em áreas de risco.'}\n${formatDate(createdAt)} às ${formatTime(createdAt)}`}
        iconName="map-marker-alert"
        color={NexguardColors.warning}
        showChevron={!!item.alert_id}
        onPress={
          item.alert_id
            ? () => router.push(`/alert/${item.alert_id}`)
            : undefined
        }
      />
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <MaterialCommunityIcons
          name="shield-check-outline"
          size={64}
          color={NexguardColors.gray400}
        />
      </View>
      <Text style={styles.emptyTitle}>Nenhuma ocorrência próxima</Text>
      <Text style={styles.emptyDescription}>
        Não há registros de notificações de alertas próximos nas últimas 24 horas.
      </Text>
      <TouchableOpacity style={styles.refreshButton} onPress={() => fetchNotifications(false)}>
        <MaterialCommunityIcons name="refresh" size={20} color={NexguardColors.white} />
        <Text style={styles.refreshButtonText}>Atualizar</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer
        title="Ocorrências Próximas"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer
        title="Ocorrências Próximas"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      title="Ocorrências Próximas"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      <View style={styles.container}>
        <FlatList
          data={notifications}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: NexguardColors.background,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  itemSeparator: {
    height: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: NexguardColors.error,
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  backButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: NexguardColors.primary,
    borderRadius: 8,
  },
  backButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyIconContainer: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: NexguardColors.secondary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 15,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: NexguardColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  refreshButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
  },
});
