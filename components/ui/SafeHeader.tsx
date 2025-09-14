// components/ui/SafeHeader.tsx

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NexguardColors } from '../../constants/Colors';

interface SafeHeaderProps {
  title: string;
  onBackPress?: () => void;
  rightComponent?: React.ReactNode;
  backgroundColor?: string;
  textColor?: string;
  style?: ViewStyle;
  onPullDown?: () => void;
  showGrabber?: boolean;
}

export const SafeHeader: React.FC<SafeHeaderProps> = ({
  title,
  onBackPress,
  rightComponent,
  backgroundColor = NexguardColors.secondary,
  textColor = NexguardColors.white,
  style,
  onPullDown,
  showGrabber = true,
}) => {
  const insets = useSafeAreaInsets();

  // thresholds
  const CAPTURE_THRESHOLD = 10; // começa a capturar a partir daqui
  const TRIGGER_THRESHOLD = 24; // dispara onPullDown a partir daqui
  const TAP_MAX_DURATION = 180; // ms

  const grantY = useRef(0);
  const grantTS = useRef(0);
  const hasTriggered = useRef(false);

  // Pan responder no header inteiro, mas só captura quando for arrasto vertical real.
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => {
          // Não capturar no start, só depois quando movimento for perceptível
          return Math.abs(g.dy) > CAPTURE_THRESHOLD && Math.abs(g.dy) > Math.abs(g.dx) * 1.2;
        },
        onMoveShouldSetPanResponderCapture: (_, g) => {
          // Captura cedo o suficiente para não perder o gesto
          return Math.abs(g.dy) > CAPTURE_THRESHOLD && Math.abs(g.dy) > Math.abs(g.dx) * 1.2;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          grantY.current = e.nativeEvent.pageY;
          grantTS.current = Date.now();
          hasTriggered.current = false;
        },
        onPanResponderMove: (_, g) => {
          if (!onPullDown) return;
          // Só consideramos arrasto para BAIXO
          if (!hasTriggered.current && g.dy > TRIGGER_THRESHOLD) {
            hasTriggered.current = true;
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
            onPullDown?.();
          }
        },
        onPanResponderRelease: (_, g) => {
          if (!onPullDown) return;

          // Tap-to-open: se não arrastou e foi rápido, abre
          const dur = Date.now() - grantTS.current;
          const totalDy = Math.abs(g.dy);
          const totalDx = Math.abs(g.dx);
          const isQuickTap = dur < TAP_MAX_DURATION && totalDy < 6 && totalDx < 6;

          if (!hasTriggered.current && isQuickTap) {
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
            onPullDown?.();
          }
          hasTriggered.current = false;
        },
        onPanResponderTerminate: () => {
          hasTriggered.current = false;
        },
      }),
    [onPullDown]
  );

  const handleBackPress = () => {
    if (onBackPress) {
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
      onBackPress();
    }
  };

  return (
    <View
      // aplica o pan no container inteiro apenas se existir onPullDown
      {...(onPullDown ? panResponder.panHandlers : ({} as any))}
      style={[
        styles.header,
        {
          backgroundColor,
          paddingTop: insets.top + 12,
          paddingBottom: 16,
        },
        style,
      ]}
      // área extra fora dos componentes para facilitar o gesto
      hitSlop={onPullDown ? { top: 0, bottom: 10, left: 0, right: 0 } : undefined}
    >
      {/* Grabber (também abre por tap) */}
      {onPullDown && showGrabber && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
            onPullDown?.();
          }}
          style={styles.grabberWrap}
          hitSlop={{ top: 12, bottom: 12, left: 24, right: 24 }}
        >
          <View style={styles.grabber} />
        </TouchableOpacity>
      )}

      {/* Lado esquerdo */}
      <View style={styles.headerSide}>
        {onBackPress ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}
      </View>

      {/* Título central */}
      <View style={styles.headerCenter}>
        <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {/* Lado direito */}
      <View style={styles.headerSide}>
        {rightComponent ? (
          <View style={styles.headerRight}>{rightComponent}</View>
        ) : (
          <View style={styles.headerRightPlaceholder} />
        )}
      </View>
    </View>
  );
};

const SIDE_WIDTH = 60;
const BUTTON_SIZE = 40;

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    height: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // ocupa espaço no layout (sem position absolute)
  },
  grabberWrap: {
    position: 'absolute',
    bottom: 2,
    left: SIDE_WIDTH,           // não cobre o botão de voltar
    right: SIDE_WIDTH,          // nem o rightComponent
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  grabber: {
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  headerSide: {
    width: SIDE_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: BUTTON_SIZE, // garante zona de toque
  },
  backButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  headerRight: {
    minWidth: BUTTON_SIZE,
    minHeight: BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRightPlaceholder: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },
});
