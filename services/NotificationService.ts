/**
 * NotificationService - Sistema de notificações robusto e confiável
 * Versão melhorada com melhor gerenciamento de estado e tratamento de erros
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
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
  DEVICE_FINGERPRINT: '@nexguard:device_fingerprint',
  REGISTRATION_STATUS: '@nexguard:registration_status',
  LAST_REGISTRATION: '@nexguard:last_registration',
} as const;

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

export interface NotificationRegistrationStatus {
  isRegistered: boolean;
  pushToken: string | null;
  deviceId: string | null;
  deviceFingerprint: string | null;
  lastRegistration: string | null;
  backendSynced: boolean;
}

class NotificationService {
  private pushToken: string | null = null;
  private deviceId: string | null = null;
  private deviceFingerprint: string | null = null;
  private isRegistered: boolean = false;
  private backendSynced: boolean = false;
  private isInitialized: boolean = false;
  private initializationPromise: Promise<void> | null = null;

  constructor() {
    this.initializeService();
  }

  /**
   * Inicializa o serviço de notificações de forma assíncrona
   */
  private async initializeService(): Promise<void> {
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this._doInitialize();
    return this.initializationPromise;
  }

  private async _doInitialize(): Promise<void> {
    try {
      console.log('🔔 Inicializando NotificationService...');
      
      // Carregar dados salvos
      await this.loadStoredData();
      
      // Configurar listeners
      this.setupNotificationListeners();
      
      // Configurar categorias de notificação interativa
      await this.setupNotificationCategories();
      
      // Validar estado atual
      await this.validateCurrentState();
      
      this.isInitialized = true;
      console.log('✅ NotificationService inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar NotificationService:', error);
      throw error;
    }
  }

  /**
   * Garante que o serviço está inicializado antes de qualquer operação
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.initializeService();
    }
  }

  /**
   * Carrega dados salvos do AsyncStorage
   */
  private async loadStoredData(): Promise<void> {
    try {
      const [
        storedToken,
        storedDeviceId,
        storedFingerprint,
        storedStatus,
        lastRegistration
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID),
        AsyncStorage.getItem(STORAGE_KEYS.DEVICE_FINGERPRINT),
        AsyncStorage.getItem(STORAGE_KEYS.REGISTRATION_STATUS),
        AsyncStorage.getItem(STORAGE_KEYS.LAST_REGISTRATION),
      ]);

      this.pushToken = storedToken;
      this.deviceId = storedDeviceId;
      this.deviceFingerprint = storedFingerprint;
      
      if (storedStatus) {
        const status = JSON.parse(storedStatus);
        this.isRegistered = status.isRegistered || false;
        this.backendSynced = status.backendSynced || false;
      }

      console.log('📱 Dados carregados do storage:', {
        hasToken: !!this.pushToken,
        hasDeviceId: !!this.deviceId,
        hasFingerprint: !!this.deviceFingerprint,
        isRegistered: this.isRegistered,
        backendSynced: this.backendSynced,
        lastRegistration
      });
    } catch (error) {
      console.error('❌ Erro ao carregar dados do storage:', error);
    }
  }

  /**
   * Valida o estado atual e corrige inconsistências
   */
  private async validateCurrentState(): Promise<void> {
    try {
      // Se não temos device fingerprint, gerar um novo
      if (!this.deviceFingerprint) {
        this.deviceFingerprint = await deviceService.generateDeviceFingerprint();
        await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_FINGERPRINT, this.deviceFingerprint);
        console.log('🔑 Device fingerprint gerado:', this.deviceFingerprint.substring(0, 8) + '...');
      }
      
      // Se não temos device ID, gerar um novo UUID
      if (!this.deviceId) {
        this.deviceId = uuidv4();
        await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, this.deviceId);
        console.log('🔑 Device ID gerado:', this.deviceId.substring(0, 8) + '...');
      }

      // Se temos token mas não está registrado, marcar como registrado
      if (this.pushToken && !this.isRegistered) {
        this.isRegistered = true;
        await this.saveRegistrationStatus();
        console.log('🔄 Estado corrigido: token existe, marcando como registrado');
      }

      // Se não temos token mas está marcado como registrado, limpar estado
      if (!this.pushToken && this.isRegistered) {
        await this.clearRegistrationState();
        console.log('🔄 Estado corrigido: sem token, limpando registro');
      }
    } catch (error) {
      console.error('❌ Erro ao validar estado:', error);
    }
  }

  /**
   * Configura listeners de notificações
   */
  private setupNotificationListeners(): void {
    // Listener para notificações recebidas
    Notifications.addNotificationReceivedListener((notification) => {
      console.log('📥 Notificação recebida:', notification.request.content.title);
    });

    // Listener para quando usuário toca na notificação
    Notifications.addNotificationResponseReceivedListener((response) => {
      console.log('👆 Notificação tocada:', response.notification.request.content.title);
      
      // Processar ações interativas se existirem
      if (response.actionIdentifier && response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
        this.handleInteractiveNotificationResponse(response);
      }
    });
  }

  /**
   * Configura categorias de notificação interativa
   */
  private async setupNotificationCategories(): Promise<void> {
    try {
      await Notifications.setNotificationCategoryAsync('ALERT_FOLLOW_UP', [
        {
          identifier: 'YES',
          buttonTitle: 'Sim',
          options: {
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
        {
          identifier: 'NO',
          buttonTitle: 'Não',
          options: {
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
      ]);

      console.log('✅ Categorias de notificação configuradas');
    } catch (error) {
      console.error('❌ Erro ao configurar categorias:', error);
    }
  }

  /**
   * Processa respostas de notificações interativas
   */
  private handleInteractiveNotificationResponse(response: Notifications.NotificationResponse): void {
    const { actionIdentifier, notification } = response;
    const notificationData = notification.request.content.data;

    console.log('🎯 Resposta interativa:', {
      action: actionIdentifier,
      data: notificationData
    });

    // Aqui você pode implementar a lógica específica para cada tipo de resposta
    // Por exemplo, enviar para o backend, atualizar estado local, etc.
  }

  /**
   * Solicita permissões de notificação
   */
  async requestPermissions(): Promise<NotificationPermissionStatus> {
    await this.ensureInitialized();
    
    try {
      console.log('🔐 Solicitando permissões de notificação...');
      
      // Verificar se já temos permissões
      const existingPermissions = await Notifications.getPermissionsAsync();
      
      if (existingPermissions.granted) {
        console.log('✅ Permissões já concedidas');
        return {
          granted: true,
          canAskAgain: true,
          status: existingPermissions.status,
        };
      }

      // Solicitar permissões
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });

      const result: NotificationPermissionStatus = {
        granted: status === 'granted',
        canAskAgain: status !== 'denied',
        status,
      };

      console.log(`${result.granted ? '✅' : '❌'} Permissões ${result.granted ? 'concedidas' : 'negadas'}`);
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
    await this.ensureInitialized();
    
    try {
      console.log('📱 Iniciando registro para push notifications...');

      // Verificar se já está registrado
      if (this.isRegistered && this.pushToken && this.backendSynced) {
        console.log('✅ Dispositivo já registrado e sincronizado');
        return this.pushToken;
      }

      // Verificar permissões
      const permissions = await this.requestPermissions();
      if (!permissions.granted) {
        console.warn('⚠️ Permissões de notificação negadas');
        return null;
      }

      // Obter push token
      const pushToken = await this.obtainPushToken();
      if (!pushToken) {
        console.error('❌ Falha ao obter push token');
        return null;
      }

      // Gerar device ID se não existir
      if (!this.deviceId) {
        this.deviceId = uuidv4();
        await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, this.deviceId);
      }

      // Salvar dados localmente
      await this.saveRegistrationData(pushToken, this.deviceId);

      // Registrar no backend
      const backendSuccess = await this.registerWithBackend(pushToken);

      // Atualizar estado
      this.pushToken = pushToken;
      this.isRegistered = true;
      this.backendSynced = backendSuccess;

      await this.saveRegistrationStatus();

      console.log('✅ Registro concluído:', {
        token: pushToken.substring(0, 20) + '...',
        deviceId: this.deviceId.substring(0, 8) + '...',
        backendSynced: this.backendSynced
      });

      return pushToken;
    } catch (error) {
      console.error('❌ Erro ao registrar para push notifications:', error);
      return null;
    }
  }

  /**
   * Obtém o push token do Expo
   */
  private async obtainPushToken(): Promise<string | null> {
    try {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      
      if (!projectId) {
        console.error('❌ Project ID não encontrado');
        throw new Error('Project ID é necessário para obter push token');
      }
      
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: projectId,
      });

      const pushToken = tokenData.data;
      console.log('🎯 Push token obtido:', pushToken.substring(0, 20) + '...');
      
      return pushToken;
    } catch (error) {
      console.error('❌ Erro ao obter push token:', error);
      return null;
    }
  }

  /**
   * Registra o push token no backend
   */
  private async registerWithBackend(pushToken: string): Promise<boolean> {
    try {
      if (!this.deviceFingerprint) {
        console.error('❌ Device fingerprint não disponível');
        return false;
      }

      const registrationData: RegisterPushNotificationDto = {
        device_token: pushToken,
        device_id: this.deviceFingerprint,
      };

      console.log('🌐 Registrando no backend:', {
        deviceId: this.deviceId ?? this.getDeviceFingerprint(),
        tokenLength: pushToken.length
      });

      await apiService.registerPushNotification(registrationData);
      console.log('✅ Push token registrado no backend');
      return true;
    } catch (error) {
      console.error('❌ Erro ao registrar no backend:', error);
      // Não falha o processo se backend estiver indisponível
      return false;
    }
  }

  /**
   * Remove o registro de push notifications
   */
  async unregisterFromPushNotifications(): Promise<void> {
    await this.ensureInitialized();
    
    try {
      console.log('🗑️ Iniciando remoção de registro...');
      
      // Remover do backend primeiro
      if (this.deviceFingerprint && this.backendSynced) {
        try {
          console.log('🌐 Removendo do backend:', this.deviceFingerprint.substring(0, 8) + '...');
          await apiService.unregisterPushNotification(this.deviceFingerprint);
          console.log('✅ Removido do backend');
        } catch (error) {
          console.warn('⚠️ Erro ao remover do backend (continuando):', error);
        }
      }
      
      // Limpar estado local
      await this.clearRegistrationState();
      
      console.log('✅ Registro removido completamente');
    } catch (error) {
      console.error('❌ Erro ao remover registro:', error);
      throw error;
    }
  }

  /**
   * Salva dados de registro no AsyncStorage
   */
  private async saveRegistrationData(pushToken: string, deviceId: string): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, pushToken),
        AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId),
        AsyncStorage.setItem(STORAGE_KEYS.LAST_REGISTRATION, new Date().toISOString()),
      ]);
      
      console.log('💾 Dados de registro salvos');
    } catch (error) {
      console.error('❌ Erro ao salvar dados:', error);
      throw error;
    }
  }

  /**
   * Salva status de registro no AsyncStorage
   */
  private async saveRegistrationStatus(): Promise<void> {
    try {
      const status = {
        isRegistered: this.isRegistered,
        backendSynced: this.backendSynced,
      };
      
      await AsyncStorage.setItem(STORAGE_KEYS.REGISTRATION_STATUS, JSON.stringify(status));
    } catch (error) {
      console.error('❌ Erro ao salvar status:', error);
    }
  }

  /**
   * Limpa todo o estado de registro
   */
  private async clearRegistrationState(): Promise<void> {
    try {
      // Limpar variáveis de instância
      this.pushToken = null;
      this.deviceId = null;
      this.isRegistered = false;
      this.backendSynced = false;
      
      // Remover do AsyncStorage (mantém device fingerprint)
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.PUSH_TOKEN,
        STORAGE_KEYS.DEVICE_ID,
        STORAGE_KEYS.REGISTRATION_STATUS,
        STORAGE_KEYS.LAST_REGISTRATION,
      ]);
      
      console.log('🧹 Estado de registro limpo');
    } catch (error) {
      console.error('❌ Erro ao limpar estado:', error);
    }
  }

  /**
   * Verifica status das permissões
   */
  async getPermissionStatus(): Promise<NotificationPermissionStatus> {
    await this.ensureInitialized();
    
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
   * Obtém status completo do registro
   */
  async getRegistrationStatus(): Promise<NotificationRegistrationStatus> {
    await this.ensureInitialized();
    
    const lastRegistration = await AsyncStorage.getItem(STORAGE_KEYS.LAST_REGISTRATION);
    
    return {
      isRegistered: this.isRegistered,
      pushToken: this.pushToken,
      deviceId: this.deviceId,
      deviceFingerprint: this.deviceFingerprint,
      lastRegistration,
      backendSynced: this.backendSynced,
    };
  }

  /**
   * Força sincronização com o backend
   */
  async forceSyncWithBackend(): Promise<boolean> {
    await this.ensureInitialized();
    
    if (!this.pushToken || !this.isRegistered) {
      console.warn('⚠️ Não há registro para sincronizar');
      return false;
    }

    const success = await this.registerWithBackend(this.pushToken);
    this.backendSynced = success;
    await this.saveRegistrationStatus();
    
    return success;
  }

  /**
   * Envia notificação local para teste
   */
  async sendLocalNotification(notification: NotificationData): Promise<void> {
    await this.ensureInitialized();
    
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
   * Limpa badge de notificações
   */
  async clearBadge(): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(0);
      console.log('🔢 Badge limpo');
    } catch (error) {
      console.error('❌ Erro ao limpar badge:', error);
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

  getDeviceFingerprint(): string | null {
    return this.deviceFingerprint;
  }

  isServiceRegistered(): boolean {
    return this.isRegistered;
  }

  isBackendSynced(): boolean {
    return this.backendSynced;
  }

  isServiceInitialized(): boolean {
    return this.isInitialized;
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;
