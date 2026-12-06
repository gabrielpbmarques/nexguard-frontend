import { Alert as AlertModel, CreateAlertDto } from '@/types/api';
import { Alert as RNAlert } from '@/utils/alert';
import { AudioRecorder, setAudioModeAsync } from 'expo-audio';
import { LocationObject } from 'expo-location';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { alertDeliveryService } from './AlertDeliveryService';
import { audioSyncService } from './AudioSyncService';
import { connectivityService } from './ConnectivityService';
import { locationService } from './LocationService';
import { apiService } from './api';

const EMERGENCY_NUMBER = '190';
const CHUNK_DURATION_SECONDS = 4;
const MAX_CHUNKS = 15; // Max 60 seconds of recording

type RecordingStateListener = (isRecording: boolean) => void;

class EmergencyService {
  private recordingListeners = new Set<RecordingStateListener>();
  private isChunkRecording = false;
  private chunkAbortController: AbortController | null = null;

  private notifyRecordingState(isRecording: boolean): void {
    for (const listener of this.recordingListeners) {
      listener(isRecording);
    }
  }

  subscribeRecordingState(listener: RecordingStateListener): () => void {
    this.recordingListeners.add(listener);

    return () => {
      this.recordingListeners.delete(listener);
    };
  }
  private buildEmergencyAlert(location: LocationObject): CreateAlertDto {
    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      alertDetails: {
        type: 'urgente',
        life_in_danger: true,
        people_in_danger: true,
        criminal_is_present: false,
        more_details: 'Alerta de emergência ativado',
      },
      reporterType: 'victim',
    };
  }

  private async sendAlertOnline(location: LocationObject, alertData?: CreateAlertDto): Promise<{
    alert: AlertModel | null;
    clientAlertId: string;
    queued: boolean;
    meshAttempted: boolean;
  }> {
    let payload = alertData ? alertData : this.buildEmergencyAlert(location);

    const result = await alertDeliveryService.submitAlert(payload, {
      attemptMeshWhenOffline: false,
      enqueueOnFailure: true,
    });

    return {
      alert: result.alert,
      clientAlertId: result.clientAlertId,
      queued: result.queued,
      meshAttempted: result.meshAttempted,
    };
  }

  private async sendAlertOffline(location: LocationObject, alertData?: CreateAlertDto): Promise<{
    alert: AlertModel | null;
    clientAlertId: string;
    queued: boolean;
    meshAttempted: boolean;
  }> {
    const payload = alertData ? alertData : this.buildEmergencyAlert(location);

    const result = await alertDeliveryService.submitAlert(payload, {
      attemptMeshWhenOffline: true,
      enqueueOnFailure: true,
    });

    return {
      alert: result.alert,
      clientAlertId: result.clientAlertId,
      queued: result.queued,
      meshAttempted: result.meshAttempted,
    };
  }

  showEmergencyAlert(): void {
    RNAlert.alert(
      'EMERGÊNCIA ATIVADA',
      'Alerta urgente enviado às autoridades. Deseja também ligar para emergência?',
      [
        {
          text: 'Apenas Alerta',
          style: 'cancel',
          onPress: () => {
            router.push('/');
          }
        },
        {
          text: 'Ligar Também',
          style: 'destructive',
          onPress: () => {
            Linking.openURL('tel:190').catch(() => {
              RNAlert.alert(
                'Erro',
                'Não foi possível fazer a ligação',
                [{ text: 'OK' }],
                { type: 'error' },
              );
            });
            router.push('/');
          },
        },
      ],
      { type: 'emergency' },
    );
  }

  showEmergencyQueuedAlert(meshAttempted: boolean): void {
    const message = meshAttempted
      ? 'Alerta retransmitido via rede mesh e salvo para sincronizacao automatica quando houver internet. Deseja tambem ligar para emergencia?'
      : 'Sem internet no momento. O alerta foi salvo e sera enviado automaticamente quando houver cobertura de rede. Deseja tambem ligar para emergencia?';

    RNAlert.alert(
      'EMERGENCIA REGISTRADA',
      message,
      [
        { text: 'Apenas Alerta', style: 'cancel' },
        {
          text: 'Ligar Tambem',
          style: 'destructive',
          onPress: () => {
            Linking.openURL('tel:190').catch(() => {
              RNAlert.alert(
                'Erro',
                'Nao foi possivel fazer a ligacao',
                [{ text: 'OK' }],
                { type: 'error' },
              );
            });
          },
        },
      ],
      { type: 'warning' },
    );
  }

  showAlertError(): void {
    RNAlert.alert(
      'Erro no Alerta',
      'Não foi possível enviar o alerta. Deseja ligar diretamente para emergência?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Ligar Agora',
          style: 'destructive',
          onPress: () => {
            Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => {
              RNAlert.alert(
                'Erro',
                'Não foi possível fazer a ligação',
                [{ text: 'OK' }],
                { type: 'error' },
              );
            });
          },
        },
      ],
      { type: 'error' },
    );
  }

  showLocationUnavailableError(): void {
    RNAlert.alert(
      'Localização indisponível',
      'Não foi possível obter coordenadas do dispositivo. Verifique a permissão de localização e tente novamente.',
      [{ text: 'OK' }],
      { type: 'warning' },
    );
  }

  async startRecordingAudio(recorder: AudioRecorder): Promise<void> {
    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: true,
      allowsBackgroundRecording: true,
    });

    await recorder.prepareToRecordAsync();

    recorder.record({
      forDuration: CHUNK_DURATION_SECONDS,
    });

    this.notifyRecordingState(true);
  }

  stopChunkedRecording(): void {
    if (this.chunkAbortController) {
      this.chunkAbortController.abort();
      this.chunkAbortController = null;
    }
    this.isChunkRecording = false;
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  private async captureChunkUri(
    recorder: AudioRecorder,
  ): Promise<string | undefined> {
    let status = recorder.getStatus();

    // Wait for the recording to finish (chunk duration + safety margin)
    const waitMs = CHUNK_DURATION_SECONDS * 1000 + 400;
    if (status.isRecording) {
      await this.wait(waitMs);
      status = recorder.getStatus();
    }

    if (status.isRecording) {
      await recorder.stop();
      status = recorder.getStatus();
    }

    return recorder.uri || status.url || undefined;
  }

  private async uploadChunkDirectly(
    serverAlertId: string,
    audioUri: string,
    chunkIndex: number,
    isLastChunk: boolean,
  ): Promise<void> {
    const fileName = `alert-${serverAlertId}-chunk-${chunkIndex}.mp3`;
    await apiService.uploadAlertAudioChunk(
      serverAlertId,
      audioUri,
      fileName,
      chunkIndex,
      isLastChunk,
    );
  }

  private async handleChunkedRecording(
    clientAlertId: string,
    serverAlertId: string | undefined,
    recorder: AudioRecorder,
  ): Promise<void> {
    this.isChunkRecording = true;
    this.chunkAbortController = new AbortController();
    const abortSignal = this.chunkAbortController.signal;

    try {
      for (let chunkIndex = 0; chunkIndex < MAX_CHUNKS; chunkIndex++) {
        if (abortSignal.aborted) {
          break;
        }

        // Prepare and start recording for this chunk
        await setAudioModeAsync({
          playsInSilentMode: true,
          allowsRecording: true,
          allowsBackgroundRecording: true,
        });

        await recorder.prepareToRecordAsync();
        recorder.record({ forDuration: CHUNK_DURATION_SECONDS });
        this.notifyRecordingState(true);

        // Wait for chunk to complete
        const audioUri = await this.captureChunkUri(recorder);
        if (!audioUri) {
          continue;
        }

        const isLastChunk = abortSignal.aborted || chunkIndex === MAX_CHUNKS - 1;
        const hasConnectivity = connectivityService.hasInternetAccess();

        if (hasConnectivity && serverAlertId) {
          try {
            await this.uploadChunkDirectly(serverAlertId, audioUri, chunkIndex, isLastChunk);
          } catch (error) {
            console.warn(`Falha no upload direto do chunk ${chunkIndex}:`, error);
            await audioSyncService.queueAudioChunk(
              clientAlertId,
              audioUri,
              chunkIndex,
              isLastChunk,
              serverAlertId,
            );
          }
        } else {
          // Offline: queue for later upload
          await audioSyncService.queueAudioChunk(
            clientAlertId,
            audioUri,
            chunkIndex,
            isLastChunk,
            serverAlertId,
          );
        }

        if (isLastChunk) {
          break;
        }
      }
    } catch (error) {
      console.warn('Erro no loop de gravação chunked:', error);
    } finally {
      this.isChunkRecording = false;
      this.chunkAbortController = null;
      this.notifyRecordingState(false);
    }
  }

  private async triggerEmergencyOnline(
    location: LocationObject,
    recorder?: AudioRecorder,
    alertData?: CreateAlertDto,
  ): Promise<void> {
    const alertResult = await this.sendAlertOnline(location, alertData);

    if (recorder) {
      void this.handleChunkedRecording(
        alertResult.clientAlertId,
        alertResult.alert?.id,
        recorder,
      ).catch((error) => {
        console.warn('Falha ao processar áudio de emergência (online):', error);
      });
    }

    if (alertResult.alert?.id) {
      this.showEmergencyAlert();
      return;
    }

    this.showEmergencyQueuedAlert(alertResult.meshAttempted);
  }

  private async triggerEmergencyOffline(
    location: LocationObject,
    recorder?: AudioRecorder,
    alertData?: CreateAlertDto,
  ): Promise<void> {
    const alertResult = await this.sendAlertOffline(location, alertData);

    if (recorder) {
      void this.handleChunkedRecording(
        alertResult.clientAlertId,
        undefined,
        recorder,
      ).catch((error) => {
        console.warn('Falha ao processar áudio de emergência (offline):', error);
      });
    }

    this.showEmergencyQueuedAlert(alertResult.meshAttempted);
  }

  async triggerEmergency(
    recorder?: AudioRecorder,
    providedLocation?: LocationObject | null,
    alertData?: Partial<CreateAlertDto>,
  ): Promise<void> {
    try {
      const location =
        providedLocation ||
        (await locationService.getCurrentLocation('emergency')) ||
        (await locationService.getLastKnownLocation());

      if (!location?.coords) {
        this.showLocationUnavailableError();
        return;
      }

      if (alertData) {
        alertData.latitude = location.coords.latitude;
        alertData.longitude = location.coords.longitude;
      }

      // Note: we no longer start a single recording here.
      // handleChunkedRecording handles its own record loops.

      const hasConnectivity = connectivityService.hasInternetAccess();

      if (hasConnectivity) {
        await this.triggerEmergencyOnline(location, recorder, alertData as CreateAlertDto);
      } else {
        await this.triggerEmergencyOffline(location, recorder, alertData as CreateAlertDto);
      }
    } catch {
      this.showAlertError();
    }
  }
}

export const emergencyService = new EmergencyService();
