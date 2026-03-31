import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { NexguardColors } from '@/constants/Colors';
import { TutorSummary } from '@/types/api';

interface TutorCardProps {
  tutor: TutorSummary;
  isRemoving: boolean;
  onRemove: (tutorId: string, tutorName: string) => void;
}

export const TutorCard: React.FC<TutorCardProps> = ({ tutor, isRemoving, onRemove }) => {
  const initial = tutor.tutor.name?.trim().charAt(0).toUpperCase() || '?';

  return (
    <View style={styles.card}>
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>{initial}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{tutor.tutor.name}</Text>
        <Text style={styles.email}>{tutor.tutor.email}</Text>
      </View>
      <TouchableOpacity
        style={[styles.deleteButton, isRemoving && styles.deleteButtonDisabled]}
        onPress={() => onRemove(tutor.tutor.id, tutor.tutor.name)}
        disabled={isRemoving}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Remover tutor ${tutor.tutor.name}`}
      >
        {isRemoving ? (
          <ActivityIndicator size="small" color={NexguardColors.error} />
        ) : (
          <MaterialCommunityIcons name="delete-outline" size={22} color={NexguardColors.error} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: NexguardColors.surface_container_lowest,
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: NexguardColors.primary,
    borderWidth: 2,
    borderColor: NexguardColors.primary_container,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: NexguardColors.on_surface,
  },
  email: {
    fontSize: 14,
    color: NexguardColors.gray500,
    marginTop: 2,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonDisabled: {
    opacity: 0.5,
  },
});