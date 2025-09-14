import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  Alert as RNAlert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import StatusBarBackground from '../components/StatusBarBackground';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { Alert, AlertStatus, AlertType } from '../types/api';

const alertTypeLabels: Record<AlertType, string> = {
  'crime-in-progress': 'Crime em Andamento',
  'traffic-accident': 'Acidente de Trânsito',
  'domestic-violence': 'Violência Doméstica',
  'disturbance': 'Perturbação da Ordem',
  'school-security': 'Segurança Escolar',
  'illegal-event': 'Evento Ilegal',
  'past-crime': 'Crime Passado',
  'urgente': 'Urgente',
  unknown: ''
};

const alertStatusLabels: Record<AlertStatus, string> = {
  'aberto': 'Aberto',
  'em_atendimento': 'Em Atendimento',
  'encerrado': 'Encerrado',
};

const alertStatusColors: Record<AlertStatus, string> = {
  'aberto': NexguardColors.error,
  'em_atendimento': NexguardColors.warning,
  'encerrado': NexguardColors.success,
};

const alertTypeIcons: Record<AlertType, keyof typeof Ionicons.glyphMap> = {
  'crime-in-progress': 'warning',
  'traffic-accident': 'car',
  'domestic-violence': 'home',
  'disturbance': 'volume-high',
  'school-security': 'school',
  'illegal-event': 'ban',
  'past-crime': 'time',
  'urgente': 'alert',
  unknown: 'link'
};

interface AlertCardProps {
  alert: Alert;
  onPress: () => void;
}

