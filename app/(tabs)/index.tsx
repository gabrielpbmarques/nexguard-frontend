import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeviceRegistrationStatus } from '../../components/DeviceRegistrationStatus';
import StatusBarBackground from '../../components/StatusBarBackground';
import { AppCard } from '../../components/ui/AppCard';
import { useQuickActions } from '../../components/ui/QuickActionsContext';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { NexguardColors } from '../../constants/Colors';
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
}> = ({ user, insets, mode, setMode, currentTime, formatDate, formatTime }) => {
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
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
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
      </View>
      {/* Grabber visual e área de gesto absoluta no rodapé do header */}
      <View style={styles.homeGrabberWrap}>
        <View style={styles.homeGrabber} />
      </View>
      <View style={styles.homeGestureArea} {...panResponder.panHandlers} pointerEvents="box-only" />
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
    </View>
  );
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mode, setMode] = useState<Mode>('citizen');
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

  const handleNearbyAlerts = () => {
    router.push('/nearby-alerts');
  };

  const handleViewPilgrimArea = () => {
    router.push('/pilgrim');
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

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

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
      isActive: false,
    },
    {
      title: "Meus Alertas",
      description: "Acompanhar seus alertas criados",
      icon: "clipboard-list",
      color: NexguardColors.secondary,
      onPress: handleMyAlerts,
      isActive: false,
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
      title: "Alertas Próximos",
      description: "Visualizar alertas em um raio de 10km",
      icon: "map-marker",
      color: NexguardColors.warning,
      onPress: handleNearbyAlerts,
      isActive: false,
    },
    {
      title: "Área do Peregrino",
      description: "Recursos e rotas para sua jornada",
      icon: "hiking",
      color: NexguardColors.info,
      onPress: handleViewPilgrimArea,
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
    {
      title: "Dicas de Segurança",
      description: "Orientações para cidadãos e peregrinos",
      icon: "shield-check",
      color: NexguardColors.primary,
      onPress: () => router.push('/safety-tips'),
      isActive: false,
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
      />

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 24,
    paddingBottom: 20,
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
    marginTop: 12,
  },
  homeGrabber: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  homeGestureArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 56,
    zIndex: 3,
  },
  quickActionsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  userInfoContainer: {
    flex: 1,
    marginLeft: 16,
  },
  settingsAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: NexguardColors.white,
  },
  settingsInitial: {
    fontSize: 18,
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
