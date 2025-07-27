import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NexguardColors } from '../../constants/Colors';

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
  style,
  backgroundColor = NexguardColors.background,
  excludeTop = false,
  excludeBottom = false,
  excludeLeft = false,
  excludeRight = false,
}: SafeContainerProps) {
  const insets = useSafeAreaInsets();

  const containerStyle: ViewStyle = {
    flex: 1,
    backgroundColor,
    paddingTop: excludeTop ? 0 : insets.top,
    paddingBottom: excludeBottom ? 0 : insets.bottom,
    paddingLeft: excludeLeft ? 0 : insets.left,
    paddingRight: excludeRight ? 0 : insets.right,
  };

  return (
    <View style={[containerStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Estilos adicionais se necessário
});
