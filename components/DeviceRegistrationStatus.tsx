import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { NexguardColors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/Button';

interface DeviceRegistrationStatusProps {
  onRegisterPress?: () => void;
}

export const DeviceRegistrationStatus: React.FC<DeviceRegistrationStatusProps> = ({
  onRegisterPress
}) => {
  const { isRegisteringDevice, showDeviceModal } = useAuth();
  const [hasError, setHasError] = useState(false);

  if (isRegisteringDevice) {
    return null;
  }

  const handleRegister = async () => {
    try {
      setHasError(false);
      if (onRegisterPress) {
        onRegisterPress();
      } else {
        Alert.alert(
          'Sucesso!',
          'Dispositivo registrado com sucesso.',
          [{ text: 'OK' }],
          { type: 'success' }
        );
      }
    } catch (error: any) {
      console.error('Erro ao registrar dispositivo:', error);
      setHasError(true);
      Alert.alert(
        'Erro no Registro',
        error.message || 'Ocorreu um erro ao registrar o dispositivo. Tente novamente.',
        [{ text: 'OK' }],
        { type: 'error' }
      );
    }
  };

  return (
    showDeviceModal && (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>🔐 Segurança do Dispositivo</Text>
          <Text style={styles.message}>
            Para sua segurança, precisamos registrar este dispositivo.
          </Text>

          {hasError && (
            <Text style={styles.errorMessage}>
              ❌ Erro no registro. Tente novamente.
            </Text>
          )}

          {isRegisteringDevice ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={NexguardColors.primary} />
              <Text style={styles.loadingText}>Registrando dispositivo...</Text>
            </View>
          ) : (
            <Button
              title="Registrar Dispositivo"
              onPress={handleRegister}
              variant="primary"
              size="medium"
              style={styles.button}
            />
          )}
        </View>
      </View>
    )
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.warning + '20',
    borderWidth: 1,
    borderColor: NexguardColors.warning,
    borderRadius: 12,
    padding: 16,
    margin: 16,
  },
  content: {
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  errorMessage: {
    fontSize: 16,
    color: NexguardColors.error,
    textAlign: 'center',
    marginBottom: 12,
    fontWeight: '500',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginLeft: 8,
  },
  button: {
    minWidth: 160,
  },
});
