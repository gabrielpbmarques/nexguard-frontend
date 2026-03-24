import { MapBox } from '@/components/map/MapBox';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { FeatureCollection } from 'geojson';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export const SecurityForceHome: React.FC = () => {
  const [data, setData] = useState<FeatureCollection | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const response = await apiService.getNearbyAlerts(true);
        if (response.data) {
          setData(response.data as unknown as FeatureCollection);
        }
      } catch (error) {
        console.error('Error fetching heatmap alerts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={NexguardColors.primary} />
      </View>
    );
  }

  if (!data || !data.features || data.features.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>Nenhum alerta recente encontrado na sua região.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapBox
        type="heatmap"
        data={data}
        overlayBottomInset={120}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    color: NexguardColors.gray500,
    fontSize: 16,
    textAlign: 'center',
  },
});
