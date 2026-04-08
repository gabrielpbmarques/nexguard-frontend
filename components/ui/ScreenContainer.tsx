import { NexguardColors } from "@/constants/Colors";
import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HomeHeaderInner } from "../HomeHeaderInner";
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
  homeHeader?: boolean;
  headerData?: any;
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
  homeHeader = false,
  headerData
}: ScreenContainerProps) {
  const insets = useSafeAreaInsets();

  return (
    <>
      {showHeader && title && !homeHeader && (
        <SafeHeader
          title={title}
          onBackPress={onBackPress}
          style={headerStyle}
          backgroundColor={headerBackgroundColor}
        />
      )}
      {showHeader && homeHeader && (
        <HomeHeaderInner
          user={headerData.user}
          insets={insets}
          mode={headerData.mode}
          setMode={headerData.setMode}
          currentTime={headerData.currentTime}
          formatDate={headerData.formatDate}
          formatTime={headerData.formatTime}
          unreadNotificationsCount={headerData.unreadNotificationsCount}
          onPressNotifications={headerData.onPressNotifications}
        />
      )}
      <SafeContainer
        backgroundColor={backgroundColor}
        excludeTop={excludeTop ?? (showHeader && !!title)}
        excludeBottom={true}
      >
        <View style={[styles.content, { paddingTop: insets.top + (homeHeader ? 160 : 80) }]}>{children}</View>
      </SafeContainer>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
