import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Button } from '../../components/ui/Button';
import { NexguardColors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';

interface QuickActionProps {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onPress: () => void;
  urgent?: boolean;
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
        <Text style={styles.urgentText}>URGENTE</Text>
      </View>
    )}
    <Ionicons
      name="chevron-forward"
      size={20}
      color={NexguardColors.gray400}
      style={styles.actionArrow}
    />
  </TouchableOpacity>
);

export default function HomeScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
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

  const handleProfile = () => {
    router.push('/profile');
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
      title: "Perfil",
      description: "Gerenciar dados pessoais e configurações",
      icon: "person",
      color: NexguardColors.gray600,
      onPress: handleProfile,
      isActive: true,
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={NexguardColors.secondary} />
      
      {/* Header */}
      <View style={styles.header}>
        {/* Header superior com logo e perfil */}
        <View style={styles.headerTop}>
          <View style={styles.logoContainer}>
            <View style={styles.modernShield}>
              <Text style={styles.logoText}>N</Text>
            </View>
            <View>
              <Text style={styles.brandText}>NEXGUARD</Text>
              <Text style={styles.brandSubtext}>Segurança Inteligente</Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.modernProfileButton} onPress={handleProfile}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitial}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        
        {/* Conteúdo principal do header */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>
            Olá, <Text style={styles.userName}>{user?.name?.split(' ')[0] || 'Usuário'}</Text>
          </Text>
          <View style={styles.dateTimeContainer}>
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


        {/* Quick Actions */}
        <View style={[styles.section, styles.firstSection]}>
          <Text style={styles.sectionTitle}>Ações Rápidas</Text>
          
          {features.filter((feature) => feature.isActive).map((feature, index) => (
            <QuickAction
              key={index}
              title={feature.title}
              description={feature.description}
              icon={feature.icon as keyof typeof Ionicons.glyphMap}
              color={feature.color}
              onPress={feature.onPress}
              urgent={feature.urgent}
            />
          ))}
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

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.gray100,
  },
  header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shield: {
    width: 40,
    height: 45,
    backgroundColor: NexguardColors.primary,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
  },
  brandText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.white,
    letterSpacing: 1,
  },
  // Novos estilos modernos
  modernShield: {
    width: 44,
    height: 44,
    backgroundColor: NexguardColors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  brandSubtext: {
    fontSize: 11,
    color: NexguardColors.gray300,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  modernProfileButton: {
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
  dateTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 16,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  welcomeContainer: {
    alignItems: 'flex-start',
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
    paddingTop: 32,
    marginBottom: 24,
  },
  firstSection: {
    paddingTop: 48, // Mais espaço da primeira seção para o header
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
