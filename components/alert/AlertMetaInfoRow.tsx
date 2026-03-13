import { TYPE_LABELS } from '@/components/alert/AlertCard';
import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Modal from "react-native-modal";
import { Button } from '../ui';

interface AlertMetaInfoRowProps {
  createdAt?: string | Date;
  alertType?: string;
  address?: string;
  number?: string;
  city?: string;
  state?: string;
  description?: string;
}

function formatDate(value?: string | Date) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }

  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function formatAddress(address?: string, number?: string, city?: string, state?: string) {
  const parts = [address, number, city, state].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Endereco nao informado';
}

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  createdAt,
  alertType,
  address,
  number,
  city,
  state,
  description
}: AlertMetaInfoRowProps) {
  const [descriptionModalVisible, setDescriptionModalVisible] = useState(false);
  const hasDescription = Boolean(description?.trim());

  const handleViewDescription = () => {
    if (!hasDescription) {
      return;
    }
    setDescriptionModalVisible(true);
  };

  const handleCloseDescriptionModal = () => {
    setDescriptionModalVisible(false);
  };

  return (
    <>
      <View style={styles.container}>
        <View style={styles.row}>
          <View style={styles.item}>
            <Ionicons name="alert-circle-outline" size={16} color={NexguardColors.secondary} />
            <Text style={styles.value} numberOfLines={1}>
              {TYPE_LABELS[alertType as keyof typeof TYPE_LABELS] || 'Alerta'}
            </Text>
          </View>

          <View style={[styles.item, styles.multilineItem]}>
            <Ionicons name="location-outline" size={16} color={NexguardColors.secondary} style={styles.multilineIcon} />
            <Text style={styles.value} numberOfLines={2}>
              {formatAddress(address, number, city, state)}
            </Text>
          </View>

          <View style={styles.item}>
            <Ionicons name="time-outline" size={16} color={NexguardColors.secondary} />
            <Text style={{ ...styles.value, fontWeight: '400' }} numberOfLines={1}>
              {formatDate(createdAt)}
            </Text>
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.viewDescription}>
            <Button
              title="Ver descrição"
              onPress={handleViewDescription}
              variant="primary"
              icon="note-edit"
              disabled={!hasDescription}
              fullWidth
              style={styles.viewDescriptionButton}
              textStyle={styles.viewDescriptionButtonText}
            />
          </View>
        </View>
      </View>
      <Modal
        isVisible={descriptionModalVisible}
        onSwipeComplete={handleCloseDescriptionModal}
        onBackdropPress={handleCloseDescriptionModal}
        onBackButtonPress={handleCloseDescriptionModal}
        swipeDirection="down"
        backdropColor={NexguardColors.black}
        backdropOpacity={0.45}
        style={styles.modalRoot}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <Ionicons name="document-text-outline" size={18} color={NexguardColors.secondary} />
            <Text style={styles.modalTitle}>Descricao do alerta</Text>
          </View>

          <View style={styles.modalDescriptionWrapper}>
            <ScrollView
              style={styles.modalDescriptionScroll}
              contentContainerStyle={styles.modalDescriptionContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.modalDescriptionText}>{description?.trim()}</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  row: {
    gap: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  multilineItem: {
    alignItems: 'flex-start',
  },
  multilineIcon: {
    marginTop: 2,
  },
  value: {
    fontSize: 14,
    color: NexguardColors.secondary,
    fontWeight: '600',
    lineHeight: 20,
    flexShrink: 1,
  },
  viewDescription: {
    width: '100%',
    marginTop: 'auto',
    marginBottom: 16,
  },
  viewDescriptionButton: {
    borderColor: NexguardColors.secondary,
    backgroundColor: NexguardColors.secondary,
    paddingVertical: 16,
  },
  viewDescriptionButtonText: {
    color: NexguardColors.white,
  },
  modalRoot: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  modalContainer: {
    width: '100%',
    minHeight: '40%',
    backgroundColor: NexguardColors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: NexguardColors.gray400,
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  modalDescriptionWrapper: {
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    minHeight: 120,
    maxHeight: 'auto',
    marginBottom: 16,
  },
  modalDescriptionScroll: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  modalDescriptionContent: {
    paddingBottom: 8,
  },
  modalDescriptionText: {
    fontSize: 14,
    lineHeight: 22,
    color: NexguardColors.gray800,
    fontWeight: '500',
  },
  modalCloseButton: {
    paddingVertical: 12,
  },
});
