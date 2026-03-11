import { NexguardColors } from "@/constants/Colors";
import { CircleLayer, CircleLayerStyle, ShapeSource } from "@rnmapbox/maps";
import { Feature, FeatureCollection } from "geojson";
import React, { useRef } from "react";

interface MultiPointProps {
    data: FeatureCollection;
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

export const MultiPoint: React.FC<MultiPointProps> = ({ data, onPress }) => {
    const shapeSource = useRef<ShapeSource>(null);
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