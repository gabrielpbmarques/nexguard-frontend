import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  ViewStyle,
} from 'react-native';
import { NexguardColors } from '../../constants/Colors';

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  text?: string;
  style?: ViewStyle;
  fullScreen?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  color = NexguardColors.primary,
  text,
  style,
  fullScreen = false,
}) => {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinAnimation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    spinAnimation.start();

    return () => spinAnimation.stop();
  }, [spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getSizeStyle = () => {
    const sizes = {
      small: { width: 24, height: 24, borderWidth: 2 },
      medium: { width: 40, height: 40, borderWidth: 3 },
      large: { width: 60, height: 60, borderWidth: 4 },
    };
    return sizes[size];
  };

  const getTextSize = () => {
    const textSizes = {
      small: 12,
      medium: 14,
      large: 16,
    };
    return textSizes[size];
  };

  const containerStyle = fullScreen
    ? styles.fullScreenContainer
    : styles.container;

  return (
    <View style={[containerStyle, style]}>
      <Animated.View
        style={[
          styles.spinner,
          getSizeStyle(),
          {
            borderColor: `${color}20`,
            borderTopColor: color,
            transform: [{ rotate: spin }],
          },
        ]}
      />
      {text && (
        <Text
          style={[
            styles.text,
            {
              fontSize: getTextSize(),
              color: NexguardColors.secondary,
            },
          ]}
        >
          {text}
        </Text>
      )}
    </View>
  );
};

// Nexguard Logo Loading Component
export const NexguardLoading: React.FC<{
  text?: string;
  fullScreen?: boolean;
  style?: ViewStyle;
}> = ({ text = 'Carregando...', fullScreen = true, style }) => {
  const pulseValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1.1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    pulseAnimation.start();

    return () => pulseAnimation.stop();
  }, [pulseValue]);

  const containerStyle = fullScreen
    ? styles.fullScreenContainer
    : styles.container;

  return (
    <View style={[containerStyle, style]}>
      <Animated.View
        style={[
          styles.logoContainer,
          {
            transform: [{ scale: pulseValue }],
          },
        ]}
      >
        {/* Nexguard Shield Icon */}
        <View style={styles.shield}>
          <View style={styles.shieldInner}>
            <Text style={styles.logoText}>N</Text>
          </View>
        </View>
      </Animated.View>
      
      <Text style={styles.brandText}>NEXGUARD</Text>
      <Text style={styles.tagline}>PROTEÇÃO DE PRÓXIMO NÍVEL</Text>
      
      {text && (
        <Text style={styles.loadingText}>{text}</Text>
      )}
      
      <LoadingSpinner
        size="small"
        color={NexguardColors.primary}
        style={{ marginTop: 20 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  fullScreenContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.secondary,
    padding: 20,
  },
  spinner: {
    borderRadius: 50,
  },
  text: {
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  shield: {
    width: 80,
    height: 90,
    backgroundColor: NexguardColors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: NexguardColors.primary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  shieldInner: {
    width: 60,
    height: 70,
    backgroundColor: NexguardColors.secondary,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: NexguardColors.primary,
  },
  brandText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: NexguardColors.white,
    letterSpacing: 2,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 12,
    color: NexguardColors.primary,
    letterSpacing: 1,
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 14,
    color: NexguardColors.gray400,
    textAlign: 'center',
    marginTop: 20,
  },
});
