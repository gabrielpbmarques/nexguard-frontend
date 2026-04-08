import { apiService } from '@/services/api';
import { AccessMode } from '@/types/accessMode';
import { formatDate, formatTime } from '@/utils/dateUtils';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { HomeHeaderInner } from './HomeHeaderInner';

interface HomeHeaderProps {
  onPressNotifications?: () => void;
  onLayout?: (e: LayoutChangeEvent) => void;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({ onPressNotifications, onLayout }) => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  const mode: AccessMode = user?.role === 'security_force' ? 'security-force' : 'citizen';

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const responses = await apiService.getMyAlertNotificationsCount().catch(() => ({ data: { count: 0 } }));
      const unreadNotifs = responses?.data?.count ?? 0;
      setUnreadNotificationsCount(Number(unreadNotifs) || 0);
    } catch {
      setUnreadNotificationsCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
      return () => {};
    }, [loadNotifications])
  );

  return (
    <HomeHeaderInner
      user={user}
      mode={mode}
      currentTime={currentTime}
      formatDate={formatDate}
      formatTime={formatTime}
      unreadNotificationsCount={unreadNotificationsCount}
      onPressNotifications={onPressNotifications ?? (() => {})}
      onLayout={onLayout}
    />
  );
};
