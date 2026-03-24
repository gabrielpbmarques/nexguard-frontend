import { HeatmapLayer, ShapeSource } from '@rnmapbox/maps';
import { FeatureCollection } from 'geojson';
import React from 'react';

export interface HeatmapProps {
  data: FeatureCollection;
}

export const Heatmap: React.FC<HeatmapProps> = ({ data }) => {
  return (
    <ShapeSource id="heatmapSource" shape={data}>
      <HeatmapLayer
        id="heatmapLayer"
        sourceID="heatmapSource"
        style={{
          heatmapWeight: [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'mag'], 1],
            0, 0,
            1, 1,
          ],
          heatmapIntensity: [
            'interpolate',
            ['linear'],
            ['zoom'],
            0, 1,
            9, 3,
          ],
          heatmapColor: [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(33,102,172,0)',
            0.2, 'rgb(103,169,207)',
            0.4, 'rgb(209,229,240)',
            0.6, 'rgb(253,219,199)',
            0.8, 'rgb(239,138,98)',
            1, 'rgb(178,24,43)'
          ],
          heatmapRadius: [
            'interpolate',
            ['linear'],
            ['zoom'],
            0, 2,
            9, 20,
          ],
          heatmapOpacity: 0.8,
        }}
      />
    </ShapeSource>
  );
};
