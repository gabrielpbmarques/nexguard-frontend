import { NexguardLoading } from '@/components/ui/LoadingSpinner';
import { SafeContainer } from '@/components/ui/SafeContainer';
import { NexguardColors } from '@/constants/Colors';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export default function LoadingScreen() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    // Wait for auth context to finish loading
    if (!isLoading) {
      // Navigate based on authentication status
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    }
  }, [isLoading, isAuthenticated, router]);

  return (
    <SafeContainer backgroundColor={NexguardColors.secondary}>
      <NexguardLoading
        text="Inicializando aplicativo..."
        fullScreen={true}
      />
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  // Estilos removidos - SafeContainer gerencia o layout
});
