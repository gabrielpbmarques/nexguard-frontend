import { BlurView } from "expo-blur";
import React from "react";
import { StyleSheet, View } from "react-native";

export function GlassBox({
  children,
  style,
  tint = "dark" as "light" | "dark",
  intensity = 30,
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

const styles = StyleSheet.create({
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