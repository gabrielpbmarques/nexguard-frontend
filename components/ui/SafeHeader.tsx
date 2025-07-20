import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { NexguardColors } from '../../constants/Colors';

interface SafeHeaderProps {
  title: string;
  onBackPress?: () => void;
  rightComponent?: React.ReactNode;
  backgroundColor?: string;
  textColor?: string;
}

export const SafeHeader: React.FC<SafeHeaderProps> = ({
  title,
  onBackPress,
  rightComponent,
  backgroundColor = NexguardColors.secondary,
  textColor = NexguardColors.white,
}) => {
  const insets = useSafeAreaInsets();
  
  const headerHeight = 60;
  const totalHeaderHeight = insets.top + headerHeight;

  const handleBackPress = () => {
    if (onBackPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onBackPress();
    }
  };

  return (
    <View style={[
      styles.header, 
      { 
        backgroundColor,
        paddingTop: insets.top + 12, 
        height: totalHeaderHeight 
      }
    ]}>
      {/* Left Side */}
      <View style={styles.headerSide}>
        {onBackPress ? (
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}
      </View>
      
      {/* Center Title */}
      <View style={styles.headerCenter}>
        <Text style={[styles.headerTitle, { color: textColor }]}>{title}</Text>
      </View>
      
      {/* Right Side */}
      <View style={styles.headerSide}>
        {rightComponent && (
          <View style={styles.headerRight}>
            {rightComponent}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  headerSide: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
