import { useContentTopInset } from '@/hooks/useContentInsets';
import { calculateMapViewportFromCoordinates } from '@/utils/geo';
import Mapbox, { Camera, MapView } from '@rnmapbox/maps';
import { Feature, FeatureCollection } from 'geojson';
import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Cluster } from './Cluster';
import { Heatmap } from './Heatmap';
import { MultiPoint } from './MultiPoint';
import { Point } from './Point';

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '');

export interface MapBoxProps {
    type?: 'point' | 'cluster' | 'heatmap' | 'multipoint';
    data: FeatureCollection;
    userLocation?: boolean;
    markerType?: 'user' | 'alert';
    selectedFeatureId?: string | number | null;
    centerCoordinate?: [number, number] | null;
    overlayBottomInset?: number;
    onMarkerPress?: (data: Feature) => void;
}

export const MapBox: React.FC<MapBoxProps> = ({
    type = 'point',
    data,
    markerType,
    selectedFeatureId,
    centerCoordinate,
    overlayBottomInset = 0,
    onMarkerPress = () => { },
}) => {
    const topInset = useContentTopInset();

    const allFeatureCoordinates = useMemo(() => {
        return data.features
            .map((feature) => (feature.geometry as any)?.coordinates)
            .filter((coordinates): coordinates is [number, number] => (
                Array.isArray(coordinates)
                && coordinates.length >= 2
                && typeof coordinates[0] === 'number'
                && typeof coordinates[1] === 'number'
            ));
    }, [data.features]);

    const dynamicViewport = useMemo(() => {
        return calculateMapViewportFromCoordinates(allFeatureCoordinates, {
            minZoom: 2,
            maxZoom: 16,
            singlePointZoom: 16,
            emptyFallbackCenter: [0, 0],
        });
    }, [allFeatureCoordinates]);

    const cameraCenter = useMemo(() => {
        return centerCoordinate ?? dynamicViewport.center;
    }, [centerCoordinate, dynamicViewport.center]);

    const cameraZoom = useMemo(() => {
        if (centerCoordinate) {
            return 16;
        }

        return dynamicViewport.zoomLevel;
    }, [centerCoordinate, dynamicViewport.zoomLevel]);

    const cameraPadding = useMemo(() => {
        const paddingBottom = Math.max(0, Math.round(overlayBottomInset));

        return {
            paddingTop: Math.max(0, Math.round(topInset)),
            paddingRight: 0,
            paddingBottom,
            paddingLeft: 0,
        };
    }, [overlayBottomInset, topInset]);

    const renderMarker = () => {
        switch (type) {
            case 'point':
                if (!data.features[0]) {
                    return null;
                }

                return <Point feature={data.features[0]} type={markerType} />;
            case 'cluster':
                return <Cluster data={data} />;
            case 'multipoint':
                return <MultiPoint data={data} type={markerType} selectedFeatureId={selectedFeatureId} onPress={onMarkerPress} />;
            case 'heatmap':
                return <Heatmap data={data} />;
            default:
                return null;
        }
    }

    return (
        <MapView
            style={styles.container}
            projection='globe'
            scaleBarEnabled={false}
            styleURL='mapbox://styles/gabrielbutkus/cmnpfg9j6004801ry742j1v4s'
        >
            <Camera
                centerCoordinate={cameraCenter}
                zoomLevel={cameraZoom}
                padding={cameraPadding}
                animationDuration={350}
            />
            {renderMarker()}
        </MapView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});