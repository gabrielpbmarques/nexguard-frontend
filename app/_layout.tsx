import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import 'react-native-get-random-values';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/useColorScheme';
import { MD3DarkTheme, MD3LightTheme, Provider as PaperProvider } from 'react-native-paper';
import { DeviceModal } from '../components/DeviceModal';
import { NexguardColors } from '../constants/Colors';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { DialogProvider } from '../contexts/DialogContext';
import { LocationProvider } from '../contexts/LocationContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import { PilgrimageProvider } from '../contexts/PilgrimageContext';

const NexguardNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: NexguardColors.primary,
    background: NexguardColors.white,
    card: NexguardColors.white,
    text: NexguardColors.secondary,
    border: NexguardColors.gray200,
    notification: NexguardColors.primary,
  },
};

const NexguardNavDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: NexguardColors.primary,
    background: NexguardColors.secondary,
    card: NexguardColors.secondaryLight,
    text: NexguardColors.white,
    border: NexguardColors.gray700,
    notification: NexguardColors.primary,
  },
};

const NexguardPaperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: NexguardColors.primary,
    background: NexguardColors.white,
    surface: NexguardColors.white,
    onSurface: NexguardColors.secondary,
    outline: NexguardColors.gray200,
  },
};

const NexguardPaperDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: NexguardColors.primary,
    background: NexguardColors.secondary,
    surface: NexguardColors.secondaryLight,
    onSurface: NexguardColors.white,
    outline: NexguardColors.gray700,
  },
};

// Error Fallback Component
function ErrorFallback({ error }: { error: Error }) {
  return (
    <View style={errorStyles.container}>
      <Text style={errorStyles.title}>Oops! Algo deu errado</Text>
      <Text style={errorStyles.message}>
        O aplicativo encontrou um erro inesperado. Por favor, reinicie o app.
      </Text>
      <Text style={errorStyles.error}>{error.message}</Text>
    </View>
  );
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: NexguardColors.background,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: NexguardColors.error,
    marginBottom: 16,
  },
  message: {
    fontSize: 18,
    color: NexguardColors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  error: {
    fontSize: 14,
    color: NexguardColors.gray600,
    textAlign: 'center',
  },
});

function AppContent() {
  const { deviceStatus, showDeviceModal, isRegisteringDevice, handleDeviceAction } = useAuth();
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const pending = await AsyncStorage.getItem('@nexguard:pending_certificate_id');
      if (pending) {
        await AsyncStorage.removeItem('@nexguard:pending_certificate_id');
        router.push(`/pilgrimages/${pending}`);
      }
    })();
  }, [router]);

  useEffect(() => {
    let isHandling = false;
    const handleResponse = (response: Notifications.NotificationResponse) => {
      if (isHandling) return;
      isHandling = true;
      const data: any = response.notification.request.content.data || {};
      const alertId = data.alertId || data.alert_id || data.alert?.id;
      if (alertId) {
        router.push(`/alert/${alertId}`);
      }
      setTimeout(() => {
        isHandling = false;
      }, 500);
    };

    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);

    (async () => {
      const last = await Notifications.getLastNotificationResponseAsync();
      if (last) handleResponse(last);
    })();

    return () => {
      sub.remove();
    };
  }, [router]);

  return (
    <>
      <Stack>
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="loading"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="login"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="register"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="routes"
          options={{
            title: 'Rotas',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="route/[id]"
          options={{
            title: 'Detalhes da Rota',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="pilgrimages/[id]"
          options={{
            title: 'Certificado de Conclusão',
            headerShown: false,
            presentation: 'modal',
          }}
        />

        <Stack.Screen
          name="notification-settings"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="tutorados"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="tutors"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="location-settings"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="create-alert"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="nearby-alerts"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="safety-tips"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="device-management"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="alert/[id]"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="tutorado-alerts/[id]"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="my-alerts"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="security-alerts"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="pilgrim"
          options={{
            title: 'Área do Peregrino',
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="pilgrimages"
          options={{
            title: 'Histórico de Peregrinações',
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="terms-of-use"
          options={{
            title: 'Termos de Uso',
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="privacy-policy"
          options={{
            title: 'Política de Privacidade',
            headerShown: false,
            presentation: 'card',
          }}
        />

        <Stack.Screen
          name="+not-found"
          options={{
            title: 'Página não encontrada',
            headerShown: false,
          }}
        />
      </Stack>

      <DeviceModal
        visible={showDeviceModal}
        deviceStatus={deviceStatus}
        isLoading={isRegisteringDevice}
        onAction={handleDeviceAction}
      />
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    return null;
  }

  return (
    <AuthProvider>
      <LocationProvider>
        <PilgrimageProvider>
          <NotificationProvider>
            <ThemeProvider value={colorScheme === 'dark' ? NexguardNavDarkTheme : NexguardNavTheme}>
              <PaperProvider theme={colorScheme === 'dark' ? NexguardPaperDarkTheme : NexguardPaperTheme}>
                <DialogProvider>
                  <AppContent />
                  <StatusBar style="auto" />
                </DialogProvider>
              </PaperProvider>
            </ThemeProvider>
          </NotificationProvider>
        </PilgrimageProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
