import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { alertDeliveryService } from './AlertDeliveryService';
import { connectivityService } from './ConnectivityService';
import { apiService } from './api';

const AUDIO_STORAGE_KEY = '@nexguard:audio:pending';
const CHUNK_STORAGE_KEY = '@nexguard:audio:chunks:pending';
const MAX_BACKOFF_MS = 5 * 60 * 1000;
const BASE_BACKOFF_MS = 5 * 1000;

export interface PendingAudio {
  clientAlertId: string;
  serverAlertId?: string;
  fileUri: string;
  createdAt: number;
  attempts: number;
  nextRetryAt: number;
  lastError?: string;
}

export interface PendingAudioChunk {
  clientAlertId: string;
  serverAlertId?: string;
  fileUri: string;
  chunkIndex: number;
  isLastChunk: boolean;
  createdAt: number;
  attempts: number;
  nextRetryAt: number;
  lastError?: string;
}

class AudioSyncService {
  private syncInFlight: Promise<void> | null = null;
  private chunkSyncInFlight: Promise<void> | null = null;

  constructor() {
    alertDeliveryService.addListener(this.onAlertSynced.bind(this));
  }

  async queueAudio(
    clientAlertId: string,
    fileUri: string,
    serverAlertId?: string
  ): Promise<void> {
    const safeUri = await this.moveToPermanentStorage(fileUri, clientAlertId);

    const pendingAudio: PendingAudio = {
      clientAlertId,
      serverAlertId,
      fileUri: safeUri,
      createdAt: Date.now(),
      attempts: 0,
      nextRetryAt: Date.now(),
    };

    await this.upsertPendingAudio(pendingAudio);

    if (serverAlertId) {
      void this.syncPendingAudios();
    }
  }

  async queueAudioChunk(
    clientAlertId: string,
    fileUri: string,
    chunkIndex: number,
    isLastChunk: boolean,
    serverAlertId?: string,
  ): Promise<void> {
    const safeUri = await this.moveToPermanentStorage(
      fileUri,
      `${clientAlertId}-chunk-${chunkIndex}`,
    );

    const pendingChunk: PendingAudioChunk = {
      clientAlertId,
      serverAlertId,
      fileUri: safeUri,
      chunkIndex,
      isLastChunk,
      createdAt: Date.now(),
      attempts: 0,
      nextRetryAt: Date.now(),
    };

    await this.upsertPendingChunk(pendingChunk);

    if (serverAlertId) {
      void this.syncPendingChunks();
    }
  }

  private async onAlertSynced(clientAlertId: string, serverAlertId: string): Promise<void> {
    // Update legacy audio queue
    const queue = await this.getPendingAudios();
    const item = queue.find((a) => a.clientAlertId === clientAlertId);
    
    if (item) {
      item.serverAlertId = serverAlertId;
      item.nextRetryAt = Date.now();
      await this.savePendingAudios(queue);
      void this.syncPendingAudios();
    }

    // Update chunks queue
    const chunks = await this.getPendingChunks();
    let updated = false;
    for (const chunk of chunks) {
      if (chunk.clientAlertId === clientAlertId && !chunk.serverAlertId) {
        chunk.serverAlertId = serverAlertId;
        chunk.nextRetryAt = Date.now();
        updated = true;
      }
    }

    if (updated) {
      await this.savePendingChunks(chunks);
      void this.syncPendingChunks();
    }
  }

  async syncPendingAudios(): Promise<void> {
    if (this.syncInFlight) {
      return this.syncInFlight;
    }

    this.syncInFlight = this.doSyncPendingAudios();

    try {
      await this.syncInFlight;
    } finally {
      this.syncInFlight = null;
    }
  }

  async syncPendingChunks(): Promise<void> {
    if (this.chunkSyncInFlight) {
      return this.chunkSyncInFlight;
    }

    this.chunkSyncInFlight = this.doSyncPendingChunks();

    try {
      await this.chunkSyncInFlight;
    } finally {
      this.chunkSyncInFlight = null;
    }
  }

