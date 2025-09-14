// components/ui/SlideToConfirm.tsx

import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  I18nManager,
  PanResponder,
  Text,
  View,
  ViewStyle,
} from 'react-native';

type SlideToConfirmProps = {
  label?: string;
  onConfirm: () => void;
  style?: ViewStyle;
  height?: number;
  knobSize?: number;
  confirmThreshold?: number; // fração 0..1 (ex: 0.9)
  magnet?: boolean;          // atrai pro fim ao cruzar o threshold
};

export default function SlideToConfirm({
  label = 'Deslize para SOS',
  onConfirm,
  style,
  height = 60,
  knobSize = 60,
  confirmThreshold = 0.9,
  magnet = true,
}: SlideToConfirmProps) {
  const [width, setWidth] = useState(0);
  const rtl = I18nManager.isRTL;

  const knobX = useRef(new Animated.Value(0)).current;
  const startXRef = useRef(0);
  const confirmedRef = useRef(false);

  const max = Math.max(width - knobSize, 0);
  const clamp = (v: number) => Math.max(0, Math.min(v, max));

  const progress =
    max > 0
      ? knobX.interpolate({
          inputRange: [0, max],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        })
      : new Animated.Value(0);

  const animateTo = (to: number, dur = 200) =>
    Animated.timing(knobX, {
      toValue: clamp(to),
      duration: dur,
      useNativeDriver: true, // só transform aqui (ok)
    }).start();

  const triggerConfirm = () => {
    if (confirmedRef.current) return;
    confirmedRef.current = true;
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    onConfirm();
    // reseta depois de um micro intervalo (pra não “cortar” handlers do caller)
    setTimeout(() => animateTo(0, 260), 50);
    setTimeout(() => (confirmedRef.current = false), 400);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          knobX.stopAnimation((val: number) => {
            startXRef.current = val;
          });
        },
        onPanResponderMove: (_, g) => {
          // tolerância vertical
          if (Math.abs(g.dy) > 40 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5)
            return;

          const dir = rtl ? -1 : 1;
          const next = clamp(startXRef.current + dir * g.dx);

          // movimenta o knob
          knobX.setValue(next);

          // confirmação imediata ao cruzar o threshold
          if (!confirmedRef.current && max > 0 && next >= max * confirmThreshold) {
            if (magnet) {
              // “cola” no fim antes de confirmar
              animateTo(max, 120);
              setTimeout(triggerConfirm, 80);
            } else {
              triggerConfirm();
            }
          }
        },
        onPanResponderRelease: (_, g) => {
          // fallback: confirma por release se passou do threshold
          let posNow = 0;
          knobX.stopAnimation((val: number) => {
            posNow = val;
          });

          const passed = posNow >= max * confirmThreshold;
          const fling = rtl ? g.vx < -1.0 : g.vx > 1.0;

          if (!confirmedRef.current && (passed || fling)) {
            if (magnet && passed) animateTo(max, 100);
            triggerConfirm();
          } else if (!confirmedRef.current) {
            animateTo(0, 200);
          }
        },
        onPanResponderTerminate: () => {
          if (!confirmedRef.current) animateTo(0, 180);
        },
      }),
    [width, knobSize, confirmThreshold, rtl, magnet]
  );

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[
        {
          height,
          borderRadius: height / 2,
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.15)',
          overflow: 'hidden',
          justifyContent: 'center',
        },
        style,
      ]}
      {...panResponder.panHandlers}
      hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
      pointerEvents="box-only"
    >
      {/* Barra de progresso com scaleX (native) */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width,
          overflow: 'hidden',
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width, // fixa; quem anima é o scaleX
            backgroundColor: 'rgba(75,217,172,0.15)',
            transform: [
              { translateX: -width / 2 },
              { scaleX: progress as any },
              { translateX: width / 2 },
            ],
          }}
        />
      </View>

      {/* Label central */}
      <Text
        style={{
          position: 'absolute',
          alignSelf: 'center',
          color: NexguardColors.white,
          fontWeight: '700',
          letterSpacing: 0.3,
        }}
      >
        {label}
      </Text>

      {/* Knob */}
      <Animated.View
        style={{
          transform: [{ translateX: knobX }],
          width: knobSize,
          height: knobSize,
          borderRadius: knobSize / 2,
          backgroundColor: NexguardColors.error,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
          elevation: 3,
        }}
        hitSlop={{ top: 24, bottom: 24, left: 24, right: 24 }}
      >
        <Ionicons
          name="arrow-forward"
          size={22}
          color={NexguardColors.secondary}
        />
      </Animated.View>
    </View>
  );
}
