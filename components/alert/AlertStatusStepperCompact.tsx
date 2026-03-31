import { NexguardColors } from '@/constants/Colors';
import { useNotifications } from '@/contexts/NotificationContext';
import { AlertStatus } from '@/types/api';
import { MaterialIcons } from '@expo/vector-icons';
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
  icon: keyof typeof MaterialIcons.glyphMap;
}

const STEP_COLORS: Record<AlertStatus, string> = {
  aberto: NexguardColors.error,
  em_atendimento: NexguardColors.warning,
  encerrado: NexguardColors.primary_container,
};

const STEP_ICON_COLORS: Record<AlertStatus, string> = {
  aberto: NexguardColors.white,
  em_atendimento: NexguardColors.on_surface,
  encerrado: NexguardColors.white,
};

const STEPS: Step[] = [
  { key: 'aberto', label: 'Aberto', icon: 'priority-high' },
  { key: 'em_atendimento', label: 'Em Atendimento', icon: 'ev-station' },
  { key: 'encerrado', label: 'Encerrado', icon: 'check' },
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
      <View style={styles.timelineContainer}>
        <View style={styles.timelineLine} />
        <View style={styles.stepsRow}>
          {STEPS.map((step, index) => {
            const isActive = index <= activeIndex;
            const stepColor = STEP_COLORS[step.key];

            return (
              <View key={step.key} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepDot,
                    isActive
                      ? { backgroundColor: stepColor }
                      : styles.stepDotPending,
                  ]}
                >
                  <MaterialIcons
                    name={step.icon}
                    size={14}
                    color={isActive ? STEP_ICON_COLORS[step.key] : NexguardColors.outline}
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
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingBottom: 16,
  },
  timelineContainer: {
    position: 'relative',
    paddingHorizontal: 2,
  },
  timelineLine: {
    position: 'absolute',
    top: 15,
    left: 24,
    right: 24,
    height: 2,
    backgroundColor: NexguardColors.outline_variant,
    zIndex: 0,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    zIndex: 1,
  },
  stepItem: {
    alignItems: 'center',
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
    marginTop: 8,
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
