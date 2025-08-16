import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import StatusBarBackground from '../../components/StatusBarBackground';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { DeviceRegistrationStatus } from '../../components/DeviceRegistrationStatus';
import { NexguardColors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from '../../contexts/LocationContext';

interface QuickActionProps {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onPress: () => void;
  urgent?: boolean;
}

interface LocationToggleProps {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  isEnabled: boolean;
  onToggle: (value: boolean) => void;
  isLoading?: boolean;
}

const QuickAction: React.FC<QuickActionProps> = ({
  title,
  description,
  icon,
  color,
  onPress,
  urgent = false,
}) => (
  <TouchableOpacity
    style={[
      styles.quickActionCard,
      urgent && styles.urgentAction,
    ]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={[styles.actionIcon, { backgroundColor: `${color}20` }]}>
      <Ionicons name={icon} size={32} color={color} />
    </View>
    <View style={styles.actionContent}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionDescription}>{description}</Text>
    </View>
    {urgent && (
      <View style={styles.urgentBadge}>
        <Text style={styles.urgentText}>!</Text>
      </View>
    )}
    <Ionicons 
      name="chevron-forward" 
      size={20} 
      color={NexguardColors.gray400} 
    />
  </TouchableOpacity>
);

const LocationToggle: React.FC<LocationToggleProps> = ({
  title,
  description,
  icon,
  color,
  isEnabled,
  onToggle,
  isLoading = false,
}) => (
  <View style={styles.quickActionCard}>
    <View style={[styles.actionIcon, { backgroundColor: `${color}20` }]}>
      <Ionicons name={icon} size={32} color={color} />
    </View>
    <View style={styles.actionContent}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionDescription}>{description}</Text>
    </View>
    <Switch
      value={isEnabled}
      onValueChange={onToggle}
      disabled={isLoading}
      trackColor={{
        false: NexguardColors.gray300,
        true: `${NexguardColors.primary}40`,
      }}
      thumbColor={isEnabled ? NexguardColors.primary : NexguardColors.gray500}
      ios_backgroundColor={NexguardColors.gray300}
    />
  </View>
);

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    isTracking,
    hasPermission,
    startTracking,
    stopTracking,
    requestPermissions,
  } = useLocation();
  const insets = useSafeAreaInsets();
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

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
    router.push('/alerts');
  };

  const handleNearbyAlerts = () => {
    router.push('/nearby-alerts');
  };

  const handleViewRoutes = () => {
    router.push('/routes');
  };

  const handleTutorados = () => {
    router.push('/tutorados' as any);
  };

  const handleLocationToggle = async (value: boolean) => {
    setIsLocationLoading(true);
    try {
      if (value) {
        if (!hasPermission) {
          const granted = await requestPermissions();
          if (!granted) {
            Alert.alert(
              'Permissão Necessária',
              'É necessário permitir o acesso à localização para compartilhar com seus tutores.',
              [{ text: 'OK' }]
            );
            return;
          }
        }
        
        const success = await startTracking();
        if (!success) {
          Alert.alert(
            'Erro',
            'Não foi possível iniciar o monitoramento de localização. Verifique as permissões.',
            [{ text: 'OK' }]
          );
        }
      } else {
        await stopTracking();
      }
    } finally {
      setIsLocationLoading(false);
    }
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

  const features = [
    {
      title: "Criar Alerta",
      description: "Reportar uma situação suspeita ou crime",
      icon: "warning",
      color: NexguardColors.error,
      onPress: handleCreateAlert,
      urgent: true,
      isActive: true,
    },
    {
      title: "Ver Alertas",
      description: "Acompanhar alertas da sua região",
      icon: "list",
      color: NexguardColors.info,
      onPress: handleViewAlerts,
      isActive: false,
    },
    {
      title: "Alertas Próximos",
      description: "Visualizar alertas em um raio de 10km",
      icon: "location",
      color: NexguardColors.warning,
      onPress: handleNearbyAlerts,
      isActive: true,
    },
    {
      title: "Rotas",
      description: "Explore rotas oficiais e pontos de apoio",
      icon: "map",
      color: NexguardColors.info,
      onPress: handleViewRoutes,
      isActive: true,
    },
    {
      title: "Tutorados",
      description: "Acompanhar localização dos tutorados",
      icon: "people",
      color: NexguardColors.primary,
      onPress: handleTutorados,
      isActive: true,
    },
  ];

  return (
    <ScreenContainer showHeader={false} excludeTop={true}>
      <StatusBar style="light" />
      <StatusBarBackground backgroundColor={NexguardColors.secondary} />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.profileButton} onPress={() => router.push('/(tabs)/profile')}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitial}>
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
      </View>

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Device Registration Status */}
        <DeviceRegistrationStatus />

        {/* Quick Actions */}
        <View style={[styles.section, styles.firstSection]}>
          <Text style={styles.sectionTitle}>Ações Rápidas</Text>
          
          <LocationToggle
            title="Compartilhar Localização"
            description={isTracking ? "Localização sendo compartilhada" : "Compartilhar com tutores"}
            icon="location-outline"
            color={isTracking ? NexguardColors.success : NexguardColors.gray600}
            isEnabled={isTracking}
            onToggle={handleLocationToggle}
            isLoading={isLocationLoading}
          />
          
          {features
            .filter(feature => feature.isActive)
            .map((feature, index) => (
              <QuickAction
                key={index}
                title={feature.title}
                description={feature.description}
                icon={feature.icon as keyof typeof Ionicons.glyphMap}
                color={feature.color}
                onPress={feature.onPress}
                urgent={feature.urgent}
              />
            ))
          }
        </View>

        {/* Safety Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dicas de Segurança</Text>
          
          <View style={styles.tipCard}>
            <Ionicons name="shield-checkmark" size={24} color={NexguardColors.primary} />
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Mantenha-se Alerta</Text>
              <Text style={styles.tipText}>
                Sempre observe o ambiente ao seu redor e confie em seus instintos.
              </Text>
            </View>
          </View>
          
          <View style={styles.tipCard}>
            <Ionicons name="call" size={24} color={NexguardColors.primary} />
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Números de Emergência</Text>
              <Text style={styles.tipText}>
                190 - Polícia | 192 - SAMU | 193 - Bombeiros
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userInfoContainer: {
    flex: 1,
    marginLeft: 16,
  },

  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: NexguardColors.white,
  },
  profileInitial: {
    fontSize: 16,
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
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.white,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
    color: NexguardColors.gray400,
    marginBottom: 2,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.primary,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120, // Espaço extra para evitar sobreposição com footer das tabs
  },
  emergencySection: {
    padding: 24,
    alignItems: 'center',
  },
  emergencyButton: {
    backgroundColor: NexguardColors.error,
    paddingVertical: 16,
    marginBottom: 8,
  },
  emergencyButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  emergencyDescription: {
    fontSize: 12,
    color: NexguardColors.gray600,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 24,
  },
  firstSection: {
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 16,
  },
  quickActionCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: NexguardColors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  urgentAction: {
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.error,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: NexguardColors.gray600,
    lineHeight: 18,
  },
  urgentBadge: {
    backgroundColor: NexguardColors.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  urgentText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: NexguardColors.white,
    letterSpacing: 0.5,
  },
  actionArrow: {
    marginLeft: 8,
  },
  tipCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: NexguardColors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipContent: {
    flex: 1,
    marginLeft: 12,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    color: NexguardColors.gray600,
    lineHeight: 18,
  },
});
