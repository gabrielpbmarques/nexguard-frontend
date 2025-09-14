import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Linking, Platform, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { HapticTab } from '@/components/HapticTab';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { NexguardColors } from '@/constants/Colors';
import { locationService } from '@/services/LocationService';
import { apiService } from '@/services/api';
import { CreateAlertDto } from '@/types/api';

// Sistema de charge do botão de emergência
const useEmergencyCharge = () => {
  // Verificar se haptics está disponível
  useEffect(() => {
    console.log('📱 Verificando disponibilidade do Haptics...');
    console.log('Platform:', Platform.OS);
    console.log('Haptics disponível:', typeof Haptics.impactAsync === 'function');
  }, []);
  const [chargeLevel, setChargeLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const chargeAnimation = useRef(new Animated.Value(0)).current;
  const dischargeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dischargeInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  
  const MAX_CHARGE = 5;
  const DISCHARGE_DELAY = 1000; // 1 segundo para começar a descarregar
  const DISCHARGE_SPEED = 50; // velocidade de descarga mais suave
  const EMERGENCY_NUMBER = '41992596888'; // Número para testes - altere para '190' em produção
  
  const startDischarge = () => {
    if (dischargeTimeout.current) {
      clearTimeout(dischargeTimeout.current);
    }
    if (dischargeInterval.current) {
      clearInterval(dischargeInterval.current);
    }
    
    dischargeTimeout.current = setTimeout(() => {
      dischargeInterval.current = setInterval(() => {
        setChargeLevel(prev => {
          const newLevel = prev - 0.1; // Descarga mais suave (0.1 por vez)
          if (newLevel <= 0) {
            if (dischargeInterval.current) {
              clearInterval(dischargeInterval.current);
            }
            return 0;
          }
          return newLevel;
        });
      }, DISCHARGE_SPEED);
    }, DISCHARGE_DELAY);
  };
  
  const handleCharge = () => {
    console.log('🔥 Botão de emergência pressionado - tentando haptic feedback');
    
    // Feedback tátil no clique - usando Heavy para iPhone ser mais perceptivel
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      console.log('✅ Haptic feedback Heavy executado');
    } catch (error) {
      console.log('❌ Haptic feedback não disponível:', error);
    }
    
    if (dischargeTimeout.current) {
      clearTimeout(dischargeTimeout.current);
    }
    if (dischargeInterval.current) {
      clearInterval(dischargeInterval.current);
    }
    
    setChargeLevel(prev => {
      const newLevel = Math.min(prev + 1, MAX_CHARGE);
      
      if (newLevel === MAX_CHARGE) {
        console.log('🎆 Charge completo! Executando haptic de sucesso');
        
        // Feedback tátil intenso para charge completo
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          console.log('✅ Success haptic feedback executado');
        } catch (error) {
          console.log('❌ Success haptic feedback não disponível:', error);
        }
        
        // Ativar emergência!
        setTimeout(() => {
          handleEmergencyActivation();
          setChargeLevel(0);
        }, 100);
        return MAX_CHARGE;
      } else {
        // Iniciar descarga após delay
        startDischarge();
        return newLevel;
      }
    });
  };
  
  const handleEmergencyActivation = async () => {
    setIsLoading(true);
    try {
      // Obter localização atual (usa cache se disponível)
      const location = await locationService.getCurrentLocation();
      
      // Criar alerta emergencial mesmo sem localização precisa
      const alertData: CreateAlertDto = {
        latitude: location?.coords.latitude || -15.7942, // Centro do Brasil como fallback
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
      
      // Mostrar confirmação e opção de ligar
      Alert.alert(
        'EMERGÊNCIA ATIVADA',
        'Alerta urgente enviado às autoridades!\n\nDeseja também ligar para emergência?',
        [
          {
            text: 'Apenas Alerta',
            style: 'cancel',
            onPress: () => {
              console.log('✅ Usuário optou por apenas enviar alerta');
            }
          },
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
      console.error('❌ Erro ao criar alerta emergencial:', error);
      
      // Em caso de erro na API, ainda oferece ligação direta
      Alert.alert(
        'Erro no Alerta',
        'Não foi possível enviar o alerta. Deseja ligar diretamente para emergência?',
        [
          {
            text: 'Cancelar',
            style: 'cancel'
          },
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
  
  // Animação da borda e loading
  useEffect(() => {
    if (isLoading) {
      // Animação contínua de rotação para loading
      Animated.loop(
        Animated.timing(chargeAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: false,
        })
      ).start();
    } else {
      // Animação normal do charge
      Animated.timing(chargeAnimation, {
        toValue: chargeLevel / MAX_CHARGE,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  }, [chargeLevel, isLoading]);
  
  return {
    chargeLevel,
    handleCharge,
    chargeProgress: chargeLevel / MAX_CHARGE,
    isLoading,
  };
};

const EmergencyButton = () => {
  const { chargeLevel, handleCharge, chargeProgress, isLoading } = useEmergencyCharge();
  const loadingAnimation = useRef(new Animated.Value(0)).current;
  
  // Animação de loading independente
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
  
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <TouchableOpacity
        onPress={handleCharge}
        disabled={isLoading}
        style={{
          top: -15,
          justifyContent: 'center',
          alignItems: 'center',
          width: 74,
          height: 74,
          borderRadius: 37,
          backgroundColor: '#E53E3E',
          shadowColor: NexguardColors.black,
          shadowOffset: {
            width: 0,
            height: 6,
          },
          shadowOpacity: 0.25,
          shadowRadius: 12,
          elevation: 12,
          borderWidth: 4,
          borderColor: NexguardColors.white,
        }}
        activeOpacity={0.85}
      >
        {/* Progresso circular SVG que acompanha a borda */}
        {chargeLevel > 0 && (
          <Svg
            width={74}
            height={74}
            style={{
              position: 'absolute',
              top: -4,
              left: -4,
            }}
          >
            <Circle
              cx={37} // Centro do botão
              cy={37} // Centro do botão
              r={35} // Raio menor que o botão para ficar dentro da borda
              stroke={NexguardColors.primary}
              strokeWidth={3} // Stroke visível
              fill="transparent"
              strokeDasharray={2 * Math.PI * 35} // Circunferência do raio 35
              strokeDashoffset={2 * Math.PI * 35 * (1 - chargeProgress)} // Progresso dinâmico
              strokeLinecap="round"
              transform="rotate(-90 37 37)" // Começa do topo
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
    </View>
  );
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: NexguardColors.primary,
        tabBarInactiveTintColor: NexguardColors.gray400,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            position: 'absolute',
            height: 90,
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            borderTopColor: 'transparent',
            elevation: 0,
            shadowOpacity: 0,
            shadowColor: 'transparent',
            shadowOffset: { width: 0, height: 0 },
            shadowRadius: 0,
          },
          default: {
            height: 90,
            backgroundColor: 'transparent',
            borderTopWidth: 1,
            borderTopColor: NexguardColors.gray200,
            elevation: 8,
            shadowColor: NexguardColors.black,
            shadowOffset: {
              width: 0,
              height: -2,
            },
            shadowOpacity: 0.1,
            shadowRadius: 8,
          },
        }),
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: '600',
          marginTop: -2,
          marginBottom: 4,
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="emergency"
        options={{
          title: '',
          tabBarIcon: () => <EmergencyButton />,
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
          },
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Configurações',
          tabBarIcon: ({ color }) => <Ionicons name="settings" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
