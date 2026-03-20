import { NexguardColors } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { useMesh } from '@/contexts/MeshContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const BLUETOOTH_GRANTED_STORAGE_KEY_PREFIX = '@nexguard:bluetooth:granted:';

type PermissionKey =
  | 'notifications'
  | 'location_precise'
  | 'location_background'
  | 'bluetooth'
  | 'camera'
  | 'microphone';

type PermissionState = 'queued' | 'granted' | 'denied' | 'blocked';

type PermissionItem = {
  key: PermissionKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  critical: boolean;
};

type PermissionRuntimeItem = PermissionItem & {
  state: PermissionState;
  canAskAgain: boolean;
};

const PERMISSIONS: PermissionItem[] = [
  {
    key: 'notifications',
    label: 'Notificacoes',
    icon: 'notifications-outline',
    critical: false,
  },
  {
    key: 'location_precise',
    label: 'Localizacao precisa',
    icon: 'location-outline',
    critical: true,
  },
  {
    key: 'location_background',
    label: 'Localizacao em segundo plano',
    icon: 'navigate-circle-outline',
    critical: true,
  },
  {
    key: 'bluetooth',
    label: 'Bluetooth (rede mesh)',
    icon: 'bluetooth-outline',
    critical: false,
  },
  {
    key: 'camera',
    label: 'Camera (lanterna SOS)',
    icon: 'camera-outline',
    critical: false,
  },
  {
    key: 'microphone',
    label: 'Microfone (audio SOS)',
    icon: 'mic-outline',
    critical: false,
  },
];

