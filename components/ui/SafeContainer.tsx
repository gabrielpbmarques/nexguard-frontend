import { NexguardColors } from '@/constants/Colors';
import { useContentInsets } from '@/hooks/useContentInsets';
import React from 'react';
import { View, ViewStyle } from 'react-native';

interface SafeContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
  excludeTop?: boolean;
  excludeBottom?: boolean;
  excludeLeft?: boolean;
  excludeRight?: boolean;
}

export function SafeContainer({
  children,
  backgroundColor = NexguardColors.background,
}: SafeContainerProps) {
  const insets = useContentInsets();

  const containerStyle: ViewStyle = {
    flex: 1,
    backgroundColor,
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  return (
    <View style={[containerStyle]}>
      {children}
    </View>
  );
}
