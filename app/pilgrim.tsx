import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard } from '../components/ui/AppCard';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';

export default function PilgrimAreaScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      title="Área do Peregrino"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <View style={styles.container}>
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
