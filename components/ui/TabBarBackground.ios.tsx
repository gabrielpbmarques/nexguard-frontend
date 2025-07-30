import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Mask, Path, Rect } from 'react-native-svg';
import { NexguardColors } from '../../constants/Colors';

export default function BlurTabBarBackground() {
  const screenWidth = Dimensions.get('window').width;
  const centerX = screenWidth / 2;
  const cutoutRadius = 41; // Raio do cutout (82/2)
  const curveRadius = 15;

  // Path para o fundo sólido (excluindo o cutout)
  const createBackgroundPath = () => {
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
      {/* SVG com fundo sólido e cutout transparente */}
      <Svg
        width={screenWidth}
        height={90}
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          {/* Máscara para criar o cutout transparente */}
          <Mask id="cutoutMask">
            {/* Fundo branco (área visível) */}
            <Rect width={screenWidth} height={90} fill="white" />
            {/* Círculo preto (área transparente - cutout) */}
            <Circle
              cx={centerX}
              cy={-37}
              r={cutoutRadius}
              fill="black"
            />
          </Mask>
        </Defs>
        
        {/* Background com máscara aplicada */}
        <Path
          d={createBackgroundPath()}
          fill={NexguardColors.secondary}
          mask="url(#cutoutMask)"
        />
      </Svg>
    </View>
  );
}

export function useBottomTabOverflow() {
  return useBottomTabBarHeight();
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
    overflow: 'hidden',
  },
  shadow: {
    position: 'absolute',
    top: -2,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: NexguardColors.black,
    opacity: 0.1,
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
});
