import { Feature } from "geojson";
import React from "react";
import { AlertMarkerMapbox } from "./AlertMarkerMapbox";

interface PointProps {
    feature: Feature;
    type?: 'user' | 'alert';
    onPress?: () => void;
}

export const Point: React.FC<PointProps> = ({ feature, type = 'alert', onPress = () => {} }) => {
    return (
        <AlertMarkerMapbox
            feature={feature as Feature<any>}
            onPress={onPress}
            isSelected={false}
        />
    );
}