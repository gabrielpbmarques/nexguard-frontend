import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { RouteCard } from '../components/route/RouteCard';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { routesService } from '../services/RoutesService';
import { Route } from '../types/api';

export default function RoutesScreen() {
  const router = useRouter();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await routesService.listRoutes();
    setRoutes(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && routes.length === 0) {
    return (
      <ScreenContainer
        title="Rotas"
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
      title="Rotas"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <View style={styles.container}>
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Ionicons name="map" size={24} color={NexguardColors.info} />
            <Text style={styles.infoTitle}>Rotas oficiais e pontos de apoio</Text>
          </View>
          <Text style={styles.infoDescription}>
            Explore as rotas disponíveis e acesse pontos de interesse ao longo do caminho. Você pode baixar uma rota para acesso offline.
          </Text>
        </View>

        <View style={styles.metaRow}>
          {routes.length > 0 && (
            <Text style={styles.countText}>{routes.length} rota{routes.length !== 1 ? 's' : ''}</Text>
          )}
        </View>

        <FlatList
          data={routes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, routes.length === 0 && styles.center]}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="trail-sign" size={64} color={NexguardColors.gray400} />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma rota disponível</Text>
              <Text style={styles.emptyDescription}>
                Ainda não há rotas cadastradas ou disponíveis para sua região.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <RouteCard
              route={item}
              onPress={() => router.push({ pathname: '/route/[id]', params: { id: item.id } })}
            />
          )}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 16
  },
  list: { paddingBottom: 20, paddingHorizontal: 12, paddingTop: 6 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  infoCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 12
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginLeft: 8,
  },
  infoDescription: {
    fontSize: 16,
    color: NexguardColors.gray600,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 12
  },
  countText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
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
