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
    error,
    startTracking,
    stopTracking,
    enableBackground,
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

  const handleEnableBackground = async () => {
    if (backgroundEnabled) {
      Alert.alert(
        '✅ Localização em Segundo Plano Ativa',
        'A localização em segundo plano já está habilitada. Seus tutores podem acompanhar sua localização mesmo quando o app estiver fechado.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      '🔄 Habilitar Localização em Segundo Plano',
      'Isso permitirá que seus tutores acompanhem sua localização mesmo quando o app estiver fechado. Recomendado para maior segurança.\n\nSe a permissão for negada, você será direcionado para as configurações do sistema.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Continuar', 
          onPress: async () => {
            setIsLoading(true);
            try {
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
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const getTrackingStatusInfo = () => {
    if (!hasPermission) {
      return {
        text: 'Sem Permissão',
        color: NexguardColors.error,
        icon: 'location-outline' as const,
        description: 'Permissões de localização não concedidas'
      };
    }
    
    if (isTracking) {
      return {
        text: 'Ativo',
        color: NexguardColors.success,
        icon: 'location' as const,
        description: 'Compartilhando localização com tutores'
      };
    }
    
    return {
      text: 'Inativo',
      color: NexguardColors.gray500,
      icon: 'location-outline' as const,
      description: 'Localização não está sendo compartilhada'
    };
  };

  const statusInfo = getTrackingStatusInfo();

  return (
    <ScreenContainer
      title="Configurações de Localização"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status de Localização */}
        {isTracking && (
          <View style={styles.statusContainer}>
            <View style={styles.statusItem}>
              <Ionicons
                name={statusInfo.icon}
                size={20}
                color={statusInfo.color}
              />
              <Text style={[
                styles.statusText,
                { color: statusInfo.color }
              ]}>
                {statusInfo.description}
              </Text>
            </View>
          </View>
        )}

        {/* Seção Principal */}
        <View style={styles.section}>
          {/* Toggle Principal */}
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Compartilhamento de Localização</Text>
              <Text style={styles.settingDescription}>
                {isTracking
                  ? 'Compartilhando localização com tutores em tempo real'
                  : 'Ative para compartilhar sua localização com tutores'
                }
              </Text>
            </View>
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
          </View>
        </View>

        {/* Configurações Avançadas */}
        {isTracking && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Configurações Avançadas</Text>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Localização em Segundo Plano</Text>
                <Text style={styles.settingDescription}>
                  Continuar compartilhando quando o app estiver fechado
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.backgroundButton,
                  backgroundEnabled && styles.backgroundButtonEnabled
                ]}
                onPress={handleEnableBackground}
                disabled={isLoading}
              >
                <Text style={[
                  styles.backgroundButtonText,
                  backgroundEnabled && styles.backgroundButtonTextEnabled
                ]}>
                  {backgroundEnabled ? 'Ativo' : 'Ativar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Informações de Segurança */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacidade e Segurança</Text>

          <View style={styles.infoCard}>
            <View style={styles.infoItem}>
              <Ionicons name="shield-checkmark-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Compartilhado apenas com tutores aprovados
              </Text>
            </View>

            <View style={styles.infoItem}>
              <Ionicons name="lock-closed-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Dados criptografados e seguros
              </Text>
            </View>

            <View style={styles.infoItem}>
              <Ionicons name="eye-off-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Controle total sobre o compartilhamento
              </Text>
            </View>
          </View>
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
    padding: 16,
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
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  statusDescription: {
    fontSize: 16,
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
    fontSize: 12,
    color: NexguardColors.error,
    marginLeft: 4,
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.text,
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: NexguardColors.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.text,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: NexguardColors.gray600,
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
    fontSize: 14,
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
    fontSize: 14,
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
    fontSize: 16,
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
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
});
