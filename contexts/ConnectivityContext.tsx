import NetInfo, { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';
import React, {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { alertDeliveryService } from '@/services/AlertDeliveryService';
import { audioSyncService } from '@/services/AudioSyncService';
import {
    connectivityService,
    ConnectivitySnapshot,
} from '@/services/ConnectivityService';

interface ConnectivityContextData extends ConnectivitySnapshot {
  hasConnectivity: boolean;
  refreshConnectivity: () => Promise<void>;
}

interface ConnectivityProviderProps {
  children: ReactNode;
}

const ConnectivityContext = createContext<ConnectivityContextData>(
  {} as ConnectivityContextData,
);

export const ConnectivityProvider: React.FC<ConnectivityProviderProps> = ({
  children,
}) => {
  const [snapshot, setSnapshot] = useState<ConnectivitySnapshot>(
    connectivityService.getSnapshot(),
  );
  const wasOnlineRef = useRef<boolean>(
    connectivityService.hasInternetAccess(snapshot),
  );

  const updateSnapshot = useCallback((state: NetInfoState) => {
    const nextSnapshot = connectivityService.updateFromNetInfo(state);
    const hasConnectivity = connectivityService.hasInternetAccess(nextSnapshot);

    setSnapshot(nextSnapshot);

    if (hasConnectivity && !wasOnlineRef.current) {
      void alertDeliveryService.flushPendingAlerts();
      void audioSyncService.syncPendingAudios();
    }

    wasOnlineRef.current = hasConnectivity;
  }, []);

  const refreshConnectivity = useCallback(async () => {
    const netState = await NetInfo.fetch();
    updateSnapshot(netState);
  }, [updateSnapshot]);

  useEffect(() => {
    void refreshConnectivity();

    const unsubscribe = NetInfo.addEventListener(updateSnapshot);

    return () => {
      unsubscribe();
    };
  }, [refreshConnectivity, updateSnapshot]);

  const contextValue = useMemo(
    () => ({
      ...snapshot,
      hasConnectivity: connectivityService.hasInternetAccess(snapshot),
      refreshConnectivity,
    }),
    [refreshConnectivity, snapshot],
  );

  return (
    <ConnectivityContext.Provider value={contextValue}>
      {children}
    </ConnectivityContext.Provider>
  );
};

export const useConnectivity = (): ConnectivityContextData => {
  const context = useContext(ConnectivityContext);

  if (!context) {
    throw new Error(
      'useConnectivity must be used within an ConnectivityProvider',
    );
  }

  return context;
};

export type { NetInfoStateType };
