import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { NexguardColors } from '../constants/Colors';
import { DeviceStatusResponse } from '../types/api';

interface DeviceModalProps {
  visible: boolean;
  deviceStatus: DeviceStatusResponse | null;
  isLoading: boolean;
  onAction: (action: 'link' | 'reactivate' | 'cancel') => void | Promise<void>;
}

export const DeviceModal: React.FC<DeviceModalProps> = ({
  visible,
  deviceStatus,
  isLoading,
  onAction,
}) => {
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (visible) {
      setErrorMessage(null);
    }
  }, [visible]);
  if (!deviceStatus || !deviceStatus.modal.show) {
    return null;
  }

  const getIconName = () => {
    if (errorMessage) return 'alert-circle-outline';
    switch (deviceStatus.action) {
      case 'require_device_link':
        return 'phone-portrait-outline';
      case 'require_device_reactivation':
        return 'refresh-circle-outline';
      case 'require_device_replacement':
        return 'swap-horizontal-outline';
      default:
        return 'phone-portrait-outline';
    }
  };

  const handlePrimaryAction = async () => {
    if (errorMessage) return onAction('cancel');
    const action = deviceStatus.action === 'require_device_reactivation' ? 'reactivate' : 'link';
    try {
      await Promise.resolve(onAction(action));
    } catch (e: any) {
      const msg = (e?.message ?? String(e)) as string;
      if (/dispositivo ativo/i.test(msg)) {
        setErrorMessage('Você já possui um dispositivo ativo. Desvincule o dispositivo atual antes de registrar um novo.');
      } else {
        setErrorMessage('Não foi possível concluir a ação. Tente novamente ou gerencie seu dispositivo.');
      }
    }
  };

  const handleSecondaryAction = () => {
    onAction('cancel');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={[
            styles.iconContainer,
            errorMessage && styles.iconContainerError,
          ]}>
            <Ionicons
              name={getIconName()}
              size={64}
              color={errorMessage ? NexguardColors.error : NexguardColors.primary}
            />
          </View>

          <Text style={styles.title}>
            {errorMessage ? 'Não foi possível registrar o dispositivo' : (deviceStatus.modal.title || 'Vincular Dispositivo')}
          </Text>

          <Text style={styles.message}>
            {errorMessage || deviceStatus.modal.message || 'Para sua segurança, precisamos vincular este dispositivo à sua conta.'}
          </Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.primaryButton, isLoading && styles.disabledButton]}
              onPress={handlePrimaryAction}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={NexguardColors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {errorMessage ? 'OK' : (deviceStatus.modal.primaryButton || 'Vincular Dispositivo')}
                </Text>
              )}
            </TouchableOpacity>

            {(!errorMessage && deviceStatus.modal.secondaryButton) && (
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleSecondaryAction}
                disabled={isLoading}
              >
                <Text style={styles.secondaryButtonText}>
                  {deviceStatus.modal.secondaryButton}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${NexguardColors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainerError: {
    backgroundColor: NexguardColors.errorLight,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  message: {
    fontSize: 18,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 12,
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: NexguardColors.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  disabledButton: {
    backgroundColor: NexguardColors.gray400,
  },
  primaryButtonText: {
    color: NexguardColors.white,
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    minHeight: 56,
  },
  secondaryButtonText: {
    color: NexguardColors.gray600,
    fontSize: 18,
    fontWeight: '500',
  },
});
