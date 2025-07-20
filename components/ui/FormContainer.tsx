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
}

export const FormContainer: React.FC<FormContainerProps> = ({
  children,
  footerComponent,
  style,
  contentStyle,
  footerStyle,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={[styles.container, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View style={[styles.content, contentStyle]}>
        {children}
      </View>
      
      {footerComponent && (
        <View 
          style={[
            styles.footer, 
            footerStyle,
            { paddingBottom: insets.bottom + 36 }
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
