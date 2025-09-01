import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';
import { ListPilgrimagesResponse, PilgrimageSummary } from '../types/api';
import { AppCard } from '../components/ui/AppCard';

export default function PilgrimagesListScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<PilgrimageSummary[]>([]);

  async function load() {
    setLoading(true);
    try {
      const resp: ListPilgrimagesResponse = await apiService.getUserPilgrimages();
      setItems(resp.pilgrimages || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onRefresh() {
    setRefreshing(true);
    try {
      const resp: ListPilgrimagesResponse = await apiService.getUserPilgrimages();
      setItems(resp.pilgrimages || []);
    } finally {
      setRefreshing(false);
    }
  }

  function renderItem({ item }: { item: PilgrimageSummary }) {
    return (
      <AppCard
        mode="custom"
        iconName="sign-direction"
        color={NexguardColors.secondary}
        style={{ padding: 16 }}
        onPress={() => router.push(`/pilgrimages/${item.id}` as any)}
        right={
          <View style={styles.rightRow}>
            <View style={[styles.badge, badgeColors(item.status)]}>
              <Text style={[styles.badgeText, badgeTextColors(item.status)]}>{labelStatus(item.status)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={NexguardColors.gray400} />
          </View>
        }
      >
        <View style={styles.cardContent}>
          <Text style={styles.title} numberOfLines={1}>{item.route_name}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={14} color={NexguardColors.gray600} />
              <Text style={styles.metaText}>{formatDate(item.started_at)}{item.ended_at ? ` • ${formatDate(item.ended_at)}` : ''}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="walk-outline" size={14} color={NexguardColors.gray600} />
              <Text style={styles.metaText}>{formatKm(item.distance_total_m)} • {formatTime(item.time_total_s)}</Text>
            </View>
          </View>
        </View>
      </AppCard>
    );
  }

  return (
    <ScreenContainer
      title="Histórico de Peregrinações"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      {loading ? (
        <View style={styles.loading}><ActivityIndicator color={NexguardColors.secondary} /></View>
      ) : (
        <FlatList
          contentContainerStyle={[{ padding: 12 }, items.length === 0 && styles.center]}
          data={items}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="time" size={64} color={NexguardColors.gray400} />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma peregrinação encontrada</Text>
              <Text style={styles.emptyDescription}>
                Você ainda não possui registros de peregrinações. Inicie uma rota para começar seu histórico.
              </Text>
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}

function labelStatus(s: PilgrimageSummary['status']) {
  switch (s) {
    case 'active': return 'Em andamento';
    case 'paused': return 'Pausada';
    case 'completed': return 'Concluída';
    case 'cancelled': return 'Cancelada';
    default: return String(s);
  }
}

function badgeColors(s: PilgrimageSummary['status']) {
  if (s === 'completed') return { backgroundColor: '#E8F7EF' };
  if (s === 'cancelled') return { backgroundColor: '#FFF4E5' };
  if (s === 'active') return { backgroundColor: '#E7F0FF' };
  if (s === 'paused') return { backgroundColor: '#F3F4F6' };
  return { backgroundColor: '#F3F4F6' };
}

function badgeTextColors(s: PilgrimageSummary['status']) {
  if (s === 'completed') return { color: NexguardColors.success };
  if (s === 'cancelled') return { color: NexguardColors.warning };
  if (s === 'active') return { color: NexguardColors.info };
  return { color: NexguardColors.gray700 };
}

function formatDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString();
}

function formatKm(m?: number) {
  if (!m || m <= 0) return '0 km';
  return `${(m / 1000).toFixed(1)} km`;
}

function formatTime(s?: number) {
  if (!s || s <= 0) return '0h';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardContent: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: NexguardColors.secondary, flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  metaRow: { marginTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  metaText: { marginLeft: 6, fontSize: 13, color: NexguardColors.gray700 },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: NexguardColors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 20,
  },
});
