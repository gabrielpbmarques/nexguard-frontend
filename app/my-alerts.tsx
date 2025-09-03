import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../components/ui';
import { AppCard } from '../components/ui/AppCard';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { NexguardColors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { Alert as AlertType } from '../types/api';

export default function MyAlertsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [alerts, setAlerts] = useState<AlertType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadAlerts = async () => {
      try {
        if (!user?.id) return;
        
        const response = await apiService.getMyAlerts();
        const alertsData = (response as any).data || (response as any) || [];
        
        if (mounted) setAlerts(alertsData);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Erro ao carregar seus alertas');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadAlerts();
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const getAlertTypeLabel = (type: string): string => {
    const typeMap: Record<string, string> = {
      'crime-in-progress': 'Crime em Andamento',
      'domestic-violence': 'Violência Doméstica',
      'disturbance': 'Perturbação da Ordem',
      'school-security': 'Segurança Escolar',
      'illegal-event': 'Evento Ilegal',
      'past-crime': 'Crime Passado',
    };
    
    return typeMap[type] || 'Tipo não identificado';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'aberto':
        return NexguardColors.warning;
      case 'em_atendimento':
        return NexguardColors.info;
      case 'encerrado':
        return NexguardColors.success;
      default:
        return NexguardColors.gray500;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'aberto':
        return 'alert-circle';
      case 'em_atendimento':
        return 'clock-outline';
      case 'encerrado':
        return 'check-circle';
      default:
        return 'help-circle';
    }
  };

  const handleAlertPress = (alertId: string) => {
    router.push(`/alert/${alertId}`);
  };

  const filteredAlerts = alerts.filter(alert => alert.user_id === user?.id);

  const renderAlert = ({ item: alert }: { item: AlertType }) => {
    const statusColor = getStatusColor(alert.status);
    const statusIcon = getStatusIcon(alert.status);
    const typeLabel = getAlertTypeLabel(alert.alert_details?.type || '');

    return (
      <AppCard
        mode="custom"
        style={styles.alertCard}
        onPress={() => handleAlertPress(alert.id || '')}
      >
        <View style={styles.alertHeader}>
          <View style={[styles.statusIconContainer, { backgroundColor: `${statusColor}20` }]}>
            <MaterialCommunityIcons 
              name={statusIcon as any} 
              size={24} 
              color={statusColor} 
            />
          </View>
          <View style={styles.alertInfo}>
            <Text style={styles.alertType}>{typeLabel}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
              <Text style={styles.statusText}>{alert.status.replace('_', ' ').toUpperCase()}</Text>
            </View>
          </View>
          <MaterialCommunityIcons 
            name="chevron-right" 
            size={20} 
            color={NexguardColors.gray400} 
          />
        </View>

        <View style={styles.alertDetails}>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="map-marker" size={16} color={NexguardColors.gray600} />
            <Text style={styles.detailText} numberOfLines={1}>
              {alert.address || 'Localização não informada'}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="calendar" size={16} color={NexguardColors.gray600} />
            <Text style={styles.detailText}>
              {alert.created_at ? new Date(alert.created_at).toLocaleString('pt-BR') : 'Data não informada'}
            </Text>
          </View>

          {alert.alert_details?.more_details && (
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="text" size={16} color={NexguardColors.gray600} />
              <Text style={styles.detailText} numberOfLines={2}>
                {alert.alert_details.more_details}
              </Text>
            </View>
          )}
        </View>
      </AppCard>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <MaterialCommunityIcons name="clipboard-list-outline" size={64} color={NexguardColors.gray400} />
      </View>
      <Text style={styles.emptyTitle}>Nenhum alerta criado</Text>
      <Text style={styles.emptyDescription}>
        Você ainda não criou nenhum alerta. Quando precisar reportar uma situação, seus alertas aparecerão aqui.
      </Text>
      <TouchableOpacity 
        style={styles.createAlertButton}
        onPress={() => router.push('/create-alert')}
      >
        <MaterialCommunityIcons name="plus" size={20} color={NexguardColors.white} />
        <Text style={styles.createAlertButtonText}>Criar Primeiro Alerta</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer 
        title="Meus Alertas"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer 
        title="Meus Alertas"
        onBackPress={() => router.back()}
        headerBackgroundColor={NexguardColors.secondary}
      >
        <StatusBar style="light" />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer 
      title="Meus Alertas"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      <View style={styles.container}>
        {/* Summary Header */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <MaterialCommunityIcons name="chart-line" size={24} color={NexguardColors.primary} />
            <Text style={styles.summaryTitle}>Resumo dos Seus Alertas</Text>
          </View>
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{filteredAlerts.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: NexguardColors.warning }]}>
                {filteredAlerts.filter(a => a.status === 'aberto').length}
              </Text>
              <Text style={styles.statLabel}>Abertos</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: NexguardColors.info }]}>
                {filteredAlerts.filter(a => a.status === 'em_atendimento').length}
              </Text>
              <Text style={styles.statLabel}>Em Atendimento</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: NexguardColors.success }]}>
                {filteredAlerts.filter(a => a.status === 'encerrado').length}
              </Text>
              <Text style={styles.statLabel}>Encerrados</Text>
            </View>
          </View>
        </View>

        {/* Alerts List */}
        <FlatList
          data={filteredAlerts}
          renderItem={renderAlert}
          keyExtractor={(item) => item.id || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: NexguardColors.error,
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  backButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: NexguardColors.primary,
    borderRadius: 8,
  },
  backButtonText: {
    color: NexguardColors.white,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Summary Card
  summaryCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 16,
    padding: 20,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
    marginLeft: 12,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: NexguardColors.gray600,
    marginTop: 4,
    textAlign: 'center',
  },

  // List
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },

  // Alert Card
  alertCard: {
    marginBottom: 12,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  statusIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alertInfo: {
    flex: 1,
  },
  alertType: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 6,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: NexguardColors.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  alertDetails: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: NexguardColors.gray600,
    lineHeight: 18,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: NexguardColors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.gray600,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  createAlertButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  createAlertButtonText: {
    color: NexguardColors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
