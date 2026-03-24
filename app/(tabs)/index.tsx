import { CitizenHome } from '@/components/home/CitizenHome';
import { SecurityForceHome } from '@/components/home/SecurityForceHome';
import { HomeHeaderInner } from '@/components/HomeHeaderInner';
import StatusBarBackground from '@/components/StatusBarBackground';
import { NotificationsModal } from '@/components/ui/NotificationsModal';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { citizenFeatures } from '@/constants/CitizenFeatures';
import { NexguardColors } from '@/constants/Colors';
import { securityForceFeatures } from '@/constants/SecurityForceFeatures';
import { apiService } from '@/services/api';
import { AccessMode } from '@/types/accessMode';
import { Feature } from '@/types/feature';
import { formatDate, formatTime } from '@/utils/dateUtils';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';

export default function HomeScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mode, setMode] = useState<AccessMode>('citizen');
  const [features, setFeatures] = useState<Feature[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [isNotificationsModalVisible, setIsNotificationsModalVisible] = useState(false);

  useEffect(() => {
    if (user?.role === 'security_force') {
      setMode('security-force');
    } else {
      setMode('citizen');
    }
  }, [user?.role]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    switch (mode) {
      case 'citizen':
        setFeatures(citizenFeatures);
        break;
      case 'security-force':
        setFeatures(securityForceFeatures);
        break;
      default:
        setFeatures([]);
        break;
    }
  }, [mode]);

  const loadNotifications = useCallback(async () => {
    try {
      const responses = await apiService.getMyAlertNotificationsCount().catch(() => ({ data: { count: 0 } }))
      const unreadNotifs = responses?.data?.count ?? 0;

      setUnreadNotificationsCount(Number(unreadNotifs) || 0);
    } catch {
      setUnreadNotificationsCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
      return () => { };
    }, [loadNotifications])
  );

  return (
    <ScreenContainer showHeader={false} excludeTop={true}>
      <StatusBar style="light" />
      <StatusBarBackground backgroundColor={NexguardColors.secondary} />

      <HomeHeaderInner
        user={user}
        insets={insets}
        mode={mode}
        setMode={setMode}
        currentTime={currentTime}
        formatDate={formatDate}
        formatTime={formatTime}
        unreadNotificationsCount={unreadNotificationsCount}
        onPressNotifications={() => setIsNotificationsModalVisible(true)}
      />

      {mode === 'citizen' ? (
        <CitizenHome features={features} />
      ) : (
        <SecurityForceHome />
      )}

      <NotificationsModal
        visible={isNotificationsModalVisible}
        onClose={() => {
          setIsNotificationsModalVisible(false);
          loadNotifications();
        }}
      />
    </ScreenContainer>
  );
}
