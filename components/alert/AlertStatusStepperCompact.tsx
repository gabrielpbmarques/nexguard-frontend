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

const STEP_COLORS: Record<AlertStatus, string> = {
  aberto: NexguardColors.error,
  em_atendimento: NexguardColors.warning,
  encerrado: NexguardColors.primary_container,
};

const STEPS: Step[] = [
  { key: 'aberto', label: 'Aberto', icon: 'alert-circle' },
  { key: 'em_atendimento', label: 'Atendimento', icon: 'time' },
  { key: 'encerrado', label: 'Encerrado', icon: 'checkmark-circle' },
];

const STATUS_INDEX: Record<AlertStatus, number> = {
  aberto: 0,
  em_atendimento: 1,
  encerrado: 2,
};

function isValidStatus(value: string): value is AlertStatus {
  return value === 'aberto' || value === 'em_atendimento' || value === 'encerrado';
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
      <View style={styles.stepsRow}>
        {STEPS.map((step, index) => {
          const isActive = index <= activeIndex;
          const stepColor = STEP_COLORS[step.key];

          return (
            <React.Fragment key={step.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepDot,
                    isActive
                      ? { backgroundColor: stepColor }
                      : styles.stepDotPending,
                  ]}
                >
                  <Ionicons
                    name={step.icon}
                    size={16}
                    color={isActive ? NexguardColors.white : NexguardColors.outline}
                  />
                </View>

                <Text
                  style={[
                    styles.stepLabel,
                    { color: isActive ? NexguardColors.on_surface : NexguardColors.outline },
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
                      ? { borderBottomColor: STEP_COLORS[STEPS[index + 1].key] }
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
    paddingBottom: 16,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 2,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 4,
    borderColor: NexguardColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  stepDotPending: {
    backgroundColor: NexguardColors.surface_container,
    borderColor: NexguardColors.white,
  },
  stepLabel: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  connector: {
    flex: 1,
    height: 0,
    borderBottomWidth: 2,
    borderBottomColor: NexguardColors.gray300,
    borderStyle: 'dashed',
    marginTop: 16,
  },
  connectorPending: {
    borderBottomColor: NexguardColors.gray300,
  },
});
