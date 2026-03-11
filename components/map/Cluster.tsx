import { CircleLayer, CircleLayerStyle, ShapeSource, SymbolLayer, SymbolLayerStyle } from "@rnmapbox/maps";
import { FeatureCollection } from "geojson";
import { useRef, useState } from "react";
import { StyleSheet } from "react-native";

interface ClusterProps {
    data: FeatureCollection;
}

export const Cluster: React.FC<ClusterProps> = ({ data }) => {
    const shapeSource = useRef<ShapeSource>(null);
    const [selectedCluster, setSelectedCluster] = useState<FeatureCollection>();

    return (
        <ShapeSource
            id="app-clusters"
            onPress={async (pressedShape) => {
                if (shapeSource.current) {
                    try {
                        const [cluster] = pressedShape.features;

                        const collection = await shapeSource.current.getClusterLeaves(
                            cluster!,
                            999,
                            0,
                        );

                        setSelectedCluster(collection);
                    } catch {
                        if (!pressedShape.features[0]!.properties?.cluster) {
                            setSelectedCluster({
                                type: 'FeatureCollection',
                                features: [pressedShape.features[0]!],
                            });
                        }
                    }
                }
            }}
            ref={shapeSource}
            cluster
            clusterRadius={50}
            clusterMaxZoomLevel={14}
            shape={data}
        >
            <SymbolLayer id="pointCount" style={layerStyles.clusterCount} />

            <CircleLayer
                id="clusteredPoints"
                belowLayerID="pointCount"
                filter={['has', 'point_count']}
                style={layerStyles.clusteredPoints}
            />

            <CircleLayer
                id="singlePoint"
                filter={['!', ['has', 'point_count']]}
                style={layerStyles.singlePoint}
            />
        </ShapeSource>
    );
}

const layerStyles: {
    singlePoint: CircleLayerStyle;
    clusteredPoints: CircleLayerStyle;
    clusterCount: SymbolLayerStyle;
} = {
    singlePoint: {
        circleColor: 'green',
        circleOpacity: 0.84,
        circleStrokeWidth: 2,
        circleStrokeColor: 'white',
        circleRadius: 5,
        circlePitchAlignment: 'map',
    },

    clusteredPoints: {
        circlePitchAlignment: 'map',

        circleColor: [
            'step',
            ['get', 'point_count'],
            '#51bbd6',
            100,
            '#f1f075',
            750,
            '#f28cb1',
        ],

        circleRadius: ['step', ['get', 'point_count'], 20, 100, 30, 750, 40],

        circleOpacity: 0.84,
        circleStrokeWidth: 2,
        circleStrokeColor: 'white',
    },

    clusterCount: {
        textField: [
            'format',
            ['concat', ['get', 'point_count'], '\n'],
            {},
            [
                'concat',
                '>1: ',
                [
                    '+',
                    ['get', 'mag2'],
                    ['get', 'mag3'],
                    ['get', 'mag4'],
                    ['get', 'mag5'],
                ],
            ],
            { 'font-scale': 0.8 },
        ],
        textSize: 12,
        textPitchAlignment: 'map',
    },
};

const styles = StyleSheet.create({});