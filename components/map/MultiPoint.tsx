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
        circleColor: NexguardColors.primary_container,
        circleOpacity: 0.8,
        circleStrokeWidth: 2,
        circleStrokeColor: 'white',
        circleRadius: 20,
        circlePitchAlignment: 'map',
    },
};

export const MultiPoint: React.FC<MultiPointProps> = ({ data, type = 'alert', selectedFeatureId, onPress }) => {
    const shapeSource = useRef<ShapeSource>(null);

    const isSelectedFeature = (feature: Feature) => {
        const featureId = feature.id;
        const userId = feature.properties?.user?.id;

        return featureId === selectedFeatureId || userId === selectedFeatureId;
    };

    if (type === 'user') {
        const validFeatures = data.features.filter(
            (f) => f.geometry?.type === 'Point',
        );

        const selectedFeature = validFeatures.find((feature) => isSelectedFeature(feature as Feature));
        const nonSelectedFeatures = validFeatures.filter((feature) => !isSelectedFeature(feature as Feature));
        const orderedFeatures = selectedFeature ? [...nonSelectedFeatures, selectedFeature] : nonSelectedFeatures;

        return (
            <>
                {orderedFeatures.map((feature) => (
                    <UserMarkerMapbox
                        key={feature.id ?? feature.properties?.user?.id}
                        feature={feature as Feature<Point>}
                        isSelected={isSelectedFeature(feature as Feature)}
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