import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppCard } from '../components/ui/AppCard';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { useLocation } from '../contexts/LocationContext';

export default function LocationSettingsScreen() {
  const router = useRouter();
  const {
    isTracking,
    isInitialized,
    hasPermission,
    backgroundEnabled,
    startTracking,
    stopTracking,
    enableBackground,
    disableBackground,
    requestPermissions,
  } = useLocation();

  const [isLoading, setIsLoading] = useState(false);

  const handleToggleTracking = async () => {
    setIsLoading(true);
    try {
      if (isTracking) {
        await stopTracking();
      } else {
        if (!hasPermission) {
          const granted = await requestPermissions();
          if (!granted) {
            Alert.alert(
              'Permissão Necessária',
              'É necessário permitir o acesso à localização para compartilhar com seus tutores.',
              [{ text: 'OK' }]
            );
            return;
          }
        }
        
        const success = await startTracking();
        if (!success) {
          Alert.alert(
            'Erro',
            'Não foi possível iniciar o monitoramento de localização. Verifique as permissões.',
            [{ text: 'OK' }]
          );
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleBackground = async () => {
    setIsLoading(true);
    try {
      if (backgroundEnabled) {
        // Desativar localização em segundo plano
        const success = await disableBackground();
        if (success) {
          Alert.alert(
            '🔄 Localização em Segundo Plano Desativada',
            'A localização em segundo plano foi desativada. Seus tutores só poderão acompanhar sua localização quando o app estiver aberto.',
            [{ text: 'OK' }]
          );
        } else {
          Alert.alert(
            'Erro',
            'Não foi possível desativar a localização em segundo plano. Tente novamente.',
            [{ text: 'OK' }]
          );
        }
      } else {
        // Ativar localização em segundo plano
        Alert.alert(
          '🔄 Habilitar Localização em Segundo Plano',
          'Isso permitirá que seus tutores acompanhem sua localização mesmo quando o app estiver fechado. Recomendado para maior segurança.\n\nSe a permissão for negada, você será direcionado para as configurações do sistema.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { 
              text: 'Continuar', 
              onPress: async () => {
                const success = await enableBackground();
                
                if (!success) {
                  // Mostrar guia para configurações do sistema
                  setTimeout(() => {
                    Alert.alert(
                      '⚙️ Configuração Manual Necessária',
                      'Para habilitar a localização em segundo plano, você precisa:\n\n1. Ir em Configurações do iPhone\n2. Localizar "Nexguard" na lista de apps\n3. Tocar em "Localização"\n4. Selecionar "Sempre"\n\nIsso garantirá que seus tutores possam te localizar em emergências.',
                      [
                        { text: 'Entendi', style: 'cancel' },
                        {
                          text: 'Abrir Configurações',
                          onPress: () => {
                            // Tentar abrir as configurações do app
                            import('expo-linking').then(({ default: Linking }) => {
                              Linking.openSettings().catch(() => {
                                Alert.alert(
                                  'Erro',
                                  'Não foi possível abrir as configurações automaticamente. Por favor, abra manualmente: Configurações > Nexguard > Localização > Sempre',
                                  [{ text: 'OK' }]
                                );
                              });
                            });
                          }
                        }
                      ]
                    );
                  }, 500);
                }
              }
            }
          ]
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScreenContainer
      title="Configurações de Localização"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Seção Principal */}
        <View style={styles.section}>
          <AppCard
            title="Compartilhamento de Localização"
            description={isTracking
              ? 'Compartilhando localização com tutores em tempo real'
              : 'Ative para compartilhar sua localização com tutores'}
            iconName="map-marker-outline"
            color={isTracking ? NexguardColors.success : NexguardColors.gray600}
            showChevron={false}
            right={
              <Switch
                value={isTracking}
                onValueChange={handleToggleTracking}
                disabled={isLoading || !isInitialized}
                trackColor={{
                  false: NexguardColors.gray500,
                  true: NexguardColors.primary + '80'
                }}
                thumbColor={isTracking ? NexguardColors.primary : NexguardColors.gray300}
              />
            }
          />
          {isTracking &&( <AppCard
              title="Localização em Segundo Plano"
              description="Continuar compartilhando quando o app estiver fechado"
              iconName="timer-outline"
              color={backgroundEnabled ? NexguardColors.primary : NexguardColors.gray600}
              showChevron={false}
              right={
                <Switch
                  value={backgroundEnabled}
                  onValueChange={handleToggleBackground}
                  disabled={isLoading || !isInitialized}
                  trackColor={{
                    false: NexguardColors.gray500,
                    true: NexguardColors.primary + '80'
                  }}
                  thumbColor={backgroundEnabled ? NexguardColors.primary : NexguardColors.gray300}
                />
              }
            />)
          }
        </View>

        {/* Ações */}
        {!hasPermission && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={requestPermissions}
              disabled={isLoading}
            >
              <Ionicons name="location" size={20} color={NexguardColors.white} />
              <Text style={styles.actionButtonText}>
                {isLoading ? 'Solicitando...' : 'Solicitar Permissões'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Informações Técnicas (apenas em desenvolvimento) */}
        {__DEV__ && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => {
                Alert.alert('Status Técnico', `Permissão: ${hasPermission ? '✅' : '❌'}\nRastreamento: ${isTracking ? '✅' : '❌'}\nSegundo Plano: ${backgroundEnabled ? '✅' : '❌'}\nInicializado: ${isInitialized ? '✅' : '❌'}`);
              }}
            >
              <Ionicons name="information-circle" size={20} color={NexguardColors.primary} />
              <Text style={styles.secondaryButtonText}>Informações Técnicas</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 12,
  },
  statusContainer: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  statusDescription: {
    fontSize: 18,
    color: NexguardColors.gray600,
    marginTop: 4,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 8,
    backgroundColor: NexguardColors.error + '10',
    borderRadius: 6,
  },
  errorText: {
    fontSize: 14,
    color: NexguardColors.error,
    marginLeft: 4,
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
  backgroundButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: NexguardColors.primary,
  },
  backgroundButtonEnabled: {
    backgroundColor: NexguardColors.primary,
  },
  backgroundButtonText: {
    fontSize: 16,
    color: NexguardColors.primary,
    fontWeight: '600',
  },
  backgroundButtonTextEnabled: {
    color: NexguardColors.white,
  },
  infoCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 16,
    color: NexguardColors.gray700,
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  actions: {
    marginTop: 16,
    marginBottom: 32,
  },
  actionButton: {
    backgroundColor: NexguardColors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  actionButtonText: {
    color: NexguardColors.white,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: NexguardColors.gray100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
  },
  secondaryButtonText: {
    color: NexguardColors.primary,
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
});
