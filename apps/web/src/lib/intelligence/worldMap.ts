import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';
import worldTopology from 'world-atlas/countries-110m.json';

let registration: Promise<void> | undefined;

export function ensureWorldMapRegistered(): Promise<void> {
  if (registration) return registration;
  registration = (async () => {
    const echarts = await import('echarts');
    const topology: Topology = worldTopology;
    const countries = topology.objects.countries;
    if (!('geometries' in countries)) {
      throw new Error('The bundled world map does not contain country geometries.');
    }
    const geoJson = feature(topology, countries);
    if (!('features' in geoJson)) {
      throw new Error('The bundled world map did not convert to a GeoJSON feature collection.');
    }
    const chartMap = {
      type: 'FeatureCollection' as const,
      features: geoJson.features.flatMap((item) => {
        if (item.geometry.type === 'GeometryCollection') return [];
        return [{
          type: 'Feature' as const,
          ...(item.id === undefined || item.id === null ? {} : { id: item.id }),
          properties: item.properties ?? {},
          geometry: item.geometry,
        }];
      }),
    };
    echarts.registerMap('openmetric-world', chartMap);
  })().catch((error: unknown) => {
    registration = undefined;
    throw error;
  });
  return registration;
}
