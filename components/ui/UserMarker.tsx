import { NexguardColors } from "@/constants/Colors";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Marker } from "react-native-maps";

interface UserMarkerProps {
    userId: string;
    name: string;
    latitude: number;
    longitude: number;
    onPress?: () => void;
    isSelected?: boolean;
}

export const UserMarker: React.FC<UserMarkerProps> = ({
    userId,
    name,
    latitude,
    longitude,
    onPress,
    isSelected = false,
}) => {
    return (
        <Marker
            coordinate={{
                latitude,
                longitude
            }}
            tracksViewChanges={false}
            style={styles.marker}
            onPress={onPress}
            identifier={userId}
        >
            <TouchableOpacity
                style={styles.markerContainer}
                activeOpacity={0.8}
            >
                <View style={styles.markerAvatar}>
                    <Text style={styles.markerInitial}>
                        {name?.charAt(0).toUpperCase()}
                    </Text>
                </View>
            </TouchableOpacity>
        </Marker>
    );
};

const styles = StyleSheet.create({
    marker: {
        width: 40,
        height: 40,
    },
    markerContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: NexguardColors.secondaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: NexguardColors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: NexguardColors.white,
    },
    markerAvatarSelected: {
        borderColor: NexguardColors.secondary,
        borderWidth: 3,
    },
    markerInitial: {
        fontSize: 18,
        fontWeight: 'bold',
        color: NexguardColors.white,
    },
});