import React, { useMemo, useState } from "react";
import { StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { NexguardColors } from "../../constants/Colors";
import { QuickActionsProvider } from "./QuickActionsContext";
import QuickActionsPanel from "./QuickActionsPanel";
import { SafeContainer } from "./SafeContainer";
import { SafeHeader } from "./SafeHeader";

interface ScreenContainerProps {
  children: React.ReactNode;
  title?: string;
  onBackPress?: () => void;
  showHeader?: boolean;
  headerStyle?: ViewStyle;
  contentStyle?: ViewStyle;
  backgroundColor?: string;
  headerBackgroundColor?: string;
  excludeTop?: boolean;
  showQuickActions?: boolean;
  quickActionsHeight?: number;
}

export function ScreenContainer({
  children,
  title,
  onBackPress,
  showHeader = true,
  headerStyle,
  contentStyle,
  backgroundColor = NexguardColors.background,
  headerBackgroundColor,
  excludeTop,
  showQuickActions = true,
}: ScreenContainerProps) {
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const controller = useMemo(
    () => ({
      open: () => setIsQuickOpen(true),
      close: () => setIsQuickOpen(false),
      toggle: () => setIsQuickOpen((v) => !v),
      isOpen: isQuickOpen,
    }),
    [isQuickOpen]
  );

  return (
    <QuickActionsProvider value={controller}>
      <SafeContainer
        backgroundColor={backgroundColor}
        excludeTop={excludeTop ?? (showHeader && !!title)}
      >
        {showHeader && title && (
          <SafeHeader
            title={title}
            onBackPress={onBackPress}
            style={headerStyle}
            backgroundColor={headerBackgroundColor}
            onPullDown={
              showQuickActions ? () => setIsQuickOpen(true) : undefined
            }
          />
        )}
        <View style={[styles.content, contentStyle]}>{children}</View>
        {showQuickActions && (
          <>
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
              pointerEvents={isQuickOpen ? "auto" : "none"}
            >
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: NexguardColors.backdrop,
                  opacity: isQuickOpen ? 1 : 0,
                }}
              />
              <TouchableOpacity
                style={{ flex: 1 }}
                activeOpacity={1}
                onPress={() => setIsQuickOpen(false)}
              />
            </View>
            <QuickActionsPanel
              isOpen={isQuickOpen}
              onOpenChange={setIsQuickOpen}
            />
          </>
        )}
      </SafeContainer>
    </QuickActionsProvider>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
