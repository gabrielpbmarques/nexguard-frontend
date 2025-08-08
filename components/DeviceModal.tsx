import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NexguardColors } from '../constants/Colors';
import { DeviceStatusResponse } from '../types/api';

interface DeviceModalProps {
  visible: boolean;
  deviceStatus: DeviceStatusResponse | null;
  isLoading: boolean;
  onAction: (action: 'link' | 'reactivate' | 'cancel') => void;
}

export const DeviceModal: React.FC<DeviceModalProps> = ({
  visible,
  deviceStatus,
  isLoading,
  onAction,
}) => {
  console.log('🎭 DeviceModal props:', { visible, deviceStatus, isLoading });
  
  if (!deviceStatus || !deviceStatus.modal.show) {
    console.log('❌ DeviceModal returning null:', { 
      hasDeviceStatus: !!deviceStatus, 
      modalShow: deviceStatus?.modal?.show 
    });
    return null;
  }
  
  console.log('✅ DeviceModal will render');

  const getIconName = () => {
    switch (deviceStatus.action) {
      case 'require_device_link':
        return 'phone-portrait-outline';
      case 'require_device_reactivation':
        return 'refresh-outline';
      default:
        return 'alert-circle-outline';
    }
  };

  const getPrimaryAction = (): 'link' | 'reactivate' => {
    return deviceStatus.action === 'require_device_reactivation' ? 'reactivate' : 'link';
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.iconContainer}>
            <Ionicons
              name={getIconName()}
              size={48}
              color={NexguardColors.primary}
            />
          </View>

          <Text style={styles.title}>
            {deviceStatus.modal.title}
          </Text>

          <Text style={styles.message}>
            {deviceStatus.modal.message}
          </Text>

          {deviceStatus.device && (
            <View style={styles.deviceInfo}>
              <Text style={styles.deviceLabel}>Dispositivo:</Text>
              <Text style={styles.deviceName}>{deviceStatus.device.name}</Text>
              <Text style={styles.deviceDate}>
                Último uso: {new Date(deviceStatus.device.last_used).toLocaleDateString('pt-BR')}
              </Text>
            </View>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={() => onAction(getPrimaryAction())}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {deviceStatus.modal.primaryButton}
                </Text>
              )}
            </TouchableOpacity>

            {deviceStatus.modal.secondaryButton && (
              <TouchableOpacity
                style={[styles.button, styles.secondaryButton]}
                onPress={() => onAction('cancel')}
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
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${NexguardColors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  deviceInfo: {
    backgroundColor: NexguardColors.background,
    borderRadius: 8,
    padding: 12,
    width: '100%',
    marginBottom: 20,
  },
  deviceLabel: {
    fontSize: 12,
    color: NexguardColors.gray600,
    marginBottom: 4,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '500',
    color: NexguardColors.text,
    marginBottom: 4,
  },
  deviceDate: {
    fontSize: 14,
    color: NexguardColors.gray600,
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  primaryButton: {
    backgroundColor: NexguardColors.primary,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: NexguardColors.text,
    fontSize: 16,
    fontWeight: '500',
  },
});
