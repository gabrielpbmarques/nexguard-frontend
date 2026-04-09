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
      contentInsetAdjustmentBehavior="automatic"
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
    paddingTop: 180,
    paddingBottom: 100,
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
