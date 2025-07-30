/**
 * Nexguard App Color Palette
 * Based on the official Nexguard logo colors
 * Primary: Nexguard Green (#00FF88)
 * Secondary: Dark Navy (#1A2332)
 */

// Nexguard Brand Colors
export const NexguardColors = {
  // Primary Colors
  primary: '#4BD9AC',       // Novo Nexguard Green
  primaryDark: '#3CB28A',   // Versão mais escura (pressed states)
  primaryLight: '#6DE5BE',  // Versão mais clara (highlights)  
  
  // Secondary Colors
  secondary: '#1A2332',      // Dark Navy from logo
  secondaryLight: '#2A3442', // Lighter navy
  secondaryDark: '#0F1419',  // Darker navy
  
  // Neutral Colors
  white: '#FFFFFF',
  black: '#000000',
  background: '#F8F9FA',
  text: '#212529',
  gray100: '#F8F9FA',
  gray200: '#E9ECEF',
  gray300: '#DEE2E6',
  gray400: '#CED4DA',
  gray500: '#ADB5BD',
  gray600: '#6C757D',
  gray700: '#495057',
  gray800: '#343A40',
  gray900: '#212529',
  
  // Status Colors
  success: '#28A745',
  warning: '#FFC107',
  warningLight: '#FFF3CD',
  error: '#DC3545',
  errorLight: '#F8D7DA',
  info: '#17A2B8',
  
  // Transparency
  overlay: 'rgba(26, 35, 50, 0.8)',
  backdrop: 'rgba(0, 0, 0, 0.5)',
};

// Legacy Colors for compatibility
const tintColorLight = NexguardColors.primary;
const tintColorDark = NexguardColors.white;

export const Colors = {
  light: {
    text: NexguardColors.secondary,
    background: NexguardColors.white,
    tint: tintColorLight,
    icon: NexguardColors.gray600,
    tabIconDefault: NexguardColors.gray600,
    tabIconSelected: tintColorLight,
    card: NexguardColors.white,
    border: NexguardColors.gray200,
    notification: NexguardColors.primary,
  },
  dark: {
    text: NexguardColors.white,
    background: NexguardColors.secondary,
    tint: tintColorDark,
    icon: NexguardColors.gray400,
    tabIconDefault: NexguardColors.gray400,
    tabIconSelected: tintColorDark,
    card: NexguardColors.secondaryLight,
    border: NexguardColors.gray700,
    notification: NexguardColors.primary,
  },
};