function mapStatus(
  granted: boolean,
  canAskAgain: boolean,
): Pick<PermissionRuntimeItem, 'state' | 'canAskAgain'> {
  if (granted) {
    return { state: 'granted', canAskAgain: true };
  }

  if (!canAskAgain) {
    return { state: 'blocked', canAskAgain: false };
  }

  return { state: 'queued', canAskAgain: true };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('Timeout de permissao excedido'));
    }, timeoutMs);

    promise
      .then((result) => {
        clearTimeout(timeoutId);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
}

export function PermissionOnboardingDialog() {
  const { isAuthenticated, user, showDeviceModal } = useAuth();
  const { requestPermissions: requestNotifications } = useNotifications();
  const { setupBridgefy } = useMesh();

  const [items, setItems] = useState<PermissionRuntimeItem[]>(
    PERMISSIONS.map((item) => ({ ...item, state: 'queued', canAskAgain: true })),
  );
  const [isRunning, setIsRunning] = useState(false);
  const [activePermissionKey, setActivePermissionKey] = useState<PermissionKey | null>(
    null,
  );
  const [dismissedThisSession, setDismissedThisSession] = useState(false);

  const bridgefyStartedRef = useRef(false);

  const hasPendingPermissions = useMemo(
    () => items.some((item) => item.state !== 'granted'),
    [items],
  );

  const hasDeniedPermissions = useMemo(
    () => items.some((item) => item.state === 'denied' || item.state === 'blocked'),
    [items],
  );

  const isVisible =
    isAuthenticated && !showDeviceModal && !dismissedThisSession && hasPendingPermissions;

  const storageKeyForBluetooth = useMemo(
    () => `${BLUETOOTH_GRANTED_STORAGE_KEY_PREFIX}${user?.id || 'anonymous'}`,
    [user?.id],
  );

  const ensureBridgefyIfPossible = useCallback(async () => {
    if (!user?.id || bridgefyStartedRef.current) {
      return;
    }

    const bluetooth = items.find((item) => item.key === 'bluetooth');
    if (bluetooth?.state !== 'granted') {
      return;
    }

    try {
      await withTimeout(setupBridgefy(user.id), 12000);
      bridgefyStartedRef.current = true;
    } catch (error) {
      console.warn('Falha ao iniciar Bridgefy apos concessao de permissao', error);
    }
  }, [items, setupBridgefy, user?.id]);

  const checkBluetoothStatus = useCallback(async () => {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 31) {
        const [scan, connect] = await Promise.all([
          PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN),
          PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT),
        ]);

        return {
          granted: scan && connect,
          canAskAgain: true,
        };
      }

      const fineLocation = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );

      return {
        granted: fineLocation,
        canAskAgain: true,
      };
    }

    const persisted = await AsyncStorage.getItem(storageKeyForBluetooth);
    return {
      granted: persisted === 'true',
      canAskAgain: true,
    };
  }, [storageKeyForBluetooth]);

  const evaluatePermissions = useCallback(async () => {
    if (!isAuthenticated) {
      setItems(PERMISSIONS.map((item) => ({ ...item, state: 'queued', canAskAgain: true })));
      return;
    }

    const [notif, foreground, background, bluetooth, camera, microphone] =
      await Promise.all([
        Notifications.getPermissionsAsync(),
        Location.getForegroundPermissionsAsync(),
        Location.getBackgroundPermissionsAsync(),
        checkBluetoothStatus(),
        (async () => {
          try {
            const moduleName = 'expo-camera';
            const cameraModule: any = await import(moduleName as any);
            if (typeof cameraModule?.getCameraPermissionsAsync === 'function') {
              return cameraModule.getCameraPermissionsAsync();
            }
            if (cameraModule?.Camera?.getCameraPermissionsAsync) {
              return cameraModule.Camera.getCameraPermissionsAsync();
            }
          } catch {
            // Keep queued so user can continue even without camera package available at runtime.
          }

          return { granted: false, canAskAgain: true, status: 'undetermined' as const };
        })(),
        getRecordingPermissionsAsync(),
      ]);

    setItems([
      {
        ...PERMISSIONS[0],
        ...mapStatus(notif.status === 'granted', notif.canAskAgain),
      },
      {
        ...PERMISSIONS[1],
        ...mapStatus(foreground.status === 'granted', foreground.canAskAgain),
      },
      {
        ...PERMISSIONS[2],
        ...mapStatus(background.status === 'granted', background.canAskAgain),
      },
      {
        ...PERMISSIONS[3],
        ...mapStatus(bluetooth.granted, bluetooth.canAskAgain),
      },
      {
        ...PERMISSIONS[4],
        ...mapStatus(camera.status === 'granted', camera.canAskAgain),
      },
      {
        ...PERMISSIONS[5],
        ...mapStatus(microphone.status === 'granted', microphone.canAskAgain),
      },
    ]);
  }, [checkBluetoothStatus, isAuthenticated]);

  useEffect(() => {
    evaluatePermissions().catch((error) => {
      console.warn('Falha ao avaliar permissoes', error);
    });
  }, [evaluatePermissions]);

  useEffect(() => {
    if (!isAuthenticated) {
      setDismissedThisSession(false);
      setIsRunning(false);
      setActivePermissionKey(null);
      bridgefyStartedRef.current = false;
      return;
    }

    ensureBridgefyIfPossible().catch(() => {
      // Sem throw para nao impactar o onboarding de permissoes.
    });
  }, [ensureBridgefyIfPossible, isAuthenticated]);

  const updatePermissionState = useCallback((key: PermissionKey, nextState: PermissionState) => {
    setItems((previous) =>
      previous.map((item) => (item.key === key ? { ...item, state: nextState } : item)),
    );
  }, []);

  const requestBluetooth = useCallback(async (): Promise<{ granted: boolean; canAskAgain: boolean }> => {
    if (!user?.id) {
      return { granted: false, canAskAgain: true };
    }

    if (Platform.OS === 'android') {
      if (Platform.Version >= 31) {
        const permissions: any[] = [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
        ];
        
        if (Platform.Version >= 33) {
          permissions.push('android.permission.NEARBY_WIFI_DEVICES');
        }

        const result = await PermissionsAndroid.requestMultiple(permissions);

        const granted =
          result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED &&
          result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;

        const canAskAgain =
          result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN &&
          result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;

        if (!granted) {
          return { granted, canAskAgain };
        }
      } else {
        const locationPermission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );

        if (locationPermission !== PermissionsAndroid.RESULTS.GRANTED) {
          return {
            granted: false,
            canAskAgain: locationPermission !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
          };
        }
      }
    }

    if (Platform.OS === 'ios') {
      try {
        const { BleManager } = await import('react-native-ble-plx');
        const manager = new BleManager();
        
        let currentState = await manager.state();
        if (currentState === 'Unknown') {
          await new Promise<void>((resolve) => {
            const subscription = manager.onStateChange((state) => {
              if (state !== 'Unknown') {
                subscription.remove();
                resolve();
              }
            }, true);
            setTimeout(() => {
              subscription.remove();
              resolve();
            }, 6000);
          });
          currentState = await manager.state();
        }
        
        manager.destroy();

        if (currentState === 'Unauthorized' || currentState === 'Unsupported') {
          return { granted: false, canAskAgain: true };
        }
      } catch (e) {
        console.warn('Error checking iOS Bluetooth state:', e);
      }
    }

    try {
      await withTimeout(setupBridgefy(user.id), 12000);
      bridgefyStartedRef.current = true;
      await AsyncStorage.setItem(storageKeyForBluetooth, 'true');
      return { granted: true, canAskAgain: true };
    } catch {
      return { granted: false, canAskAgain: true };
    }
  }, [setupBridgefy, storageKeyForBluetooth, user?.id]);

  const requestCamera = useCallback(async () => {
    try {
      const moduleName = 'expo-camera';
      const cameraModule: any = await import(moduleName as any);
      if (typeof cameraModule?.requestCameraPermissionsAsync === 'function') {
        return cameraModule.requestCameraPermissionsAsync();
      }
      if (cameraModule?.Camera?.requestCameraPermissionsAsync) {
        return cameraModule.Camera.requestCameraPermissionsAsync();
      }
    } catch {
      return { status: 'denied' as const, canAskAgain: false };
    }

    return { status: 'denied' as const, canAskAgain: true };
  }, []);

  const requestPermissionByKey = useCallback(
    async (key: PermissionKey): Promise<{ granted: boolean; canAskAgain: boolean }> => {
      if (key === 'notifications') {
        const result = await requestNotifications();
        return {
          granted: result === 'granted',
          canAskAgain: true,
        };
      }

      if (key === 'location_precise') {
        const result = await Location.requestForegroundPermissionsAsync();
        return {
          granted: result.status === 'granted',
          canAskAgain: result.canAskAgain,
        };
      }

      if (key === 'location_background') {
        const result = await Location.requestBackgroundPermissionsAsync();

        return {
          granted: result.status === 'granted',
          canAskAgain: result.canAskAgain,
        };
      }

      if (key === 'bluetooth') {
        return requestBluetooth();
      }

      if (key === 'camera') {
        const result = await requestCamera();
        return {
          granted: result.status === 'granted',
          canAskAgain: result.canAskAgain,
        };
      }

      if (key === 'microphone') {
        const result = await requestRecordingPermissionsAsync();
        return {
          granted: result.status === 'granted',
          canAskAgain: result.canAskAgain,
        };
      }

      return { granted: false, canAskAgain: false };
    },
    [requestBluetooth, requestCamera, requestNotifications],
  );

  const startSequentialRequest = useCallback(async () => {
    if (isRunning) {
      return;
    }

    setDismissedThisSession(false);
    setIsRunning(true);

    const currentItems = [...items];
    try {
      for (const item of currentItems) {
        if (item.state === 'granted') {
          continue;
        }

        setActivePermissionKey(item.key);
        updatePermissionState(item.key, 'queued');

        const result = await requestPermissionByKey(item.key);
        if (result.granted) {
          updatePermissionState(item.key, 'granted');
        } else {
          updatePermissionState(item.key, result.canAskAgain ? 'denied' : 'blocked');
        }
      }
    } finally {
      setActivePermissionKey(null);
      setIsRunning(false);
      await evaluatePermissions();
    }
  }, [evaluatePermissions, isRunning, items, requestPermissionByKey, updatePermissionState]);

  const onContinueWithLimitations = useCallback(() => {
    setDismissedThisSession(true);
  }, []);

  const onOpenSettings = useCallback(() => {
    Linking.openSettings().catch(() => {
      console.warn('Nao foi possivel abrir as configuracoes do sistema');
    });
  }, []);

  const renderStatusIcon = useCallback(
    (item: PermissionRuntimeItem) => {
      if (activePermissionKey === item.key && isRunning) {
        return <ActivityIndicator size="small" color={NexguardColors.info} />;
      }

      if (item.state === 'granted') {
        return <Ionicons name="checkmark-circle" size={22} color={NexguardColors.success} />;
      }

      if (item.state === 'denied' || item.state === 'blocked') {
        return <Ionicons name="close-circle" size={22} color={NexguardColors.error} />;
      }

      return <Ionicons name="time-outline" size={22} color={NexguardColors.warning} />;
    },
    [activePermissionKey, isRunning],
  );

  return (
    <Modal visible={isVisible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <Text style={styles.title}>Permissoes essenciais do Nexguard</Text>
          <Text style={styles.subtitle}>
            Para operar com confianca em situacoes de emergencia, habilite as permissoes abaixo.
            Elas serao solicitadas em sequencia.
          </Text>

          <FlatList
            data={items}
            keyExtractor={(item) => item.key}
            scrollEnabled={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const criticalLabel = item.critical ? 'Obrigatoria' : 'Recomendada';
              return (
                <View style={styles.row}>
                  <View style={styles.rowLeft}>
                    <Ionicons name={item.icon} size={20} color={NexguardColors.secondary} />
                    <View>
                      <Text style={styles.rowTitle}>{item.label}</Text>
                      <Text style={styles.rowSubtitle}>{criticalLabel}</Text>
                    </View>
                  </View>
                  <View style={styles.rowStatus}>{renderStatusIcon(item)}</View>
                </View>
              );
            }}
          />

          <Pressable
            style={[styles.primaryButton, isRunning && styles.disabledButton]}
            disabled={isRunning}
            onPress={startSequentialRequest}
          >
            <Text style={styles.primaryButtonText}>
              {isRunning ? 'Solicitando permissoes...' : 'Iniciar solicitacoes'}
            </Text>
          </Pressable>

          {hasDeniedPermissions && !isRunning && (
            <Pressable style={styles.secondaryButton} onPress={onOpenSettings}>
              <Text style={styles.secondaryButtonText}>Abrir configuracoes do sistema</Text>
            </Pressable>
          )}

          {!isRunning && (
            <Pressable style={styles.ghostButton} onPress={onContinueWithLimitations}>
              <Text style={styles.ghostButtonText}>Continuar com limitacoes</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    backgroundColor: NexguardColors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: NexguardColors.gray200,
  },
  title: {
    color: NexguardColors.secondary,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: NexguardColors.gray700,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  listContent: {
    gap: 10,
    marginBottom: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: NexguardColors.gray200,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: NexguardColors.gray100,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rowTitle: {
    color: NexguardColors.secondary,
    fontWeight: '700',
    fontSize: 14,
  },
  rowSubtitle: {
    color: NexguardColors.gray600,
    fontSize: 12,
    marginTop: 2,
  },
  rowStatus: {
    width: 24,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: NexguardColors.primary,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: NexguardColors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: NexguardColors.white,
  },
  secondaryButtonText: {
    color: NexguardColors.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  ghostButton: {
    marginTop: 10,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ghostButtonText: {
    color: NexguardColors.gray700,
    fontSize: 13,
    fontWeight: '600',
  },
});
