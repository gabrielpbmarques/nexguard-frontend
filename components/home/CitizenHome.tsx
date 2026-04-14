import { AppCard } from '@/components/ui/AppCard';
import { NexguardColors } from '@/constants/Colors';
import { useContentTopInset } from '@/hooks/useContentInsets';
import { Feature } from '@/types/feature';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SecurityServiceContacts } from './SecurityServiceContacts';

interface CitizenHomeProps {
  features: Feature[];
}

export const CitizenHome: React.FC<CitizenHomeProps> = ({ features }) => {
  const topInset = useContentTopInset();

  return (
    <ScrollView
      style={styles.content}
      contentContainerStyle={[styles.scrollContent, { paddingTop: topInset }]}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
    >
      <View style={[styles.section]}>
        <View style={styles.grid}>
          {features
            .filter(feature => feature.isActive)
            .map((feature, index) => (
              <AppCard
                key={index}
                title={feature.title}
                iconName={feature.icon}
                color={feature.color}
                onPress={feature.onPress}
                urgent={feature.urgent}
                mode="square"
                showChevron={false}
                style={styles.gridItem}
              />
            ))}
        </View>
        <SecurityServiceContacts />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  scrollContent: {
    paddingBottom: 140,
  },
  section: {
    paddingHorizontal: 12,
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
