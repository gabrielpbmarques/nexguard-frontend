import { Alert as AlertModel, CreateAlertDto } from '@/types/api';
import { AudioRecorder, setAudioModeAsync } from 'expo-audio';
import { LocationObject } from 'expo-location';
import { Linking, Alert as RNAlert } from 'react-native';
import { locationService } from './LocationService';
import { apiService } from './api';

const EMERGENCY_NUMBER = '190';
const EMERGENCY_RECORDING_DURATION_SECONDS = 10;
const EMERGENCY_RECORDING_WAIT_MS =
  EMERGENCY_RECORDING_DURATION_SECONDS * 1000 + 500;

class EmergencyService {
  async sendAlert(location: LocationObject): Promise<AlertModel | null> {
    const alertData: CreateAlertDto = {
      latitude: location?.coords.latitude!,
      longitude: location?.coords.longitude!,
      alertDetails: {
        type: 'urgente',
        life_in_danger: true,
        people_in_danger: true,
        criminal_is_present: false,
        more_details: location
          ? 'Alerta de emergência ativado'
          : 'Alerta de emergência ativado (localização aproximada)',
      },
      reporterType: 'victim',
    };

    const response = await apiService.createAlert(alertData);
    return ((response as any).data || response || null) as AlertModel | null;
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

  async triggerEmergency(recorder?: AudioRecorder): Promise<void> {
    try {
      const location = await locationService.getCurrentLocation();

      if (recorder) {
        await this.startRecordingAudio(recorder);
      }

      const createdAlert = await this.sendAlert(location!);

      if (createdAlert?.id && recorder) {
        void this.captureAndUploadAudio(createdAlert.id, recorder);
      }

      this.showEmergencyAlert();
    } catch {
      this.showAlertError();
    }
  }
}

export const emergencyService = new EmergencyService();
