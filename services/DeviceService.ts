// services/DeviceService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { v4 as uuidv4 } from 'uuid';
import { CreateUserDeviceDto, DeviceStatusResponse } from '../types/api';
import { apiService } from './api';
import notificationService from './NotificationService';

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
    DEVICE_FINGERPRINT: '@nexguard:device_fingerprint', // fingerprint hash (estável)
    DEVICE_REGISTERED: '@nexguard:device_registered',
    RAW_DEVICE_ID: '@nexguard:raw_device_id',           // ID bruto persistido (UUID fallback)
  };
  private readonly SECURE_OPTS = { keychainService: 'nexguard.raw_device_id' as const };
  private readonly SECURE_FINGERPRINT_KEY = 'nexguard:device_fingerprint_secure';
  private readonly FINGERPRINT_SALT = 'nexguard:v1';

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
    this.listeners.forEach(l => l(this.state));
  }

  subscribe(listener: (state: DeviceState) => void) {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter(l => l !== listener); };
  }

  getState() { return this.state; }

  /**
   * Pega um identificador estável do dispositivo:
   * - iOS: IDFV (por vendor) via expo-application
   * - Android: ANDROID_ID via expo-application
   * - Fallback: UUID salvo no SecureStore
   */
  private async getStableRawDeviceId(): Promise<string> {
    // 1) Tenta pegar um que o SO fornece
    try {
      if (Platform.OS === 'ios') {
        const idfv = await Application.getIosIdForVendorAsync?.();
        if (idfv) return idfv;
      } else if (Platform.OS === 'android') {
        const androidId = Application.getAndroidId(); // pode ser null em alguns devices
        if (androidId) return androidId;
      }
    } catch {
      // ignora, vamos para o fallback
    }

    // 2) Fallback: pega do SecureStore, ou cria/guarda um UUID
    try {
      let raw = await SecureStore.getItemAsync(this.STORAGE_KEYS.RAW_DEVICE_ID, this.SECURE_OPTS);
      if (!raw) {
        raw = uuidv4();
        await SecureStore.setItemAsync(this.STORAGE_KEYS.RAW_DEVICE_ID, raw, this.SECURE_OPTS);
      }
      return raw;
    } catch {
      // último fallback: AsyncStorage (menos seguro, mas melhor que nada)
      let raw = await AsyncStorage.getItem(this.STORAGE_KEYS.RAW_DEVICE_ID);
      if (!raw) {
        raw = uuidv4();
        await AsyncStorage.setItem(this.STORAGE_KEYS.RAW_DEVICE_ID, raw);
      }
      return raw;
    }
  }

  /**
   * Gera fingerprint estável (hash) baseado em um ID cru estável + escopo do app.
   * Sem timestamp, sem OS version, sem campos que mudam.
   */
  async generateFingerprint(): Promise<string> {
    if (this.state.fingerprint) return this.state.fingerprint;

    try {
      const secureFp = await SecureStore.getItemAsync(this.SECURE_FINGERPRINT_KEY, this.SECURE_OPTS);
      if (secureFp) {
        this.setState({ fingerprint: secureFp });
        await AsyncStorage.setItem(this.STORAGE_KEYS.DEVICE_FINGERPRINT, secureFp);
        return secureFp;
      }
    } catch {}

    const rawId = await this.getStableRawDeviceId();
    const toHash = `${this.FINGERPRINT_SALT}:${rawId}`;

    const fingerprint = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      toHash
    );

    try {
      await SecureStore.setItemAsync(this.SECURE_FINGERPRINT_KEY, fingerprint, this.SECURE_OPTS);
    } catch {}
    await AsyncStorage.setItem(this.STORAGE_KEYS.DEVICE_FINGERPRINT, fingerprint);
    this.setState({ fingerprint });
    return fingerprint;
  }

  async registerDevice(): Promise<void> {
    const isAuthenticated = await apiService.isAuthenticatedWithStorage();
    if (!isAuthenticated) throw new Error('User not authenticated');

    this.setState({ isLoading: true });

    try {
      const fingerprint = await this.generateFingerprint();

      let shouldRegister = true;
      try {
        const statusResp = await apiService.checkDeviceStatus({ device_fingerprint: fingerprint });
        const status: DeviceStatusResponse = ((statusResp as any)?.data ?? (statusResp as any)) as DeviceStatusResponse;
        // Se o backend não solicitar ação (sem modal ou modal.show === false), não precisamos registrar
        if (status && status.action && status.modal && status.modal.show === false) {
          shouldRegister = false;
        }
        // Se não houver ação definida mas não houver modal para exibir, assumimos que está OK
        if (status && !status.action && status.modal && status.modal.show === false) {
          shouldRegister = false;
        }
      } catch {
        // Se a checagem falhar, tentaremos registrar para garantir consistência
        shouldRegister = true;
      }

      if (!shouldRegister && this.state.isRegistered) {
        this.setState({ isLoading: false });
        return;
      }

      const now = new Date();

      const deviceData: CreateUserDeviceDto = {
        device_fingerprint: fingerprint,
        device_info: {
          model: Device.modelName || 'Unknown Device',
          platform: Platform.OS,
          os_version: String(Platform.Version ?? 'Unknown'),
          app_version: String(Application.nativeApplicationVersion ?? '1.0.0'),
          build_number: String(Application.nativeBuildVersion ?? '1'),
          timestamp: now.toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          timezone_offset: String(now.getTimezoneOffset()),
          locale: Intl.DateTimeFormat().resolvedOptions().locale,
          is_physical_device: Device.isDevice,
        },
        is_virtual_environment: !Device.isDevice,
        is_updating_device: false,
      };

      if (shouldRegister) {
        await apiService.createUserDevice(deviceData);
      }
      await notificationService.registerForPushNotifications();

      await AsyncStorage.setItem(this.STORAGE_KEYS.DEVICE_REGISTERED, 'true');

      this.setState({ isRegistered: true, isLoading: false });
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
        SecureStore.deleteItemAsync(this.STORAGE_KEYS.RAW_DEVICE_ID, this.SECURE_OPTS).catch(() => {}),
        SecureStore.deleteItemAsync(this.SECURE_FINGERPRINT_KEY, this.SECURE_OPTS).catch(() => {}),
      ]);

      this.setState({ fingerprint: null, isRegistered: false, isLoading: false });
    } catch (error) {
      this.setState({ isLoading: false });
      throw error;
    }
  }

  getDeviceInfo() {
    return {
      model: Device.modelName || 'Unknown Device',
      platform: Platform.OS,
      osVersion: String(Platform.Version ?? 'Unknown'),
      isVirtual: !Device.isDevice,
    };
  }
}

export const deviceService = new DeviceService();
