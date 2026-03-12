import { NexguardColors } from "@/constants/Colors";
import { CircleLayer, CircleLayerStyle, ShapeSource } from "@rnmapbox/maps";
import { Feature, FeatureCollection, Point } from "geojson";
import React, { useRef } from "react";
import { UserMarkerMapbox } from "./UserMarkerMapbox";

interface MultiPointProps {
    data: FeatureCollection;
    type?: 'user' | 'alert';
    selectedFeatureId?: string | number | null;
    onPress: (data: Feature) => void;
}

const layerStyles: {
    point: CircleLayerStyle;
} = {
    point: {
        circleColor: NexguardColors.primary,
        circleOpacity: 0.8,
        circleStrokeWidth: 2,
        circleStrokeColor: 'white',
        circleRadius: 20,
        circlePitchAlignment: 'map',
    },
};

export const MultiPoint: React.FC<MultiPointProps> = ({ data, type = 'alert', selectedFeatureId, onPress }) => {
    const shapeSource = useRef<ShapeSource>(null);

    if (type === 'user') {
        const validFeatures = data.features.filter(
            (f) => f.geometry?.type === 'Point',
        );

        return (
            <>
                {validFeatures.map((feature) => (
                    <UserMarkerMapbox
                        key={feature.id ?? feature.properties?.user?.id}
                        feature={feature as Feature<Point>}
                        isSelected={feature.id === selectedFeatureId}
                        onPress={onPress}
                    />
                ))}
            </>
        );
    }

    return (
        <ShapeSource
            id="app-multipoints"
            ref={shapeSource}
            shape={data}
            onPress={(event) => {
                onPress(event.features[0]);
            }}
        >
            <CircleLayer
                id="singlePoint"
                filter={['!', ['has', 'point_count']]}
                style={layerStyles.point}
            />
        </ShapeSource>
    );
}