import {
  alertStatusStyles,
  formatAlertTimeAgo,
} from "@/constants/AlertPresentation";
import { alertTypeOptions, getAlertTypeLabel } from "@/constants/AlertTypes";
import { NexguardColors } from "@/constants/Colors";
import { AlertStatus } from "@/types/api";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

function getAlertTypeIcon(type?: string): {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
} {
  if (type === "urgente")
    return { icon: "alert-octagon", color: NexguardColors.error };
  const option = alertTypeOptions.find((o) => o.type === type);
  if (option) return { icon: option.icon, color: option.color };
  return { icon: "alert-circle-outline", color: NexguardColors.gray600 };
}

type Props = {
  title?: string;
  subtitle?: string;
  address?: string;
  timeAgo?: string;
  distanceKm?: number;
  tags?: string[];
  alertId?: string;
  alertType?: string;
  status?: AlertStatus;
  createdAt?: string | Date;
  onPress?: () => void;
  testID?: string;
  showActions?: boolean;
};

export function AlertCard({
  title,
  subtitle,
  address,
  timeAgo,
  distanceKm,
  alertId,
  alertType,
  status,
  createdAt,
  onPress,
  testID,
}: Props) {
  const router = useRouter();
  const scale = useRef(new Animated.Value(1)).current;
  const computedTitle = title ?? getAlertTypeLabel(alertType);
  const computedTimeAgo = timeAgo ?? formatAlertTimeAgo(createdAt);
  const isClosed = status === "encerrado";
  const { icon, color: iconColor } = getAlertTypeIcon(alertType);

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 40,
    }).start();
  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
    }).start();

  const handleOpen = () => {
    Haptics.selectionAsync();
    if (onPress) return onPress();
    if (alertId) router.push(`/alert/${alertId}` as any);
  };

  const displayIconColor = isClosed ? NexguardColors.outline : iconColor;
  const iconBgColor = isClosed
    ? NexguardColors.surface_container_high
    : `${iconColor}26`;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { transform: [{ scale }], opacity: isClosed ? 0.8 : 1 },
      ]}
      testID={testID}
    >
      <Pressable
        onPress={handleOpen}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={styles.card}
        accessibilityRole="button"
        accessibilityLabel={`Alerta: ${computedTitle}`}
      >
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: iconBgColor }]}>
          <MaterialCommunityIcons
            name={icon}
            size={24}
            color={displayIconColor}
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Title + Status Badge */}
          <View style={styles.headerRow}>
            <Text style={styles.title} numberOfLines={1}>
              {computedTitle}
            </Text>
            {status && (
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: alertStatusStyles[status].color },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    status === "encerrado" && {
                      color: NexguardColors.white,
                    },
                  ]}
                >
                  {alertStatusStyles[status].label}
                </Text>
              </View>
            )}
          </View>

          {/* Subtitle */}
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}

          {/* Address */}
          {address ? (
            <Text style={styles.address} numberOfLines={1}>
              {address}
            </Text>
          ) : null}

          {/* Meta */}
          {(typeof distanceKm === "number" || computedTimeAgo) && (
            <View style={styles.metaRow}>
              {typeof distanceKm === "number" && (
                <View style={styles.metaItem}>
                  <Ionicons
                    name="navigate-outline"
                    size={14}
                    color={NexguardColors.outline}
                  />
                  <Text style={styles.metaText}>
                    {distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} km
                  </Text>
                </View>
              )}
              {computedTimeAgo ? (
                <View style={styles.metaItem}>
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={NexguardColors.outline}
                  />
                  <Text style={styles.metaText}>{computedTimeAgo}</Text>
                </View>
              ) : null}
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: NexguardColors.surface_container_lowest,
    marginVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  card: {
    flexDirection: "row",
    padding: 20,
    gap: 16,
    alignItems: "flex-start",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 6,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flex: 1,
    color: NexguardColors.on_surface,
    fontSize: 16,
    fontWeight: Platform.select({ ios: "700", android: "700" }),
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: NexguardColors.on_surface,
  },
  subtitle: {
    color: NexguardColors.secondary,
    fontSize: 14,
    lineHeight: 18,
  },
  address: {
    color: NexguardColors.secondary,
    fontSize: 14,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: NexguardColors.outline,
    fontSize: 11,
    fontWeight: "500",
  },
});
