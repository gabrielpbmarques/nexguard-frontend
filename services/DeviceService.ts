import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { v4 as uuidv4 } from 'uuid';
import { CreateUserDeviceDto } from '../types/api';
import { apiService } from './api';

interface DeviceState {
  fingerprint: string | null;
  isRegistered: boolean;
  isLoading: boolean;
}

class DeviceService {
  private state: DeviceState = {
    fingerprint: null,
    isRegistered: false,
    isLoading: false,
  };

  private listeners: Array<(state: DeviceState) => void> = [];
  private readonly STORAGE_KEYS = {
    DEVICE_FINGERPRINT: '@nexguard:device_fingerprint',
    DEVICE_REGISTERED: '@nexguard:device_registered',
  };

  constructor() {
    this.initialize();
  }

  private async initialize() {
    try {
      const [fingerprint, registered] = await Promise.all([
        AsyncStorage.getItem(this.STORAGE_KEYS.DEVICE_FINGERPRINT),
        AsyncStorage.getItem(this.STORAGE_KEYS.DEVICE_REGISTERED),
      ]);

      this.setState({
        fingerprint,
        isRegistered: registered === 'true',
        isLoading: false,
      });
    } catch {
      this.setState({ isLoading: false });
    }
  }

  private setState(updates: Partial<DeviceState>) {
    this.state = { ...this.state, ...updates };
    this.notifyListeners();
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.state));
  }

  subscribe(listener: (state: DeviceState) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  getState(): DeviceState {
    return this.state;
  }

  async generateFingerprint(): Promise<string> {
    if (this.state.fingerprint) {
      return this.state.fingerprint;
    }

    try {
      const deviceInfo = [
        Device.modelName || 'unknown',
        Device.brand || 'unknown',
        Platform.OS,
        Platform.Version?.toString() || 'unknown',
      ].join('|');

      const fingerprint = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        deviceInfo
      );

      await AsyncStorage.setItem(this.STORAGE_KEYS.DEVICE_FINGERPRINT, fingerprint);
      this.setState({ fingerprint });
      
      return fingerprint;
    } catch {
      const fallback = uuidv4();
      await AsyncStorage.setItem(this.STORAGE_KEYS.DEVICE_FINGERPRINT, fallback);
      this.setState({ fingerprint: fallback });
      return fallback;
    }
  }

  async registerDevice(): Promise<void> {
    const isAuthenticated = await apiService.isAuthenticatedWithStorage();
    if (!isAuthenticated) {
      throw new Error('User not authenticated');
    }

    this.setState({ isLoading: true });

    try {
      const fingerprint = await this.generateFingerprint();
      const now = new Date();
      
      const deviceData: CreateUserDeviceDto = {
        device_fingerprint: fingerprint,
        device_info: {
          model: Device.modelName || 'Unknown Device',
          platform: Platform.OS,
          os_version: Platform.Version?.toString() || 'Unknown',
          app_version: '1.0.0',
          build_number: '1',
          timestamp: now.toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          timezone_offset: now.getTimezoneOffset().toString(),
          locale: Intl.DateTimeFormat().resolvedOptions().locale,
          is_physical_device: Device.isDevice,
        },
        is_virtual_environment: !Device.isDevice,
        is_updating_device: false,
      };

      await apiService.createUserDevice(deviceData);
      
      await AsyncStorage.setItem(this.STORAGE_KEYS.DEVICE_REGISTERED, 'true');
      
      this.setState({
        isRegistered: true,
        isLoading: false,
      });
    } catch (error) {
      this.setState({ isLoading: false });
      throw error;
    }
  }

  async unlinkDevice(): Promise<void> {
    if (!this.state.fingerprint) return;

    this.setState({ isLoading: true });

    try {
      await apiService.unlinkDevice();

      await Promise.all([
        AsyncStorage.removeItem(this.STORAGE_KEYS.DEVICE_REGISTERED),
        AsyncStorage.removeItem(this.STORAGE_KEYS.DEVICE_FINGERPRINT),
      ]);

      this.setState({
        fingerprint: null,
        isRegistered: false,
        isLoading: false,
      });
    } catch (error) {
      this.setState({ isLoading: false });
      throw error;
    }
  }

  getDeviceInfo() {
    return {
      model: Device.modelName || 'Unknown Device',
      platform: Platform.OS,
      osVersion: Platform.Version?.toString() || 'Unknown',
      isVirtual: !Device.isDevice,
    };
  }
}

export const deviceService = new DeviceService();
