import { CreateAlertDto } from '@/types/api';
import { Alert, Linking } from 'react-native';
import { locationService } from './LocationService';
import { apiService } from './api';

class EmergencyService {
  async triggerEmergency(): Promise<void> {
    const EMERGENCY_NUMBER = '41992596888';
    try {
      const location = await locationService.getCurrentLocation();
      const alertData: CreateAlertDto = {
        latitude: location?.coords.latitude || -15.7942,
        longitude: location?.coords.longitude || -47.8822,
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
    } catch (error: any) {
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
  }
}

export const emergencyService = new EmergencyService();
