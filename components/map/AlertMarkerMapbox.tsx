import { alertStatusColors } from "@/constants/AlertStatusColor";
import { alertTypeOptions } from "@/constants/AlertTypes";
import { NexguardColors } from "@/constants/Colors";
import { AlertStatus } from "@/types/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { MarkerView } from "@rnmapbox/maps";
import { Feature, Point } from "geojson";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, TouchableOpacity, View } from "react-native";

const MARKER_SIZE = 44;
const SELECTED_MARKER_SIZE = 56;
const PULSE_SIZE = 64;
const SELECTED_PULSE_SIZE = 80;

interface AlertMarkerMapboxProps {
    feature: Feature<Point>;
    isSelected?: boolean;
    onPress: (feature: Feature) => void;
}

const PulseRing: React.FC<{ size: number, status: AlertStatus}> = ({ size, status }) => {
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const opacityAnim = useRef(new Animated.Value(0.6)).current;

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.parallel([
                Animated.sequence([
                    Animated.timing(scaleAnim, {
                        toValue: 1.4,
                        duration: 1500,
                        easing: Easing.out(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(scaleAnim, {
                        toValue: 0.8,
                        duration: 0,
                        useNativeDriver: true,
                    }),
                ]),
                Animated.sequence([
                    Animated.timing(opacityAnim, {
                        toValue: 0,
                        duration: 1500,
                        easing: Easing.out(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(opacityAnim, {
                        toValue: 0.6,
                        duration: 0,
                        useNativeDriver: true,
                    }),
                ]),
            ]),
        );
        pulse.start();
        return () => pulse.stop();
    }, [scaleAnim, opacityAnim]);

    return (
        <Animated.View
            style={[
                styles.pulseRing,
                { backgroundColor: alertStatusColors[status] },
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    transform: [{ scale: scaleAnim }],
                    opacity: opacityAnim,
                },
            ]}
        />
    );
};

export const AlertMarkerMapbox: React.FC<AlertMarkerMapboxProps> = ({
    feature,
    isSelected = false,
    onPress,
}) => {
    const alertStatus = feature.properties?.status as AlertStatus;
    const color = alertStatusColors[alertStatus];
    const iconName = alertTypeOptions.find(option => option.type === feature.properties?.alert_details?.type)?.icon || 'alert-circle-outline';
    const coordinates = feature.geometry.coordinates;

    const markerSize = isSelected ? SELECTED_MARKER_SIZE : MARKER_SIZE;
    const pulseSize = isSelected ? SELECTED_PULSE_SIZE : PULSE_SIZE;

    return (
        <MarkerView
            coordinate={coordinates}
            allowOverlap
            anchor={{ x: 0.5, y: 0.5 }}
        >
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onPress(feature)}
                style={[
                    styles.markerWrapper,
                    { width: pulseSize, height: pulseSize },
                ]}
            >
                <PulseRing size={pulseSize} status={alertStatus} />
                <View
                    style={[
                        { backgroundColor: `${color}` },
                        styles.avatar,
                        {
                            width: markerSize,
                            height: markerSize,
                            borderRadius: markerSize / 2,
                        },
                        isSelected && styles.avatarSelected,
                    ]}
                >
                    <MaterialCommunityIcons name={iconName} size={20} color={NexguardColors.white} />
                </View>
            </TouchableOpacity>
        </MarkerView>
    );
};

const styles = StyleSheet.create({
    markerWrapper: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    pulseRing: {
        position: 'absolute',
    },
    avatar: {
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: NexguardColors.white,
        shadowColor: NexguardColors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    avatarSelected: {
        borderColor: NexguardColors.primary,
        borderWidth: 4,
    },
    initial: {
        fontSize: 18,
        fontWeight: 'bold',
        color: NexguardColors.white,
    },
    initialSelected: {
        fontSize: 22,
    },
});
