import { useSecurityForceWebSocket } from '@/hooks/useSecurityForceWebSocket';
import {
  NotificationPermissionStatus,
  notificationService
} from '@/services/NotificationService';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { useAuth } from './AuthContext';

interface NotificationContextData {
  isRegistered: boolean;
  pushToken: string | null;
  permissions: NotificationPermissionStatus | null;
  backendSynced: boolean;

  isRequestingPermissions: boolean;
  isRegistering: boolean;
  isUnregistering: boolean;
  isSendingTest: boolean;
  isClearingBadge: boolean;
  isSyncing: boolean;

  requestPermissions: () => Promise<NotificationPermissionStatus>;
  registerDevice: () => Promise<boolean>;
  unregisterDevice: () => Promise<void>;
  refreshStatus: () => Promise<void>;

  sendTestNotification: () => Promise<void>;
  clearBadge: () => Promise<void>;
  forceSyncWithBackend: () => Promise<boolean>;

  isInitialized: boolean;
  initializationError: string | null;

  onAlertStatusUpdate: (callback: (data: { alertId: string; newStatus: string; timestamp: string }) => void) => () => void;
  onNewAlert: (callback: (data: { alertId?: string; payload?: any }) => void) => () => void;
}

const NotificationContext = createContext<NotificationContextData>({} as NotificationContextData);

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [isRegistered, setIsRegistered] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<NotificationPermissionStatus | null>(null);
  const [backendSynced, setBackendSynced] = useState(false);

  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUnregistering, setIsUnregistering] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isClearingBadge, setIsClearingBadge] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [isInitialized, setIsInitialized] = useState(false);
  const [initializationError, setInitializationError] = useState<string | null>(null);
  const [userDisabledNotifications, setUserDisabledNotifications] = useState(false);

  const autoRegisterAttemptedRef = useRef(false);
  const syncIntervalRef = useRef<any | null>(null);
  const lastSyncAttemptRef = useRef(0);
  const alertStatusCallbacksRef = useRef<((data: { alertId: string; newStatus: string; timestamp: string }) => void)[]>([]);
  const newAlertCallbacksRef = useRef<((data: { alertId?: string; payload?: any }) => void)[]>([]);
  const processedRealtimeEventsRef = useRef<Set<string>>(new Set());

  const { user, isAuthenticated } = useAuth();
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const rememberProcessedEvent = useCallback((eventKey: string) => {
    processedRealtimeEventsRef.current.add(eventKey);

    if (processedRealtimeEventsRef.current.size > 200) {
      const entries = Array.from(processedRealtimeEventsRef.current);
      processedRealtimeEventsRef.current = new Set(entries.slice(entries.length - 120));
    }
  }, []);

  const processAlertStatusUpdate = useCallback((data: {
    alertId: string;
    newStatus: string;
    timestamp?: string;
    source: 'push' | 'websocket';
  }) => {
    if (!data.alertId || !data.newStatus) {
      return;
    }

    const eventKey = `status:${data.alertId}:${data.newStatus}`;

    if (data.source === 'push' && processedRealtimeEventsRef.current.has(eventKey)) {
      return;
    }

    rememberProcessedEvent(eventKey);

    const alertData = {
      alertId: data.alertId,
      newStatus: data.newStatus,
      timestamp: data.timestamp || new Date().toISOString(),
    };

    alertStatusCallbacksRef.current.forEach(callback => {
      try {
        callback(alertData);
      } catch {
        // Evita quebra de fluxo por callback externo.
      }
    });
  }, [rememberProcessedEvent]);

  const processNewAlert = useCallback((data: {
    alertId?: string;
    payload?: any;
    source: 'push' | 'websocket';
  }) => {
    const alertId = data.alertId ? String(data.alertId) : undefined;
    const eventKey = alertId ? `new:${alertId}` : '';

    if (data.source === 'push' && eventKey && processedRealtimeEventsRef.current.has(eventKey)) {
      return;
    }

    if (eventKey) {
      rememberProcessedEvent(eventKey);
    }

    const payload = {
      alertId,
      payload: data.payload,
    };

    newAlertCallbacksRef.current.forEach(callback => {
      try {
        callback(payload);
      } catch {
        // Evita quebra de fluxo por callback externo.
      }
    });
  }, [rememberProcessedEvent]);

  useSecurityForceWebSocket({
    enabled: !!isAuthenticated && user?.role === 'security_force',
    userId: user?.id,
    onNewAlert: (data) => {
      processNewAlert({
        alertId: data.alertId || data.alert?.id,
        payload: data.alert || data,
        source: 'websocket',
      });
    },
    onAlertStatusUpdate: (data) => {
      processAlertStatusUpdate({
        alertId: String(data.alertId || ''),
        newStatus: String(data.newStatus || ''),
        timestamp: data.timestamp,
        source: 'websocket',
      });
    },
  });

  const refreshStatus = useCallback(async () => {
    try {
      const platform = Platform.OS as 'ios' | 'android';
      const registrationStatus = notificationService.getRegistrationStatus();
      const currentPermissions = await Notifications.getPermissionsAsync();

      let permissionStatus: NotificationPermissionStatus = NotificationPermissionStatus.UNDETERMINED;

      if (platform === 'ios') {
        permissionStatus = currentPermissions.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED
          ? NotificationPermissionStatus.GRANTED
          : currentPermissions.ios?.status === Notifications.IosAuthorizationStatus.DENIED
            ? NotificationPermissionStatus.DENIED
            : NotificationPermissionStatus.UNDETERMINED;
      }

      setPermissions(permissionStatus);
      setIsRegistered(registrationStatus.isRegistered);
      setPushToken(registrationStatus.pushToken);
      setBackendSynced(registrationStatus.backendSynced);

    } catch (error: any) {
      setInitializationError(error instanceof Error ? error.message : 'Erro desconhecido');
    }
  }, []);

  const requestPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    if (isRequestingPermissions) {
      return permissions || NotificationPermissionStatus.UNDETERMINED;
    }

    try {
      setIsRequestingPermissions(true);
      const result = await notificationService.requestPermissions();

      if (result.granted) {
        setPermissions(NotificationPermissionStatus.GRANTED);
        return NotificationPermissionStatus.GRANTED;
      } else {
        setPermissions(NotificationPermissionStatus.DENIED);
        return NotificationPermissionStatus.DENIED;
      }
    } catch {
      setPermissions(NotificationPermissionStatus.DENIED);
      return NotificationPermissionStatus.DENIED;
    } finally {
      setIsRequestingPermissions(false);
    }
  }, [isRequestingPermissions, permissions]);

  const registerDevice = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      throw new Error('Sessão inválida. Faça login novamente.');
    }

    if (isRegistering) {
      throw new Error('Registro de notificações já em andamento.');
    }

    try {
      setIsRegistering(true);

      const permissionResult = await requestPermissions();
      if (permissionResult !== NotificationPermissionStatus.GRANTED) {
        throw new Error('Permissão de notificações não concedida.');
      }

      const token = await notificationService.registerForPushNotifications();
      if (!token) {
        throw new Error('Falha ao obter o push token. Verifique permissões e conexão.');
      }

      await refreshStatus();
      setUserDisabledNotifications(false);
      return true;
    } catch (error: any) {
      const message = error?.message || 'Falha ao registrar o dispositivo para notificações.';
      throw new Error(message);
    } finally {
      setIsRegistering(false);
    }
  }, [isAuthenticated, user, isRegistering, requestPermissions, refreshStatus]);

  const unregisterDevice = useCallback(async (): Promise<void> => {
    if (isUnregistering) {
      return;
    }

    try {
      setIsUnregistering(true);
      await notificationService.unregisterFromPushNotifications();
      setUserDisabledNotifications(true);
      await refreshStatus();
    } catch {
      // Erro silencioso
    } finally {
      setIsUnregistering(false);
    }
  }, [isUnregistering, refreshStatus]);

  const sendTestNotification = useCallback(async (): Promise<void> => {
    if (!isRegistered || isSendingTest) {
      return;
    }

    try {
      setIsSendingTest(true);
      await notificationService.sendLocalNotification({
        title: 'Teste de Notificação',
        body: 'Suas notificações estão funcionando corretamente!',
        data: { test: true }
      });
    } catch {
      // Erro silencioso
    } finally {
      setIsSendingTest(false);
    }
  }, [isRegistered, isSendingTest]);

  const clearBadge = useCallback(async (): Promise<void> => {
    if (isClearingBadge) {
      return;
    }

    try {
      setIsClearingBadge(true);
      await notificationService.clearBadge();
    } catch {
      // Erro silencioso
    } finally {
      setIsClearingBadge(false);
    }
  }, [isClearingBadge]);

  const forceSyncWithBackend = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      return false;
    }

    const now = Date.now();
    const MIN_SYNC_INTERVAL = 30000;

    if (now - lastSyncAttemptRef.current < MIN_SYNC_INTERVAL) {
      return false;
    }

    setIsSyncing(true);
    lastSyncAttemptRef.current = now;

    try {
      const success = await notificationService.forceSyncWithBackend();
      if (success) {
        setBackendSynced(true);
      }
      return success;
    } catch {
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        setIsInitialized(true);
        await refreshStatus();
      } catch (error: any) {
        setInitializationError(error instanceof Error ? error.message : 'Erro na inicialização');
        setIsInitialized(true);
      }
    };

    initializeNotifications();
  }, [refreshStatus]);

  useEffect(() => {
    if (!notificationService.isInitialized) {
      return;
    }

    const unsubscribe = notificationService.subscribe((state) => {
      setIsRegistered(state.isRegistered);
      setPushToken(state.pushToken);
      setBackendSynced(state.backendSynced);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleAutoRegistration = async () => {
      if (isRegistering || autoRegisterAttemptedRef.current || userDisabledNotifications) {
        return;
      }

      if (isAuthenticated && user) {
        const registrationStatus = notificationService.getRegistrationStatus();

        if (registrationStatus.pushToken && !registrationStatus.backendSynced) {
          autoRegisterAttemptedRef.current = true;
          await forceSyncWithBackend();
        }
      }
    };

    if (isInitialized) {
      handleAutoRegistration();
    }
  }, [isAuthenticated, user, isInitialized, isRegistering, userDisabledNotifications, forceSyncWithBackend]);

  useEffect(() => {
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current);
      syncIntervalRef.current = null;
    }

    if (isAuthenticated && user && isRegistered && !backendSynced) {
      syncIntervalRef.current = setInterval(async () => {
        await forceSyncWithBackend();
      }, 10 * 60 * 1000);
    }

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    };
  }, [isAuthenticated, user, isRegistered, backendSynced, forceSyncWithBackend]);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isAuthenticated && isRegistered && !backendSynced) {
        forceSyncWithBackend();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isAuthenticated, isRegistered, backendSynced, forceSyncWithBackend]);

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(notification => {
      const data = notification.request.content.data;

      if (data?.type === 'alert_status_update') {
        processAlertStatusUpdate({
          alertId: String(data.alertId || ''),
          newStatus: String(data.newStatus || ''),
          timestamp: String(data.timestamp || new Date().toISOString()),
          source: 'push',
        });
      }
      if (data?.type === 'new_alert' || data?.type === 'alert_nearby') {
        processNewAlert({
          alertId: data.alertId ? String(data.alertId) : undefined,
          payload: data?.alert || data,
          source: 'push',
        });
      }
    });

    return () => subscription.remove();
  }, [processAlertStatusUpdate, processNewAlert]);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data as any;
      const alertId = data?.alertId ? String(data.alertId) : '';
      if (alertId) {
        router.push(`/alert/${alertId}`);
        return;
      }

      const type = data?.type ? String(data.type) : '';
      if (type === 'tutor_invite') {
        router.push('/tutorados');
        return;
      }

      if (type === 'tutor_invite_response') {
        router.push('/tutors');
        return;
      }
    });
    return () => subscription.remove();
  }, []);

  const onAlertStatusUpdate = useCallback((callback: (data: { alertId: string; newStatus: string; timestamp: string }) => void) => {
    alertStatusCallbacksRef.current.push(callback);

    return () => {
      const index = alertStatusCallbacksRef.current.indexOf(callback);
      if (index > -1) {
        alertStatusCallbacksRef.current.splice(index, 1);
      }
    };
  }, []);

  const onNewAlert = useCallback((callback: (data: { alertId?: string; payload?: any }) => void) => {
    newAlertCallbacksRef.current.push(callback);
    return () => {
      const index = newAlertCallbacksRef.current.indexOf(callback);
      if (index > -1) {
        newAlertCallbacksRef.current.splice(index, 1);
      }
    };
  }, []);

  const contextValue: NotificationContextData = {
    isRegistered,
    pushToken,
    permissions,
    backendSynced,

    isRequestingPermissions,
    isRegistering,
    isUnregistering,
    isSendingTest,
    isClearingBadge,
    isSyncing,

    requestPermissions,
    registerDevice,
    unregisterDevice,
    refreshStatus,
    sendTestNotification,
    clearBadge,
    forceSyncWithBackend,

    isInitialized,
    initializationError,
    onAlertStatusUpdate,
    onNewAlert,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications deve ser usado dentro de NotificationProvider');
  }
  return context;
};

export default NotificationProvider;
