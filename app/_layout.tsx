import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import 'react-native-get-random-values';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/useColorScheme';
import { NexguardColors } from '../constants/Colors';
import { AuthProvider } from '../contexts/AuthContext';
import { LocationProvider } from '../contexts/LocationContext';
import { NotificationProvider } from '../contexts/NotificationContext';

// Custom theme based on Nexguard colors
const NexguardTheme = {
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

const NexguardDarkTheme = {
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
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.error,
    marginBottom: 16,
  },
  message: {
    fontSize: 16,
    color: NexguardColors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  error: {
    fontSize: 12,
    color: NexguardColors.gray600,
    textAlign: 'center',
  },
});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <AuthProvider>
      <LocationProvider>
        <NotificationProvider>
          <ThemeProvider value={colorScheme === 'dark' ? NexguardDarkTheme : NexguardTheme}>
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
                }} 
              />
              <Stack.Screen 
                name="profile" 
                options={{ 
                  headerShown: false,
                  presentation: 'card',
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
                name="alerts" 
                options={{ 
                  headerShown: false,
                  presentation: 'card',
                }} 
              />
              <Stack.Screen 
                name="create-alert" 
                options={{ 
                  headerShown: false,
                  presentation: 'modal',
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
                name="terms-of-use" 
                options={{ 
                  headerShown: false,
                  presentation: 'modal',
                }} 
              />
              <Stack.Screen 
                name="privacy-policy" 
                options={{ 
                  headerShown: false,
                  presentation: 'modal',
                }} 
              />
              <Stack.Screen name="+not-found" />
            </Stack>
            <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          </ThemeProvider>
        </NotificationProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
