import { Alert as AlertModel, CreateAlertDto } from '@/types/api';
import { AudioRecorder, setAudioModeAsync } from 'expo-audio';
import { LocationObject } from 'expo-location';
import { router } from 'expo-router';
import { Linking, Alert as RNAlert } from 'react-native';
import { alertDeliveryService } from './AlertDeliveryService';
import { audioSyncService } from './AudioSyncService';
import { connectivityService } from './ConnectivityService';
import { locationService } from './LocationService';
import { apiService } from './api';

const EMERGENCY_NUMBER = '190';
const EMERGENCY_RECORDING_DURATION_SECONDS = 10;
const EMERGENCY_RECORDING_WAIT_MS =
  EMERGENCY_RECORDING_DURATION_SECONDS * 1000 + 400;

type RecordingStateListener = (isRecording: boolean) => void;

class EmergencyService {
  private recordingListeners = new Set<RecordingStateListener>();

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
      forDuration: EMERGENCY_RECORDING_DURATION_SECONDS,
    });

    this.notifyRecordingState(true);
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  private async captureAudioUri(
    recorder: AudioRecorder,
  ): Promise<string | undefined> {
    let status = recorder.getStatus();

    if (status.isRecording) {
      await this.wait(EMERGENCY_RECORDING_WAIT_MS);
      status = recorder.getStatus();
    }

    if (status.isRecording) {
      await recorder.stop();
      status = recorder.getStatus();
    }

    this.notifyRecordingState(false);

    return recorder.uri || status.url || undefined;
  }

  private async uploadAudioDirectly(
    serverAlertId: string,
    audioUri: string,
  ): Promise<void> {
    const fileName = `alert-${serverAlertId}-${Date.now()}.mp3`;
    await apiService.uploadAlertAudio(serverAlertId, audioUri, fileName);
  }

  private async handleOnlineAudio(
    clientAlertId: string,
    serverAlertId: string | undefined,
    recorder: AudioRecorder,
  ): Promise<void> {
    const audioUri = await this.captureAudioUri(recorder);
    if (!audioUri) {
      return;
    }

    if (serverAlertId) {
      try {
        await this.uploadAudioDirectly(serverAlertId, audioUri);
        return;
      } catch (error) {
        console.warn('Falha no upload direto do áudio de emergência:', error);
      }
    }

    await audioSyncService.queueAudio(clientAlertId, audioUri, serverAlertId);
  }

  private async handleOfflineAudio(
    clientAlertId: string,
    recorder: AudioRecorder,
  ): Promise<void> {
    const audioUri = await this.captureAudioUri(recorder);
    if (!audioUri) {
      return;
    }

    await audioSyncService.queueAudio(clientAlertId, audioUri);
  }

  private async triggerEmergencyOnline(
    location: LocationObject,
    recorder?: AudioRecorder,
    alertData?: CreateAlertDto,
  ): Promise<void> {
    const alertResult = await this.sendAlertOnline(location, alertData);

    if (recorder) {
      void this.handleOnlineAudio(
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
      void this.handleOfflineAudio(alertResult.clientAlertId, recorder).catch(
        (error) => {
          console.warn('Falha ao processar áudio de emergência (offline):', error);
        },
      );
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

      if (recorder) {
        await this.startRecordingAudio(recorder);
      }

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
