/**
 * NotificationService - Sistema de notificações robusto e confiável
 * Versão melhorada com melhor gerenciamento de estado e tratamento de erros
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { RegisterPushNotificationDto } from '../types/api';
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
    Notifications.addNotificationReceivedListener((notification) => {
      console.log('📨 Notification received:', notification);
    });

    Notifications.addNotificationResponseReceivedListener((response) => {
      console.log('👆 Notification tapped:', response);
    });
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
    } catch (error) {
      console.error('Error setting up notification categories:', error);
    }
  }

  async requestPermissions() {
    try {
      const { status, canAskAgain } = await Notifications.requestPermissionsAsync();
      return {
        granted: status === 'granted',
        canAskAgain,
        status,
      };
    } catch (error) {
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
    } catch (error) {
      return {
        granted: false,
        canAskAgain: true,
        status: 'undetermined' as const,
      };
    }
  }

  async registerForPushNotifications(): Promise<string | null> {
    const isAuthenticated = await apiService.isAuthenticatedWithStorage();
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
    } catch (error) {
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
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      const { data: token } = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      });

      return token;
    } catch (error) {
      console.error('Error obtaining push token:', error);
      return null;
    }
  }

  private async registerWithBackend(pushToken: string): Promise<boolean> {
    try {
      const isAuthenticated = await apiService.isAuthenticatedWithStorage();
      if (!isAuthenticated) {
        return false;
      }

      const deviceState = deviceService.getState();
      if (!deviceState.fingerprint) {
        return false;
      }

      const registrationData: RegisterPushNotificationDto = {
        device_token: pushToken,
        device_id: deviceState.fingerprint,
      };

      try {
        await apiService.registerPushNotification(registrationData);
        return true;
      } catch (pushTokenError: any) {
        if (pushTokenError?.response?.status === 404 || 
            pushTokenError?.message?.includes('Dispositivo não encontrado') ||
            pushTokenError?.message?.includes('Device not found')) {
          
          try {
            if (!deviceState.isRegistered) {
              await deviceService.registerDevice();
            }
            
            await apiService.registerPushNotification(registrationData);
            return true;
          } catch (deviceRegisterError) {
            console.error('Error registering device and push token:', deviceRegisterError);
            return false;
          }
        }
        
        throw pushTokenError;
      }
    } catch (error) {
      console.error('Error registering with backend:', error);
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
    } catch (error) {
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
    } catch (error) {
      console.error('Error sending local notification:', error);
      throw error;
    }
  }

  async clearBadge() {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error) {
      console.error('Error clearing badge:', error);
    }
  }

  getRegistrationStatus() {
    return {
      isRegistered: this.state.isRegistered,
      pushToken: this.state.pushToken,
      backendSynced: this.state.backendSynced,
    };
  }

  getDeviceFingerprint(): string | null {
    return deviceService.getState().fingerprint;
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
