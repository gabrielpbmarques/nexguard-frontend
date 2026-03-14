import { NexguardColors } from "@/constants/Colors";
import { onlineStatusColors } from "@/constants/OnlineStatusColor";
import { MarkerView } from "@rnmapbox/maps";
import { Feature, Point } from "geojson";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const MARKER_SIZE = 44;
const SELECTED_MARKER_SIZE = 56;
const PULSE_SIZE = 64;
const SELECTED_PULSE_SIZE = 80;

interface UserMarkerMapboxProps {
    feature: Feature<Point>;
    isSelected?: boolean;
    onPress: (feature: Feature) => void;
}

const PulseRing: React.FC<{ size: number }> = ({ size }) => {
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

export const UserMarkerMapbox: React.FC<UserMarkerMapboxProps> = ({
    feature,
    isSelected = false,
    onPress,
}) => {
    const popScale = useRef(new Animated.Value(1)).current;
    const name = feature.properties?.user?.name || '';
    const onlineStatus = feature.properties?.user?.online_status;
    const isOnline = onlineStatus === 'online';
    const coordinates = feature.geometry.coordinates;
    const statusColor = onlineStatusColors[onlineStatus as "online" | "offline"];

    useEffect(() => {
        if (isSelected) {
            popScale.setValue(1);
            Animated.sequence([
                Animated.timing(popScale, {
                    toValue: 1.16,
                    duration: 120,
                    easing: Easing.out(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.spring(popScale, {
                    toValue: 1,
                    friction: 4,
                    tension: 140,
                    useNativeDriver: true,
                }),
            ]).start();
            return;
        }

        Animated.timing(popScale, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
        }).start();
    }, [isSelected, popScale]);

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
                    isSelected && styles.markerWrapperSelected,
                ]}
            >
                {isOnline && <PulseRing size={pulseSize} />}
                <Animated.View style={{ transform: [{ scale: popScale }] }}>
                    <View
                        style={[
                            styles.avatar,
                            { backgroundColor: statusColor },
                            {
                                width: markerSize,
                                height: markerSize,
                                borderRadius: markerSize / 2,
                            },
                            isSelected && styles.avatarSelected,
                        ]}
                    >
                        <Text style={[styles.initial, isSelected && styles.initialSelected]}>
                            {name.charAt(0).toUpperCase() || 'U'}
                        </Text>
                    </View>
                </Animated.View>
            </TouchableOpacity>
        </MarkerView>
    );
};

const styles = StyleSheet.create({
    markerWrapper: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerWrapperSelected: {
        zIndex: 10,
        elevation: 10,
    },
    pulseRing: {
        position: 'absolute',
        backgroundColor: NexguardColors.primary,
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
