import { MapBox } from '@/components/map/MapBox';
import { NexguardColors } from '@/constants/Colors';
import { useNotifications } from '@/contexts/NotificationContext';
import { apiService } from '@/services/api';
import { Alert } from '@/types/api';
import { setAudioModeAsync } from 'expo-audio';
import { FeatureCollection } from 'geojson';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertFloatingNotification } from '../alert/AlertFloatingNotification';
import { SecurityForceAlerts } from '../alert/SecurityForceAlerts';
import { ViewSwitcherFloat } from '../ui/ViewSwitcherFloat';


export const SecurityForceHome: React.FC = () => {
  const [data, setData] = useState<FeatureCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [incomingAlert, setIncomingAlert] = useState<Alert | null>(null);
  const [selectedView, setSelectedView] = useState<'map' | 'list'>('map');
  const { onNewAlert } = useNotifications();
  const hasMountedRef = useRef(false);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onNewAlert((event) => {
      const alertPayload = event.payload as Alert | undefined;
      if (!alertPayload) return;

      setIncomingAlert(alertPayload);
    });

    return unsubscribe;
  }, [onNewAlert]);

  useEffect(() => {
    if (!incomingAlert) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
  }, [incomingAlert]);

  const handleDismissNotification = useCallback(() => {
    setIncomingAlert(null);
  }, []);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const response = await apiService.getNearbyAlerts(true);
        if (response.data) {
          setData(response.data as unknown as FeatureCollection);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, []);

  const displayCoordinates: number[] | null = incomingAlert
    ? [incomingAlert.latitude, incomingAlert.longitude]
    : null;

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
        {incomingAlert && displayCoordinates && (
          <AlertFloatingNotification
            alert={incomingAlert}
            coordinates={displayCoordinates}
            onClose={handleDismissNotification}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ViewSwitcherFloat
        selectedView={selectedView}
        onSelectView={(view) => {
          setSelectedView(view)
        }}
      />

      {selectedView === 'map' && (
        <MapBox
          type="heatmap"
          data={data}
          overlayBottomInset={120}
        />
      )}

      {selectedView === 'list' && (
        <SecurityForceAlerts />
      )}

      {incomingAlert && displayCoordinates && (
        <AlertFloatingNotification
          alert={incomingAlert}
          coordinates={displayCoordinates}
          onClose={handleDismissNotification}
        />
      )}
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
