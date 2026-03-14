/* eslint-disable @typescript-eslint/no-unused-vars */
import Mapbox, { Camera, Location, MapView, UserLocation } from '@rnmapbox/maps';
import { Feature, FeatureCollection } from 'geojson';
import React, { useState } from 'react';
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
    onMarkerPress?: (data: Feature) => void;
}

export const MapBox: React.FC<MapBoxProps> = ({
    type = 'point',
    data,
    userLocation = false,
    markerType,
    selectedFeatureId,
    centerCoordinate,
    onMarkerPress = () => {},
}) => {
    const [_, setLocation] = useState<Location>();
    const firstFeatureCoordinates = (data.features[0]?.geometry as any)?.coordinates as [number, number] | undefined;
    const cameraCenter = centerCoordinate ?? firstFeatureCoordinates ?? [0, 0];
    const shouldFollowUser = userLocation && !centerCoordinate;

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
                    <UserLocation onUpdate={(newLocation) => setLocation(newLocation)} animated />
                )
            }
            <Camera
                centerCoordinate={cameraCenter}
                zoomLevel={16}
                followUserLocation={shouldFollowUser}
                followZoomLevel={shouldFollowUser ? 16 : undefined}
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