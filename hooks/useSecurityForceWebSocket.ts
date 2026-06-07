import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

type NewAlertEvent = {
  alertId?: string;
  alert?: any;
  timestamp?: string;
};

type AlertStatusUpdatedEvent = {
  alertId: string;
  newStatus: string;
  alert?: any;
  timestamp?: string;
};

export type AudioChunkEvent = {
  alertId: string;
  url: string;
  chunkIndex: number;
  isLastChunk: boolean;
  timestamp?: string;
};

type UseSecurityForceWebSocketParams = {
  enabled: boolean;
  userId?: string;
  onNewAlert?: (event: NewAlertEvent) => void;
  onAlertStatusUpdate?: (event: AlertStatusUpdatedEvent) => void;
  onAudioChunkReceived?: (event: AudioChunkEvent) => void;
};

type SocketLike = {
  connected: boolean;
  on(event: string, callback: (...args: any[]) => void): void;
  emit(event: string, payload?: any): void;
  disconnect(): void;
};

const STORAGE_KEYS = {
  TOKEN: '@nexguard:token',
};

function getWebSocketBaseUrl(): string {
  const envApiUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

  if (envApiUrl) {
    try {
      const url = new URL(envApiUrl);
      const basePath = url.pathname.replace(/\/api\/?$/, '');
      let host = url.host;

      if (__DEV__ && Platform.OS === 'android') {
        host = host.replace('localhost', '10.0.2.2');
      }

      return `${url.protocol}//${host}${basePath}`;
    } catch {
      // Fallback abaixo
    }
  }

  if (__DEV__ && Platform.OS === 'android') {
    return 'http://10.0.2.2:4000';
  }

  return __DEV__ ? 'http://localhost:4000' : 'https://your-production-api.com';
}

export function useSecurityForceWebSocket({
  enabled,
  userId,
  onNewAlert,
  onAlertStatusUpdate,
  onAudioChunkReceived,
}: UseSecurityForceWebSocketParams) {
  const socketRef = useRef<SocketLike | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const disableLogKeyRef = useRef<string | null>(null);
  const onNewAlertRef = useRef(onNewAlert);
  const onAlertStatusUpdateRef = useRef(onAlertStatusUpdate);
  const onAudioChunkReceivedRef = useRef(onAudioChunkReceived);
  const [isConnected, setIsConnected] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    onNewAlertRef.current = onNewAlert;
  }, [onNewAlert]);

  useEffect(() => {
    onAlertStatusUpdateRef.current = onAlertStatusUpdate;
  }, [onAlertStatusUpdate]);

  useEffect(() => {
    onAudioChunkReceivedRef.current = onAudioChunkReceived;
  }, [onAudioChunkReceived]);

  const clearPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  const disconnect = useCallback(() => {
    clearPingInterval();

    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    setIsConnected(false);
    setIsRegistered(false);
  }, [clearPingInterval]);

  const connect = useCallback(async () => {
    if (!enabled || !userId || socketRef.current?.connected) {
      return;
    }

    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
      const { io } = await import('socket.io-client');
      const baseUrl = getWebSocketBaseUrl();

      socketRef.current = io(`${baseUrl}/notifications`, {
        path: '/socket.io',
        transports: ['polling', 'websocket'],
        upgrade: true,
        timeout: 15000,
        forceNew: true,
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: 20,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
        auth: {
          token: token || undefined,
        },
      });

      const socket = socketRef.current;

      socket.on('connect', () => {
        setIsConnected(true);
        setIsRegistered(false);
        socket.emit('register-security-force', { userId });
      });

      socket.on('connection-established', () => {
        socket.emit('register-security-force', { userId });
      });

      socket.on('security-force-registered', (data: { socketId?: string; timestamp?: string }) => {
        setIsRegistered(true);
        clearPingInterval();
        pingIntervalRef.current = setInterval(() => {
          if (socket.connected) {
            socket.emit('ping');
          }
        }, 30000);
      });

      socket.on('security-force-registration-error', (data: { error?: string; timestamp?: string }) => {
        setIsRegistered(false);
      });

      socket.on('new-alert-nearby', (data: NewAlertEvent) => {
        onNewAlertRef.current?.(data);
      });

      socket.on('alert-status-updated', (data: AlertStatusUpdatedEvent) => {
        onAlertStatusUpdateRef.current?.(data);
      });

      socket.on('audio_chunk_received', (data: AudioChunkEvent) => {
        onAudioChunkReceivedRef.current?.(data);
      });

      socket.on('disconnect', (reason: string) => {
        setIsConnected(false);
        setIsRegistered(false);
        clearPingInterval();
      });

      socket.on('connect_error', (error: unknown) => {
        setIsConnected(false);
      });
    } catch {
      setIsConnected(false);
      setIsRegistered(false);
    }
  }, [enabled, userId, clearPingInterval]);

  useEffect(() => {
    if (!enabled || !userId) {
      const disableKey = `${String(enabled)}:${String(!!userId)}`;
      if (disableLogKeyRef.current !== disableKey) {
        disableLogKeyRef.current = disableKey;
      }
      disconnect();
      return;
    }

    disableLogKeyRef.current = null;
    connect();

    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        connect();
      }
    });

    return () => {
      appStateSubscription.remove();
      disconnect();
    };
  }, [enabled, userId, connect, disconnect]);

  return {
    isConnected,
    isRegistered,
  };
}
