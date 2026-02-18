/**
 * DeviceManagement - Tela de gerenciamento de dispositivos
 * Permite visualizar e gerenciar dispositivos vinculados à conta do usuário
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
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { useNotifications } from '../contexts/NotificationContext';
import { deviceService } from '../services/DeviceService';

export default function DeviceManagementScreen() {
  const router = useRouter();
  const {
    isRegistered,
    pushToken,
    backendSynced,
    unregisterDevice,
  } = useNotifications();

  // Estados locais
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [isLinking, setIsLinking] = useState(false);

  // Carregar informações do dispositivo
  useEffect(() => {
    loadDeviceInfo();
  }, []);

  const loadDeviceInfo = async () => {
    try {
      setIsLoading(true);
      const info = await deviceService.getDeviceInfo();
      setDeviceInfo(info);
    } catch (error: any) {
      console.error('Erro ao carregar informações do dispositivo:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Manipula a ação de desvincular o dispositivo
   */
  const handleUnlinkDevice = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Desvincular Dispositivo',
      'Ao desvincular este dispositivo, você será desconectado e precisará fazer login novamente. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desvincular',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsUnlinking(true);
              
              // Desvincular no backend
              await deviceService.unlinkDevice();
              await unregisterDevice();
              
              Alert.alert(
                'Dispositivo Desvinculado',
                'Seu dispositivo foi desvinculado com sucesso. Você será redirecionado para a tela de login.',
                [
                  { 
                    text: 'OK',
                    onPress: () => {
                      router.replace('/');
                    }
                  }
                ],
                { type: 'success' }
              );
            } catch (error: any) {
              console.error('Erro ao desvincular dispositivo:', error);
              Alert.alert(
                'Erro',
                'Não foi possível desvincular o dispositivo. Tente novamente.',
                [{ text: 'OK' }],
                { type: 'error' }
              );
            } finally {
              setIsUnlinking(false);
            }
          }
        }
      ],
      { type: 'warning' }
    );
  };

  /**
   * Manipula a ação de vincular o dispositivo (DEV somente)
   */
  const handleLinkDevice = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      setIsLinking(true);
      await deviceService.registerDevice();
      await loadDeviceInfo();
      Alert.alert('Dispositivo Vinculado', 'Seu dispositivo foi vinculado com sucesso.', [{ text: 'OK' }], { type: 'success' });
    } catch (error: any) {
      Alert.alert('Erro', 'Não foi possível vincular o dispositivo. Tente novamente.', [{ text: 'OK' }], { type: 'error' });
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <ScreenContainer
      title="Gerenciamento de Dispositivo"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status do Dispositivo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status do Dispositivo</Text>
          
          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <Ionicons 
                name="phone-portrait" 
                size={24} 
                color={isRegistered ? NexguardColors.success : NexguardColors.error} 
              />
              <Text style={styles.deviceName}>
                {deviceInfo?.model || 'Dispositivo Atual'}
              </Text>
            </View>

            <View style={styles.statusDetails}>
              <View style={styles.statusItem}>
                <Ionicons 
                  name={isRegistered ? "checkmark-circle" : "close-circle"} 
                  size={20} 
                  color={isRegistered ? NexguardColors.success : NexguardColors.error} 
                />
                <Text style={styles.statusText}>
                  {isRegistered ? 'Dispositivo vinculado' : 'Dispositivo não vinculado'}
                </Text>
              </View>

              <View style={styles.statusItem}>
                <Ionicons 
                  name={backendSynced ? "cloud-done" : "cloud-offline"} 
                  size={20} 
                  color={backendSynced ? NexguardColors.success : NexguardColors.warning} 
                />
                <Text style={styles.statusText}>
                  {backendSynced ? 'Sincronizado com servidor' : 'Não sincronizado'}
                </Text>
              </View>

              <View style={styles.statusItem}>
                <Ionicons 
                  name={pushToken ? "notifications" : "notifications-off"} 
                  size={20} 
                  color={pushToken ? NexguardColors.success : NexguardColors.warning} 
                />
                <Text style={styles.statusText}>
                  {pushToken ? 'Notificações ativas' : 'Notificações desativadas'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Informações do Dispositivo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações do Dispositivo</Text>
          
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={NexguardColors.primary} />
              <Text style={styles.loadingText}>Carregando informações...</Text>
            </View>
          ) : (
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Modelo:</Text>
                <Text style={styles.infoValue}>{deviceInfo?.model || 'Desconhecido'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Sistema:</Text>
                <Text style={styles.infoValue}>{deviceInfo?.platform || 'Desconhecido'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Versão:</Text>
                <Text style={styles.infoValue}>{deviceInfo?.os_version || 'Desconhecida'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>App:</Text>
                <Text style={styles.infoValue}>{deviceInfo?.app_version || '1.0.0'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Dispositivo físico:</Text>
                <Text style={styles.infoValue}>
                  {deviceInfo?.is_physical_device ? 'Sim' : 'Não (emulador)'}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Ações do Dispositivo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ações</Text>
          
          {__DEV__ && !isRegistered && (
            <TouchableOpacity
              style={[
                styles.primaryButton,
                (isLinking) && styles.buttonDisabled
              ]}
              onPress={handleLinkDevice}
              disabled={isLinking}
            >
              {isLinking ? (
                <ActivityIndicator size="small" color={NexguardColors.white} />
              ) : (
                <Ionicons name="link-outline" size={20} color={NexguardColors.white} />
              )}
              <Text style={styles.buttonText}>
                {isLinking ? 'Vinculando...' : 'Vincular Dispositivo'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Botão de Desvincular */}
          <TouchableOpacity
            style={[
              styles.dangerButton,
              (!isRegistered || isUnlinking) && styles.buttonDisabled
            ]}
            onPress={handleUnlinkDevice}
            disabled={!isRegistered || isUnlinking}
          >
            {isUnlinking ? (
              <ActivityIndicator size="small" color={NexguardColors.white} />
            ) : (
              <Ionicons name="log-out-outline" size={20} color={NexguardColors.white} />
            )}
            <Text style={styles.buttonText}>
              {isUnlinking ? 'Desvinculando...' : 'Desvincular Dispositivo'}
            </Text>
          </TouchableOpacity>
          
          <Text style={styles.warningText}>
            Atenção: Ao desvincular este dispositivo, você será desconectado e precisará fazer login novamente.
            Apenas um dispositivo pode estar vinculado à sua conta por vez.
          </Text>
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
  section: {
    marginTop: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.text,
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray200,
  },
  deviceName: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.text,
    marginLeft: 12,
  },
  statusDetails: {
    marginTop: 8,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusText: {
    fontSize: 18,
    color: NexguardColors.text,
    marginLeft: 8,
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
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray100,
  },
  infoLabel: {
    fontSize: 18,
    fontWeight: '500',
    color: NexguardColors.gray700,
    width: 120,
  },
  infoValue: {
    fontSize: 18,
    color: NexguardColors.text,
    flex: 1,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 18,
    color: NexguardColors.gray600,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.error,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.primary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: NexguardColors.white,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  warningText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
});
