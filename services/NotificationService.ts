/**
 * NotificationService - Sistema de notificações robusto e confiável
 * Versão melhorada com melhor gerenciamento de estado e tratamento de erros
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiService } from './api';
import { deviceService } from './DeviceService';

export enum NotificationPermissionStatus {
  GRANTED = 'granted',
  DENIED = 'denied',
  UNDETERMINED = 'undetermined',
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

interface NotificationState {
  pushToken: string | null;
  isRegistered: boolean;
  backendSynced: boolean;
  isLoading: boolean;
  isInitialized: boolean;
}

class NotificationService {
  private state: NotificationState = {
    pushToken: null,
    isRegistered: false,
    backendSynced: false,
    isLoading: false,
    isInitialized: true, // Changed from false to true
  };

  private listeners: Array<(state: NotificationState) => void> = [];
  private readonly STORAGE_KEYS = {
    PUSH_TOKEN: '@nexguard:push_token',
    REGISTRATION_STATUS: '@nexguard:registration_status',
    BACKEND_SYNCED: '@nexguard:backend_synced',
  };

  constructor() {
    this.initialize();
  }

  private async initialize() {
    try {
      const [pushToken, registered, synced] = await Promise.all([
        AsyncStorage.getItem(this.STORAGE_KEYS.PUSH_TOKEN),
        AsyncStorage.getItem(this.STORAGE_KEYS.REGISTRATION_STATUS),
        AsyncStorage.getItem(this.STORAGE_KEYS.BACKEND_SYNCED),
      ]);

      this.setState({
        pushToken,
        isRegistered: registered === 'true',
        backendSynced: synced === 'true',
        isLoading: false,
      });

      this.setupNotificationListeners();
      await this.setupNotificationCategories();
    } catch {
      this.setState({ isLoading: false });
    }
  }

  private setState(updates: Partial<NotificationState>) {
    this.state = { ...this.state, ...updates };
    this.notifyListeners();
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.state));
  }

  subscribe(listener: (state: NotificationState) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  getState(): NotificationState {
    return this.state;
  }

  private setupNotificationListeners() {
    Notifications.addNotificationReceivedListener(() => {});
    Notifications.addNotificationResponseReceivedListener(() => {});
  }

  private async setupNotificationCategories() {
    try {
      await Notifications.setNotificationCategoryAsync('ALERT_FOLLOW_UP', [
        {
          identifier: 'YES',
          buttonTitle: 'Sim',
          options: { opensAppToForeground: false },
        },
        {
          identifier: 'NO',
          buttonTitle: 'Não',
          options: { opensAppToForeground: true },
        },
      ]);

      await Notifications.setNotificationCategoryAsync('TUTOR_INVITE', [
        {
          identifier: 'OPEN',
          buttonTitle: 'Ver',
          options: { opensAppToForeground: true },
        },
      ]);

      await Notifications.setNotificationCategoryAsync('TUTOR_INVITE_RESPONSE', [
        {
          identifier: 'OK',
          buttonTitle: 'OK',
          options: { opensAppToForeground: true },
        },
      ]);
    } catch (error: any) {}
  }

  async requestPermissions() {
    try {
      const { status, canAskAgain } = await Notifications.requestPermissionsAsync();
      return {
        granted: status === 'granted',
        canAskAgain,
        status,
      };
    } catch (error: any) {
      return {
        granted: false,
        canAskAgain: true,
        status: 'undetermined' as const,
      };
    }
  }

  async getPermissionStatus() {
    try {
      const { status, canAskAgain } = await Notifications.getPermissionsAsync();
      return {
        granted: status === 'granted',
        canAskAgain,
        status,
      };
    } catch (error: any) {
      return {
        granted: false,
        canAskAgain: true,
        status: 'undetermined' as const,
      };
    }
  }

  async registerForPushNotifications(): Promise<string | null> {
    const isAuthenticated = apiService.isAuthenticated();
    if (!isAuthenticated) {
      return null;
    }

    this.setState({ isLoading: true });

    try {
      const permissions = await this.requestPermissions();
      if (!permissions.granted) {
        this.setState({ isLoading: false });
        return null;
      }

      const pushToken = await this.obtainPushToken();
      if (!pushToken) {
        this.setState({ isLoading: false });
        return null;
      }

      await AsyncStorage.setItem(this.STORAGE_KEYS.PUSH_TOKEN, pushToken);
      
      const backendSuccess = await this.registerWithBackend(pushToken);

      await Promise.all([
        AsyncStorage.setItem(this.STORAGE_KEYS.REGISTRATION_STATUS, 'true'),
        AsyncStorage.setItem(this.STORAGE_KEYS.BACKEND_SYNCED, backendSuccess.toString()),
      ]);

      this.setState({
        pushToken,
        isRegistered: true,
        backendSynced: backendSuccess,
        isLoading: false,
      });

      return pushToken;
    } catch (error: any) {
      this.setState({ isLoading: false });
      throw error;
    }
  }

  private async obtainPushToken(): Promise<string | null> {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          sound: 'default',
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      if (!Device.isDevice) {
        throw new Error('Push token indisponível em simulador. Teste em um dispositivo físico.');
      }

      const projectId = (Constants as any)?.easConfig?.projectId ?? (Constants as any)?.expoConfig?.extra?.eas?.projectId;
      if (!projectId) {
        throw new Error('EAS projectId não encontrado na build. Verifique a configuração do projeto no EAS.');
      }
      const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
      let lastError: any = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const res = await Notifications.getExpoPushTokenAsync({ projectId });
          if (res?.data) {
            return res.data;
          }
          lastError = new Error('Expo Push Token vazio.');
        } catch (err) {
          lastError = err;
        }
        await sleep(attempt * 500);
      }
      const message = (lastError && lastError.message) ? lastError.message : 'Falha ao obter o Expo Push Token.';
      throw new Error(message);
    } catch (error: any) {
      const message = error?.message || 'Falha ao obter o Expo Push Token.';
      throw new Error(message);
    }
  }

  private async registerWithBackend(pushToken: string): Promise<boolean> {
    try {
      const isAuthenticated = apiService.isAuthenticated();
      if (!isAuthenticated) {
        return false;
      }

      await deviceService.updatePushToken(pushToken, 'expo');
      return true;
    } catch (error: any) {
      return false;
    }
  }

  async unregisterFromPushNotifications(): Promise<void> {
    this.setState({ isLoading: true });

    try {
      await Promise.all([
        AsyncStorage.removeItem(this.STORAGE_KEYS.PUSH_TOKEN),
        AsyncStorage.removeItem(this.STORAGE_KEYS.REGISTRATION_STATUS),
        AsyncStorage.removeItem(this.STORAGE_KEYS.BACKEND_SYNCED),
      ]);

      this.setState({
        pushToken: null,
        isRegistered: false,
        backendSynced: false,
        isLoading: false,
      });
    } catch (error: any) {
      this.setState({ isLoading: false });
      throw error;
    }
  }

  async forceSyncWithBackend(): Promise<boolean> {
    const isAuthenticated = await apiService.isAuthenticatedWithStorage();
    if (!isAuthenticated || !this.state.pushToken) {
      return false;
    }

    const success = await this.registerWithBackend(this.state.pushToken);
    
    await AsyncStorage.setItem(this.STORAGE_KEYS.BACKEND_SYNCED, success.toString());
    
    this.setState({ backendSynced: success });
    
    return success;
  }

  async sendLocalNotification(data: { title: string; body: string; data?: any }) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: data.title,
          body: data.body,
          data: data.data || {},
        },
        trigger: null,
      });
    } catch (error: any) {
      throw error;
    }
  }

  async clearBadge() {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error: any) {}
  }

  getRegistrationStatus() {
    return {
      isRegistered: this.state.isRegistered,
      pushToken: this.state.pushToken,
      backendSynced: this.state.backendSynced,
    };
  }

  async getDeviceFingerprint(): Promise<string> {
    return deviceService.getDeviceFingerprint();
  }

  get isRegistered(): boolean {
    return this.state.isRegistered;
  }

  get backendSynced(): boolean {
    return this.state.backendSynced;
  }

  get isInitialized(): boolean {
    return this.state.isInitialized;
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;
