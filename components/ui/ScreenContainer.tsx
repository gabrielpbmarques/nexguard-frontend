import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { NexguardColors } from "../../constants/Colors";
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
}: ScreenContainerProps) {
  return (
    <SafeContainer
      backgroundColor={backgroundColor}
      excludeTop={excludeTop ?? (showHeader && !!title)}
      excludeBottom={true}
    >
      {showHeader && title && (
        <SafeHeader
          title={title}
          onBackPress={onBackPress}
          style={headerStyle}
          backgroundColor={headerBackgroundColor}
        />
      )}
      <View style={[styles.content, contentStyle]}>{children}</View>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
