/* eslint-disable react/display-name */
import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useState } from 'react';
import {
    StyleProp,
    StyleSheet,
    Text,
    TextInput,
    TextStyle,
    TouchableOpacity,
    View,
    ViewStyle,
} from 'react-native';

interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  error?: string;
  disabled?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  required?: boolean;
  maxLength?: number;
  // Navigation props
  returnKeyType?: 'done' | 'next' | 'search' | 'send' | 'go' | 'default';
  onSubmitEditing?: () => void;
  blurOnSubmit?: boolean;
  onFocus?: (e: any) => void;
}

export const Input = forwardRef<React.ComponentRef<typeof TextInput>, InputProps>((
  {
    label,
    placeholder,
    value,
    onChangeText,
    secureTextEntry = false,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
    error,
    disabled = false,
    multiline = false,
    numberOfLines = 1,
    leftIcon,
    rightIcon,
    onRightIconPress,
    style,
    inputStyle,
    maxLength,
    returnKeyType = 'default',
    onSubmitEditing,
    blurOnSubmit = true,
    onFocus,
  },
  ref
) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleTogglePassword = () => {
    setShowPassword(!showPassword);
  };

  const getContainerStyle = (): ViewStyle => ({
    marginBottom: 16,
  });

  const getLabelStyle = (): TextStyle => ({
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
  });

  const getInputContainerStyle = (): ViewStyle => ({
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 16,
    backgroundColor: NexguardColors.white,
    borderColor: error 
      ? NexguardColors.error 
      : isFocused 
        ? NexguardColors.primary 
        : NexguardColors.gray200,
    paddingHorizontal: 12,
    minHeight: multiline ? 160 : 60,
  });

  const getInputStyle = (): TextStyle => ({
    flex: 1,
    fontSize: 18,
    color: NexguardColors.secondary,
    paddingVertical: multiline ? 16 : 0,
    textAlignVertical: 'top',
  });

  const getErrorStyle = (): TextStyle => ({
    fontSize: 14,
    color: NexguardColors.error,
    marginTop: 4,
  });

  const getIconColor = () => {
    if (error) return NexguardColors.error;
    if (isFocused) return NexguardColors.primary;
    return NexguardColors.gray500;
  };

  return (
    <View style={[getContainerStyle(), style]}>
      {label && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={getLabelStyle()}>{label}</Text>
          {/* {required && (
            <Text style={{ color: NexguardColors.error, fontSize: 16, fontWeight: '600', marginLeft: 2 }}>*</Text>
          )} */}
        </View>
      )}
      
      <View style={getInputContainerStyle()}>
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={20}
            color={getIconColor()}
            style={{ marginRight: 8 }}
          />
        )}
        
        <TextInput
          ref={ref}
          style={[getInputStyle(), inputStyle]}
          placeholder={placeholder}
          placeholderTextColor={NexguardColors.gray500}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={!disabled}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          blurOnSubmit={blurOnSubmit}
          onFocus={(e) => { setIsFocused(true); onFocus?.(e); }}
          onBlur={() => setIsFocused(false)}
        />
        
        {secureTextEntry && (
          <TouchableOpacity
            onPress={handleTogglePassword}
            style={{ marginLeft: 8 }}
          >
            <Ionicons
              name={showPassword ? 'eye-off' : 'eye'}
              size={20}
              color={getIconColor()}
            />
          </TouchableOpacity>
        )}
        
        {rightIcon && !secureTextEntry && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={{ marginLeft: 8 }}
          >
            <Ionicons
              name={rightIcon}
              size={20}
              color={getIconColor()}
            />
          </TouchableOpacity>
        )}
      </View>
      
      {error && (
        <Text style={getErrorStyle()}>{error}</Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  // Additional styles if needed
});
