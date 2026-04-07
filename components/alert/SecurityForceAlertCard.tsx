import { alertTypeOptions, getAlertTypeLabel } from "@/constants/AlertTypes";
import { NexguardColors } from "@/constants/Colors";
import { AlertStatus, NearbyAlert } from "@/types/api";
import { haversineMeters } from "@/utils/geo";
import { Ionicons } from "@expo/vector-icons";
import { memo, useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AlertActionButtons } from "./AlertActionButtons";

interface SecurityForceAlertCardProps {
    alert: NearbyAlert;
    currentLocation: {
        latitude: number;
        longitude: number;
    };
}

export const SecurityForceAlertCard = memo(function SecurityForceAlertCard({ alert, currentLocation }: SecurityForceAlertCardProps) {
    const { type: alertType } = alert.alert_details!;
    const { created_at } = alert;

    const alertColor = alertTypeOptions.find(type => type.type === alertType)?.color || NexguardColors.primary;

    const distanceLabel = useMemo(() => {
        if (!currentLocation) return "";

        const meters = haversineMeters(
            { latitude: currentLocation.latitude, longitude: currentLocation.longitude },
            { latitude: alert.latitude, longitude: alert.longitude },
        );
        if (meters < 1000) {
            return `${Math.round(meters)}m`;
        }
        const km = meters / 1000;
        return `${km.toFixed(km < 10 ? 1 : 0)}km`;
    }, [alert.latitude, alert.longitude, currentLocation]);

    return (
        <TouchableOpacity
            style={styles.alertCard}
            onPress={() => console.log("Alert pressed")}
        >
            <View style={styles.alertHeader}>
                <Text style={{
                    ...styles.alertType,
                    color: alertColor,
                    backgroundColor: `${alertColor}10`
                }}>
                    {getAlertTypeLabel(alertType)}
                </Text>
                <View style={styles.alertMeta}>
                    <Text style={{
                        ...styles.alertTimeAgo,
                        color: alertColor
                    }}>
                        {created_at}
                    </Text>
                    <Text style={styles.alertDistance}>{distanceLabel}</Text>
                </View>
            </View>
            <View style={styles.alertAdress}>
                <Ionicons name="location-outline" size={16} color={NexguardColors.primary} />
                <Text style={styles.adressText}>{alert.address}, {alert.number} - {alert.city}, {alert.state}</Text>
            </View>
            <AlertActionButtons
                alertId={alert.id!}
                alertStatus={alert.status as AlertStatus}
                showDecline={false}
            />
        </TouchableOpacity>
    );
});

const styles = StyleSheet.create({
    alertCard: {
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: NexguardColors.white,
        borderRadius: 24,
        minHeight: 120,
        padding: 24,
        gap: 16
    },
    alertHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    alertType: {
        alignSelf: 'flex-start',
        fontWeight: 'bold',
        fontSize: 18,
        padding: 12,
        borderRadius: 30,
    },
    alertMeta: {
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 4,
    },
    alertTimeAgo: {
        fontSize: 14,
        fontWeight: 'bold'
    },
    alertDistance: {
        fontSize: 12,
        color: NexguardColors.gray800,
        fontWeight: 'semibold',
    },
    alertAdress: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        fontWeight: 'semibold',
    },
    adressText: {
        fontSize: 14,
        color: NexguardColors.gray800,
    },
})