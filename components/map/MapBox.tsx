/* eslint-disable @typescript-eslint/no-unused-vars */
import { NexguardColors } from '@/constants/Colors';
import Mapbox, { Camera, Location, MapView, PointAnnotation, UserLocation } from '@rnmapbox/maps';
import { FeatureCollection } from 'geojson';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Cluster } from './Cluster';

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '');

export interface MapBoxProps {
    cluster?: boolean;
    data: FeatureCollection;
    userLocation?: boolean;
    onMarkerPress?: () => void;
}

export const MapBox: React.FC<MapBoxProps> = ({
    cluster = false,
    data,
    userLocation = false,
    onMarkerPress = () => {},
}) => {
    const [_, setLocation] = useState<Location>();
    const { coordinates } = data.features[0].geometry as any;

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
            {
                cluster ? (
                    <Cluster data={data} />
                ) : (
                    <PointAnnotation
                        id={data.features[0].properties?.id}
                        coordinate={coordinates}
                        onSelected={() => onMarkerPress()}
                    >
                        <View
                            style={{
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                                backgroundColor: NexguardColors.success,
                            }}
                        />
                    </PointAnnotation>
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