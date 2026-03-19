import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { v4 as uuidv4 } from 'uuid';

import { Alert as AlertModel, CreateAlertDto } from '@/types/api';

import { apiService } from './api';

const STORAGE_KEY = '@nexguard:alerts:pending';
const MAX_BACKOFF_MS = 5 * 60 * 1000;
const BASE_BACKOFF_MS = 5 * 1000;

export interface PendingAlert {
  id: string;
  clientAlertId: string;
  data: CreateAlertDto;
  createdAt: number;
  attempts: number;
  nextRetryAt: number;
  lastError?: string;
  meshAttempted: boolean;
}

export interface AlertDeliveryResult {
  alert: AlertModel | null;
  clientAlertId: string;
  queued: boolean;
  meshAttempted: boolean;
  sentViaApi: boolean;
}

type MeshSender = (alertData: CreateAlertDto) => Promise<void>;

class AlertDeliveryService {
  private meshSender: MeshSender | null = null;
  private connectivityUnsubscribe: (() => void) | null = null;
  private flushInFlight: Promise<number> | null = null;

  setMeshSender(sender: MeshSender | null): void {
    this.meshSender = sender;
  }

  startConnectivityMonitoring(): void {
    if (this.connectivityUnsubscribe) {
      return;
    }

    this.connectivityUnsubscribe = NetInfo.addEventListener((state) => {
      const hasInternet = !!state.isConnected?.valueOf();
      if (hasInternet) {
        void this.flushPendingAlerts();
      }
    });
  }

  stopConnectivityMonitoring(): void {
    if (!this.connectivityUnsubscribe) {
      return;
    }

    this.connectivityUnsubscribe();
    this.connectivityUnsubscribe = null;
  }

  async submitAlert(
    alertData: CreateAlertDto,
    options: {
      attemptMeshWhenOffline?: boolean;
      enqueueOnFailure?: boolean;
    } = {},
  ): Promise<AlertDeliveryResult> {
    const attemptMeshWhenOffline = options.attemptMeshWhenOffline ?? true;
    const enqueueOnFailure = options.enqueueOnFailure ?? true;
    const clientAlertId = alertData.clientAlertId || uuidv4();
    const payload: CreateAlertDto = {
      ...alertData,
      clientAlertId,
    };

    const netState = await NetInfo.fetch();
    const hasInternet = !!netState.isConnected?.valueOf();

    if (hasInternet) {
      try {
        const created = await this.sendToApi(payload);
        await this.removePendingByClientAlertId(clientAlertId);

        return {
          alert: created,
          clientAlertId,
          queued: false,
          meshAttempted: false,
          sentViaApi: true,
        };
      } catch (error: any) {
        const shouldQueue =
          enqueueOnFailure && this.isRecoverableError(error?.message || '');

        if (!shouldQueue) {
          throw error;
        }

        const pending = this.buildPendingAlert(payload, clientAlertId, false, error?.message);
        await this.upsertPendingAlert(pending);

        return {
          alert: null,
          clientAlertId,
          queued: true,
          meshAttempted: false,
          sentViaApi: false,
        };
      }
    }

    let meshAttempted = false;
    if (attemptMeshWhenOffline) {
      meshAttempted = await this.trySendViaMesh(payload);
    }

    if (enqueueOnFailure) {
      const pending = this.buildPendingAlert(payload, clientAlertId, meshAttempted);
      await this.upsertPendingAlert(pending);
    }

    return {
      alert: null,
      clientAlertId,
      queued: enqueueOnFailure,
      meshAttempted,
      sentViaApi: false,
    };
  }

  async handleIncomingMeshPayload(payload: string | CreateAlertDto): Promise<void> {
    const parsedPayload = this.parseMeshPayload(payload);
    if (!parsedPayload) {
      return;
    }

    const clientAlertId = parsedPayload.clientAlertId || uuidv4();
    const normalizedPayload: CreateAlertDto = {
      ...parsedPayload,
      clientAlertId,
    };

    const netState = await NetInfo.fetch();
    const hasInternet = !!netState.isConnected?.valueOf();

    if (!hasInternet) {
      const pending = this.buildPendingAlert(normalizedPayload, clientAlertId, true);
      await this.upsertPendingAlert(pending);
      return;
    }

    try {
      await this.sendToApi(normalizedPayload);
      await this.removePendingByClientAlertId(clientAlertId);
    } catch (error: any) {
      const pending = this.buildPendingAlert(
        normalizedPayload,
        clientAlertId,
        true,
        error?.message,
      );
      await this.upsertPendingAlert(pending);
    }
  }

