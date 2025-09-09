import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { NexguardColors } from '../constants/Colors';
import { AlertType } from '../types/api';
import { AppCard } from './ui/AppCard';

interface AlertTypeOption {
  type: AlertType;
  title: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  urgent?: boolean;
}

const alertTypeOptions: AlertTypeOption[] = [
  {
    type: 'crime-in-progress',
    title: 'Crime em Andamento',
    description: 'Crime acontecendo agora',
    icon: 'alarm-light',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'traffic-accident',
    title: 'Acidente de Trânsito',
    description: 'Acidente de trânsito',
    icon: 'car',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'domestic-violence',
    title: 'Violência Doméstica',
    description: 'Agressão em ambiente familiar',
    icon: 'home-alert',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'disturbance',
    title: 'Perturbação da Ordem',
    description: 'Barulho excessivo, confusão',
    icon: 'volume-vibrate',
    color: NexguardColors.warning,
  },
  {
    type: 'school-security',
    title: 'Segurança Escolar',
    description: 'Problemas em ambiente escolar',
    icon: 'school',
    color: NexguardColors.info,
  },
  {
    type: 'illegal-event',
    title: 'Evento Ilegal',
    description: 'Atividade suspeita ou ilegal',
    icon: 'calendar-alert',
    color: NexguardColors.warning,
  },
  {
    type: 'past-crime',
    title: 'Crime Passado',
    description: 'Relatar crime que já aconteceu',
    icon: 'timeline-clock-outline',
    color: NexguardColors.gray600,
  },
];

interface AlertTypeSelectorProps {
  selectedType?: AlertType;
  onSelectType: (type: AlertType) => void;
  style?: any;
}

export const AlertTypeSelector: React.FC<AlertTypeSelectorProps> = ({
  selectedType,
  onSelectType,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.grid}>
          {alertTypeOptions.map((option) => (
            <AppCard
              key={option.type}
              title={option.title}
              iconName={option.icon}
              color={option.color}
              urgent={option.urgent}
              selected={selectedType === option.type}
              onPress={() => onSelectType(option.type)}
              showChevron={false}
              mode="square"
              style={styles.gridItem}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginBottom: 20,
    lineHeight: 20,
  },
  scrollView: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    marginBottom: 12,
  },
});
