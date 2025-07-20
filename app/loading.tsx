import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { NexguardLoading } from '../components/ui/LoadingSpinner';
import { NexguardColors } from '../constants/Colors';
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
    <View style={styles.container}>
      <NexguardLoading
        text="Inicializando aplicativo..."
        fullScreen={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.secondary,
  },
});
