import React, { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface FormContainerProps {
  children: ReactNode;
  footerComponent?: ReactNode;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  footerStyle?: ViewStyle;
  useKeyboardAvoiding?: boolean;
  keyboardVerticalOffset?: number;
  behavior?: 'padding' | 'height' | 'position';
}

export const FormContainer: React.FC<FormContainerProps> = ({
  children,
  footerComponent,
  style,
  contentStyle,
  footerStyle,
  useKeyboardAvoiding = true,
  keyboardVerticalOffset,
  behavior,
}) => {
  const insets = useSafeAreaInsets();

  if (!useKeyboardAvoiding) {
    return (
      <View style={[styles.container, style]}>
        <View style={[styles.content, contentStyle]}>
          {children}
        </View>
        {footerComponent && (
          <View 
            style={[
              styles.footer, 
              { paddingBottom: insets.bottom },
              footerStyle,
            ]}
          >
            {footerComponent}
          </View>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, style]}
      behavior={behavior ?? (Platform.OS === 'ios' ? 'padding' : 'height')}
      keyboardVerticalOffset={keyboardVerticalOffset ?? (Platform.OS === 'ios' ? 0 : 20)}
    >
      <View style={[styles.content, contentStyle]}>
        {children}
      </View>
      {footerComponent && (
        <View 
          style={[
            styles.footer, 
            { paddingBottom: insets.bottom },
            footerStyle,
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
    paddingTop: 16,
    backgroundColor: 'transparent',
  },
});
