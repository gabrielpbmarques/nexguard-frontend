import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { NexguardColors } from '@/constants/Colors';

export const TutorsEmptyState: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name="people-outline" size={64} color={NexguardColors.gray400} />
      </View>
      <Text style={styles.title}>Nenhum tutor ainda</Text>
      <Text style={styles.description}>
        Tutores são pessoas de confiança que recebem notificações quando você cria alertas.
        Adicione familiares, amigos ou colegas como tutores para maior segurança.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: NexguardColors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.gray600,
    marginTop: 16,
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 22,
  },
});