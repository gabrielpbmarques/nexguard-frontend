/**
 * NotificationService - Gerenciamento completo de Push Notifications
 * Integrado com Expo Notifications e API Rota Segura Brasil
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { RegisterPushNotificationDto } from '../types/api';
import { apiService } from './api';
import { deviceService } from './DeviceService';

// Configuração global de notificações
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Storage keys
const STORAGE_KEYS = {
  PUSH_TOKEN: '@nexguard:push_token',
  DEVICE_ID: '@nexguard:device_id',
  NOTIFICATION_PERMISSIONS: '@nexguard:notification_permissions',
};

export interface NotificationData {
  type: 'alert' | 'tutor_invite' | 'location_request' | 'emergency' | 'general';
  title: string;
  body: string;
  data?: any;
}

export interface NotificationPermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  status: Notifications.PermissionStatus;
}

class NotificationService {
  private pushToken: string | null = null;
  private deviceId: string | null = null;
  private isInitialized = false;

  constructor() {
    this.initializeService();
  }

  /**
   * Inicializa o serviço de notificações
   */
  private async initializeService() {
    try {
      console.log('🔔 Inicializando NotificationService...');
      
      // Carregar dados salvos
      await this.loadStoredData();
      
      // Configurar listeners
      this.setupNotificationListeners();
      
      // Configurar categorias de notificação interativa
      await this.setupNotificationCategories();
      
      this.isInitialized = true;
      console.log('✅ NotificationService inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar NotificationService:', error);
    }
  }

  /**
   * Carrega dados salvos do AsyncStorage
   */
  private async loadStoredData() {
    try {
      const [storedToken, storedDeviceId] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID),
      ]);

      this.pushToken = storedToken;
      this.deviceId = storedDeviceId;

      if (this.pushToken) {
        console.log('📱 Push token carregado do storage');
      }
    } catch (error) {
      console.error('❌ Erro ao carregar dados do storage:', error);
    }
  }

  /**
   * Configura listeners para notificações
   */
  private setupNotificationListeners() {
    // Listener para quando app está em foreground
    Notifications.addNotificationReceivedListener(this.handleNotificationReceived);

    // Listener para quando usuário toca na notificação
    Notifications.addNotificationResponseReceivedListener(this.handleNotificationResponse);
  }

  /**
   * Configura categorias de notificação interativa
   */
  private async setupNotificationCategories() {
    try {
      console.log('📱 Configurando categorias de notificação interativa...');
      
      // Categoria para follow-up de alertas
      await Notifications.setNotificationCategoryAsync('ALERT_FOLLOW_UP', [
        {
          identifier: 'YES',
          buttonTitle: 'Sim',
          options: {
            opensAppToForeground: true,
            isAuthenticationRequired: false,
            isDestructive: false,
          },
        },
        {
          identifier: 'NO',
          buttonTitle: 'Não',
          options: {
            opensAppToForeground: true,
            isAuthenticationRequired: false,
            isDestructive: false,
          },
        },
      ]);
      
      console.log('✅ Categorias de notificação configuradas com sucesso');
      
      // Verificar se as categorias foram registradas
      const categories = await Notifications.getNotificationCategoriesAsync();
      console.log('🗑️ Categorias registradas:', categories);
      
      const alertCategory = categories.find(cat => cat.identifier === 'ALERT_FOLLOW_UP');
      if (alertCategory) {
        console.log('✅ Categoria ALERT_FOLLOW_UP encontrada:', alertCategory);
      } else {
        console.error('❌ Categoria ALERT_FOLLOW_UP NÃO encontrada!');
      }
    } catch (error) {
      console.error('❌ Erro ao configurar categorias de notificação:', error);
    }
  }

  /**
   * Manipula notificação recebida (app em foreground)
   */
  private handleNotificationReceived = (notification: Notifications.Notification) => {
    console.log('🔔 Notificação recebida (foreground):', notification);
    
    const { title, body, data } = notification.request.content;
    console.log(`📱 ${title}: ${body}`, data);
  };

  /**
   * Manipula resposta à notificação (usuário tocou)
   */
  private handleNotificationResponse = (response: Notifications.NotificationResponse) => {
    console.log('👆 Usuário tocou na notificação:', response);
    
    const { data } = response.notification.request.content;
    const { actionIdentifier } = response;
    
    // Verificar se é uma resposta interativa
    if (actionIdentifier && actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      this.handleInteractiveNotificationResponse(actionIdentifier, data);
      return;
    }
    
    // Navegar baseado no tipo de notificação (toque normal)
    if (data && typeof data === 'object' && data.type && typeof data.type === 'string') {
      this.handleNotificationNavigation(data.type, data);
    }
  };

  /**
   * Navega baseado no tipo de notificação
   */
  private handleNotificationNavigation(type: string, data: any) {
    // TODO: Implementar navegação baseada no tipo
    console.log(`🧭 Navegando para: ${type}`, data);
    
    switch (type) {
      case 'alert':
        // Navegar para alertas próximos
        break;
      case 'tutor_invite':
        // Navegar para tela de tutores
        break;
      case 'emergency':
        // Navegar para tela de emergência
        break;
      default:
        // Navegar para home
        break;
    }
  }

  /**
   * Manipula resposta de notificação interativa (botões)
   */
  private async handleInteractiveNotificationResponse(
    actionIdentifier: string,
    data: any
  ) {
    console.log(`📱 Resposta interativa recebida: ${actionIdentifier}`, data);
    
    try {
      // Verificar se é uma resposta de follow-up de alerta
      if (data?.type === 'alert_follow_up' && data?.alertId && data?.userId) {
        console.log('🔍 Dados da notificação:', {
          type: data.type,
          alertId: data.alertId,
          userId: data.userId,
          actionIdentifier
        });
        
        const payload = {
          userId: data.userId,
          alertId: data.alertId,
          actionIdentifier: actionIdentifier as 'YES' | 'NO',
          notificationData: data,
        };
        
        console.log('🚀 Enviando payload para backend:', payload);
        
        await this.sendAlertFollowUpResponse(payload);
        
        // Mostrar feedback ao usuário
        const message = actionIdentifier === 'YES' 
          ? 'Obrigado! Sua ocorrência foi marcada como resolvida.' 
          : 'Entendido. As autoridades continuam monitorando sua ocorrência.';
        
        console.log(`✅ ${message}`);
        
        // Mostrar alert para o usuário
        setTimeout(() => {
          alert(message);
        }, 500);
      }
    } catch (error) {
      console.error('❌ Erro ao processar resposta interativa:', error);
    }
  }

  /**
   * Envia resposta de follow-up de alerta para o backend
   */
  private async sendAlertFollowUpResponse(payload: {
    userId: string;
    alertId: string;
    actionIdentifier: 'YES' | 'NO';
    notificationData?: any;
  }) {
    try {
      const response = await apiService.sendNotificationResponse(payload);
      console.log('✅ Resposta de follow-up enviada com sucesso:', response);
      return response;
    } catch (error) {
      console.error('❌ Erro ao enviar resposta de follow-up:', error);
      throw error;
    }
  }

  /**
   * Verifica se o dispositivo suporta push notifications
   */
  private async checkDeviceSupport(): Promise<boolean> {
    if (!Device.isDevice) {
      console.warn('⚠️ Push notifications não funcionam no simulador');
      return false;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Nexguard Notifications',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#00FF88',
        sound: 'default',
        enableVibrate: true,
        enableLights: true,
      });
    }

    return true;
  }

  /**
   * Solicita permissões de notificação
   */
  async requestPermissions(): Promise<NotificationPermissionStatus> {
    try {
      console.log('🔐 Solicitando permissões de notificação...');

      // Verificar suporte do dispositivo
      const isSupported = await this.checkDeviceSupport();
      if (!isSupported) {
        return {
          granted: false,
          canAskAgain: false,
          status: 'denied' as Notifications.PermissionStatus,
        };
      }

      // Verificar permissões atuais
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // Solicitar permissões se necessário
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowBadge: true,
            allowSound: true,
            allowDisplayInCarPlay: true,
            allowCriticalAlerts: false,
            allowProvisional: false,
            provideAppNotificationSettings: false,
          },
        });
        finalStatus = status;
      }

      const result = {
        granted: finalStatus === 'granted',
        canAskAgain: finalStatus !== 'denied',
        status: finalStatus,
      };

      // Salvar status das permissões
      await AsyncStorage.setItem(
        STORAGE_KEYS.NOTIFICATION_PERMISSIONS,
        JSON.stringify(result)
      );

      console.log(`🔐 Permissões de notificação: ${finalStatus}`);
      return result;
    } catch (error) {
      console.error('❌ Erro ao solicitar permissões:', error);
      return {
        granted: false,
        canAskAgain: true,
        status: 'undetermined' as Notifications.PermissionStatus,
      };
    }
  }

  /**
   * Registra o dispositivo para push notifications
   */
  async registerForPushNotifications(): Promise<string | null> {
    try {
      console.log('📱 Registrando dispositivo para push notifications...');

      // Verificar permissões
      const permissions = await this.requestPermissions();
      if (!permissions.granted) {
        console.warn('⚠️ Permissões de notificação negadas');
        return null;
      }

      // Obter push token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      
      if (!projectId) {
        console.error('❌ Project ID não encontrado no Constants.expoConfig');
        throw new Error('Project ID é necessário para obter push token');
      }
      
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: projectId,
      });

      const pushToken = tokenData.data;
      console.log('🎯 Push token obtido:', pushToken);

      // Gerar device ID único
      const deviceId = await this.generateDeviceId();

      // Salvar dados localmente
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, pushToken),
        AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId),
      ]);

      this.pushToken = pushToken;
      this.deviceId = deviceId;

      // Registrar no backend
      await this.registerWithBackend(pushToken, deviceId);

      console.log('✅ Dispositivo registrado com sucesso para push notifications');
      return pushToken;
    } catch (error) {
      console.error('❌ Erro ao registrar para push notifications:', error);
      return null;
    }
  }

  /**
   * Gera um ID único para o dispositivo (UUID v4)
   */
  private async generateDeviceId(): Promise<string> {
    // Tentar usar device ID existente
    const existingId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (existingId) {
      return existingId;
    }

    // Gerar UUID v4 válido
    const deviceId = this.generateUUID();
    return deviceId;
  }

  /**
   * Gera um UUID v4 válido com fallback para React Native
   */
  private generateUUID(): string {
    try {
      // Tentar usar biblioteca UUID (funciona com polyfill)
      return uuidv4();
    } catch (error) {
      console.warn('⚠️ Fallback para geração manual de UUID:', error);
      // Fallback para implementação manual mais robusta
      return this.generateUUIDFallback();
    }
  }

  /**
   * Implementação de fallback para UUID v4
   */
  private generateUUIDFallback(): string {
    // Usar Date.now() e Math.random() para maior entropia
    const timestamp = Date.now().toString(16);
    const randomPart = Math.random().toString(16).substring(2);
    const randomPart2 = Math.random().toString(16).substring(2);
    
    // Formato UUID v4: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    const uuid = [
      timestamp.substring(0, 8),
      randomPart.substring(0, 4),
      '4' + randomPart.substring(4, 7), // Versão 4
      ((parseInt(randomPart2[0], 16) & 0x3) | 0x8).toString(16) + randomPart2.substring(1, 4), // Variant
      randomPart2.substring(4) + timestamp.substring(8)
    ].join('-');
    
    // Garantir que tenha o tamanho correto
    return uuid.padEnd(36, '0').substring(0, 36);
  }

  /**
   * Registra o push token no backend
   */
  private async registerWithBackend(pushToken: string, deviceId: string) {
    try {
      // Gerar deviceFingerprint para identificar o dispositivo
      const deviceFingerprint = await deviceService.generateDeviceFingerprint();
      
      const registrationData: RegisterPushNotificationDto = {
        device_token: pushToken,
        device_id: deviceFingerprint, // Usar deviceFingerprint em vez de deviceId
      };

      await apiService.registerPushNotification(registrationData);
      console.log('✅ Push token registrado no backend');
    } catch (error) {
      console.error('❌ Erro ao registrar push token no backend:', error);
      // Não falha o processo se backend estiver indisponível
    }
  }

  /**
   * Envia notificação local (para testes)
   */
  async sendLocalNotification(notification: NotificationData) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data || {},
          sound: 'default',
        },
        trigger: null, // Imediata
      });

      console.log('📤 Notificação local enviada:', notification.title);
    } catch (error) {
      console.error('❌ Erro ao enviar notificação local:', error);
    }
  }

  /**
   * Remove registro de push notifications
   */
  async unregisterFromPushNotifications(): Promise<void> {
    try {
      console.log('🗑️ Removendo registro de push notifications...');
      
      // Remover do backend usando deviceFingerprint
      try {
        const deviceFingerprint = await deviceService.generateDeviceFingerprint();
        await apiService.unregisterPushNotification(deviceFingerprint);
        console.log('✅ Push token removido do backend');
      } catch (error) {
        console.warn('⚠️ Erro ao remover do backend:', error);
        // Continua mesmo se falhar no backend
      }
      
      // Limpar dados locais
      this.pushToken = null;
      this.deviceId = null;
      
      // Remover do AsyncStorage
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.PUSH_TOKEN,
        STORAGE_KEYS.DEVICE_ID,
      ]);
      
      console.log('✅ Registro de push notifications removido');
    } catch (error) {
      console.error('❌ Erro ao remover registro:', error);
      throw error;
    }
  }

  /**
   * Verifica status das permissões
   */
  async getPermissionStatus(): Promise<NotificationPermissionStatus> {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      
      return {
        granted: status === 'granted',
        canAskAgain: status !== 'denied',
        status,
      };
    } catch (error) {
      console.error('❌ Erro ao verificar permissões:', error);
      return {
        granted: false,
        canAskAgain: true,
        status: 'undetermined' as Notifications.PermissionStatus,
      };
    }
  }

  /**
   * Getters para dados do serviço
   */
  getPushToken(): string | null {
    return this.pushToken;
  }

  getDeviceId(): string | null {
    return this.deviceId;
  }

  isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Limpa badge de notificações
   */
  async clearBadge() {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error) {
      console.error('❌ Erro ao limpar badge:', error);
    }
  }

  /**
   * Envia notificação interativa de teste
   */
  async sendTestInteractiveNotification() {
    try {
      const notificationContent = {
        title: 'Teste - Sua ocorrência foi resolvida?',
        body: 'Toque em "Sim" se foi resolvida ou "Não" se ainda precisa de atenção.',
        categoryId: 'ALERT_FOLLOW_UP',
        data: {
          type: 'alert_follow_up',
          alertId: 'test-alert-123',
          userId: 'test-user-456',
          interactive: true,
          actions: [
            { id: 'YES', title: 'Sim' },
            { id: 'NO', title: 'Não' }
          ]
        },
      };
      
      console.log('🧪 Enviando notificação interativa com payload:', notificationContent);
      
      await Notifications.scheduleNotificationAsync({
        content: notificationContent,
        trigger: null,
      });
      
      console.log('✅ Notificação interativa de teste enviada com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao enviar notificação de teste:', error);
    }
  }

  /**
   * Cancela todas as notificações pendentes
   */
  async cancelAllNotifications() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('🗑️ Todas as notificações pendentes foram canceladas');
    } catch (error) {
      console.error('❌ Erro ao cancelar notificações:', error);
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;
