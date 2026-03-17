import { AppCard } from "@/components/ui/AppCard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { useMesh } from "@/contexts/MeshContext";
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { Alert, PermissionsAndroid, Platform, ScrollView, StyleSheet, Switch, View } from "react-native";

import { NexguardColors } from "@/constants/Colors";
import { NotificationPermissionStatus } from "@/services/NotificationService";
import { useAuth } from "../../contexts/AuthContext";
import { useLocation } from "../../contexts/LocationContext";
import { useNotifications } from "../../contexts/NotificationContext";

export default function SettingsScreen() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const { isMeshActive, isMeshLoading, enableMesh, disableMesh, getMeshStatus } = useMesh();
  const {
    isRegistered,
    pushToken,
    isInitialized: notificationsInitialized,
    isRequestingPermissions,
    isRegistering,
    isUnregistering,
    isSendingTest,
    requestPermissions,
    registerDevice,
    unregisterDevice,
  } = useNotifications();

  const {
    isTracking,
    isInitialized: locationInitialized,
    hasPermission,
    backgroundEnabled,
    startTracking,
    stopTracking,
    enableBackground,
    disableBackground,
    requestPermissions: requestLocationPermissions,
  } = useLocation();

  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(false);
  const [isTogglingNotifications, setIsTogglingNotifications] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [isMeshEnabled, setIsMeshEnabled] = useState(false);
  const [isLocalMeshLoading, setIsLocalMeshLoading] = useState(false);
  const [isMicrophoneEnabled, setIsMicrophoneEnabled] = useState(false);
  const [isMicrophoneLoading, setIsMicrophoneLoading] = useState(false);

  useEffect(() => {
    setIsNotificationsEnabled(isRegistered && !!pushToken);
  }, [isRegistered, pushToken]);

  useEffect(() => {
    setIsMeshEnabled(isMeshActive);
  }, [isMeshActive]);

  useEffect(() => {
    (async () => {
      try {
        const [meshStatus, micPermission] = await Promise.all([
          getMeshStatus(),
          getRecordingPermissionsAsync(),
        ]);
        setIsMeshEnabled(meshStatus);
        setIsMicrophoneEnabled(micPermission.status === 'granted');
      } catch (error) {
        console.warn('Falha ao carregar status inicial de permissões', error);
      }
    })();
  }, [getMeshStatus]);

  const openSystemSettings = async (fallbackMessage: string) => {
    try {
      const { default: Linking } = await import("expo-linking");
      await Linking.openSettings();
    } catch {
      Alert.alert(
        "Erro",
        fallbackMessage,
        [{ text: "OK" }],
        { type: 'error' }
      );
    }
  };

  const requestBluetoothForMesh = async (): Promise<{ granted: boolean; blocked: boolean }> => {
    if (Platform.OS !== 'android') {
      return { granted: true, blocked: false };
    }

    if (Platform.Version >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
      ]);

      const granted =
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED &&
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;
      const blocked =
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;

      return { granted, blocked };
    }

    const fineLocation = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );

    return {
      granted: fineLocation === PermissionsAndroid.RESULTS.GRANTED,
      blocked: fineLocation === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
    };
  };

  const handleToggleMesh = async () => {
    if (!user?.id || isLocalMeshLoading || isMeshLoading) {
      return;
    }

    setIsLocalMeshLoading(true);
    try {
      if (isMeshEnabled) {
        const success = await disableMesh();
        if (success) {
          setIsMeshEnabled(false);
          Alert.alert(
            "Rede mesh desativada",
            "A comunicação de emergência por Bluetooth foi desativada.",
            [{ text: "OK" }],
            { type: 'success' },
          );
        } else {
          Alert.alert(
            "Erro",
            "Não foi possível desativar a rede mesh. Tente novamente.",
            [{ text: "OK" }],
            { type: 'error' },
          );
        }
        return;
      }

      const bluetoothPermission = await requestBluetoothForMesh();
      if (!bluetoothPermission.granted) {
        Alert.alert(
          "Permissão necessária",
          "Para ativar a rede mesh, permita o uso de Bluetooth no Nexguard.",
          bluetoothPermission.blocked
            ? [
                { text: "Cancelar", style: "cancel" },
                {
                  text: "Abrir Configurações",
                  onPress: () => {
                    void openSystemSettings(
                      "Não foi possível abrir as configurações automaticamente. Abra Configurações > Nexguard manualmente.",
                    );
                  },
                },
              ]
            : [{ text: "OK" }],
          { type: 'warning' },
        );
        return;
      }

      const success = await enableMesh(user.id);
      if (success) {
        setIsMeshEnabled(true);
        Alert.alert(
          "Rede mesh ativada",
          "A comunicação de emergência por Bluetooth está ativa.",
          [{ text: "OK" }],
          { type: 'success' },
        );
      } else {
        Alert.alert(
          "Erro",
          "Não foi possível ativar a rede mesh. Verifique permissões e conexão Bluetooth.",
          [{ text: "OK" }],
          { type: 'error' },
        );
      }
    } finally {
      setIsLocalMeshLoading(false);
    }
  };

  const handleToggleMicrophone = async () => {
    if (isMicrophoneLoading) {
      return;
    }

    setIsMicrophoneLoading(true);
    try {
      if (isMicrophoneEnabled) {
        Alert.alert(
          "Permissão do microfone",
          "Para desativar o microfone, remova a permissão nas configurações do sistema.",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Abrir Configurações",
              onPress: () => {
                void openSystemSettings(
                  "Não foi possível abrir as configurações automaticamente. Abra Configurações > Nexguard > Microfone manualmente.",
                );
              },
            },
          ],
          { type: 'warning' },
        );
        return;
      }

      const permission = await requestRecordingPermissionsAsync();
      const granted = permission.status === 'granted';
      setIsMicrophoneEnabled(granted);

      if (granted) {
        Alert.alert(
          "Microfone ativado",
          "O Nexguard poderá gravar áudio curto ao enviar um SOS.",
          [{ text: "OK" }],
          { type: 'success' },
        );
      } else {
        Alert.alert(
          "Permissão necessária",
          "Para anexar áudio ao SOS, permita o acesso ao microfone no Nexguard.",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Abrir Configurações",
              onPress: () => {
                void openSystemSettings(
                  "Não foi possível abrir as configurações automaticamente. Abra Configurações > Nexguard > Microfone manualmente.",
                );
              },
            },
          ],
          { type: 'warning' },
        );
      }
    } finally {
      setIsMicrophoneLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Confirmar Logout",
      "Tem certeza que deseja sair da sua conta?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sair",
          style: "default",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            logout();
          },
        },
      ],
      { type: 'warning' }
    );
  };

  const handleToggleNotifications = async () => {
    if (isTogglingNotifications) return;
    setIsTogglingNotifications(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (isNotificationsEnabled) {
      Alert.alert(
        "Desativar Notificações?",
        "Você não receberá mais alertas de segurança e atualizações importantes.",
        [
          { text: "Cancelar", style: "cancel", onPress: () => setIsTogglingNotifications(false) },
          {
            text: "Desativar",
            style: "default",
            onPress: async () => {
              try {
                await unregisterDevice();
                Alert.alert(
                  "Notificações Desativadas",
                  "Você não receberá mais notificações push.",
                  [{ text: "OK" }],
                  { type: 'success' }
                );
              } catch {
                Alert.alert(
                  "Erro",
                  "Não foi possível desativar as notificações. Tente novamente.",
                  [{ text: "OK" }],
                  { type: 'error' }
                );
              } finally {
                setIsTogglingNotifications(false);
              }
            },
          },
        ],
        { type: 'warning' }
      );
    } else {
      try {
        const permissionResult = await requestPermissions();
        if (permissionResult === NotificationPermissionStatus.GRANTED) {
          try {
            const success = await registerDevice();
            if (success) {
              Alert.alert(
                "Notificações Ativadas",
                "Você receberá alertas de segurança e atualizações importantes.",
                [{ text: "OK" }],
                { type: 'success' }
              );
            } else {
              Alert.alert(
                "Erro no Registro",
                "Não foi possível completar o registro. Verifique sua conexão.",
                [{ text: "OK" }],
                { type: 'error' }
              );
            }
          } catch (error: any) {
            const message = error?.message || "Não foi possível completar o registro. Verifique sua conexão.";
            Alert.alert("Erro no Registro", message, [{ text: "OK" }], { type: 'error' });
          } finally {
            setIsTogglingNotifications(false);
          }
        } else {
          Alert.alert(
            "Permissão Necessária",
            "É necessário permitir notificações para receber alertas de segurança.",
            [
              { text: "Cancelar", style: "cancel" },
              {
                text: "Abrir Configurações",
                onPress: () => {
                  import("expo-linking").then(({ default: Linking }) => {
                    Linking.openSettings().catch(() => {
                      Alert.alert(
                        "Erro",
                        "Não foi possível abrir as configurações automaticamente. Por favor, abra manualmente: Configurações > Nexguard > Notificações",
                        [{ text: "OK" }],
                        { type: 'error' }
                      );
                    });
                  });
                },
              },
            ],
            { type: 'warning' }
          );
          setIsTogglingNotifications(false);
        }
      } catch (error: any) {
        const message = error?.message || "Não foi possível ativar as notificações. Tente novamente.";
        Alert.alert("Erro", message, [{ text: "OK" }], { type: 'error' });
        setIsTogglingNotifications(false);
      }
    }
  };

  const handleToggleTracking = async () => {
    setIsLocationLoading(true);
    try {
      if (isTracking) {
        await stopTracking();
      } else {
        if (!hasPermission) {
          const granted = await requestLocationPermissions();
          if (!granted) {
            Alert.alert(
              "Permissão Necessária",
              "É necessário permitir o acesso à localização para compartilhar com seus tutores.",
              [{ text: "OK" }],
              { type: 'warning' }
            );
            return;
          }
        }
        const success = await startTracking();
        if (!success) {
          Alert.alert(
            "Erro",
            "Não foi possível iniciar o monitoramento de localização. Verifique as permissões.",
            [{ text: "OK" }],
            { type: 'error' }
          );
        }
      }
    } finally {
      setIsLocationLoading(false);
    }
  };

  const handleToggleBackground = async () => {
    setIsLocationLoading(true);
    try {
      if (backgroundEnabled) {
        const success = await disableBackground();
        if (success) {
          Alert.alert(
            "🔄 Localização em Segundo Plano Desativada",
            "A localização em segundo plano foi desativada. Seus tutores só poderão acompanhar sua localização quando o app estiver aberto.",
            [{ text: "OK" }],
            { type: 'success' }
          );
        } else {
          Alert.alert(
            "Erro",
            "Não foi possível desativar a localização em segundo plano. Tente novamente.",
            [{ text: "OK" }],
            { type: 'error' }
          );
        }
      } else {
        Alert.alert(
          "Habilitar Localização em Segundo Plano",
          "Isso permitirá que seus tutores acompanhem sua localização mesmo quando o app estiver fechado. Recomendado para maior segurança.\n\nSe a permissão for negada, você será direcionado para as configurações do sistema.",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Continuar",
              onPress: async () => {
                const success = await enableBackground();
                if (!success) {
                  setTimeout(() => {
                    Alert.alert(
                      "⚙️ Configuração Manual Necessária",
                      "Para habilitar a localização em segundo plano, você precisa:\n\n1. Ir em Configurações do iPhone\n2. Localizar \"Nexguard\" na lista de apps\n3. Tocar em \"Localização\"\n4. Selecionar \"Sempre\"\n\nIsso garantirá que seus tutores possam te localizar em emergências.",
                      [
                        { text: "Entendi", style: "cancel" },
                        {
                          text: "Abrir Configurações",
                          onPress: () => {
                            import("expo-linking").then(({ default: Linking }) => {
                              Linking.openSettings().catch(() => {
                                Alert.alert(
                                  "Erro",
                                  "Não foi possível abrir as configurações automaticamente. Por favor, abra manualmente: Configurações > Nexguard > Localização > Sempre",
                                  [{ text: "OK" }],
                                  { type: 'error' }
                                );
                              });
                            });
                          },
                        },
                      ]
                      , { type: 'warning' });
                  }, 500);
                }
              },
            },
          ]
          , { type: 'default' });
      }
    } finally {
      setIsLocationLoading(false);
    }
  };

  const handleAbout = () => {
    Alert.alert(
      "Sobre o Nexguard",
      "Nexguard v1.0.0\nSegurança Inteligente\n\nDesenvolvido para proteger e conectar comunidades.",
      [{ text: "OK" }],
      { type: 'default' }
    );
  };

  return (
    <ScreenContainer
      title="Configurações"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />

      <ScrollView
        style={styles.content}
        contentContainerStyle={[styles.scrollContent]}
        showsVerticalScrollIndicator={false}
      >
        {/* Account Section */}
        <View style={styles.section}>
          <AppCard
            iconName="bell-outline"
            title="Notificações de Push"
            description={isNotificationsEnabled ? "Você receberá notificações de alertas e atualizações" : "Ative para receber alertas de segurança"}
            color={isNotificationsEnabled ? NexguardColors.primary : NexguardColors.gray600}
            right={
              <Switch
                value={isNotificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: NexguardColors.gray500, true: NexguardColors.primary + "80" }}
                thumbColor={isNotificationsEnabled ? NexguardColors.primary : NexguardColors.gray300}
                disabled={
                  isTogglingNotifications ||
                  !notificationsInitialized ||
                  isRequestingPermissions ||
                  isRegistering ||
                  isUnregistering ||
                  isSendingTest
                }
              />
            }
          />

          <AppCard
            iconName="map-marker-outline"
            title="Compartilhamento de Localização"
            description={isTracking ? "Compartilhando localização com tutores em tempo real" : "Ative para compartilhar sua localização com tutores"}
            color={isTracking ? NexguardColors.primary : NexguardColors.gray600}
            right={
              <Switch
                value={isTracking}
                onValueChange={handleToggleTracking}
                disabled={isLocationLoading || !locationInitialized}
                trackColor={{ false: NexguardColors.gray500, true: NexguardColors.primary + "80" }}
                thumbColor={isTracking ? NexguardColors.primary : NexguardColors.gray300}
              />
            }
          />

          {isTracking && (
            <AppCard
              iconName="timer-outline"
              title="Localização em Segundo Plano"
              description="Continuar compartilhando quando o app estiver fechado"
              color={backgroundEnabled ? NexguardColors.primary : NexguardColors.gray600}
              right={
                <Switch
                  value={backgroundEnabled}
                  onValueChange={handleToggleBackground}
                  disabled={isLocationLoading || !locationInitialized}
                  trackColor={{ false: NexguardColors.gray500, true: NexguardColors.primary + "80" }}
                  thumbColor={backgroundEnabled ? NexguardColors.primary : NexguardColors.gray300}
                />
              }
            />
          )}

          <AppCard
            iconName="bluetooth"
            title="Rede Mesh de Emergência"
            description={isMeshEnabled ? "Comunicação mesh ativa para cenários sem internet" : "Ative para enviar e receber alertas por Bluetooth"}
            color={isMeshEnabled ? NexguardColors.primary : NexguardColors.gray600}
            right={
              <Switch
                value={isMeshEnabled}
                onValueChange={handleToggleMesh}
                disabled={isLocalMeshLoading || isMeshLoading || !user?.id}
                trackColor={{ false: NexguardColors.gray500, true: NexguardColors.primary + "80" }}
                thumbColor={isMeshEnabled ? NexguardColors.primary : NexguardColors.gray300}
              />
            }
          />

          <AppCard
            iconName="microphone-outline"
            title="Microfone para SOS"
            description={isMicrophoneEnabled ? "Permissão concedida para anexar áudio no SOS" : "Ative para gravar 10s de áudio em alertas SOS"}
            color={isMicrophoneEnabled ? NexguardColors.primary : NexguardColors.gray600}
            right={
              <Switch
                value={isMicrophoneEnabled}
                onValueChange={handleToggleMicrophone}
                disabled={isMicrophoneLoading}
                trackColor={{ false: NexguardColors.gray500, true: NexguardColors.primary + "80" }}
                thumbColor={isMicrophoneEnabled ? NexguardColors.primary : NexguardColors.gray300}
              />
            }
          />

          <AppCard
            iconName="information-outline"
            title="Sobre o App"
            onPress={handleAbout}
          />

          <AppCard
            iconName="logout"
            title="Sair da Conta"
            onPress={handleLogout}
            showChevron={false}
            color={NexguardColors.error}
            titleColor={NexguardColors.error}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingBottom: 140,
  },
  section: {
    flex: 1,
    flexDirection: 'column',
    gap: 16,
    marginTop: 16,
  },
});

