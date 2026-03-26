import { alertDeclineReasonLabels } from '@/constants/AlertDeclineReasons';
import { NexguardColors } from '@/constants/Colors';
import { AlertDeclineReason } from '@/types/api';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface DeclineReasonModalProps {
  visible: boolean;
  onSelect: (reason: AlertDeclineReason) => void;
  onClose: () => void;
  loading: boolean;
}

const reasons = Object.values(AlertDeclineReason);

export const DeclineReasonModal: React.FC<DeclineReasonModalProps> = ({
  visible,
  onSelect,
  onClose,
  loading,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Motivo da recusa</Text>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <Ionicons name="close" size={24} color={NexguardColors.gray600} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={NexguardColors.primary} />
            </View>
          ) : (
            <View style={styles.list}>
              {reasons.map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={styles.reasonItem}
                  onPress={() => onSelect(reason)}
                >
                  <Text style={styles.reasonText}>
                    {alertDeclineReasonLabels[reason]}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={NexguardColors.gray400} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: NexguardColors.backdrop,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: NexguardColors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray200,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  reasonItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray200,
  },
  reasonText: {
    fontSize: 16,
    color: NexguardColors.text,
    flex: 1,
  },
});
