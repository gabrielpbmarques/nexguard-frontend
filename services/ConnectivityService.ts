import { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';

export interface ConnectivitySnapshot {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  connectionType: NetInfoStateType;
  updatedAt: number;
}

type ConnectivityListener = (snapshot: ConnectivitySnapshot) => void;

class ConnectivityService {
  private snapshot: ConnectivitySnapshot = {
    isConnected: null,
    isInternetReachable: null,
    connectionType: NetInfoStateType.unknown,
    updatedAt: Date.now(),
  };

  private listeners = new Set<ConnectivityListener>();

  getSnapshot(): ConnectivitySnapshot {
    return this.snapshot;
  }

  updateFromNetInfo(state: NetInfoState): ConnectivitySnapshot {
    this.snapshot = {
      isConnected: state.isConnected ?? null,
      isInternetReachable: state.isInternetReachable ?? null,
      connectionType: state.type,
      updatedAt: Date.now(),
    };

    for (const listener of this.listeners) {
      listener(this.snapshot);
    }

    return this.snapshot;
  }

  subscribe(listener: ConnectivityListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  hasInternetAccess(snapshot: ConnectivitySnapshot = this.snapshot): boolean {
    if (snapshot.isInternetReachable !== null) {
      return snapshot.isInternetReachable;
    }

    return snapshot.isConnected === true;
  }
}

export const connectivityService = new ConnectivityService();