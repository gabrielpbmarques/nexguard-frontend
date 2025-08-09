import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '../../components/ui/ScreenContainer';

import { NexguardColors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';

interface ProfileOptionProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  showArrow?: boolean;
  danger?: boolean;
}

const ProfileOption: React.FC<ProfileOptionProps> = ({
  icon,
  title,
  subtitle,
  onPress,
  showArrow = true,
  danger = false,
}) => (
  <TouchableOpacity
    style={[styles.optionCard, danger && styles.dangerOption]}
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress();
    }}
    activeOpacity={0.7}
  >
    <View style={styles.optionLeft}>
      <View style={[styles.optionIcon, danger && styles.dangerIcon]}>
        <Ionicons 
          name={icon} 
          size={20} 
          color={danger ? NexguardColors.error : NexguardColors.primary} 
        />
      </View>
      <View style={styles.optionContent}>
        <Text style={[styles.optionTitle, danger && styles.dangerText]}>
          {title}
        </Text>
        {subtitle && (
          <Text style={styles.optionSubtitle}>{subtitle}</Text>
        )}
      </View>
    </View>
    {showArrow && (
      <Ionicons 
        name="chevron-forward" 
        size={20} 
        color={NexguardColors.gray400} 
      />
    )}
  </TouchableOpacity>
);

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const handleLogout = () => {
    Alert.alert(
      'Confirmar Logout',
      'Tem certeza que deseja sair da sua conta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            logout();
          },
        },
      ]
    );
  };

  const handleEditProfile = () => {
    Alert.alert('Em Desenvolvimento', 'Esta funcionalidade será implementada em breve.');
  };

  const handleNotifications = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/notification-settings');
  };

  const handleSecurity = () => {
    Alert.alert('Em Desenvolvimento', 'Configurações de segurança serão implementadas em breve.');
  };

  const handleHelp = () => {
    Alert.alert('Em Desenvolvimento', 'Central de ajuda será implementada em breve.');
  };

  const handleAbout = () => {
    Alert.alert(
      'Sobre o Nexguard',
      'Nexguard v1.0.0\nSegurança Inteligente\n\nDesenvolvido para proteger e conectar comunidades.',
      [{ text: 'OK' }]
    );
  };

  const getRoleDisplayName = (role?: string) => {
    switch (role) {
      case 'peregrino':
        return 'Peregrino';
      case 'forca_seguranca':
        return 'Força de Segurança';
      case 'estabelecimento':
        return 'Estabelecimento';
      case 'admin':
        return 'Administrador';
      default:
        return 'Usuário';
    }
  };

  const getUserInitials = (name?: string) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return name[0].toUpperCase();
  };

  return (
    <ScreenContainer 
      title="Perfil" 
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={[styles.scrollContent]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {getUserInitials(user?.name)}
              </Text>
            </View>
            <View style={styles.statusIndicator} />
          </View>
          
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{user?.name || 'Usuário'}</Text>
            <Text style={styles.userRole}>{getRoleDisplayName(user?.role)}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
          
          {/* <TouchableOpacity 
            style={styles.editButton}
            onPress={handleEditProfile}
          >
            <Ionicons name="pencil" size={16} color={NexguardColors.primary} />
            <Text style={styles.editButtonText}>Editar</Text>
          </TouchableOpacity> */}
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Conta</Text>
          
          {/* <ProfileOption
            icon="person-outline"
            title="Informações Pessoais"
            subtitle="Editar dados do perfil"
            onPress={handleEditProfile}
          /> */}
          
          <ProfileOption
            icon="notifications-outline"
            title="Notificações"
            subtitle="Configurar alertas e avisos"
            onPress={handleNotifications}
          />
          
          <ProfileOption
            icon="phone-portrait-outline"
            title="Gerenciamento de Dispositivo"
            subtitle="Vincular ou desvincular dispositivo"
            onPress={() => router.push('/device-management')}
          />
          
          {/* <ProfileOption
            icon="shield-outline"
            title="Segurança"
            subtitle="Senha e autenticação"
            onPress={handleSecurity}
          /> */}
          
          <ProfileOption
            icon="people-outline"
            title="Tutores"
            subtitle="Gerenciar tutores e convites"
            onPress={() => router.push('/tutors' as any)}
          />
          
          <ProfileOption
            icon="location-outline"
            title="Tutorados"
            subtitle="Acompanhar localização dos tutorados"
            onPress={() => router.push('/tutorados' as any)}
          />
          
          <ProfileOption
            icon="settings-outline"
            title="Configurações de Localização"
            subtitle="Gerenciar compartilhamento de localização"
            onPress={() => router.push('/location-settings' as any)}
          />
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Suporte</Text>
          
          {/* <ProfileOption
            icon="help-circle-outline"
            title="Central de Ajuda"
            subtitle="Dúvidas e tutoriais"
            onPress={handleHelp}
          /> */}
          
          <ProfileOption
            icon="information-circle-outline"
            title="Sobre o App"
            subtitle="Versão e informações"
            onPress={handleAbout}
          />
        </View>

        {/* Logout Section */}
        <View style={styles.section}>
          <ProfileOption
            icon="log-out-outline"
            title="Sair da Conta"
            onPress={handleLogout}
            showArrow={false}
            danger={true}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 80,
  },
  profileCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 16,
    padding: 24,
    marginTop: 16,
    marginBottom: 24,
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: NexguardColors.primary,
    borderWidth: 3,
    borderColor: NexguardColors.white,
  },
  profileInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.primary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  userEmail: {
    fontSize: 16,
    color: NexguardColors.gray600,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${NexguardColors.primary}15`,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.primary,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginBottom: 16,
    marginLeft: 4,
  },
  optionCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dangerOption: {
    borderWidth: 1,
    borderColor: `${NexguardColors.error}20`,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${NexguardColors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dangerIcon: {
    backgroundColor: `${NexguardColors.error}15`,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 2,
  },
  dangerText: {
    color: NexguardColors.error,
  },
  optionSubtitle: {
    fontSize: 14,
    color: NexguardColors.gray600,
  },
});
