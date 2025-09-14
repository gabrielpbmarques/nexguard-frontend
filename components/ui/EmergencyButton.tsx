import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Linking, PanResponder, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { NexguardColors } from '@/constants/Colors';
import { locationService } from '@/services/LocationService';
import { apiService } from '@/services/api';
import { CreateAlertDto } from '@/types/api';

const useEmergencyCharge = () => {
  const [chargeLevel, setChargeLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const dischargeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dischargeInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const MAX_CHARGE = 5;
  const DISCHARGE_DELAY = 1000;
  const DISCHARGE_SPEED = 50;
  const EMERGENCY_NUMBER = '41992596888';

  const startDischarge = () => {
    if (dischargeTimeout.current) clearTimeout(dischargeTimeout.current);
    if (dischargeInterval.current) clearInterval(dischargeInterval.current);

    dischargeTimeout.current = setTimeout(() => {
      dischargeInterval.current = setInterval(() => {
        setChargeLevel(prev => {
          const newLevel = prev - 0.1;
          if (newLevel <= 0) {
            if (dischargeInterval.current) clearInterval(dischargeInterval.current);
            return 0;
          }
          return newLevel;
        });
      }, DISCHARGE_SPEED);
    }, DISCHARGE_DELAY);
  };

  const handleEmergencyActivation = async () => {
    setIsLoading(true);
    try {
      const location = await locationService.getCurrentLocation();

      const alertData: CreateAlertDto = {
        latitude: location?.coords.latitude || -15.7942,
        longitude: location?.coords.longitude || -47.8822,
        alertDetails: {
          type: 'urgente',
          life_in_danger: true,
          people_in_danger: true,
          criminal_is_present: false,
          more_details: location
            ? 'Alerta de emergência ativado via botão SOS'
            : 'Alerta de emergência ativado via botão SOS (localização aproximada)'
        }
      };

      await apiService.createAlert(alertData);

      Alert.alert(
        'EMERGÊNCIA ATIVADA',
        'Alerta urgente enviado às autoridades!\n\nDeseja também ligar para emergência?',
        [
          { text: 'Apenas Alerta', style: 'cancel' },
          {
            text: 'Ligar Também',
            style: 'destructive',
            onPress: () => {
              Linking.openURL(`tel:191`).catch(() => {
                Alert.alert('Erro', 'Não foi possível fazer a ligação', [{ text: 'OK' }], { type: 'error' });
              });
            }
          }
        ],
        { type: 'emergency' }
      );
    } catch (error) {
      Alert.alert(
        'Erro no Alerta',
        'Não foi possível enviar o alerta. Deseja ligar diretamente para emergência?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Ligar Agora',
            style: 'destructive',
            onPress: () => {
              Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => {
                Alert.alert('Erro', 'Não foi possível fazer a ligação', [{ text: 'OK' }], { type: 'error' });
              });
            }
          }
        ],
        { type: 'error' }
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCharge = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {}

    if (dischargeTimeout.current) clearTimeout(dischargeTimeout.current);
    if (dischargeInterval.current) clearInterval(dischargeInterval.current);

    setChargeLevel(prev => {
      const newLevel = Math.min(prev + 1, MAX_CHARGE);
      if (newLevel === MAX_CHARGE) {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {}
        setTimeout(() => {
          handleEmergencyActivation();
          setChargeLevel(0);
        }, 100);
        return MAX_CHARGE;
      } else {
        startDischarge();
        return newLevel;
      }
    });
  };

  useEffect(() => {
    return () => {
      if (dischargeTimeout.current) clearTimeout(dischargeTimeout.current);
      if (dischargeInterval.current) clearInterval(dischargeInterval.current);
    };
  }, []);

  return {
    chargeLevel,
    handleCharge,
    chargeProgress: chargeLevel / MAX_CHARGE,
    isLoading,
  };
};

type EmergencyButtonProps = {
  variant?: 'tab' | 'floating';
  containerStyle?: ViewStyle;
};

const EmergencyButton = ({ variant = 'tab', containerStyle }: EmergencyButtonProps) => {
  const { chargeLevel, handleCharge, chargeProgress, isLoading } = useEmergencyCharge();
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
  }, [isLoading]);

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
