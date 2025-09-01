import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Text, TouchableWithoutFeedback, View } from 'react-native';
import { Button } from '../ui/Button';
import { NexguardColors } from '../../constants/Colors';

type Props = {
  visible: boolean;
  distanceKm: number;
  estimatedMinutes: number;
  onClose: () => void;
  onViewCertificate: () => void;
};

export function CertificateModal({ visible, distanceKm, estimatedMinutes, onClose, onViewCertificate }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    if (visible) {
      opacity.setValue(0);
      scale.setValue(0.92);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 12, stiffness: 120 }),
      ]).start();
    }
  }, [visible, opacity, scale]);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 1000, elevation: 10 }}>
          <TouchableWithoutFeedback>
            <Animated.View style={{ width: '86%', borderRadius: 16, backgroundColor: NexguardColors.white, padding: 20, elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, opacity, transform: [{ scale }] }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: NexguardColors.secondary, textAlign: 'center' }}>Parabéns!</Text>
              <Text style={{ fontSize: 16, color: NexguardColors.gray600, textAlign: 'center', marginTop: 4, marginBottom: 16 }}>Você concluiu a rota</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <Text style={{ fontSize: 14, color: NexguardColors.gray700 }}>Distância</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: NexguardColors.secondary }}>{distanceKm.toFixed(1)} km</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <Text style={{ fontSize: 14, color: NexguardColors.gray700 }}>Duração</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: NexguardColors.secondary }}>{formatTime(estimatedMinutes)}</Text>
              </View>
              <Button title="Ver Certificado" onPress={onViewCertificate} variant="secondary" fullWidth style={{ marginTop: 16 }} icon="certificate" />
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

function formatTime(mins: number) {
  const m = Math.round(mins);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return `${r} min`;
  return `${h} h ${r} min`;
}
