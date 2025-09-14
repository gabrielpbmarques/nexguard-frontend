import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { NexguardColors } from '../../constants/Colors';
import { useNotifications } from '../../contexts/NotificationContext';

interface TimelineStep {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  status: 'completed' | 'current' | 'pending';
  timestamp?: string;
}

interface AlertTimelineProps {
  alertId: string;
  currentStatus: 'aberto' | 'em_atendimento' | 'encerrado';
  createdAt: string;
  updatedAt?: string;
  onStatusUpdate?: (newStatus: string) => void;
}

export function AlertTimeline({ alertId, currentStatus, createdAt, updatedAt, onStatusUpdate }: AlertTimelineProps) {
  const { onAlertStatusUpdate } = useNotifications();
  const [animatedStatus, setAnimatedStatus] = useState(currentStatus);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const unsubscribe = onAlertStatusUpdate((data: { alertId: string; newStatus: string; timestamp: string }) => {
      if (data.alertId === alertId) {
        animateStatusUpdate(data.newStatus as 'aberto' | 'em_atendimento' | 'encerrado');
        onStatusUpdate?.(data.newStatus);
      }
    });

    return unsubscribe;
  }, [alertId, onAlertStatusUpdate, onStatusUpdate]);

  const animateStatusUpdate = (newStatus: 'aberto' | 'em_atendimento' | 'encerrado') => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    setTimeout(() => {
      setAnimatedStatus(newStatus);
    }, 200);
  };

  const colorsByStatus = {
    aberto: NexguardColors.warning,
    em_atendimento: NexguardColors.info,
    encerrado: NexguardColors.primary,
  }

  const getTimelineSteps = (): TimelineStep[] => {
    const baseSteps: Omit<TimelineStep, 'status' | 'timestamp'>[] = [
      {
        id: 'created',
        title: 'Alerta Criado',
        description: 'Alerta reportado e registrado no sistema',
        icon: 'alert-circle',
      },
      {
        id: 'processing',
        title: 'Em Atendimento',
        description: 'Autoridades foram notificadas e estão verificando',
        icon: 'account-group',
      },
      {
        id: 'resolved',
        title: 'Encerrado',
        description: 'Situação resolvida e alerta finalizado',
        icon: 'check-circle',
      },
    ];

    return baseSteps.map((step, index) => {
      let status: TimelineStep['status'] = 'pending';
      let timestamp: string | undefined;

      if (animatedStatus === 'aberto') {
        status = index === 0 ? 'current' : 'pending';
        if (index === 0) timestamp = createdAt;
      } else if (animatedStatus === 'em_atendimento') {
        if (index === 0) {
          status = 'completed';
          timestamp = createdAt;
        } else if (index === 1) {
          status = 'current';
          timestamp = updatedAt;
        } else {
          status = 'pending';
        }
      } else if (animatedStatus === 'encerrado') {
        if (index === 0) {
          status = 'completed';
          timestamp = createdAt;
        } else if (index === 1) {
          status = 'completed';
          timestamp = updatedAt;
        } else {
          status = 'completed';
          timestamp = updatedAt;
        }
      }

      return { ...step, status, timestamp };
    });
  };

  const steps = getTimelineSteps();

  const getStepColor = (status: TimelineStep['status']) => {
    switch (status) {
      case 'completed':
        return NexguardColors.primary;
      case 'current':
        return colorsByStatus[currentStatus];
      case 'pending':
        return NexguardColors.gray300;
    }
  };

  const getStepBackgroundColor = (status: TimelineStep['status']) => {
    switch (status) {
      case 'completed':
        return `${NexguardColors.success}15`;
      case 'current':
        return `${colorsByStatus[currentStatus]}15`;
      case 'pending':
        return NexguardColors.gray100;
    }
  };

  const formatTimestamp = (timestamp?: string) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }]
        }
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Status</Text>
      </View>

      <View style={styles.timeline}>
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const stepColor = getStepColor(step.status);
          const stepBgColor = getStepBackgroundColor(step.status);

          return (
            <View key={step.id} style={[styles.stepContainer, isLast && styles.stepContainerLast]}>
              <View style={styles.stepLeft}>
                <View style={[styles.stepIcon, { backgroundColor: stepBgColor }]}> 
                  <MaterialCommunityIcons
                    name={step.icon}
                    size={20}
                    color={stepColor}
                  />
                </View>
                {!isLast && (
                  <View
                    style={[
                      styles.connector,
                      {
                        backgroundColor:
                          step.status === 'completed'
                            ? NexguardColors.success
                            : NexguardColors.gray200,
                      },
                    ]}
                  />
                )}
              </View>

              <View style={styles.stepContent}>
                <View style={styles.stepHeader}>
                  <Text
                    style={[
                      styles.stepTitle,
                      {
                        color:
                          step.status === 'pending'
                            ? NexguardColors.gray400
                            : NexguardColors.secondary,
                      },
                    ]}
                  >
                    {step.title}
                  </Text>
                  {step.timestamp && (
                    <Text style={styles.stepTimestamp}>
                      {formatTimestamp(step.timestamp)}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepDescription,
                    {
                      color:
                        step.status === 'pending'
                          ? NexguardColors.gray400
                          : NexguardColors.gray600,
                    },
                  ]}
                >
                  {step.description}
                </Text>

                {step.status === 'current' && (
                  <View style={styles.currentIndicator}>
                    <View style={{...styles.pulseAnimation, backgroundColor: colorsByStatus[currentStatus], shadowColor: colorsByStatus[currentStatus]}} />
                    <Text style={{...styles.currentText, color: colorsByStatus[currentStatus]}}>Em andamento</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  timeline: {
    paddingLeft: 8,
  },
  stepContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  stepContainerLast: {
    marginBottom: 0,
  },
  stepLeft: {
    alignItems: 'center',
    marginRight: 16,
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: NexguardColors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  connector: {
    width: 3,
    flex: 1,
    marginTop: 8,
    borderRadius: 1.5,
  },
  stepContent: {
    flex: 1,
    paddingTop: 2,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  stepTimestamp: {
    fontSize: 12,
    color: NexguardColors.gray500,
    fontWeight: '500',
    marginLeft: 8,
  },
  stepDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  currentIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  pulseAnimation: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 2,
  },
  currentText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
