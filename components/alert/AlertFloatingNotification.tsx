import { alertStatusColors } from "@/constants/AlertStatusColor";
import { alertTypeOptions, getAlertTypeLabel } from "@/constants/AlertTypes";
import { NexguardColors } from "@/constants/Colors";
import { locationService } from "@/services/LocationService";
import { Alert } from "@/types/api";
import { haversineMeters } from "@/utils/geo";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AlertActionButtons } from "./AlertActionButtons";
import { AlertAudioPlayer } from "./AlertAudioPlayer";

interface AlertFloatingNotificationProps {
    alert: Alert;
    coordinates: number[];
    onClose: () => void;
}

export function AlertFloatingNotification({ alert, coordinates, onClose }: AlertFloatingNotificationProps) {
    const [distanceLabel, setDistanceLabel] = useState<string>("");
    const [descriptionExpanded, setDescriptionExpanded] = useState(false);

    const alertType = alert.alert_details?.type;
    const typeOption = alertTypeOptions.find((o) => o.type === alertType);
    const title = getAlertTypeLabel(alertType);
    const icon = typeOption?.icon ?? "alert-circle";
    const description = alert.alert_details?.more_details ?? "";

    useEffect(() => {
        (async () => {
            const loc = await locationService.getLastKnownLocation();
            if (!loc) return;
            const meters = haversineMeters(
                { latitude: loc.coords.latitude, longitude: loc.coords.longitude },
                { latitude: coordinates[0], longitude: coordinates[1] },
            );
            if (meters < 1000) {
                setDistanceLabel(`A ${Math.round(meters)}m de sua posição`);
            } else {
                const km = meters / 1000;
                setDistanceLabel(`A ${km.toFixed(km < 10 ? 1 : 0)} km de sua posição`);
            }
        })();
    }, [coordinates]);

    return (
        <View style={styles.container}>
            <View style={styles.card}>
                <View style={styles.headerRow}>
                    <View style={styles.headerLeft}>
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons name={icon} size={18} color={alertStatusColors[alert.status]} />
                        </View>
                        <View style={styles.headerTextContainer}>
                            <Text style={styles.title} numberOfLines={1}>{title}</Text>
                            <Text style={styles.subtitle} numberOfLines={1}>{distanceLabel}</Text>
                        </View>
                    </View>
                </View>

                <ScrollView
                    style={styles.scrollBody}
                    contentContainerStyle={styles.scrollContent}
                    nestedScrollEnabled
                    contentInsetAdjustmentBehavior="automatic"
                >
                    {description ? (
                        <Pressable onPress={() => setDescriptionExpanded((prev) => !prev)}>
                            <Text
                                style={styles.description}
                                numberOfLines={descriptionExpanded ? undefined : 2}
                            >
                                {description}
                            </Text>
                            {!descriptionExpanded && description.length > 80 && (
                                <Text style={styles.expandHint}>Toque para ver mais</Text>
                            )}
                        </Pressable>
                    ) : null}

                    {alert.audio_url ? (
                        <AlertAudioPlayer audioUrl={alert.audio_url} />
                    ) : null}
                </ScrollView>

                <AlertActionButtons
                    alertId={alert.id!}
                    onDecline={onClose}
                    onStatusUpdate={onClose}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        left: 12,
        right: 12,
        bottom: 140,
        zIndex: 2,
    },
    card: {
        flexDirection: "column",
        alignItems: "flex-start",
        padding: 20,
        gap: 16,
        backgroundColor: NexguardColors.white,
        borderWidth: 1,
        borderColor: "#DFE8FD",
        borderRadius: 24,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 25 },
        shadowOpacity: 0.25,
        shadowRadius: 50,
        elevation: 12,
    },
    headerRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        alignSelf: "stretch",
        zIndex: 1,
    },
    headerLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 9999,
        backgroundColor: "#FFDAD6",
        justifyContent: "center",
        alignItems: "center",
    },
    headerTextContainer: {
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 8,
    },
    title: {
        fontFamily: "Manrope",
        fontWeight: "700",
        fontSize: 18,
        lineHeight: 20,
        color: "#131C2A",
    },
    subtitle: {
        fontFamily: "Inter",
        fontWeight: "500",
        fontSize: 14,
        lineHeight: 15,
        letterSpacing: 0.5,
        color: NexguardColors.gray500,
    },
    badge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        backgroundColor: "#BA1A1A",
        borderRadius: 8,
    },
    badgeText: {
        fontFamily: "Inter",
        fontWeight: "700",
        fontSize: 10,
        lineHeight: 15,
        color: "#FFFFFF",
    },
    description: {
        alignSelf: "stretch",
        fontFamily: "Inter",
        fontWeight: "400",
        fontSize: 16,
        lineHeight: 23,
        color: "#3C4A43",
        zIndex: 2,
    },
    expandHint: {
        fontFamily: "Inter",
        fontWeight: "600",
        fontSize: 11,
        color: "#006C51",
        marginTop: 4,
    },
    scrollBody: {
        alignSelf: "stretch",
        maxHeight: 200,
    },
    scrollContent: {
        gap: 12,
    },
    button: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        alignSelf: "stretch",
        paddingVertical: 13,
        backgroundColor: "#006C51",
        borderRadius: 12,
        shadowColor: "rgba(0, 108, 81, 0.2)",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 1,
        shadowRadius: 15,
        elevation: 6,
        zIndex: 3,
    },
    buttonPressed: {
        opacity: 0.85,
    },
    buttonText: {
        fontFamily: "Inter",
        fontWeight: "700",
        fontSize: 14,
        lineHeight: 20,
        letterSpacing: 0.35,
        color: "#FFFFFF",
        textAlign: "center",
    },
});