import { NexguardLoading } from '@/components/ui/LoadingSpinner';
import { SafeContainer } from '@/components/ui/SafeContainer';
import { NexguardColors } from '@/constants/Colors';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function LoadingScreen() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isLoading) {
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
