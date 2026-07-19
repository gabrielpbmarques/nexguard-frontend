// components/ui/SafeHeader.tsx

import { NexguardColors } from "@/constants/Colors";
import { getScreenTitle } from "@/constants/ScreenTitles";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useRef } from "react";
import {
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuickActions } from "./QuickActionsContext";

interface SafeHeaderProps {
  /** Título exibido no centro do header. Se omitido, usa o mapa de `ScreenTitles`. */
  title?: string;
  onBackPress?: () => void;
  rightComponent?: React.ReactNode;
  backgroundColor?: string;
  textColor?: string;
  style?: ViewStyle;
  onPullDown?: () => void;
  showGrabber?: boolean;
  onLayout?: (e: LayoutChangeEvent) => void;
}

export const SafeHeader: React.FC<SafeHeaderProps> = ({
  title,
  onBackPress,
  rightComponent,
  backgroundColor = NexguardColors.secondary,
  textColor = NexguardColors.white,
  style,
  showGrabber = true,
  onLayout,
}) => {
  const { getState } = useNavigation();
  const insets = useSafeAreaInsets();

  // Fallback: nunca exibir o nome cru da rota (ex.: "my-alerts", "alert/[id]").
  const resolvedTitle =
    title?.trim() || getScreenTitle(getState()?.routes.slice(-1)[0]?.name);

  const { open: onPullDown } = useQuickActions();
  const hasTriggered = useRef(false);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
        onPanResponderMove: (_, g) => {
          if (!hasTriggered.current && g.dy > 24) {
            hasTriggered.current = true;
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch { }
            onPullDown?.();
          }
        },
        onPanResponderRelease: () => {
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
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch { }
      onBackPress();
      return;
    }

    router.back();
  };

  return (
    <View
      {...panResponder.panHandlers}
      onLayout={onLayout}
      style={[
        styles.header,
        {
          backgroundColor,
          paddingTop: insets.top + 16,
        },
        style,
      ]}
    >
      {/* Conteúdo: voltar + título + ação direita */}
      <View style={styles.contentRow}>
        {/* Lado esquerdo */}
        <View style={styles.headerSide}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
        </View>

        {/* Título central */}
        <View style={styles.headerCenter}>
          <Text
            style={[styles.headerTitle, { color: textColor }]}
            numberOfLines={1}
          >
            {resolvedTitle}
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

      {/* Grabber (também abre por tap) */}
      {onPullDown && showGrabber && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch { }
            onPullDown?.();
          }}
          style={styles.grabberWrap}
          hitSlop={{ top: 12, bottom: 12, left: 24, right: 24 }}
        >
          <View style={styles.grabber} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const SIDE_WIDTH = 60;
const BUTTON_SIZE = 40;

const styles = StyleSheet.create({
  header: {
    marginBottom: 16,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  grabberWrap: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 30,
  },
  grabber: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  headerSide: {
    width: SIDE_WIDTH,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: BUTTON_SIZE,
  },
  backButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    letterSpacing: 1,
  },
  headerRight: {
    minWidth: BUTTON_SIZE,
    minHeight: BUTTON_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  headerRightPlaceholder: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },
});
