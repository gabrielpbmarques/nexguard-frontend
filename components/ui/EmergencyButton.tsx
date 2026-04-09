import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { NexguardColors } from '@/constants/Colors';
import { useEmergencyButton } from '@/contexts/EmergencyButtonContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type EmergencyButtonProps = {
  variant?: 'tab' | 'floating';
  containerStyle?: ViewStyle;
};

const EmergencyButton = ({ variant = 'tab', containerStyle }: EmergencyButtonProps) => {
  const { chargeLevel, handleCharge, chargeProgress, isLoading, isRecording } = useEmergencyButton();
  const loadingAnimation = useRef(new Animated.Value(0)).current;
  const recordingPulse = useRef(new Animated.Value(0)).current;
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3,
    onPanResponderGrant: () => {
      pan.setOffset({ x: (pan as any).x._value, y: (pan as any).y._value });
      pan.setValue({ x: 0, y: 0 });
    },
    onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
    onPanResponderRelease: () => {
      pan.flattenOffset();
    },
    onPanResponderTerminate: () => {
      pan.flattenOffset();
    }
  }), [pan]);

  useEffect(() => {
    if (isLoading) {
      Animated.loop(
        Animated.timing(loadingAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      loadingAnimation.setValue(0);
    }
  }, [isLoading, loadingAnimation]);

  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(recordingPulse, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(recordingPulse, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      recordingPulse.setValue(0);
    }
  }, [isRecording, recordingPulse]);

  const buttonContent = (
    <TouchableOpacity
      onPress={handleCharge}
      disabled={isLoading}
      style={styles.button}
      activeOpacity={0.85}
    >
      <Svg width={80} height={80} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sosGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={NexguardColors.error} />
            <Stop offset="1" stopColor="#FF6B6B" />
          </LinearGradient>
        </Defs>
        <Circle cx={40} cy={40} r={40} fill="url(#sosGradient)" />
      </Svg>

      {chargeLevel > 0 && (
        <Svg width={80} height={80} style={StyleSheet.absoluteFill}>
          <Circle
            cx={40}
            cy={40}
            r={37}
            stroke={NexguardColors.white}
            strokeWidth={3}
            fill="transparent"
            strokeDasharray={2 * Math.PI * 37}
            strokeDashoffset={2 * Math.PI * 37 * (1 - chargeProgress)}
            strokeLinecap="round"
            transform="rotate(-90 40 40)"
            opacity={0.9}
          />
        </Svg>
      )}

      {isRecording && (
        <>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                opacity: recordingPulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.6, 0],
                }),
                transform: [{
                  scale: recordingPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.6],
                  }),
                }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulseRing,
              {
                opacity: recordingPulse.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, 0.4, 0],
                }),
                transform: [{
                  scale: recordingPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.9],
                  }),
                }],
              },
            ]}
          />
        </>
      )}

      {isLoading ? (
        <View style={styles.loadingContainer}>
          {isRecording ? (
            <MaterialCommunityIcons name="microphone" size={28} color={NexguardColors.white} />
          ) : (
            <>
              <Animated.View
                style={[
                  styles.spinner,
                  {
                    transform: [{
                      rotate: loadingAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }),
                    }],
                  },
                ]}
              />
              <Text style={styles.loadingText}>Enviando...</Text>
            </>
          )}
        </View>
      ) : (
        <View style={styles.labelContainer}>
          <Text style={styles.sosText}>SOS</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (variant === 'floating') {
    return (
      <Animated.View
        style={[styles.floatingWrap, { transform: pan.getTranslateTransform() }, containerStyle]}
        {...panResponder.panHandlers}
      >
        {buttonContent}
      </Animated.View>
    );
  }

  // Tab variant: pedestal + button
  return (
    <View style={styles.pedestal}>
      {buttonContent}
    </View>
  );
};

const styles = StyleSheet.create({
  pedestal: {
    borderRadius: 48,
    padding: 4,
    backgroundColor: NexguardColors.surface_container_lowest,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: -48,
  },
  button: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    shadowColor: NexguardColors.error,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
    borderWidth: 4,
    borderColor: NexguardColors.surface,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: NexguardColors.white,
    borderTopColor: 'transparent',
  },
  pulseRing: {
    position: 'absolute',
    alignSelf: 'center',
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: NexguardColors.error,
  },
  loadingText: {
    fontSize: 10,
    fontWeight: '600',
    color: NexguardColors.white,
    marginTop: 2,
    letterSpacing: 0.3,
  },
  labelContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: {
    fontSize: 22,
    fontWeight: '900',
    color: NexguardColors.white,
    letterSpacing: -0.5,
  },
  floatingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default EmergencyButton;
