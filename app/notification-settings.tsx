/**
 * NotificationSettings - Tela de configurações de notificações melhorada
 * Versão robusta com melhor tratamento de erros e feedback visual
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { useNotifications } from '../contexts/NotificationContext';
import { NotificationPermissionStatus } from '../services/NotificationService';

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const {
    // Estados principais
    isRegistered,
    pushToken,
    backendSynced,
    permissions,
    isInitialized,
    initializationError,

    // Estados de loading
    isRequestingPermissions,
    isRegistering,
    isUnregistering,
    isSendingTest,
    isSyncing,

    // Ações
    requestPermissions,
    registerDevice,
    unregisterDevice,
    sendTestNotification,
    refreshStatus,
  } = useNotifications();

  // Estados locais
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  // Sincronizar estado local com contexto
  useEffect(() => {
    setIsNotificationsEnabled(isRegistered && !!pushToken);
  }, [isRegistered, pushToken]);

  /**
   * Manipula o toggle de notificações
   */
  const handleToggleNotifications = async () => {
    if (isToggling) return;
    setIsToggling(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (isNotificationsEnabled) {
      // Desativar notificações
      Alert.alert(
        'Desativar Notificações?',
        'Você não receberá mais alertas de segurança e atualizações importantes.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desativar',
            style: 'destructive',
            onPress: async () => {
              try {
                await unregisterDevice();
                Alert.alert(
                  'Notificações Desativadas',
                  'Você não receberá mais notificações push.',
                  [{ text: 'OK' }]
                );
              } catch (error) {
                Alert.alert(
                  'Erro',
                  'Não foi possível desativar as notificações. Tente novamente.',
                  [{ text: 'OK' }]
                );
              }
            }
          }
        ]
      );
    } else {
      // Ativar notificações
      try {
        const permissionResult = await requestPermissions();

        if (permissionResult === NotificationPermissionStatus.GRANTED) {
          try {
            const success = await registerDevice();

            if (success) {
              Alert.alert(
                'Notificações Ativadas',
                'Você receberá alertas de segurança e atualizações importantes.',
                [{ text: 'OK' }]
              );
            } else {
              Alert.alert(
                'Erro no Registro',
                'Não foi possível completar o registro. Verifique sua conexão.',
                [{ text: 'OK' }]
              );
            }
          } catch (error: any) {
            const message = error?.message || 'Não foi possível completar o registro. Verifique sua conexão.';
            Alert.alert('Erro no Registro', message, [{ text: 'OK' }]);
          } finally {
            setIsToggling(false);
          }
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
          setIsToggling(false);
        }
      } catch (error: any) {
        const message = error?.message || 'Não foi possível ativar as notificações. Tente novamente.';
        Alert.alert('Erro', message, [{ text: 'OK' }]);
        setIsToggling(false);
      }
    }
  };



  /**
   * Envia notificação de teste
   */
  const handleTestNotification = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!isNotificationsEnabled) {
      Alert.alert(
        'Notificações Desativadas',
        'Ative as notificações primeiro para testar.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      await sendTestNotification();
      Alert.alert(
        'Teste Enviado',
        'Uma notificação de teste foi enviada. Verifique se ela apareceu.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível enviar o teste.', [{ text: 'OK' }]);
    }
  };

  /**
   * Atualiza status manualmente
   */
  const handleRefreshStatus = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      await refreshStatus();
      Alert.alert('Status Atualizado', 'O status foi atualizado com sucesso.', [{ text: 'OK' }]);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o status.', [{ text: 'OK' }]);
    }
  };

  // Mostrar erro de inicialização se houver
  if (initializationError) {
    return (
      <ScreenContainer>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color={NexguardColors.error} />
          <Text style={styles.errorTitle}>Erro de Inicialização</Text>
          <Text style={styles.errorMessage}>{initializationError}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRefreshStatus}>
            <Text style={styles.retryButtonText}>Tentar Novamente</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  // Mostrar loading durante inicialização
  if (!isInitialized) {
    return (
      <ScreenContainer>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={NexguardColors.primary} />
          <Text style={styles.loadingText}>Inicializando notificações...</Text>
        </View>
      </ScreenContainer>
    );
  }

  const isLoading = isRequestingPermissions || isRegistering || isUnregistering || isSendingTest;

  return (
    <ScreenContainer
      title="Configurações de Notificação"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status de Sincronização */}
        {isNotificationsEnabled && (
          <View style={styles.statusContainer}>
            <View style={styles.statusItem}>
              <Ionicons
                name={backendSynced ? "checkmark-circle" : "sync"}
                size={20}
                color={backendSynced ? NexguardColors.success : NexguardColors.primary}
              />
              <Text style={[
                styles.statusText,
                { color: backendSynced ? NexguardColors.success : NexguardColors.primary }
              ]}>
                {backendSynced ? 'Notificações sincronizadas' : 'Sincronizando automaticamente...'}
              </Text>
            </View>
          </View>
        )}
        {/* Seção Principal */}
        <View style={styles.section}>
          {/* Toggle Principal */}
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Notificações de Push</Text>
              <Text style={styles.settingDescription}>
                {isNotificationsEnabled
                  ? 'Você receberá notificações de alertas e atualizações'
                  : 'Ative para receber alertas de segurança'
                }
              </Text>
            </View>
            <Switch
              value={isNotificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{
                false: NexguardColors.gray500,
                true: NexguardColors.primary + '80'
              }}
              thumbColor={isNotificationsEnabled ? NexguardColors.primary : NexguardColors.gray300}
              disabled={isLoading || isToggling}
            />
          </View>
        </View>

        {/* Seção de Tipos de Notificação */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tipos de Notificação</Text>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Alertas em Tempo Real</Text>
              <Text style={styles.settingDescription}>
                Receba notificações imediatas sobre alertas de segurança na sua região
              </Text>
            </View>
            <Switch
              value={realTimeEnabled}
              onValueChange={setRealTimeEnabled}
              trackColor={{
                false: NexguardColors.gray500,
                true: NexguardColors.primary + '80'
              }}
              thumbColor={realTimeEnabled ? NexguardColors.primary : NexguardColors.gray300}
              disabled={!isNotificationsEnabled || isLoading}
            />
          </View>
        </View>

        {/* Seção de Testes e Diagnósticos */}
        <View style={styles.section}>
          {/* Botão de Teste */}
          <TouchableOpacity
            style={[
              styles.actionButton,
              (!isNotificationsEnabled || isSendingTest) && styles.actionButtonDisabled
            ]}
            onPress={handleTestNotification}
            disabled={!isNotificationsEnabled || isSendingTest}
          >
            {isSendingTest ? (
              <ActivityIndicator size="small" color={NexguardColors.white} />
            ) : (
              <Ionicons name="notifications" size={20} color={NexguardColors.white} />
            )}
            <Text style={styles.actionButtonText}>
              {isSendingTest ? 'Enviando...' : 'Enviar Notificação de Teste'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Informações Técnicas (apenas em desenvolvimento) */}
        {__DEV__ && (
          <View style={styles.section}>
            {/* Botão de Atualizar Status */}
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleRefreshStatus}
            >
              <Ionicons name="refresh" size={20} color={NexguardColors.primary} />
              <Text style={styles.secondaryButtonText}>Atualizar Status</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>Informações Técnicas</Text>
            <View style={styles.debugInfo}>
              <Text style={styles.debugText}>Token: {pushToken ? '✅' : '❌'}</Text>
              <Text style={styles.debugText}>Registrado: {isRegistered ? '✅' : '❌'}</Text>
              <Text style={styles.debugText}>Backend Sync: {backendSynced ? '✅' : '❌'}</Text>
              <Text style={styles.debugText}>Permissões: {permissions === NotificationPermissionStatus.GRANTED ? '✅' : '❌'}</Text>
            </View>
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
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.text,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginBottom: 16,
    lineHeight: 20,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: NexguardColors.white,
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
    lineHeight: 18,
  },
  statusContainer: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: NexguardColors.primary,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  actionButtonDisabled: {
    backgroundColor: NexguardColors.gray500,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.white,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    marginBottom: 32,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: NexguardColors.primary,
    marginLeft: 8,
  },
  debugInfo: {
    backgroundColor: NexguardColors.gray200,
    borderRadius: 8,
    padding: 12,
  },
  debugText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: NexguardColors.text,
    marginBottom: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.error,
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: NexguardColors.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.white,
  },
});
