import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Linking from "expo-linking";
import { useRouter } from 'expo-router';
import React from "react";
import {
    Alert,
    Modal,
    Platform,
    StyleSheet,
    Text,
    View
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { NexguardColors } from "../../constants/Colors";
import { Button } from "./Button";
import { SafeContainer } from "./SafeContainer";
import { SafeHeader } from "./SafeHeader";

interface MapModalProps {
  visible: boolean;
  onClose: () => void;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  accuracy?: number;
  updatedAt?: string;
}

const openInNativeMaps = async (
  latitude: number,
  longitude: number,
  label: string
) => {
  const location = `${latitude},${longitude}`;
  const encodedLabel = encodeURIComponent(label);

  let url: string;

  if (Platform.OS === "ios") {
    // iOS: Tentar Apple Maps primeiro, depois Google Maps
    url = `maps://app?daddr=${location}&q=${encodedLabel}`;

    const canOpenAppleMaps = await Linking.canOpenURL(url);
    if (!canOpenAppleMaps) {
      // Fallback para Google Maps no iOS
      url = `comgooglemaps://?daddr=${location}&q=${encodedLabel}`;
      const canOpenGoogleMaps = await Linking.canOpenURL(url);
      if (!canOpenGoogleMaps) {
        // Fallback para Google Maps web
        url = `https://maps.google.com/?q=${location}`;
      }
    }
  } else {
    // Android: Tentar Google Maps primeiro
    url = `geo:${location}?q=${location}(${encodedLabel})`;

    const canOpenGeoIntent = await Linking.canOpenURL(url);
    if (!canOpenGeoIntent) {
      // Fallback para Google Maps web
      url = `https://maps.google.com/?q=${location}`;
    }
  }

  try {
    await Linking.openURL(url);
  } catch (error: any) {
    Alert.alert(
      "Erro",
      "Não foi possível abrir o aplicativo de mapas. Verifique se você tem um app de mapas instalado.",
      [{ text: "OK" }],
      { type: "error" }
    );
  }
};

function GlassBox({
  children,
  style,
  tint = "dark" as "light" | "dark",
  intensity = Platform.OS === "ios" ? 30 : 20,
  padding = 10,
  border = true,
}: {
  children: React.ReactNode;
  style?: any;
  tint?: "light" | "dark";
  intensity?: number;
  padding?: number;
  border?: boolean;
}) {
  return (
    <View style={[styles.glassContainer, border && styles.glassBorder, style]}>
      <BlurView
        intensity={intensity}
        tint={tint}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          tint === "dark" ? styles.glassShadeDark : styles.glassShadeLight,
        ]}
      />
      <View style={{ padding }}>{children}</View>
    </View>
  );
}

export const MapModal: React.FC<MapModalProps> = ({
  visible,
  onClose,
  latitude,
  longitude,
  title,
  subtitle,
  accuracy,
  updatedAt,
}) => {
  const region = {
    latitude,
    longitude,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  const router = useRouter();

  const onBackPress = () => {
    router.back();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="overFullScreen"
    >
      <View style={styles.container}>
        <SafeContainer
          style={{ flex: 1 }}
          backgroundColor={NexguardColors.background}
          excludeTop={true}
        >
          <SafeHeader
            title={title}
            onBackPress={onClose}
            backgroundColor={NexguardColors.secondary}
          />
          <View style={styles.mapWrapper}>
            <View style={styles.mapTopGradient} />
            <MapView
              provider={PROVIDER_GOOGLE}
              style={styles.map}
              region={region}
              showsUserLocation={false}
              showsMyLocationButton={false}
              showsCompass={true}
              showsScale={true}
              loadingEnabled={true}
              loadingIndicatorColor={NexguardColors.primary}
              mapType="standard"
            >
              <Marker
                coordinate={{ latitude, longitude }}
                title={title}
                description={subtitle}
                pinColor={NexguardColors.primary}
              />
            </MapView>

            <GlassBox
              style={styles.fabBar}
              tint="light"
              intensity={20}
              padding={10}
            >
              <View style={styles.fabContent}>
                <View style={styles.infoRow}>
                  {typeof accuracy === "number" && (
                    <View style={styles.infoItem}>
                      <Ionicons
                        name="radio"
                        size={14}
                        color={NexguardColors.secondary}
                      />
                      <Text style={styles.infoText}>
                        {Math.round(accuracy)} m
                      </Text>
                    </View>
                  )}
                  {!!updatedAt && (
                    <View style={styles.infoItem}>
                      <Ionicons
                        name="time"
                        size={14}
                        color={NexguardColors.secondary}
                      />
                      <Text style={styles.infoText} numberOfLines={1}>
                        {new Date(updatedAt).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        } as any)}
                      </Text>
                    </View>
                  )}
                </View>
                <Button
                  title="Abrir no mapa"
                  onPress={() => openInNativeMaps(latitude, longitude, title)}
                  fullWidth
                  size="large"
                  variant="secondary"
                  icon="map"
                />
              </View>
            </GlassBox>
          </View>
        </SafeContainer>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  mapWrapper: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: NexguardColors.white,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    position: "relative",
    flex: 1,
  },
  map: { width: "100%", height: "100%" },
  mapTopGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: "rgba(0,0,0,0.04)",
    zIndex: 1,
  },
  glassContainer: { borderRadius: 12, overflow: "hidden" },
  glassBorder: { borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  glassShadeDark: { backgroundColor: "rgba(15, 23, 42, 0.35)" },
  glassShadeLight: { backgroundColor: "rgba(255, 255, 255, 0.28)" },
  fabContent: { gap: 10 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  infoText: { fontSize: 16, color: NexguardColors.secondary, opacity: 0.98 },
  fabBar: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 3,
    borderRadius: 16,
  },
  closeFab: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    zIndex: 4,
  },
});
