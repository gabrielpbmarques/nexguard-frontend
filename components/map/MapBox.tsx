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
    onMarkerPress?: (data: Feature) => void;
}

export const MapBox: React.FC<MapBoxProps> = ({
    type = 'point',
    data,
    userLocation = false,
    onMarkerPress = () => {},
}) => {
    const [_, setLocation] = useState<Location>();
    const { coordinates } = data.features[0].geometry as any;

    const renderMarker = () => {
        switch (type) {
            case 'point':
                return <Point feature={data.features[0]} />;
            case 'cluster':
                return <Cluster data={data} />;
            case 'multipoint':
                return <MultiPoint data={data} onPress={onMarkerPress} />;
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
                centerCoordinate={coordinates}
                zoomLevel={16}
                followUserLocation={userLocation}
                followZoomLevel={16}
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