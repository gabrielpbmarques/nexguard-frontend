import { NexguardColors } from '@/constants/Colors';
import { useNotifications } from '@/contexts/NotificationContext';
import { AlertStatus } from '@/types/api';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface AlertStatusStepperCompactProps {
  alertId: string;
  currentStatus: AlertStatus;
  onStatusUpdate?: (newStatus: AlertStatus, timestamp?: string) => void;
}

interface Step {
  key: AlertStatus;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const STEPS: Step[] = [
  { key: 'aberto', label: 'Aberto', icon: 'alert-circle' },
  { key: 'em_atendimento', label: 'Atendimento', icon: 'time' },
  { key: 'encerrado', label: 'Encerrado', icon: 'checkmark-circle' },
];

const STATUS_COLORS: Record<AlertStatus, string> = {
  aberto: NexguardColors.warning,
  em_atendimento: NexguardColors.info,
  encerrado: NexguardColors.success,
};

const STATUS_INDEX: Record<AlertStatus, number> = {
  aberto: 0,
  em_atendimento: 1,
  encerrado: 2,
};

function isValidStatus(value: string): value is AlertStatus {
  return value === 'aberto' || value === 'em_atendimento' || value === 'encerrado';
}

function getStepTextColor(index: number, activeIndex: number, status: AlertStatus) {
  if (index <= activeIndex) {
    return STATUS_COLORS[status];
  }

  return NexguardColors.gray600;
}

export const AlertStatusStepperCompact = React.memo(function AlertStatusStepperCompact({
  alertId,
  currentStatus,
  onStatusUpdate,
}: AlertStatusStepperCompactProps) {
  const { onAlertStatusUpdate } = useNotifications();
  const [animatedStatus, setAnimatedStatus] = useState<AlertStatus>(currentStatus);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setAnimatedStatus(currentStatus);
  }, [currentStatus]);

  useEffect(() => {
    const unsubscribe = onAlertStatusUpdate(data => {
      if (data.alertId !== alertId || !isValidStatus(data.newStatus)) {
        return;
      }

      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 0.98,
            duration: 140,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 0.75,
            duration: 140,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
        ]),
      ]).start();

      setAnimatedStatus(data.newStatus);
      onStatusUpdate?.(data.newStatus, data.timestamp);
    });

    return unsubscribe;
  }, [alertId, fadeAnim, onAlertStatusUpdate, onStatusUpdate, scaleAnim]);

  const activeIndex = STATUS_INDEX[animatedStatus];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Text style={styles.title}>Status do alerta</Text>
      <View style={styles.stepsRow}>
        {STEPS.map((step, index) => {
          const isActive = index <= activeIndex;

          return (
            <React.Fragment key={step.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepDot,
                    isActive
                      ? {
                          backgroundColor: STATUS_COLORS[animatedStatus],
                          borderColor: STATUS_COLORS[animatedStatus],
                        }
                      : styles.stepDotPending,
                  ]}
                >
                  <Ionicons
                    name={step.icon}
                    size={13}
                    color={isActive ? NexguardColors.white : NexguardColors.gray500}
                  />
                </View>

                <Text
                  style={[
                    styles.stepLabel,
                    { color: getStepTextColor(index, activeIndex, animatedStatus) },
                  ]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
              </View>

              {index < STEPS.length - 1 && (
                <View
                  style={[
                    styles.connector,
                    index < activeIndex
                      ? { backgroundColor: STATUS_COLORS[animatedStatus] }
                      : styles.connectorPending,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray300,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: NexguardColors.secondary,
    marginBottom: 10,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotPending: {
    backgroundColor: NexguardColors.gray100,
    borderColor: NexguardColors.gray300,
  },
  stepLabel: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  connector: {
    flex: 1,
    height: 2,
    borderRadius: 999,
    marginTop: 12,
  },
  connectorPending: {
    backgroundColor: NexguardColors.gray300,
  },
});
