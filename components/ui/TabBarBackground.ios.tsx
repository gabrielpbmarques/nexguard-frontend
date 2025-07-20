import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { NexguardColors } from '../../constants/Colors';

export default function BlurTabBarBackground() {
  const screenWidth = Dimensions.get('window').width;
  const centerX = screenWidth / 2;
  const cutoutRadius = 45;
  const curveRadius = 15;
  
  const createCutoutPath = () => {
    const leftCurveX = centerX - cutoutRadius - curveRadius;
    const rightCurveX = centerX + cutoutRadius + curveRadius;
    
    return `
      M 0,0
      L ${leftCurveX},0
      Q ${centerX - cutoutRadius},0 ${centerX - cutoutRadius},${curveRadius}
      A ${cutoutRadius},${cutoutRadius} 0 0,0 ${centerX + cutoutRadius},${curveRadius}
      Q ${centerX + cutoutRadius},0 ${rightCurveX},0
      L ${screenWidth},0
      L ${screenWidth},90
      L 0,90
      Z
    `;
  };

  return (
    <View style={styles.container}>
      {/* Background Blur */}
      <BlurView
        tint="light"
        intensity={95}
        style={StyleSheet.absoluteFill}
      />
      
      {/* SVG Cutout Mask */}
      <Svg
        width={screenWidth}
        height={90}
        style={StyleSheet.absoluteFill}
      >
        <Path
          d={createCutoutPath()}
          fill={`${NexguardColors.secondary}F5`}
          stroke={NexguardColors.secondaryLight}
          strokeWidth={1}
          opacity={0.95}
        />
      </Svg>
      
      {/* Subtle gradient overlay */}
      <View style={styles.gradientOverlay} />
    </View>
  );
}

export function useBottomTabOverflow() {
  return useBottomTabBarHeight();
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: `${NexguardColors.secondary}10`,
  },
});
