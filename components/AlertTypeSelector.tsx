import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NexguardColors } from '../constants/Colors';
import { AlertType } from '../types/api';

interface AlertTypeOption {
  type: AlertType;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  urgent?: boolean;
}

const alertTypeOptions: AlertTypeOption[] = [
  {
    type: 'crime-in-progress',
    title: 'Crime em Andamento',
    description: 'Crime acontecendo agora',
    icon: 'warning',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'domestic-violence',
    title: 'Violência Doméstica',
    description: 'Agressão em ambiente familiar',
    icon: 'home',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'disturbance',
    title: 'Perturbação da Ordem',
    description: 'Barulho excessivo, confusão',
    icon: 'volume-high',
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
    icon: 'ban',
    color: NexguardColors.warning,
  },
  {
    type: 'past-crime',
    title: 'Crime Passado',
    description: 'Relatar crime que já aconteceu',
    icon: 'time',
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
      <Text style={styles.title}>Tipo de Ocorrência</Text>
      <Text style={styles.subtitle}>
        Selecione o tipo de situação que você deseja reportar
      </Text>
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {alertTypeOptions.map((option) => (
          <TouchableOpacity
            key={option.type}
            style={[
              styles.optionCard,
              selectedType === option.type && styles.selectedCard,
              option.urgent && styles.urgentCard,
            ]}
            onPress={() => onSelectType(option.type)}
            activeOpacity={0.7}
          >
            <View style={styles.optionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: `${option.color}20` }]}>
                <Ionicons
                  name={option.icon}
                  size={24}
                  color={option.color}
                />
              </View>
              
              <View style={styles.textContainer}>
                <Text style={[
                  styles.optionTitle,
                  selectedType === option.type && styles.selectedText
                ]}>
                  {option.title}
                </Text>
                <Text style={[
                  styles.optionDescription,
                  selectedType === option.type && styles.selectedDescription
                ]}>
                  {option.description}
                </Text>
              </View>
              
              {option.urgent && (
                <View style={styles.urgentBadge}>
                  <Text style={styles.urgentText}>URGENTE</Text>
                </View>
              )}
            </View>
            
            {selectedType === option.type && (
              <View style={styles.selectedIndicator}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={NexguardColors.primary}
                />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginBottom: 20,
    lineHeight: 20,
  },
  scrollView: {
    flex: 1,
  },
  optionCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: NexguardColors.gray200,
    shadowColor: NexguardColors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedCard: {
    borderColor: NexguardColors.primary,
    backgroundColor: `${NexguardColors.primary}05`,
  },
  urgentCard: {
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.error,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 4,
  },
  selectedText: {
    color: NexguardColors.primary,
  },
  optionDescription: {
    fontSize: 14,
    color: NexguardColors.gray600,
    lineHeight: 18,
  },
  selectedDescription: {
    color: NexguardColors.gray700,
  },
  urgentBadge: {
    backgroundColor: NexguardColors.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  urgentText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: NexguardColors.white,
    letterSpacing: 0.5,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
});
