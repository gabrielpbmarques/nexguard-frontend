import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { NexguardColors } from '../../constants/Colors';

export default function TabBarBackground() {
  const screenWidth = Dimensions.get('window').width;
  const centerX = screenWidth / 2;
  const cutoutRadius = 45; // Raio maior para acomodar melhor o botão
  const curveRadius = 20; // Raio das curvas laterais
  
  // Criando path SVG com cutout real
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
      {/* SVG Footer with real cutout */}
      <Svg
        width={screenWidth}
        height={90}
        style={StyleSheet.absoluteFill}
      >
        <Path
          d={createCutoutPath()}
          fill={NexguardColors.secondary}
          stroke={NexguardColors.secondaryLight}
          strokeWidth={1}
        />
      </Svg>
      
      {/* Subtle shadow */}
      <View style={styles.shadow} />
    </View>
  );
}

export function useBottomTabOverflow() {
  return 0;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
  },
  shadow: {
    position: 'absolute',
    top: 2,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: NexguardColors.black,
    opacity: 0.2,
  },
});