  private async doSyncPendingAudios(): Promise<void> {
    const hasInternet = connectivityService.hasInternetAccess();

    if (!hasInternet) {
      return;
    }

    const queue = await this.getPendingAudios();
    if (!queue.length) {
      return;
    }

    const now = Date.now();
    const nextQueue: PendingAudio[] = [];

    for (const pending of queue) {
      if (pending.nextRetryAt > now) {
        nextQueue.push(pending);
        continue;
      }

      if (!pending.serverAlertId) {
        nextQueue.push(pending);
        continue;
      }

      try {
        const file = new File(pending.fileUri);

        if (!file.exists) {
          continue;
        }

        const fileName = `alert-${pending.serverAlertId}-${Date.now()}.mp3`;
        await apiService.uploadAlertAudio(pending.serverAlertId, pending.fileUri, fileName);

        try {
          file.delete();
        } catch (e) {
          console.warn('Failed to clean up alert audio file:', e);
        }
      } catch (error: any) {
        const attempts = pending.attempts + 1;
        const backoff = Math.min(BASE_BACKOFF_MS * 2 ** attempts, MAX_BACKOFF_MS);

        nextQueue.push({
          ...pending,
          attempts,
          nextRetryAt: Date.now() + backoff,
          lastError: error?.message || 'Falha ao fazer upload de áudio',
        });
      }
    }

    await this.savePendingAudios(nextQueue);
  }

  private async doSyncPendingChunks(): Promise<void> {
    const hasInternet = connectivityService.hasInternetAccess();

    if (!hasInternet) {
      return;
    }

    const queue = await this.getPendingChunks();
    if (!queue.length) {
      return;
    }

    // Sort by chunkIndex to send in order
    queue.sort((a, b) => a.chunkIndex - b.chunkIndex);

    const now = Date.now();
    const nextQueue: PendingAudioChunk[] = [];

    for (const pending of queue) {
      if (pending.nextRetryAt > now) {
        nextQueue.push(pending);
        continue;
      }

      if (!pending.serverAlertId) {
        nextQueue.push(pending);
        continue;
      }

      try {
        const file = new File(pending.fileUri);

        if (!file.exists) {
          continue;
        }

        const fileName = `alert-${pending.serverAlertId}-chunk-${pending.chunkIndex}.mp3`;
        await apiService.uploadAlertAudioChunk(
          pending.serverAlertId,
          pending.fileUri,
          fileName,
          pending.chunkIndex,
          pending.isLastChunk,
        );

        try {
          file.delete();
        } catch (e) {
          console.warn('Failed to clean up audio chunk file:', e);
        }
      } catch (error: any) {
        const attempts = pending.attempts + 1;
        const backoff = Math.min(BASE_BACKOFF_MS * 2 ** attempts, MAX_BACKOFF_MS);

        nextQueue.push({
          ...pending,
          attempts,
          nextRetryAt: Date.now() + backoff,
          lastError: error?.message || 'Falha ao fazer upload de chunk de áudio',
        });
      }
    }

    await this.savePendingChunks(nextQueue);
  }

  private async moveToPermanentStorage(sourceUri: string, clientAlertId: string): Promise<string> {
    const alertsDir = new Directory(Paths.document, 'alerts');

    if (!alertsDir.exists) {
      alertsDir.create();
    }

    const filename = `audio-${clientAlertId}.mp3`;
    const destFile = new File(alertsDir, filename);

    try {
      new File(sourceUri).copy(destFile);

      return destFile.uri;
    } catch (e) {
      console.error('Failed to copy audio file to permanent storage:', e);
      return sourceUri;
    }
  }

  // --- Legacy audio queue (full recordings) ---

  private async getPendingAudios(): Promise<PendingAudio[]> {
    try {
      const raw = await AsyncStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw) as PendingAudio[];
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed;
    } catch {
      return [];
    }
  }

  private async upsertPendingAudio(pending: PendingAudio): Promise<void> {
    const queue = await this.getPendingAudios();
    const nextQueue = queue.filter(
      (item) => item.clientAlertId !== pending.clientAlertId,
    );

    nextQueue.push(pending);
    await this.savePendingAudios(nextQueue);
  }

  private async savePendingAudios(queue: PendingAudio[]): Promise<void> {
    await AsyncStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(queue));
  }

  // --- Chunk audio queue ---

  private async getPendingChunks(): Promise<PendingAudioChunk[]> {
    try {
      const raw = await AsyncStorage.getItem(CHUNK_STORAGE_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw) as PendingAudioChunk[];
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed;
    } catch {
      return [];
    }
  }

  private async upsertPendingChunk(pending: PendingAudioChunk): Promise<void> {
    const queue = await this.getPendingChunks();
    const nextQueue = queue.filter(
      (item) =>
        !(item.clientAlertId === pending.clientAlertId && item.chunkIndex === pending.chunkIndex),
    );

    nextQueue.push(pending);
    await this.savePendingChunks(nextQueue);
  }

  private async savePendingChunks(queue: PendingAudioChunk[]): Promise<void> {
    await AsyncStorage.setItem(CHUNK_STORAGE_KEY, JSON.stringify(queue));
  }
}

export const audioSyncService = new AudioSyncService();
