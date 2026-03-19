import { Alert as AlertModel, CreateAlertDto } from '@/types/api';
import { AudioRecorder, setAudioModeAsync } from 'expo-audio';
import { LocationObject } from 'expo-location';
import { Linking, Alert as RNAlert } from 'react-native';
import { alertDeliveryService } from './AlertDeliveryService';
import { locationService } from './LocationService';
import { apiService } from './api';

const EMERGENCY_NUMBER = '190';
const EMERGENCY_RECORDING_DURATION_SECONDS = 10;
const EMERGENCY_RECORDING_WAIT_MS =
  EMERGENCY_RECORDING_DURATION_SECONDS * 1000 + 500;

class EmergencyService {
  async sendAlert(location: LocationObject): Promise<{
    alert: AlertModel | null;
    queued: boolean;
    meshAttempted: boolean;
  }> {
    if (!location?.coords) {
      throw new Error('LOCALIZACAO_INDISPONIVEL');
    }

    const alertData: CreateAlertDto = {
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

    const result = await alertDeliveryService.submitAlert(alertData, {
      attemptMeshWhenOffline: true,
      enqueueOnFailure: true,
    });

    return {
      alert: result.alert,
      queued: result.queued,
      meshAttempted: result.meshAttempted,
    };
  }

  showEmergencyAlert(): void {
    RNAlert.alert(
      'EMERGÊNCIA ATIVADA',
      'Alerta urgente enviado às autoridades. Deseja também ligar para emergência?',
      [
        { text: 'Apenas Alerta', style: 'cancel' },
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
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  private async captureAndUploadAudio(
    alertId: string,
    recorder: AudioRecorder,
  ): Promise<void> {
    try {
      await this.wait(EMERGENCY_RECORDING_WAIT_MS);

      const status = recorder.getStatus();
      if (status.isRecording) {
        await recorder.stop();
      }

      const audioUri = recorder.uri || status.url;
      if (!audioUri) {
        console.warn('Audio URI não disponível para upload do alerta', alertId);
        return;
      }

      const fileName = `alert-${alertId}-${Date.now()}.mp3`;
      await apiService.uploadAlertAudio(alertId, audioUri, fileName);
    } catch (error: any) {
      console.error('Falha ao anexar áudio no alerta de emergência', {
        alertId,
        message: error?.message,
      });
    }
  }

  async triggerEmergency(
    recorder?: AudioRecorder,
    providedLocation?: LocationObject | null,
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

      if (recorder) {
        await this.startRecordingAudio(recorder);
      }

      const alertResult = await this.sendAlert(location);

      if (alertResult.alert?.id && recorder) {
        void this.captureAndUploadAudio(alertResult.alert.id, recorder);
      }

      if (alertResult.alert?.id) {
        this.showEmergencyAlert();
      } else {
        this.showEmergencyQueuedAlert(alertResult.meshAttempted);
      }
    } catch {
      this.showAlertError();
    }
  }
}

export const emergencyService = new EmergencyService();
