import { NexguardColors } from '@/constants/Colors';
import { useLocation } from '@/contexts/LocationContext';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ActivityItem {
  label: string;
  timestamp: string;
  color: string;
}

function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return 'Agora mesmo';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Há ${diffMin} minuto${diffMin > 1 ? 's' : ''}`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Há ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
  const diffDays = Math.floor(diffHours / 24);
  return `Há ${diffDays} dia${diffDays > 1 ? 's' : ''}`;
}

export const RecentActivity: React.FC = () => {
  const { isTracking, backgroundEnabled, lastUpdate } = useLocation();

  const activities = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];

    if (lastUpdate) {
      items.push({
        label: 'Localização atualizada com sucesso',
        timestamp: formatRelativeTime(lastUpdate),
        color: NexguardColors.primary_container,
      });
    }

    if (isTracking) {
      items.push({
        label: 'Monitoramento de localização ativo',
        timestamp: 'Em tempo real',
        color: NexguardColors.primary_container,
      });
    }

    if (backgroundEnabled) {
      items.push({
        label: 'Localização em segundo plano ativa',
        timestamp: 'Sempre ligado',
        color: NexguardColors.primary_container,
      });
    }

    if (items.length === 0) {
      items.push({
        label: 'Nenhuma atividade recente',
        timestamp: '',
        color: NexguardColors.outline,
      });
    }

    return items;
  }, [isTracking, backgroundEnabled, lastUpdate]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Atividade Recente</Text>
      {activities.map((item, index) => (
        <View
          key={index}
          style={[styles.row, index < activities.length - 1 && styles.rowSpacing]}
        >
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <View style={styles.textContainer}>
            <Text style={styles.label}>{item.label}</Text>
            {item.timestamp !== '' && (
              <Text style={styles.timestamp}>{item.timestamp}</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 24,
    padding: 24,
    marginTop: 32,
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
    color: NexguardColors.on_surface,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  rowSpacing: {
    marginBottom: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: NexguardColors.on_surface,
  },
  timestamp: {
    fontSize: 10,
    color: NexguardColors.outline,
    marginTop: 2,
  },
});
