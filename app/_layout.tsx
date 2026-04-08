import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import "react-native-get-random-values";
import "react-native-reanimated";

import { DeviceModal } from "@/components/DeviceModal";
import { PermissionOnboardingDialog } from "@/components/permissions/PermissionOnboardingDialog";
import { QuickActionsPanel, SafeHeader } from "@/components/ui";
import { QuickActionsProvider } from "@/components/ui/QuickActionsContext";
import { NexguardColors } from "@/constants/Colors";
import { ConnectivityProvider } from "@/contexts/ConnectivityContext";
import { EmergencyButtonProvider } from "@/contexts/EmergencyButtonContext";
import { MeshProvider } from "@/contexts/MeshContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { StatusBar } from 'expo-status-bar';
import {
  MD3DarkTheme,
  MD3LightTheme,
  Provider as PaperProvider,
} from "react-native-paper";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { DialogProvider } from "../contexts/DialogContext";
import { LocationProvider } from "../contexts/LocationContext";
import { NotificationProvider } from "../contexts/NotificationContext";

const NexguardNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: NexguardColors.primary,
    background: NexguardColors.surface_container_lowest,
    card: NexguardColors.surface_container_lowest,
    text: NexguardColors.on_surface,
    border: NexguardColors.surface_container,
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
    border: NexguardColors.on_surface_variant,
    notification: NexguardColors.primary,
  },
};

const NexguardPaperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: NexguardColors.primary,
    background: NexguardColors.surface_container_lowest,
    surface: NexguardColors.surface_container_lowest,
    onSurface: NexguardColors.on_surface,
    outline: NexguardColors.surface_container,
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
    outline: NexguardColors.on_surface_variant,
  },
};

function AppContent() {
  const {
    deviceStatus,
    showDeviceModal,
    isRegisteringDevice,
    handleDeviceAction,
  } = useAuth();
  const router = useRouter();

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

    const sub =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    (async () => {
      const last = Notifications.getLastNotificationResponse();
      if (last) handleResponse(last);
    })();

    return () => {
      sub.remove();
    };
  }, [router]);

  return (
    <>
      <Stack screenOptions={{
        headerShown: true,
        headerTransparent: true,
        header: ({ navigation }) => (
          <SafeHeader
            onLayout={(event) => navigation.setOptions({
              contentStyle: {
                paddingTop: event.nativeEvent.layout.height + 16
              }
            })}
          />
        )
      }}>
        {/* Pre-auth screens — no header */}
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
            gestureEnabled: false,
            presentation: "pageSheet",
          }}
        />

        {/* Tabs — tab navigator manages its own headers */}
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            presentation: "pageSheet",
          }}
        />

        {/* Post-auth screens — SafeHeader managed per-screen via navigation.setOptions or static config */}
        <Stack.Screen
          name="tutorados"
          options={{
            headerShown: false,
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="tutors"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="create-alert"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="alert/[id]"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="my-alerts"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="security-alerts"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="terms-of-use"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="privacy-policy"
          options={{
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="tutorado-alerts/[id]"
          options={{
            headerShown: false,
            presentation: "pageSheet",
          }}
        />
        <Stack.Screen
          name="+not-found"
          options={{
            presentation: "pageSheet",
          }}
        />
      </Stack>

      <DeviceModal
        visible={showDeviceModal}
        deviceStatus={deviceStatus}
        isLoading={isRegisteringDevice}
        onAction={handleDeviceAction}
      />

      <PermissionOnboardingDialog />
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const controller = useMemo(
    () => ({
      open: () => setIsQuickOpen(true),
      close: () => setIsQuickOpen(false),
      toggle: () => setIsQuickOpen((v) => !v),
      isOpen: isQuickOpen,
    }),
    [isQuickOpen]
  );

  if (!loaded) {
    return null;
  }

  return (
    <AuthProvider>
      <ConnectivityProvider>
        <LocationProvider>
          <NotificationProvider>
            <MeshProvider>
              <EmergencyButtonProvider>
                <ThemeProvider
                  value={
                    colorScheme === "dark" ? NexguardNavDarkTheme : NexguardNavTheme
                  }
                >
                  <PaperProvider
                    theme={
                      colorScheme === "dark"
                        ? NexguardPaperDarkTheme
                        : NexguardPaperTheme
                    }
                  >
                    <DialogProvider>
                      <QuickActionsProvider value={controller}>
                        <StatusBar style="auto" />
                        <AppContent />
                        <QuickActionsPanel isOpen={isQuickOpen} onOpenChange={setIsQuickOpen} />
                      </QuickActionsProvider>
                    </DialogProvider>
                  </PaperProvider>
                </ThemeProvider>
              </EmergencyButtonProvider>
            </MeshProvider>
          </NotificationProvider>
        </LocationProvider>
      </ConnectivityProvider>
    </AuthProvider>
  );
}
