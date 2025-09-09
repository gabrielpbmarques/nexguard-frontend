import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard } from '../components/ui/AppCard';
import { Button } from '../components/ui/Button';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { usePilgrimage } from '../contexts/PilgrimageContext';
import { routesService } from '../services/RoutesService';

export default function PilgrimAreaScreen() {
  const router = useRouter();
  const pilgrimage = usePilgrimage();

  const handleStop = useCallback(async () => {
    if (!pilgrimage.routeId) {
      pilgrimage.end();
      return;
    }
    try {
      const cid = await routesService.completeRoute({
        routeId: pilgrimage.routeId,
        endedAt: new Date().toISOString(),
      });
      if (cid) {
        await AsyncStorage.setItem('@nexguard:pending_certificate_id', cid);
        router.push(`/pilgrimages/${cid}`);
      } else {
        router.push('/pilgrimages');
      }
    } catch {
      router.push('/pilgrimages');
    } finally {
      pilgrimage.end();
    }
  }, [pilgrimage, router]);

  return (
    <ScreenContainer
      title="Área do Peregrino"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <View style={styles.container}>
        {pilgrimage.active && (
          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <MaterialCommunityIcons name="walk" size={22} color={NexguardColors.secondary} />
              <Text style={styles.statusTitle}>
                Peregrinação em andamento
              </Text>
            </View>
            <Text style={styles.statusSubtitle}>
              {pilgrimage.routeName || 'Rota'} • Restante: {(pilgrimage.remainingMeters / 1000).toFixed(1)} km
            </Text>

            <View style={styles.actionsRow}>
              {!pilgrimage.paused ? (
                <Button
                  title="Pausar"
                  size="small"
                  variant="outlineSecondary"
                  onPress={pilgrimage.pause}
                  icon="pause"
                  style={styles.actionBtn}
                />
              ) : (
                <Button
                  title="Retomar"
                  size="small"
                  variant="outlineSecondary"
                  onPress={pilgrimage.resume}
                  icon="play"
                  style={styles.actionBtn}
                />
              )}
              <Button
                title="Parar"
                size="small"
                variant="outlineSecondary"
                onPress={handleStop}
                icon="stop"
                style={styles.actionBtn}
              />
            </View>
          </View>
        )}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <MaterialCommunityIcons name="hiking" size={24} color={NexguardColors.info} />
            <Text style={styles.infoTitle}>Recursos para sua jornada</Text>
          </View>
          <Text style={styles.infoDescription}>
            Acesse funcionalidades pensadas para apoiar o peregrino durante o caminho.
          </Text>
        </View>

        <View style={styles.grid}>
          <AppCard
            title="Rotas"
            iconName="map"
            color={NexguardColors.info}
            onPress={() => router.push('/routes')}
            showChevron={false}
            mode="square"
            style={styles.gridItem}
          />

          <AppCard
            title="Certificados"
            iconName="certificate"
            color={NexguardColors.secondary}
            onPress={() => router.push('/pilgrimages')}
            showChevron={false}
            mode="square"
            style={styles.gridItem}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 16,
  },
  statusCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
    marginHorizontal: 12,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  statusSubtitle: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
  },
  grid: {
    paddingHorizontal: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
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
    marginHorizontal: 12,
  },
  gridItem: {
    width: '48%',
    marginBottom: 12,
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
});
