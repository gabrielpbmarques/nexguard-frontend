import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { CommunityAlertNotification } from '@/types/api';
import { formatDate, formatTime } from '@/utils/dateUtils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface NotificationsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function NotificationsModal({ visible, onClose }: NotificationsModalProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<CommunityAlertNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!visible) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await apiService.getMyAlertNotifications();
      const data = (response as any)?.data || [];
      setNotifications(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError('Erro ao carregar notificações.');
    } finally {
      setLoading(false);
    }
  }, [visible]);

  // Fetch when visible becomes true
  React.useEffect(() => {
    if (visible) {
      fetchNotifications();
    }
  }, [visible, fetchNotifications]);

  const handleNotificationPress = (alertId: string | null) => {
    onClose();
    if (alertId) {
      router.push(`/alert/${alertId}`);
    }
  };

  const renderItem = ({ item }: { item: CommunityAlertNotification }) => {
    const createdAt = new Date(item.created_at);
    
    return (
      <TouchableOpacity 
        style={styles.notificationCard}
        onPress={() => handleNotificationPress(item.alert_id)}
        disabled={!item.alert_id}
      >
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons 
            name="bell-ring" 
            size={24} 
            color={NexguardColors.primary} 
          />
        </View>
        <View style={styles.notificationContent}>
          <Text style={styles.notificationTitle}>{item.title || 'Notificação'}</Text>
          <Text style={styles.notificationBody} numberOfLines={2}>
            {item.body || 'Alerta atualizado'}
          </Text>
          <Text style={styles.notificationTime}>
            {formatDate(createdAt)} às {formatTime(createdAt)}
          </Text>
        </View>
        {item.alert_id && (
          <MaterialCommunityIcons 
            name="chevron-right" 
            size={20} 
            color={NexguardColors.gray400} 
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notificações</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialCommunityIcons name="close" size={24} color={NexguardColors.gray800} />
          </TouchableOpacity>
        </View>
        
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={NexguardColors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchNotifications}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="bell-sleep" size={64} color={NexguardColors.gray300} />
            <Text style={styles.emptyText}>Você não tem notificações no momento.</Text>
          </View>
        ) : (
          <FlatList
            data={notifications}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray200,
    backgroundColor: NexguardColors.white,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.gray800,
  },
  closeButton: {
    padding: 8,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    color: NexguardColors.error,
    fontSize: 16,
    marginBottom: 16,
  },
  retryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: NexguardColors.primary,
    borderRadius: 8,
  },
  retryText: {
    color: NexguardColors.white,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  emptyText: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.white,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${NexguardColors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  notificationContent: {
    flex: 1,
    gap: 4,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.gray800,
  },
  notificationBody: {
    fontSize: 14,
    color: NexguardColors.gray600,
  },
  notificationTime: {
    fontSize: 12,
    color: NexguardColors.gray400,
    marginTop: 4,
  },
});
