import { MapBox } from '@/components/map/MapBox';
import { NexguardColors } from '@/constants/Colors';
import { useNotifications } from '@/contexts/NotificationContext';
import { apiService } from '@/services/api';
import { Alert } from '@/types/api';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { FeatureCollection } from 'geojson';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertFloatingNotification } from '../alert/AlertFloatingNotification';

const sirenSource = require('@/assets/sounds/siren.wav');

export const SecurityForceHome: React.FC = () => {
  const [data, setData] = useState<FeatureCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [incomingAlert, setIncomingAlert] = useState<Alert | null>(null);
  const { onNewAlert } = useNotifications();
  const sirenPlayer = useAudioPlayer(sirenSource);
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

      console.log('[SecurityForceHome] New alert received via onNewAlert:', event.alertId);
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

    try {
      sirenPlayer.seekTo(0);
      sirenPlayer.play();
    } catch (err) {
      console.warn('[SecurityForceHome] Failed to play siren:', err);
    }
  }, [incomingAlert, sirenPlayer]);

  const handleDismissNotification = useCallback(() => {
    setIncomingAlert(null);
    try {
      sirenPlayer.pause();
    } catch {}
  }, [sirenPlayer]);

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
      <MapBox
        type="heatmap"
        data={data}
        overlayBottomInset={120}
      />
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