const AlertCard: React.FC<AlertCardProps> = ({ alert, onPress }) => {
  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Agora mesmo';
    if (diffInMinutes < 60) return `${diffInMinutes}min atrás`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h atrás`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d atrás`;
  };

  const alertType = alert.alert_details?.type;
  const statusColor = alertStatusColors[alert.status];

  return (
    <TouchableOpacity style={styles.alertCard} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.alertHeader}>
        <View style={styles.alertIconContainer}>
          <Ionicons
            name={alertType ? alertTypeIcons[alertType] : 'alert-circle'}
            size={24}
            color={statusColor}
          />
        </View>
        
        <View style={styles.alertInfo}>
          <Text style={styles.alertTitle}>
            {alertType ? alertTypeLabels[alertType] : 'Alerta'}
          </Text>
          <Text style={styles.alertLocation}>
            {alert.address || `${alert.city}, ${alert.state}` || 'Localização não disponível'}
          </Text>
        </View>
        
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>
            {alertStatusLabels[alert.status]}
          </Text>
        </View>
      </View>
      
      {alert.alert_details?.more_details && (
        <Text style={styles.alertDescription} numberOfLines={2}>
          {alert.alert_details.more_details}
        </Text>
      )}
      
      <View style={styles.alertFooter}>
        <Text style={styles.alertTime}>
          {alert.created_at ? getTimeAgo(new Date(alert.created_at)) : 'Data não disponível'}
        </Text>
        
        <View style={styles.alertTags}>
          {alert.alert_details?.life_in_danger && (
            <View style={[styles.tag, styles.dangerTag]}>
              <Text style={styles.dangerTagText}>RISCO DE VIDA</Text>
            </View>
          )}
          {alert.alert_details?.criminal_is_present && (
            <View style={[styles.tag, styles.warningTag]}>
              <Text style={styles.warningTagText}>CRIMINOSO PRESENTE</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default function AlertsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<AlertStatus | 'all'>('all');

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    
    loadAlerts();
  }, [isAuthenticated, filter]);

  const loadAlerts = async (refresh = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const response = await apiService.getAlerts();
      
      if (response.status === 200 && response.data) {
        let filteredAlerts = response.data;
        
        if (filter !== 'all') {
          filteredAlerts = response.data.filter(alert => alert.status === filter);
        }
        
        // Sort by creation date (newest first)
        filteredAlerts.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateB - dateA;
        });
        
        setAlerts(filteredAlerts);
      }
    } catch (error: any) {
      console.error('Error loading alerts:', error);
      RNAlert.alert(
        'Erro ao Carregar Alertas',
        error.message || 'Não foi possível carregar os alertas.',
        [{ text: 'OK' }],
        { type: 'error' }
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = useCallback(() => {
    loadAlerts(true);
  }, [filter]);

  const handleAlertPress = (alert: Alert) => {
    // Navigate to alert details screen (to be implemented)
    RNAlert.alert(
      'Detalhes do Alerta',
      `ID: ${alert.id}\nStatus: ${alertStatusLabels[alert.status]}\nTipo: ${alert.alert_details?.type ? alertTypeLabels[alert.alert_details.type] : 'N/A'}`,
      [{ text: 'OK' }],
      { type: 'default' }
    );
  };

  const renderFilterButton = (filterValue: AlertStatus | 'all', label: string) => (
    <Button
      title={label}
      variant={filter === filterValue ? 'primary' : 'outline'}
      size="small"
      onPress={() => setFilter(filterValue)}
      style={styles.filterButton}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons
        name="shield-checkmark-outline"
        size={64}
        color={NexguardColors.gray400}
      />
      <Text style={styles.emptyTitle}>Nenhum alerta encontrado</Text>
      <Text style={styles.emptyDescription}>
        {filter === 'all' 
          ? 'Não há alertas registrados no momento.'
          : `Não há alertas com status "${alertStatusLabels[filter as AlertStatus]}".`
        }
      </Text>
      <Button
        title="Criar Novo Alerta"
        onPress={() => router.push('/create-alert')}
        style={styles.createAlertButton}
      />
    </View>
  );

  if (isLoading) {
    return (
      <ScreenContainer showHeader={false}>
        <View style={styles.loadingContainer}>
          <LoadingSpinner
            size="large"
            color={NexguardColors.primary}
            text="Carregando alertas..."
          />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer showHeader={false}>
      <StatusBar style="light" />
      <StatusBarBackground backgroundColor={NexguardColors.secondary} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Alertas de Segurança</Text>
        <Text style={styles.headerSubtitle}>
          Acompanhe os alertas da sua região
        </Text>
      </View>

      <View style={styles.filtersContainer}>
        <Text style={styles.filtersTitle}>Filtrar por status:</Text>
        <View style={styles.filtersRow}>
          {renderFilterButton('all', 'Todos')}
          {renderFilterButton('aberto', 'Abertos')}
          {renderFilterButton('em_atendimento', 'Em Atendimento')}
          {renderFilterButton('encerrado', 'Encerrados')}
        </View>
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id || Math.random().toString()}
        renderItem={({ item }) => (
          <AlertCard
            alert={item}
            onPress={() => handleAlertPress(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[NexguardColors.primary]}
            tintColor={NexguardColors.primary}
          />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />

      <View style={styles.fab}>
        <TouchableOpacity
          style={styles.fabButton}
          onPress={() => router.push('/create-alert')}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={24} color={NexguardColors.secondary} />
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: NexguardColors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: NexguardColors.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: NexguardColors.gray400,
  },
  filtersContainer: {
    backgroundColor: NexguardColors.white,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: NexguardColors.gray200,
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 12,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    paddingBottom: 100,
  },
  alertCard: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: NexguardColors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 2,
  },
  alertLocation: {
    fontSize: 16,
    color: NexguardColors.gray600,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: NexguardColors.white,
  },
  alertDescription: {
    fontSize: 16,
    color: NexguardColors.gray700,
    lineHeight: 20,
    marginBottom: 12,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTime: {
    fontSize: 14,
    color: NexguardColors.gray500,
  },
  alertTags: {
    flexDirection: 'row',
    gap: 4,
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  dangerTag: {
    backgroundColor: NexguardColors.error,
  },
  dangerTagText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  warningTag: {
    backgroundColor: NexguardColors.warning,
  },
  warningTagText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  createAlertButton: {
    paddingHorizontal: 32,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: NexguardColors.black,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
