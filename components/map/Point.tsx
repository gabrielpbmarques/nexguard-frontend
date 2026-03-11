import { NexguardColors } from "@/constants/Colors";
import { PointAnnotation } from "@rnmapbox/maps";
import { Feature } from "geojson";
import React from "react";
import { StyleSheet, View } from "react-native";

interface PointProps {
    feature: Feature;
    onPress?: () => void;
}

export const Point: React.FC<PointProps> = ({ feature, onPress = () => {} }) => {
    const { coordinates } = feature.geometry as any;

    return (
        <PointAnnotation
            id={feature.properties?.id}
            coordinate={coordinates}
            onSelected={() => onPress()}
        >
            <View
                style={styles.point}
            />
        </PointAnnotation>
    );
}

const styles = StyleSheet.create({
    point: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: NexguardColors.success,
    }
})