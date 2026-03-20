import { DeviceRegistrationStatus } from '@/components/DeviceRegistrationStatus';
import { PermissionOnboardingDialog } from '@/components/permissions/PermissionOnboardingDialog';
import StatusBarBackground from '@/components/StatusBarBackground';
import { AppCard } from '@/components/ui/AppCard';
import { NotificationsModal } from '@/components/ui/NotificationsModal';
import { useQuickActions } from '@/components/ui/QuickActionsContext';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { NexguardColors } from '@/constants/Colors';
import { apiService } from '@/services/api';
import { formatDate, formatTime } from '@/utils/dateUtils';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';

type Mode = 'citizen' | 'security';

const HomeHeaderInner: React.FC<{
  user: any;
  insets: { top: number };
  mode: Mode;
  setMode: (m: Mode) => void;
  currentTime: Date;
  formatDate: (d: Date) => string;
  formatTime: (d: Date) => string;
  unreadNotificationsCount: number;
  onPressNotifications: () => void;
}> = ({ user, insets, mode, setMode, currentTime, formatDate, formatTime, unreadNotificationsCount, onPressNotifications }) => {
  const { open } = useQuickActions();
  const hasTriggered = useRef(false);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
        onPanResponderMove: (_, g) => {
          if (!hasTriggered.current && g.dy > 24) {
            hasTriggered.current = true;
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { }
            open();
          }
        },
        onPanResponderRelease: () => {
          hasTriggered.current = false;
        },
        onPanResponderTerminate: () => {
          hasTriggered.current = false;
        },
      }),
    [open]
  );

  return (
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      <View style={styles.headerContent}>
        <TouchableOpacity style={styles.settingsButton} onPress={() => { /* navegação para settings */ }}>
          <View style={styles.settingsAvatar}>
            <Text style={styles.settingsInitial}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.userInfoContainer}>
          <Text style={styles.welcomeText}>
            Olá, <Text style={styles.userName}>{user?.name?.split(' ')[0] || 'Usuário'}</Text>
          </Text>
          <View style={styles.dateContainer}>
            <Ionicons name="calendar-outline" size={16} color={NexguardColors.gray300} />
            <Text style={styles.dateText}>{formatDate(currentTime)}</Text>
          </View>
          <View style={styles.timeContainer}>
            <View style={styles.liveIndicator} />
            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.notificationButton} 
          onPress={onPressNotifications}
        >
          <Ionicons name="notifications-outline" size={24} color={NexguardColors.white} />
          {unreadNotificationsCount > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      {user?.role === 'security_force' && (
        <View style={styles.topTabsContainer}>
          <TouchableOpacity
            style={[styles.topTab, mode === 'citizen' ? styles.topTabActive : styles.topTabInactive]}
            onPress={() => setMode('citizen')}
          >
            <Text style={[styles.topTabText, mode === 'citizen' ? styles.topTabTextActive : styles.topTabTextInactive]}>Usuário comum</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.topTab, mode === 'security' ? styles.topTabActive : styles.topTabInactive]}
            onPress={() => setMode('security')}
          >
            <Text style={[styles.topTabText, mode === 'security' ? styles.topTabTextActive : styles.topTabTextInactive]}>Força de segurança</Text>
          </TouchableOpacity>
        </View>
      )}
      <View style={styles.homeGrabberWrap} {...panResponder.panHandlers} pointerEvents="box-only">
        <View style={styles.homeGrabber} />
      </View>
    </View>
  );
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mode, setMode] = useState<Mode>('citizen');
  const [nearbyAlertsCount, setNearbyAlertsCount] = useState(0);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [isNotificationsModalVisible, setIsNotificationsModalVisible] = useState(false);

  useEffect(() => {
    if (user?.role === 'security_force') {
      setMode('security');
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

  const handleCreateAlert = () => {
    router.push('/create-alert');
  };

  const handleViewAlerts = () => {
    router.push('/security-alerts');
  };

  const handleTutorados = () => {
    router.push('/tutorados' as any);
  };

  const handleTutors = () => {
    router.push('/tutors' as any);
  };

  const handleMyAlerts = () => {
    router.push('/my-alerts');
  };

  const handleCommunityNotifications = () => {
    router.push('/community-alert-notifications');
  };

  const loadDashboardData = useCallback(async () => {
    try {
      const responses = await Promise.all([
        apiService.getNearbyAlertsCount().catch(() => ({ data: { count: 0 } })),
        apiService.getMyAlertNotificationsCount().catch(() => ({ data: { count: 0 } }))
      ]);
      
      const nearbyAlerts = (responses[0] as any)?.data?.count ?? 0;
      const unreadNotifs = (responses[1] as any)?.data?.count ?? 0;
      
      setNearbyAlertsCount(Number(nearbyAlerts) || 0);
      setUnreadNotificationsCount(Number(unreadNotifs) || 0);
    } catch {
      setNearbyAlertsCount(0);
      setUnreadNotificationsCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
      return () => {};
    }, [loadDashboardData])
  );

  type Feature = {
    title: string;
    description: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    onPress: () => void;
    urgent?: boolean;
    isActive: boolean;
  };

  const features: Feature[] = [
    {
      title: "Criar Alerta",
      description: "Reportar uma situação suspeita ou crime",
      icon: "alert",
      color: NexguardColors.error,
      onPress: handleCreateAlert,
      urgent: true,
      isActive: true,
    },
    {
      title: "Meus Alertas",
      description: "Acompanhar seus alertas criados",
      icon: "clipboard-list",
      color: NexguardColors.info,
      onPress: handleMyAlerts,
      isActive: true,
    },
    {
      title: "Ver Alertas",
      description: "Acompanhar alertas da sua região",
      icon: "format-list-bulleted",
      color: NexguardColors.info,
      onPress: handleViewAlerts,
      isActive: false,
    },
    {
      title: "Tutorados",
      description: "Acompanhar localização dos tutorados",
      icon: "account-group",
      color: NexguardColors.primary,
      onPress: handleTutorados,
      isActive: true,
    },
    {
      title: "Tutores",
      description: "Visualizar tutores",
      icon: "security-network",
      color: NexguardColors.primary,
      onPress: handleTutors,
      isActive: true,
    },
  ];

  return (
    <ScreenContainer showHeader={false} excludeTop={true}>
      <StatusBar style="light" />
      <StatusBarBackground backgroundColor={NexguardColors.secondary} />

      {/* Header dentro do provider para ter acesso ao contexto */}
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

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {mode === 'citizen' && (
          <View style={styles.nearbyCardSection}>
            <AppCard
              title="Ocorrências Próximas"
              description={`${nearbyAlertsCount} nas últimas 24 horas`}
              iconName="map-marker-alert"
              color={NexguardColors.warning}
              onPress={handleCommunityNotifications}
            />
          </View>
        )}

        {/* Device Registration Status */}
        <DeviceRegistrationStatus />

        {/* Quick Actions */}
        {mode === 'citizen' && (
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
          </View>
        )}

        {mode === 'security' && (
          <View style={[styles.section, styles.firstSection]}>
            <View style={styles.grid}>
              <AppCard
                title="Alertas de segurança"
                iconName="shield-alert"
                color={NexguardColors.warning}
                onPress={() => router.push('/security-alerts')}
                mode="square"
                showChevron={false}
                style={styles.gridItem}
              />
            </View>
          </View>
        )}
      </ScrollView>

      <PermissionOnboardingDialog />
      
      <NotificationsModal 
        visible={isNotificationsModalVisible}
        onClose={() => {
          setIsNotificationsModalVisible(false);
          loadDashboardData(); // Refresh the counter when closing
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 24,
    paddingBottom: 0,
    position: 'relative',
  },
  topTabsContainer: {
    flexDirection: 'row',
    backgroundColor: NexguardColors.secondaryLight,
    padding: 4,
    borderRadius: 12,
    marginTop: 12,
  },
  topTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTabActive: {
    backgroundColor: NexguardColors.white,
  },
  topTabInactive: {
    backgroundColor: 'transparent',
  },
  topTabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  topTabTextActive: {
    color: NexguardColors.secondary,
  },
  topTabTextInactive: {
    color: NexguardColors.gray200,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  homeGrabberWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 30
  },
  homeGrabber: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  userInfoContainer: {
    flex: 1,
    marginLeft: 28,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: NexguardColors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: NexguardColors.secondary,
  },
  notificationBadgeText: {
    color: NexguardColors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  settingsAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: NexguardColors.white,
    marginRight: 12,
    marginLeft: 12
  },
  settingsInitial: {
    fontSize: 28,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  userName: {
    color: NexguardColors.primary,
    fontWeight: '700',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  liveIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: NexguardColors.primary,
    shadowColor: NexguardColors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 2,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: NexguardColors.white,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 16,
    color: NexguardColors.gray400,
    marginBottom: 2,
  },
  timeText: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.primary,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120, // Espaço extra para evitar sobreposição com footer das tabs
  },
  section: {
    paddingHorizontal: 12,
  },
  nearbyCardSection: {
    paddingHorizontal: 12,
    paddingTop: 16,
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
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 16,
  }
});
