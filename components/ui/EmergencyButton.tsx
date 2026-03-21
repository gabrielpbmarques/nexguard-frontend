import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { NexguardColors } from '@/constants/Colors';
import { useEmergencyButton } from '@/contexts/EmergencyButtonContext';

type EmergencyButtonProps = {
  variant?: 'tab' | 'floating';
  containerStyle?: ViewStyle;
};

const EmergencyButton = ({ variant = 'tab', containerStyle }: EmergencyButtonProps) => {
  const { chargeLevel, handleCharge, chargeProgress, isLoading } = useEmergencyButton();
  const loadingAnimation = useRef(new Animated.Value(0)).current;
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3,
    onPanResponderGrant: () => {
      pan.setOffset({ x: (pan as any).x._value, y: (pan as any).y._value });
      pan.setValue({ x: 0, y: 0 });
    },
    onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
    onPanResponderRelease: () => {
      pan.flattenOffset();
    },
    onPanResponderTerminate: () => {
      pan.flattenOffset();
    }
  }), [pan]);

  useEffect(() => {
    if (isLoading) {
      Animated.loop(
        Animated.timing(loadingAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      loadingAnimation.setValue(0);
    }
  }, [
    isLoading,
    loadingAnimation
  ]);

  const content = (
    <TouchableOpacity
        onPress={handleCharge}
        disabled={isLoading}
        style={{
          top: variant === 'tab' ? -15 : 0,
          justifyContent: 'center',
          alignItems: 'center',
          width: 74,
          height: 74,
          borderRadius: 37,
          backgroundColor: '#E53E3E',
          shadowColor: NexguardColors.black,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.25,
          shadowRadius: 12,
          elevation: 12,
          borderWidth: 4,
          borderColor: NexguardColors.white,
        }}
        activeOpacity={0.85}
      >
        {chargeLevel > 0 && (
          <Svg
            width={74}
            height={74}
            style={{ position: 'absolute', top: -4, left: -4 }}
          >
            <Circle
              cx={37}
              cy={37}
              r={35}
              stroke={NexguardColors.primary}
              strokeWidth={3}
              fill="transparent"
              strokeDasharray={2 * Math.PI * 35}
              strokeDashoffset={2 * Math.PI * 35 * (1 - chargeProgress)}
              strokeLinecap="round"
              transform="rotate(-90 37 37)"
              opacity={0.9}
            />
          </Svg>
        )}

        {isLoading ? (
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                borderWidth: 3,
                borderColor: NexguardColors.white,
                borderTopColor: 'transparent',
                transform: [{
                  rotate: loadingAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg']
                  })
                }]
              }}
            />
            <Text style={{ 
              fontSize: 10, 
              fontWeight: '600', 
              color: NexguardColors.white,
              marginTop: 4,
              letterSpacing: 0.3,
            }}>Enviando...</Text>
          </View>
        ) : (
          <Text style={{ 
            fontSize: 20, 
            fontWeight: '800', 
            color: NexguardColors.white,
            letterSpacing: 0.5,
          }}>SOS</Text>
        )}
      </TouchableOpacity>
  );

  if (variant === 'floating') {
    return (
      <Animated.View
        style={[{ alignItems: 'center', justifyContent: 'center', transform: pan.getTranslateTransform() }, containerStyle]}
        {...panResponder.panHandlers}
      >
        {content}
      </Animated.View>
    );
  }

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {content}
    </View>
  );
};

export default EmergencyButton;
