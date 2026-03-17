/* eslint-disable @typescript-eslint/no-unused-vars */
import Mapbox, { Camera, Location, MapView, UserLocation } from '@rnmapbox/maps';
import { Feature, FeatureCollection } from 'geojson';
import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Cluster } from './Cluster';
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
    userLocation = false,
    markerType,
    selectedFeatureId,
    centerCoordinate,
    overlayBottomInset = 0,
    onMarkerPress = () => { },
}) => {
    const [_, setLocation] = useState<Location>();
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

    const firstFeatureCoordinates = allFeatureCoordinates[0];
    const shouldFollowUser = userLocation && !centerCoordinate;
    const hasMultipleCoordinates = allFeatureCoordinates.length > 1;

    const cameraCenter = useMemo(() => {
        if (shouldFollowUser) {
            return undefined;
        }
        return centerCoordinate ?? firstFeatureCoordinates ?? [0, 0];
    }, [centerCoordinate, firstFeatureCoordinates, shouldFollowUser]);

    const cameraPadding = useMemo(() => {
        const paddingBottom = Math.max(0, Math.round(overlayBottomInset));

        return {
            paddingTop: 0,
            paddingRight: 0,
            paddingBottom,
            paddingLeft: 0,
        };
    }, [overlayBottomInset]);

    const cameraBounds = useMemo(() => {
        if (centerCoordinate || shouldFollowUser || !hasMultipleCoordinates) {
            return undefined;
        }

        let minLongitude = Number.POSITIVE_INFINITY;
        let minLatitude = Number.POSITIVE_INFINITY;
        let maxLongitude = Number.NEGATIVE_INFINITY;
        let maxLatitude = Number.NEGATIVE_INFINITY;

        allFeatureCoordinates.forEach(([longitude, latitude]) => {
            minLongitude = Math.min(minLongitude, longitude);
            minLatitude = Math.min(minLatitude, latitude);
            maxLongitude = Math.max(maxLongitude, longitude);
            maxLatitude = Math.max(maxLatitude, latitude);
        });

        return {
            sw: [minLongitude, minLatitude] as [number, number],
            ne: [maxLongitude, maxLatitude] as [number, number],
        };
    }, [allFeatureCoordinates, centerCoordinate, hasMultipleCoordinates, shouldFollowUser]);

    const renderMarker = () => {
        switch (type) {
            case 'point':
                return <Point feature={data.features[0]} type={markerType} />;
            case 'cluster':
                return <Cluster data={data} />;
            case 'multipoint':
                return <MultiPoint data={data} type={markerType} selectedFeatureId={selectedFeatureId} onPress={onMarkerPress} />;
            default:
                break;
        }
    }

    return (
        <MapView style={styles.container} projection='globe'>
            {
                userLocation && (
                    <>
                        <UserLocation onUpdate={(newLocation) => setLocation(newLocation)} animated />
                        <Camera
                            centerCoordinate={cameraCenter}
                            zoomLevel={16}
                            bounds={cameraBounds}
                            padding={cameraPadding}
                            animationDuration={350}
                            followUserLocation={true}
                            followZoomLevel={16}
                            followPadding={cameraPadding}
                        />
                    </>
                )
            }
            {
                data.features.length > 0 && (
                    <>
                        <Camera
                            centerCoordinate={cameraCenter}
                            zoomLevel={16}
                            bounds={cameraBounds}
                            padding={cameraPadding}
                            animationDuration={350}
                        />
                        {renderMarker()}
                    </>
                )
            }
        </MapView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});