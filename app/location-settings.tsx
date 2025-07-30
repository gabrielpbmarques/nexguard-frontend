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

import { Button } from '../components/ui/Button';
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
    getCurrentLocation,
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
      
      <ScrollView style={styles.content}>
        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={[styles.statusIndicator, { backgroundColor: statusInfo.color }]} />
            <Ionicons name={statusInfo.icon} size={24} color={statusInfo.color} />
            <Text style={[styles.statusText, { color: statusInfo.color }]}>
              {statusInfo.text}
            </Text>
          </View>
          <Text style={styles.statusDescription}>
            {statusInfo.description}
          </Text>
          
          {error && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning-outline" size={16} color={NexguardColors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </View>

        {/* Main Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Compartilhamento de Localização</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Monitoramento Ativo</Text>
              <Text style={styles.settingDescription}>
                Compartilhar localização em tempo real com tutores
              </Text>
            </View>
            <Switch
              value={isTracking}
              onValueChange={handleToggleTracking}
              disabled={isLoading || !isInitialized}
              trackColor={{ 
                false: NexguardColors.gray300, 
                true: NexguardColors.primary + '40' 
              }}
              thumbColor={isTracking ? NexguardColors.primary : NexguardColors.gray400}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Segundo Plano</Text>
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
                {backgroundEnabled ? 'Habilitado' : 'Habilitar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔒 Privacidade e Segurança</Text>
          
          <View style={styles.infoCard}>
            <View style={styles.infoItem}>
              <Ionicons name="shield-checkmark-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Sua localização é compartilhada apenas com tutores aprovados
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="lock-closed-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Dados criptografados e armazenados com segurança
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="eye-off-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Você pode desativar o compartilhamento a qualquer momento
              </Text>
            </View>
          </View>
        </View>

        {/* Technical Info Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Informações Técnicas</Text>
          
          <View style={styles.infoCard}>
            <View style={styles.infoItem}>
              <Ionicons name="battery-charging-outline" size={20} color={NexguardColors.info} />
              <Text style={styles.infoText}>
                Monitoramento otimizado para economizar bateria
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={20} color={NexguardColors.info} />
              <Text style={styles.infoText}>
                Localização atualizada a cada 30 segundos quando ativo
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="location-outline" size={20} color={NexguardColors.info} />
              <Text style={styles.infoText}>
                Precisão de até 10 metros em condições ideais
              </Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {!hasPermission && (
            <Button
              title="Solicitar Permissões"
              onPress={requestPermissions}
              loading={isLoading}
              style={styles.actionButton}
            />
          )}
          
          <Button
            title="📍 Testar Localização Atual"
            variant="outline"
            onPress={async () => {
              setIsLoading(true);
              try {
                const location = await getCurrentLocation();
                if (location) {
                  Alert.alert(
                    '📍 Localização Atual',
                    `Latitude: ${location.coords.latitude.toFixed(6)}\nLongitude: ${location.coords.longitude.toFixed(6)}\nPrecisão: ${Math.round(location.coords.accuracy)}m\n\nTimestamp: ${new Date(location.timestamp).toLocaleString('pt-BR')}`,
                    [{ text: 'OK' }]
                  );
                } else {
                  Alert.alert(
                    '⚠️ Erro',
                    'Não foi possível obter a localização atual. Verifique se as permissões estão habilitadas.',
                    [{ text: 'OK' }]
                  );
                }
              } catch (error) {
                Alert.alert(
                  '⚠️ Erro',
                  'Falha ao obter localização: ' + (error instanceof Error ? error.message : 'Erro desconhecido'),
                  [{ text: 'OK' }]
                );
              } finally {
                setIsLoading(false);
              }
            }}
            loading={isLoading}
            style={styles.actionButton}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16,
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
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  statusDescription: {
    fontSize: 14,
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
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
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
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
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
    marginBottom: 12,
  },
});
