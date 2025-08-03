/**
 * Tela de Configurações de Notificação
 * Interface simplificada para usuários finais
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from 'react-native';

import { Button } from '../components/ui/Button';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { useNotifications } from '../contexts/NotificationContext';

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const {
    pushToken,
    requestPermissions,
    registerDevice,
    unregisterDevice,
    sendTestNotification,
    sendTestInteractiveNotification,
  } = useNotifications();

  const [isLoading, setIsLoading] = useState(false);
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(!!pushToken);

  const handleToggleNotifications = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (isNotificationsEnabled) {
      Alert.alert(
        'Desativar Notificações?',
        'Você não receberá mais alertas de segurança e atualizações importantes.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desativar',
            style: 'destructive',
            onPress: async () => {
              setIsLoading(true);
              try {
                await unregisterDevice();
                setIsNotificationsEnabled(false);
                Alert.alert(
                  'Notificações Desativadas',
                  'Você não receberá mais notificações push.',
                  [{ text: 'OK' }]
                );
              } catch (error) {
                Alert.alert('Erro', 'Não foi possível desativar as notificações.');
              } finally {
                setIsLoading(false);
              }
            }
          }
        ]
      );
    } else {
      setIsLoading(true);
      try {
        const permissions = await requestPermissions();
        if (permissions.granted) {
          await registerDevice();
          setIsNotificationsEnabled(true);
          Alert.alert(
            'Notificações Ativadas',
            'Você receberá alertas de segurança e atualizações importantes.',
            [{ text: 'OK' }]
          );
        } else {
          Alert.alert(
            'Permissão Necessária',
            'É necessário permitir notificações para receber alertas de segurança.',
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Abrir Configurações',
                onPress: () => {
                  import('expo-linking').then(({ default: Linking }) => {
                    Linking.openSettings().catch(() => {
                      Alert.alert(
                        'Erro',
                        'Não foi possível abrir as configurações automaticamente. Por favor, abra manualmente: Configurações > Nexguard > Notificações',
                        [{ text: 'OK' }]
                      );
                    });
                  });
                }
              }
            ]
          );
        }
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível ativar as notificações.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleToggleRealTime = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRealTimeEnabled(!realTimeEnabled);
  };

  const handleSendTest = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (!isNotificationsEnabled) {
      Alert.alert(
        'Notificações Desativadas',
        'Ative as notificações primeiro para enviar um teste.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsLoading(true);
    try {
      await sendTestNotification();
      Alert.alert(
        '✅ Teste Enviado',
        'Notificação de teste enviada com sucesso!',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível enviar a notificação de teste.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestInteractiveNotification = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (!isNotificationsEnabled) {
      Alert.alert(
        'Notificações Desativadas',
        'Ative as notificações primeiro para enviar um teste.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsLoading(true);
    try {
      await sendTestInteractiveNotification();
      Alert.alert(
        '✅ Teste Interativo Enviado',
        'Notificação com botões "Sim" e "Não" enviada! Toque nos botões para testar.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível enviar a notificação interativa.');
    } finally {
      setIsLoading(false);
    }
  };

  const getNotificationStatusInfo = () => {
    if (isNotificationsEnabled) {
      return {
        text: 'Ativo',
        color: NexguardColors.success,
        icon: 'notifications' as const,
        description: 'Recebendo alertas de segurança e atualizações'
      };
    }
    
    return {
      text: 'Inativo',
      color: NexguardColors.gray500,
      icon: 'notifications-off-outline' as const,
      description: 'Notificações desativadas'
    };
  };

  const statusInfo = getNotificationStatusInfo();

  return (
    <ScreenContainer 
      title="Configurações de Notificação" 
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
        </View>

        {/* Main Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Configurações de Notificação</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Notificações Push</Text>
              <Text style={styles.settingDescription}>
                Receber alertas de segurança e atualizações importantes
              </Text>
            </View>
            <Switch
              value={isNotificationsEnabled}
              onValueChange={handleToggleNotifications}
              disabled={isLoading}
              trackColor={{ 
                false: NexguardColors.gray300, 
                true: NexguardColors.primary + '40' 
              }}
              thumbColor={isNotificationsEnabled ? NexguardColors.primary : NexguardColors.gray400}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Tempo Real</Text>
              <Text style={styles.settingDescription}>
                Receber notificações instantâneas de emergência
              </Text>
            </View>
            <Switch
              value={realTimeEnabled && isNotificationsEnabled}
              onValueChange={handleToggleRealTime}
              disabled={isLoading || !isNotificationsEnabled}
              trackColor={{ 
                false: NexguardColors.gray300, 
                true: NexguardColors.primary + '40' 
              }}
              thumbColor={realTimeEnabled && isNotificationsEnabled ? NexguardColors.primary : NexguardColors.gray400}
            />
          </View>
        </View>

        {/* Test Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🧪 Teste de Notificação</Text>
          
          <View style={styles.testCard}>
            <Text style={styles.testDescription}>
              Envie uma notificação de teste para verificar se está funcionando corretamente.
            </Text>
            <Button
              title="Enviar Teste"
              onPress={handleSendTest}
              loading={isLoading}
              disabled={!isNotificationsEnabled}
              style={styles.testButton}
            />
            
            <Text style={[styles.testDescription, { marginTop: 16 }]}>
              Teste notificação interativa com botões "Sim" e "Não".
            </Text>
            <Button
              title="Teste Interativo"
              onPress={handleTestInteractiveNotification}
              loading={isLoading}
              disabled={!isNotificationsEnabled}
              variant="outline"
              style={styles.testButton}
            />
          </View>
        </View>

        {/* Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔒 Privacidade e Segurança</Text>
          
          <View style={styles.infoCard}>
            <View style={styles.infoItem}>
              <Ionicons name="shield-checkmark-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Notificações são enviadas apenas para alertas importantes
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="lock-closed-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Seus dados de notificação são criptografados e seguros
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="eye-off-outline" size={20} color={NexguardColors.primary} />
              <Text style={styles.infoText}>
                Você pode desativar as notificações a qualquer momento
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
                Notificações otimizadas para economizar bateria
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="flash-outline" size={20} color={NexguardColors.info} />
              <Text style={styles.infoText}>
                Alertas de emergência são entregues instantaneamente
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="checkmark-circle-outline" size={20} color={NexguardColors.info} />
              <Text style={styles.infoText}>
                Sistema confiável com confirmação de entrega
              </Text>
            </View>
          </View>
        </View>

        {/* Spacer */}
        <View style={{ height: 32 }} />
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
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    lineHeight: 20,
  },
  testCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  testDescription: {
    fontSize: 14,
    color: NexguardColors.gray600,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  testButton: {
    minWidth: 140,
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
});
