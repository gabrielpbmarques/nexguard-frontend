import React, { ReactNode, useEffect, useState } from 'react';
import {
  View,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface KeyboardAvoidingContainerProps {
  children: ReactNode;
  footerComponent?: ReactNode;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  footerStyle?: ViewStyle;
}

export const KeyboardAvoidingContainer: React.FC<KeyboardAvoidingContainerProps> = ({
  children,
  footerComponent,
  style,
  contentStyle,
  footerStyle,
}) => {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );

    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
    };
  }, []);

  // Ajuste mais suave para o footer
  const footerBottomMargin = keyboardHeight > 0 
    ? Platform.OS === 'ios' 
      ? Math.min(keyboardHeight - insets.bottom, keyboardHeight * 0.6) // Máximo 60% da altura do teclado
      : Math.min(keyboardHeight, 250) // Máximo 250px no Android
    : 0;

  return (
    <KeyboardAvoidingView
      style={[styles.container, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.content, contentStyle]}>
        {children}
      </View>
      
      {footerComponent && (
        <View 
          style={[
            styles.footer, 
            footerStyle,
            { 
              marginBottom: Math.max(footerBottomMargin, 0),
              paddingBottom: Platform.OS === 'ios' ? insets.bottom : 16
            }
          ]}
        >
          {footerComponent}
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
});
