import { useContentTopInset } from '@/hooks/useContentInsets';
import { calculateMapViewportFromCoordinates } from '@/utils/geo';
import Mapbox, { Camera, MapView } from '@rnmapbox/maps';
import { Feature, FeatureCollection } from 'geojson';
import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { Cluster } from './Cluster';
import { Heatmap } from './Heatmap';
import { MultiPoint } from './MultiPoint';
import { Point } from './Point';

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '');

const FOCUS_ZOOM_LEVEL = 16;
/** Igual a `animationDuration` da Camera declarativa. O `animationMode` fica
 *  de fora de proposito: assim as duas rotas usam o mesmo padrao nativo e, se
 *  dispararem no mesmo toque, o movimento resultante e identico. */
const FOCUS_ANIMATION_DURATION = 350;

export type MapBoxRef = {
    /**
     * Move a camera para a coordenada de forma imperativa.
     *
     * A `Camera` declarativa so reage quando o VALOR de `centerCoordinate`
     * muda, entao um botao de "centralizar" nao funciona por props: reenviar a
     * mesma coordenada nao gera update nativo. Por isso o foco sob demanda
     * precisa passar por aqui.
     */
    focusCoordinate: (
        coordinate: [number, number],
        options?: { zoomLevel?: number; animationDuration?: number },
    ) => void;
};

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

export const MapBox = forwardRef<MapBoxRef, MapBoxProps>(({
    type = 'point',
    data,
    markerType,
    selectedFeatureId,
    centerCoordinate,
    overlayBottomInset = 0,
    onMarkerPress = () => { },
}, ref) => {
    const topInset = useContentTopInset();
    const cameraRef = useRef<Camera>(null);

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
            return FOCUS_ZOOM_LEVEL;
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

    useImperativeHandle(ref, () => ({
        focusCoordinate: (coordinate, options) => {
            cameraRef.current?.setCamera({
                centerCoordinate: coordinate,
                zoomLevel: options?.zoomLevel ?? FOCUS_ZOOM_LEVEL,
                animationDuration: options?.animationDuration ?? FOCUS_ANIMATION_DURATION,
                padding: cameraPadding,
            });
        },
    }), [cameraPadding]);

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
                ref={cameraRef}
                centerCoordinate={cameraCenter}
                zoomLevel={cameraZoom}
                padding={cameraPadding}
                animationDuration={350}
            />
            {renderMarker()}
        </MapView>
    );
});

MapBox.displayName = 'MapBox';

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});