import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { AppCard } from "../../components/ui/AppCard";
import { ScreenContainer } from "../../components/ui/ScreenContainer";

import { NexguardColors } from "../../constants/Colors";
import { useAuth } from "../../contexts/AuthContext";

export default function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      "Confirmar Logout",
      "Tem certeza que deseja sair da sua conta?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sair",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            logout();
          },
        },
      ]
    );
  };

  const handleNotifications = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/notification-settings");
  };

  const handleLocation = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/location-settings");
  };

  const handleAbout = () => {
    Alert.alert(
      "Sobre o Nexguard",
      "Nexguard v1.0.0\nSegurança Inteligente\n\nDesenvolvido para proteger e conectar comunidades.",
      [{ text: "OK" }]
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
            iconName="notifications-outline"
            title="Notificações"
            onPress={handleNotifications}
          />

          <AppCard
            iconName="location-outline"
            title="Localização"
            onPress={handleLocation}
          />

          <AppCard
            iconName="people-outline"
            title="Tutores"
            onPress={() => router.push("/tutors" as any)}
          />

          <AppCard
            iconName="location-outline"
            title="Tutorados"
            onPress={() => router.push("/tutorados" as any)}
          />

          <AppCard
            iconName="information-circle-outline"
            title="Sobre o App"
            onPress={handleAbout}
          />

          <AppCard
            iconName="log-out-outline"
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
    paddingBottom: 80,
  },
  section: {
    marginVertical: 32,
  },
});
