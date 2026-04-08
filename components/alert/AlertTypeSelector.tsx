import { alertTypeOptions } from '@/constants/AlertTypes';
import { NexguardColors } from '@/constants/Colors';
import { AlertType } from '@/types/api';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppCard } from '../ui/AppCard';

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
        contentInsetAdjustmentBehavior="automatic"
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
