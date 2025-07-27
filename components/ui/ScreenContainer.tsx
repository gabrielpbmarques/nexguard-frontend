import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { SafeContainer } from './SafeContainer';
import { SafeHeader } from './SafeHeader';
import { NexguardColors } from '../../constants/Colors';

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
    <SafeContainer backgroundColor={backgroundColor} excludeTop={excludeTop ?? (showHeader && !!title)}>
      {showHeader && title && (
        <SafeHeader
          title={title}
          onBackPress={onBackPress}
          style={headerStyle}
          backgroundColor={headerBackgroundColor}
        />
      )}
      <View style={[styles.content, contentStyle]}>
        {children}
      </View>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
