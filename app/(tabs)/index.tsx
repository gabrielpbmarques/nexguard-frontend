import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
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
import { DeviceRegistrationStatus } from '../../components/DeviceRegistrationStatus';
import StatusBarBackground from '../../components/StatusBarBackground';
import { AppCard } from '../../components/ui/AppCard';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { NexguardColors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from '../../contexts/LocationContext';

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

  const handleViewPilgrimArea = () => {
    router.push('/pilgrim');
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
      title: "Área do Peregrino",
      description: "Recursos e rotas para sua jornada",
      icon: "walk",
      color: NexguardColors.info,
      onPress: handleViewPilgrimArea,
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
          <TouchableOpacity style={styles.settingsButton} onPress={() => router.push('/(tabs)/settings')}>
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
          <AppCard
            title="Compartilhar Localização"
            description={isTracking ? "Localização sendo compartilhada" : "Compartilhar com tutores"}
            iconName="location-outline"
            color={isTracking ? NexguardColors.success : NexguardColors.gray600}
            showChevron={false}
            right={
              <Switch
                value={isTracking}
                onValueChange={handleLocationToggle}
                disabled={isLocationLoading}
                trackColor={{
                  false: NexguardColors.gray300,
                  true: `${NexguardColors.primary}40`,
                }}
                thumbColor={isTracking ? NexguardColors.primary : NexguardColors.gray500}
                ios_backgroundColor={NexguardColors.gray300}
              />
            }
          />

          {features
            .filter(feature => feature.isActive)
            .map((feature, index) => (
              <AppCard
                key={index}
                title={feature.title}
                iconName={feature.icon as keyof typeof Ionicons.glyphMap}
                color={feature.color}
                onPress={feature.onPress}
                urgent={feature.urgent}
              />
            ))}
        </View>

        {/* Safety Tips */}
        <View style={{...styles.section, marginTop: 24}}>
          <Text style={styles.sectionTitle}>Dicas de Segurança</Text>
          <AppCard
            title="Mantenha-se Alerta"
            description="Sempre observe o ambiente ao seu redor e confie em seus instintos."
            showChevron={false}
            iconName="shield-checkmark"
            color={NexguardColors.primary}
            onPress={() => {}}
            urgent={false}
          />
          <AppCard
            title="Números de Emergência"
            description="190 - Polícia | 192 - SAMU | 193 - Bombeiros"
            showChevron={false}
            iconName="call"
            color={NexguardColors.primary}
            onPress={() => {}}
            urgent={false}
          />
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
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 16,
  }
});
