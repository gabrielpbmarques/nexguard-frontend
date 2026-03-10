import { BlurView } from "expo-blur";
import * as Linking from "expo-linking";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  View
} from "react-native";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  Region,
  type MapViewProps,
} from "react-native-maps";
import { NexguardColors } from "../../constants/Colors";
import { Button } from "./Button";
import { SafeContainer } from "./SafeContainer";
import { SafeHeader } from "./SafeHeader";

export interface MapModalMarkerBase {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  [key: string]: unknown;
}

interface MapModalProps<TMarker extends MapModalMarkerBase = MapModalMarkerBase> {
  visible: boolean;
  onClose: () => void;
  title: string;
  markers: TMarker[];
  initialSelectedMarkerId?: string;
  autoSelectFirstMarker?: boolean;
  onMarkerSelect?: (marker: TMarker) => void;
  onSelectionClear?: () => void;
  renderMarker?: (params: {
    marker: TMarker;
    isSelected: boolean;
    onSelect: () => void;
  }) => React.ReactNode;
  renderBottomPanel?: (params: {
    markers: TMarker[];
    selectedMarker: TMarker | null;
    selectMarker: (marker: TMarker) => void;
    clearSelection: () => void;
    openSelectedInNativeMaps: () => void;
  }) => React.ReactNode;
  mapProps?: Partial<MapViewProps>;
}

const DEFAULT_EMPTY_MAP_REGION: Region = {
  latitude: -14.235,
  longitude: -51.9253,
  latitudeDelta: 40,
  longitudeDelta: 40,
};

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
  } catch {
    Alert.alert(
      "Erro",
      "Não foi possível abrir o aplicativo de mapas. Verifique se você tem um app de mapas instalado.",
      [{ text: "OK" }],
      { type: "error" }
    );
  }
};

export function GlassBox({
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

export function MapModal<TMarker extends MapModalMarkerBase = MapModalMarkerBase>({
  visible,
  onClose,
  title,
  markers,
  initialSelectedMarkerId,
  autoSelectFirstMarker = true,
  onMarkerSelect,
  onSelectionClear,
  renderMarker,
  renderBottomPanel,
  mapProps,
}: MapModalProps<TMarker>) {
  const mapRef = useRef<MapView | null>(null);

  const buildRegionForMarker = useCallback(
    (marker: TMarker): Region => ({
      latitude: marker.latitude,
      longitude: marker.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }),
    []
  );

  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(
    initialSelectedMarkerId ?? (autoSelectFirstMarker ? markers[0]?.id : null) ?? null
  );

  useEffect(() => {
    if (!visible) {
      return;
    }

    const preferredMarkerId = initialSelectedMarkerId ?? selectedMarkerId;
    const preferredMarkerExists = !!markers.find(
      marker => marker.id === preferredMarkerId
    );

    if (preferredMarkerExists && preferredMarkerId !== selectedMarkerId) {
      setSelectedMarkerId(preferredMarkerId ?? null);
      return;
    }

    if (preferredMarkerExists) {
      return;
    }

    setSelectedMarkerId(autoSelectFirstMarker ? markers[0]?.id ?? null : null);
  }, [autoSelectFirstMarker, initialSelectedMarkerId, markers, selectedMarkerId, visible]);

  const selectedMarker = useMemo(
    () => markers.find(marker => marker.id === selectedMarkerId) ?? null,
    [markers, selectedMarkerId]
  );

  const initialRegion = useMemo<Region>(() => {
    const baseMarker =
      selectedMarker ??
      markers.find(marker => marker.id === initialSelectedMarkerId) ??
      (autoSelectFirstMarker ? markers[0] : undefined);

    if (!baseMarker) {
      return DEFAULT_EMPTY_MAP_REGION;
    }

    return buildRegionForMarker(baseMarker);
  }, [autoSelectFirstMarker, buildRegionForMarker, initialSelectedMarkerId, markers, selectedMarker]);

  useEffect(() => {
    if (!visible || !selectedMarker || !mapRef.current) {
      return;
    }

    mapRef.current.animateToRegion(buildRegionForMarker(selectedMarker), 300);
  }, [buildRegionForMarker, selectedMarker, visible]);

  useEffect(() => {
    if (!visible || !!selectedMarker || !mapRef.current) {
      return;
    }

    if (!markers.length) {
      mapRef.current.animateToRegion(DEFAULT_EMPTY_MAP_REGION, 300);
      return;
    }

    mapRef.current.fitToCoordinates(
      markers.map(marker => ({
        latitude: marker.latitude,
        longitude: marker.longitude,
      })),
      {
        animated: true,
        edgePadding: { top: 80, right: 80, bottom: 220, left: 80 },
      }
    );
  }, [markers, selectedMarker, visible]);

  const handleSelectMarker = (marker: TMarker) => {
    setSelectedMarkerId(marker.id);
    onMarkerSelect?.(marker);
  };

  const clearSelection = () => {
    setSelectedMarkerId(null);
    onSelectionClear?.();
  };

  const openSelectedInNativeMaps = () => {
    if (!selectedMarker) {
      return;
    }

    openInNativeMaps(
      selectedMarker.latitude,
      selectedMarker.longitude,
      selectedMarker.title
    );
  };

  return (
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
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={initialRegion}
            showsUserLocation={false}
            showsMyLocationButton={false}
            showsCompass={true}
            showsScale={true}
            loadingEnabled={true}
            loadingIndicatorColor={NexguardColors.primary}
            mapType="standard"
            {...mapProps}
          >
            {markers.map(marker => {
              const isSelected = marker.id === selectedMarker?.id;
              const onSelect = () => handleSelectMarker(marker);

              if (renderMarker) {
                return (
                  <React.Fragment key={marker.id}>
                    {renderMarker({ marker, isSelected, onSelect })}
                  </React.Fragment>
                );
              }

              return (
                <Marker
                  key={marker.id}
                  coordinate={{
                    latitude: marker.latitude,
                    longitude: marker.longitude,
                  }}
                  title={marker.title}
                  description={marker.subtitle}
                  pinColor={NexguardColors.primary}
                  onPress={onSelect}
                />
              );
            })}
          </MapView>

          {(renderBottomPanel || selectedMarker) && (
            <GlassBox
              style={styles.fabBar}
              tint="light"
              intensity={20}
              padding={10}
            >
              <View style={styles.fabContent}>
                {renderBottomPanel ? (
                  renderBottomPanel({
                    markers,
                    selectedMarker,
                    selectMarker: handleSelectMarker,
                    clearSelection,
                    openSelectedInNativeMaps,
                  })
                ) : (
                  <Button
                    title="Abrir no mapa"
                    onPress={openSelectedInNativeMaps}
                    fullWidth
                    size="large"
                    variant="secondary"
                    icon="map"
                  />
                )}
              </View>
            </GlassBox>
          )}
        </View>
      </SafeContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  mapWrapper: {
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: NexguardColors.white,
    shadowColor: "#000",
    position: "relative",
    flex: 1,
  },
  map: { width: "100%", height: "100%" },
  glassContainer: { borderRadius: 12, overflow: "hidden" },
  glassBorder: { borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  glassShadeDark: { backgroundColor: "rgba(15, 23, 42, 0.35)" },
  glassShadeLight: { backgroundColor: "rgba(255, 255, 255, 0.28)" },
  fabContent: { gap: 10 },
  fabBar: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 3,
    borderRadius: 16,
  },
});