  async flushPendingAlerts(): Promise<number> {
    if (this.flushInFlight) {
      return this.flushInFlight;
    }

    this.flushInFlight = this.doFlushPendingAlerts();

    try {
      return await this.flushInFlight;
    } finally {
      this.flushInFlight = null;
    }
  }

  private async doFlushPendingAlerts(): Promise<number> {
    const netState = await NetInfo.fetch();
    const hasInternet = !!netState.isConnected?.valueOf();

    if (!hasInternet) {
      return 0;
    }

    const queue = await this.getPendingAlerts();
    if (!queue.length) {
      return 0;
    }

    const now = Date.now();
    const nextQueue: PendingAlert[] = [];
    let sentCount = 0;

    for (const pending of queue) {
      if (pending.nextRetryAt > now) {
        nextQueue.push(pending);
        continue;
      }

      try {
        await this.sendToApi(pending.data);
        sentCount += 1;
      } catch (error: any) {
        const attempts = pending.attempts + 1;
        const backoff = Math.min(BASE_BACKOFF_MS * 2 ** attempts, MAX_BACKOFF_MS);

        nextQueue.push({
          ...pending,
          attempts,
          nextRetryAt: Date.now() + backoff,
          lastError: error?.message || 'Falha ao sincronizar alerta pendente',
        });
      }
    }

    await this.savePendingAlerts(nextQueue);
    return sentCount;
  }

  private async trySendViaMesh(alertData: CreateAlertDto): Promise<boolean> {
    if (!this.meshSender) {
      return false;
    }

    try {
      await this.meshSender(alertData);
      return true;
    } catch (error) {
      console.warn('Falha no envio mesh, alerta continuará em fila local', error);
      return false;
    }
  }

  private parseMeshPayload(payload: string | CreateAlertDto): CreateAlertDto | null {
    try {
      if (typeof payload === 'string') {
        return JSON.parse(payload) as CreateAlertDto;
      }

      return payload;
    } catch (error) {
      console.error('Payload mesh inválido recebido', error);
      return null;
    }
  }

  private async sendToApi(alertData: CreateAlertDto): Promise<AlertModel | null> {
    const response = await apiService.createAlert(alertData);
    return ((response as any).data || response || null) as AlertModel | null;
  }

  private isRecoverableError(message: string): boolean {
    const normalized = message.toLowerCase();

    return (
      normalized.includes('network') ||
      normalized.includes('conexao') ||
      normalized.includes('conexão') ||
      normalized.includes('timeout') ||
      normalized.includes('fetch') ||
      normalized.includes('failed')
    );
  }

  private buildPendingAlert(
    data: CreateAlertDto,
    clientAlertId: string,
    meshAttempted: boolean,
    lastError?: string,
  ): PendingAlert {
    return {
      id: uuidv4(),
      clientAlertId,
      data,
      createdAt: Date.now(),
      attempts: 0,
      nextRetryAt: Date.now(),
      lastError,
      meshAttempted,
    };
  }

  private async getPendingAlerts(): Promise<PendingAlert[]> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw) as PendingAlert[];
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed;
    } catch (error) {
      console.error('Falha ao carregar fila de alertas pendentes', error);
      return [];
    }
  }

  private async upsertPendingAlert(pendingAlert: PendingAlert): Promise<void> {
    const queue = await this.getPendingAlerts();
    const nextQueue = queue.filter(
      (item) => item.clientAlertId !== pendingAlert.clientAlertId,
    );

    nextQueue.push(pendingAlert);
    await this.savePendingAlerts(nextQueue);
  }

  private async removePendingByClientAlertId(clientAlertId: string): Promise<void> {
    const queue = await this.getPendingAlerts();
    const nextQueue = queue.filter((item) => item.clientAlertId !== clientAlertId);

    if (nextQueue.length !== queue.length) {
      await this.savePendingAlerts(nextQueue);
    }
  }

  private async savePendingAlerts(queue: PendingAlert[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Falha ao salvar fila de alertas pendentes', error);
    }
  }
}

export const alertDeliveryService = new AlertDeliveryService();
