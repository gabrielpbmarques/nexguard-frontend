import { CreateAlertDto } from '@/types/api';
import { AudioRecorder, setAudioModeAsync } from 'expo-audio';
import { LocationObject } from 'expo-location';
import { Alert, Linking } from 'react-native';
import { locationService } from './LocationService';
import { apiService } from './api';

const EMERGENCY_NUMBER = '190';

class EmergencyService {
  async sendAlert(location: LocationObject): Promise<void> {
    const alertData: CreateAlertDto = {
      latitude: location?.coords.latitude!,
      longitude: location?.coords.longitude!,
      alertDetails: {
        type: 'urgente',
        life_in_danger: true,
        people_in_danger: true,
        criminal_is_present: false,
        more_details: location ? 'Alerta de emergência ativado' : 'Alerta de emergência ativado (localização aproximada)'
      },
      reporterType: 'victim',
    };
    await apiService.createAlert(alertData);
  }

  showEmergencyAlert(): void {
    Alert.alert(
      'EMERGÊNCIA ATIVADA',
      'Alerta urgente enviado às autoridades. Deseja também ligar para emergência?',
      [
        { text: 'Apenas Alerta', style: 'cancel' },
        {
          text: 'Ligar Também',
          style: 'destructive',
          onPress: () => {
            Linking.openURL('tel:190').catch(() => {
              Alert.alert('Erro', 'Não foi possível fazer a ligação', [{ text: 'OK' }], { type: 'error' });
            });
          }
        }
      ],
      { type: 'emergency' }
    );
  }

  showAlertError(): void {
    Alert.alert(
      'Erro no Alerta',
      'Não foi possível enviar o alerta. Deseja ligar diretamente para emergência?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Ligar Agora',
          style: 'destructive',
          onPress: () => {
            Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => {
              Alert.alert('Erro', 'Não foi possível fazer a ligação', [{ text: 'OK' }], { type: 'error' });
            });
          }
        }
      ],
      { type: 'error' }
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
      forDuration: 10000,
    });
  }

  async triggerEmergency(recorder: AudioRecorder): Promise<void> {
    try {
      const location = await locationService.getCurrentLocation();

      await this.startRecordingAudio(recorder);
      await this.sendAlert(location!);
      this.showEmergencyAlert();
    } catch {
      this.showAlertError();
    }
  }
}

export const emergencyService = new EmergencyService();
