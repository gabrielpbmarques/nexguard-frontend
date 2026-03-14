import { NexguardColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    Text,
    TextStyle,
    TouchableOpacity,
    ViewStyle,
} from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'outlineSecondary';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  iconPosition?: 'left' | 'right';
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
  fullWidth = false,
  icon,
  iconPosition = 'left',
}) => {
  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    };

    // Size styles
    const sizeStyles: Record<string, ViewStyle> = {
      small: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        minHeight: 36,
      },
      medium: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        minHeight: 48,
      },
      large: {
        paddingVertical: 16,
        paddingHorizontal: 32,
        minHeight: 56,
      },
    };

    // Variant styles
    const variantStyles: Record<string, ViewStyle> = {
      primary: {
        backgroundColor: disabled ? NexguardColors.gray400 : NexguardColors.primary,
        borderWidth: 1,
        borderColor: 'transparent',
      },
      secondary: {
        backgroundColor: disabled ? NexguardColors.gray200 : NexguardColors.secondary,
        borderWidth: 1,
        borderColor: 'transparent',
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: disabled ? NexguardColors.gray400 : NexguardColors.primary,
      },
      ghost: {
        backgroundColor: 'transparent',
        borderWidth: 0,
      },
      outlineSecondary: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: disabled ? NexguardColors.gray400 : NexguardColors.secondary,
      },
    };

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[variant],
      width: fullWidth ? '100%' : 'auto',
      opacity: disabled ? 0.6 : 1,
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle: TextStyle = {
      fontWeight: '600',
      textAlign: 'center',
    };

    // Size styles
    const sizeStyles: Record<string, TextStyle> = {
      small: {
        fontSize: 14,
      },
      medium: {
        fontSize: 18,
      },
      large: {
        fontSize: 20,
      },
    };

    // Variant styles
    const variantStyles: Record<string, TextStyle> = {
      primary: {
        color: NexguardColors.white,
      },
      secondary: {
        color: NexguardColors.white,
      },
      outline: {
        color: disabled ? NexguardColors.gray400 : NexguardColors.primary,
      },
      ghost: {
        color: disabled ? NexguardColors.gray400 : NexguardColors.primary,
      },
      outlineSecondary: {
        color: disabled ? NexguardColors.gray400 : NexguardColors.secondary,
      },
    };

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[variant],
    };
  };

  const getIconColor = () => {
    switch (variant) {
      case 'primary':
        return NexguardColors.white;
      case 'secondary':
        return NexguardColors.white;
      case 'outline':
        return NexguardColors.primary;
      case 'ghost':
        return NexguardColors.secondary;
      case 'outlineSecondary':
        return NexguardColors.secondary;
      default:
        return NexguardColors.white;
    }
  };

  const renderIcon = () => {
    if (!icon || loading) return null;
    
    const hasText = title && title.trim().length > 0;
    
    return (
      <MaterialCommunityIcons
        name={icon}
        size={size === 'small' ? 16 : size === 'large' ? 24 : 20}
        color={getIconColor()}
        style={{
          marginRight: iconPosition === 'left' && hasText ? 8 : 0,
          marginLeft: iconPosition === 'right' && hasText ? 8 : 0,
        }}
      />
    );
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading && (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? NexguardColors.white : NexguardColors.primary}
          style={{ marginRight: iconPosition === 'left' && title && title.trim().length > 0 ? 8 : 0 }}
        />
      )}
      
      {!loading && iconPosition === 'left' && renderIcon()}
      
      {title && title.trim().length > 0 && (
        <Text style={[getTextStyle(), textStyle]}>
          {title}
        </Text>
      )}
      
      {!loading && iconPosition === 'right' && renderIcon()}
    </TouchableOpacity>
  );
};
