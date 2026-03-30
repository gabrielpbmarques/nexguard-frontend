import { RecentActivity } from '@/components/home/RecentActivity';
import { AppCard } from '@/components/ui/AppCard';
import { Feature } from '@/types/feature';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

interface CitizenHomeProps {
  features: Feature[];
}

export const CitizenHome: React.FC<CitizenHomeProps> = ({ features }) => {
  return (
    <ScrollView
      style={styles.content}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.section, styles.firstSection]}>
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
        <RecentActivity />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120, // Espaço extra para evitar sobreposição com footer das tabs
  },
  section: {
    paddingHorizontal: 12,
  },
  firstSection: {
    paddingTop: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  gridItem: {
    width: '48%',
    marginBottom: 12,
  },
});
