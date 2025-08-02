import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import { DeviceInfoDto } from '../types/api';

class DeviceService {
  async generateDeviceFingerprint(): Promise<string> {
    try {
      const deviceInfo = await this.getDeviceInfo();
      const fingerprintData = `${deviceInfo.model}-${deviceInfo.platform}-${deviceInfo.os_version}-${deviceInfo.build_number}`;
      
      const digest = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        fingerprintData
      );
      
      return digest;
    } catch (error) {
      const fallbackData = `${Platform.OS}-${Date.now()}-${Math.random()}`;
      const digest = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        fallbackData
      );
      return digest;
    }
  }

  async getDeviceInfo(): Promise<DeviceInfoDto> {
    const now = new Date();
    
    return {
      model: Device.modelName || Device.deviceName || 'Unknown',
      platform: Platform.OS,
      os_version: Device.osVersion || 'Unknown',
      app_version: Application.nativeApplicationVersion || '1.0.0',
      build_number: Application.nativeBuildVersion || '1',
      timestamp: now.toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timezone_offset: now.getTimezoneOffset().toString(),
      locale: Intl.DateTimeFormat().resolvedOptions().locale,
      is_physical_device: Device.isDevice,
    };
  }

  getDeviceType(): 'android' | 'ios' | 'web' {
    // Retornar baseado na plataforma, não no tipo de dispositivo
    if (Platform.OS === 'ios') {
      return 'ios';
    } else if (Platform.OS === 'android') {
      return 'android';
    } else {
      return 'web';
    }
  }

  getDeviceName(): string {
    const deviceType = this.getDeviceType();
    const model = Device.modelName || Device.deviceName || 'Unknown Device';
    return `${model} (${deviceType})`;
  }

  isVirtualEnvironment(): boolean {
    return !Device.isDevice;
  }
}

export const deviceService = new DeviceService();
