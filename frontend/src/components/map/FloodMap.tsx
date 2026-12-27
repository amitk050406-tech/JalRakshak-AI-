import { useEffect, useRef, useState } from 'react';
import maplibregl, { Map as MLMap, Marker, Popup, type StyleSpecification } from 'maplibre-gl';
import type {
  BasemapId,
  BasinSummary,
  FloodMapResponse,
  GaugeStation,
  InfrastructureAsset,
  MapLayerVisibility,
  ProbeState,
} from '../../types/api';

interface MapTelemetry {
  lat: number;
  lon: number;
  elevM: number | null;
  zoom: number;
  pitch: number;
  bearing: number;
}

interface FloodMapProps {
  basin: BasinSummary | null;
  mapData: FloodMapResponse | null;
  basemap: BasemapId;
  layers: MapLayerVisibility;
  floodOpacity: number;
  sarOpacity: number;
  terrainExaggeration: number;
  probe: ProbeState | null;
  cameraTarget: { lat: number; lon: number; zoom: number; pitch: number; bearing: number; nonce: number } | null;
  onMapClickProbe: (lat: number, lon: number, elevM: number | null) => void;
  onTelemetryChange: (t: MapTelemetry) => void;
  onClearProbe: () => void;
  onRegisterMapActions?: (actions: {
    zoomIn: () => void;
    zoomOut: () => void;
    resetNorth: () => void;
    fitBasin: () => void;
    togglePitch: (is3D: boolean) => void;
  }) => void;
}

const TERRARIUM_DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const ESRI_SAT_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_LABELS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const ESRI_ROADS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}';
const OPENTOPO_URL = 'https://tile.opentopomap.org/{z}/{x}/{y}.png';
const CARTO_DARK_URL = 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png';
const CARTO_STREET_URL = 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png';

function buildInitialStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: {
      'base-satellite': {
        type: 'raster',
        tiles: [ESRI_SAT_URL],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
      },
      'base-topo': {
        type: 'raster',
        tiles: [OPENTOPO_URL],
        tileSize: 256,
        maxzoom: 17,
        attribution: '© OpenTopoMap (CC-BY-SA)',
      },
      'base-dark': {
        type: 'raster',
        tiles: [CARTO_DARK_URL],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© CARTO, © OpenStreetMap',
      },
      'base-street': {
        type: 'raster',
        tiles: [CARTO_STREET_URL],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© CARTO, © OpenStreetMap',
      },
      'overlay-roads': {
        type: 'raster',
        tiles: [ESRI_ROADS_URL],
        tileSize: 256,
        maxzoom: 18,
      },
      'overlay-labels': {
        type: 'raster',
        tiles: [ESRI_LABELS_URL],
        tileSize: 256,
        maxzoom: 18,
      },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: [TERRARIUM_DEM_URL],
        tileSize: 256,
        maxzoom: 15,
        encoding: 'terrarium',
      },
      'hillshade-dem': {
        type: 'raster-dem',
        tiles: [TERRARIUM_DEM_URL],
        tileSize: 256,
        maxzoom: 15,
        encoding: 'terrarium',
      },
      'flood-depth-geo': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
      'flood-ref-geo': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
      'river-geo': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
    },
    layers: [
      {
        id: 'bg-abyss',
        type: 'background',
        paint: { 'background-color': '#091422' },
      },
      {
        id: 'layer-base-satellite',
        type: 'raster',
        source: 'base-satellite',
        paint: {
          'raster-opacity': 1,
          'raster-contrast': 0.08,
          'raster-saturation': 0.1,
          'raster-brightness-max': 0.96,
        },
        layout: { visibility: 'visible' },
      },
      {
        id: 'layer-base-topo',
        type: 'raster',
        source: 'base-topo',
        paint: { 'raster-opacity': 1 },
        layout: { visibility: 'none' },
      },
      {
        id: 'layer-base-dark',
        type: 'raster',
        source: 'base-dark',
        paint: { 'raster-opacity': 1 },
        layout: { visibility: 'none' },
      },
      {
        id: 'layer-base-street',
        type: 'raster',
        source: 'base-street',
        paint: { 'raster-opacity': 1 },
        layout: { visibility: 'none' },
      },
      {
        id: 'layer-hillshade',
        type: 'hillshade',
        source: 'hillshade-dem',
        paint: {
          'hillshade-exaggeration': 0.34,
          'hillshade-shadow-color': 'rgba(4, 12, 24, 0.72)',
          'hillshade-highlight-color': 'rgba(255, 250, 235, 0.25)',
          'hillshade-accent-color': 'rgba(30, 58, 95, 0.32)',
          'hillshade-illumination-direction': 315,
        },
        layout: { visibility: 'visible' },
      },
      {
        id: 'layer-overlay-roads',
        type: 'raster',
        source: 'overlay-roads',
        paint: { 'raster-opacity': 0.65 },
        layout: { visibility: 'visible' },
      },
      {
        id: 'layer-flood-contours-fill',
        type: 'fill',
        source: 'flood-depth-geo',
        paint: {
          'fill-color': ['coalesce', ['get', 'color'], '#0284c7'],
          'fill-opacity': 0.06,
        },
        layout: { visibility: 'visible' },
      },
      {
        id: 'layer-flood-contours-line',
        type: 'line',
        source: 'flood-depth-geo',
        paint: {
          'line-color': [
            'match',
            ['get', 'depth_band'],
            'shallow',
            '#7dd3fc',
            'moderate',
            '#38bdf8',
            'deep',
            '#60a5fa',
            'severe',
            '#a5b4fc',
            '#38bdf8',
          ],
          'line-width': [
            'match',
            ['get', 'depth_band'],
            'shallow',
            0.9,
            'moderate',
            1.0,
            'deep',
            1.2,
            1.4,
          ],
          'line-opacity': 0.38,
        },
        layout: { visibility: 'visible' },
      },
      {
        id: 'layer-flood-ref-line',
        type: 'line',
        source: 'flood-ref-geo',
        paint: {
          'line-color': '#10b981',
          'line-width': 2.0,
          'line-dasharray': [3, 2],
          'line-opacity': 0.9,
        },
        layout: { visibility: 'none' },
      },
      {
        id: 'layer-river-glow',
        type: 'line',
        source: 'river-geo',
        paint: {
          'line-color': '#38bdf8',
          'line-width': ['match', ['get', 'kind'], 'primary', 6.5, 3.0],
          'line-blur': 4,
          'line-opacity': 0.36,
        },
        layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'visible' },
      },
      {
        id: 'layer-river-flow',
        type: 'line',
        source: 'river-geo',
        paint: {
          'line-color': '#e0f2fe',
          'line-width': ['match', ['get', 'kind'], 'primary', 2.0, 1.2],
          'line-dasharray': [2, 3],
          'line-opacity': 0.85,
        },
        layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'visible' },
      },
      {
        id: 'layer-overlay-labels',
        type: 'raster',
        source: 'overlay-labels',
        paint: { 'raster-opacity': 0.92 },
        layout: { visibility: 'visible' },
      },
    ],
  };
}

function bboxToImageCoords(bbox: [number, number, number, number]): [[number, number], [number, number], [number, number], [number, number]] {
  const [west, south, east, north] = bbox;
  return [
    [west, north], // top-left
    [east, north], // top-right
    [east, south], // bottom-right
    [west, south], // bottom-left
  ];
}

function infraIconSvg(type: InfrastructureAsset['asset_type']): string {
  switch (type) {
    case 'hospital':
      return '<path d="M12 6v12M6 12h12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
    case 'bridge':
      return '<path d="M3 16c3-7 15-7 18 0M6 16v3M18 16v3M2 16h20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>';
    case 'airport':
      return '<path d="M12 3l2 6 6 2-6 2-2 8-2-8-6-2 6-2z" fill="currentColor"/>';
    case 'substation':
      return '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor"/>';
    case 'shelter':
      return '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" stroke="currentColor" stroke-width="2" fill="none"/>';
    case 'waterworks':
      return '<path d="M12 3c4 5 6 8 6 11a6 6 0 1 1-12 0c0-3 2-6 6-11z" stroke="currentColor" stroke-width="2" fill="none"/>';
    default:
      return '<path d="M4 18l4-10 4 5 4-6 4 11z" stroke="currentColor" stroke-width="2" fill="none"/>';
  }
}

export default function FloodMap({
  basin,
  mapData,
  basemap,
  layers,
  floodOpacity,
  sarOpacity,
  terrainExaggeration,
  probe,
  cameraTarget,
  onMapClickProbe,
  onTelemetryChange,
  onClearProbe,
  onRegisterMapActions,
}: FloodMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const probeMarkerRef = useRef<Marker | null>(null);
  const onClickRef = useRef(onMapClickProbe);
  const onTelemetryRef = useRef(onTelemetryChange);
  const [mapReady, setMapReady] = useState(false);
  const [tileNotice, setTileNotice] = useState(false);
  const animRef = useRef<number | null>(null);
  const lastBboxRef = useRef<string>('');

  onClickRef.current = onMapClickProbe;
  onTelemetryRef.current = onTelemetryChange;

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = basin
      ? [basin.center_lon, basin.center_lat]
      : [91.72, 26.182];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildInitialStyle(),
      center: initialCenter,
      zoom: basin?.default_zoom ?? 11.4,
      pitch: basin?.default_pitch ?? 46,
      bearing: basin?.default_bearing ?? -18,
      maxPitch: 72,
      minZoom: 4,
      maxZoom: 18,
      attributionControl: false,
      antialias: true,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 110 }), 'bottom-left');

    let tileErrCount = 0;
    map.on('error', (ev) => {
      // Gracefully tolerate slow or blocked external raster tiles without spamming errors
      if (ev?.error && String(ev.error).includes('tile')) {
        tileErrCount += 1;
        if (tileErrCount > 10) setTileNotice(true);
      }
    });

    map.on('load', () => {
      try {
        map.setTerrain({ source: 'terrain-dem', exaggeration: terrainExaggeration });
      } catch {
        // Ignore if terrain unavailable in software WebGL
      }
      try {
        // Atmospheric horizon mist for realistic aerial perspective in 3D oblique views
        if (typeof (map as unknown as { setSky?: (cfg: Record<string, unknown>) => void }).setSky === 'function') {
          (map as unknown as { setSky: (cfg: Record<string, unknown>) => void }).setSky({
            'sky-color': '#1e3a5f',
            'horizon-color': '#8fb3d4',
            'fog-color': '#12263f',
            'sky-horizon-blend': 0.55,
            'horizon-fog-blend': 0.5,
            'fog-ground-blend': 0.3,
            'atmosphere-blend': 0.72,
          });
        }
      } catch {
        // Older GPU fallback
      }

      setMapReady(true);

      // Gentle river centerline dash-flow animation
      const dashSeq: number[][] = [
        [0, 3, 2],
        [0.5, 3, 1.5],
        [1, 3, 1],
        [1.5, 3, 0.5],
        [2, 3, 0],
        [0, 0.5, 2, 2.5],
        [0, 1, 2, 2],
        [0, 1.5, 2, 1.5],
        [0, 2, 2, 1],
        [0, 2.5, 2, 0.5],
      ];
      let step = 0;
      let lastTick = 0;
      const tick = (ts: number) => {
        if (ts - lastTick > 140 && map.getLayer('layer-river-flow')) {
          step = (step + 1) % dashSeq.length;
          try {
            map.setPaintProperty('layer-river-flow', 'line-dasharray', dashSeq[step]);
          } catch {
            // Skip frame if layer mid-update
          }
          lastTick = ts;
        }
        animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
    });

    map.on('mousemove', (e) => {
      let elev: number | null = null;
      try {
        const raw = map.queryTerrainElevation(e.lngLat);
        if (typeof raw === 'number' && Number.isFinite(raw)) {
          elev = Math.max(0, Math.round(raw));
        }
      } catch {
        elev = null;
      }
      onTelemetryRef.current({
        lat: e.lngLat.lat,
        lon: e.lngLat.lng,
        elevM: elev,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
    });

    map.on('moveend', () => {
      const c = map.getCenter();
      let elev: number | null = null;
      try {
        const raw = map.queryTerrainElevation(c);
        if (typeof raw === 'number' && Number.isFinite(raw)) elev = Math.max(0, Math.round(raw));
      } catch {
        elev = null;
      }
      onTelemetryRef.current({
        lat: c.lat,
        lon: c.lng,
        elevM: elev,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
    });

    map.on('click', (e) => {
      const target = e.originalEvent.target as HTMLElement | null;
      if (target && (target.closest('.jr-marker') || target.closest('.maplibregl-popup'))) {
        return;
      }
      let elev: number | null = null;
      try {
        const raw = map.queryTerrainElevation(e.lngLat);
        if (typeof raw === 'number' && Number.isFinite(raw)) elev = Math.max(0, Math.round(raw));
      } catch {
        elev = null;
      }
      onClickRef.current(e.lngLat.lat, e.lngLat.lng, elev);
    });

    mapRef.current = map;

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      probeMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Register imperative camera controls
  useEffect(() => {
    if (!mapReady || !mapRef.current || !onRegisterMapActions) return;
    const map = mapRef.current;
    onRegisterMapActions({
      zoomIn: () => map.zoomIn({ duration: 300 }),
      zoomOut: () => map.zoomOut({ duration: 300 }),
      resetNorth: () => map.easeTo({ bearing: 0, pitch: 0, duration: 550 }),
      fitBasin: () => {
        if (!basin) return;
        map.flyTo({
          center: [basin.center_lon, basin.center_lat],
          zoom: basin.default_zoom,
          pitch: layers.terrain3D ? basin.default_pitch : 0,
          bearing: basin.default_bearing,
          speed: 1.15,
          curve: 1.35,
        });
      },
      togglePitch: (is3D: boolean) => {
        map.easeTo({
          pitch: is3D ? (basin?.default_pitch ?? 45) : 0,
          bearing: is3D ? (basin?.default_bearing ?? -15) : 0,
          duration: 600,
        });
      },
    });
  }, [mapReady, basin, layers.terrain3D, onRegisterMapActions]);

  // Cinematic camera fly-to when requested
  useEffect(() => {
    if (!mapReady || !mapRef.current || !cameraTarget) return;
    mapRef.current.flyTo({
      center: [cameraTarget.lon, cameraTarget.lat],
      zoom: cameraTarget.zoom,
      pitch: cameraTarget.pitch,
      bearing: cameraTarget.bearing,
      speed: 1.1,
      curve: 1.4,
      essential: true,
    });
  }, [mapReady, cameraTarget]);

  // Switch basemap layers & overlays
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    };
    setVis('layer-base-satellite', basemap === 'satellite');
    setVis('layer-base-topo', basemap === 'topo');
    setVis('layer-base-dark', basemap === 'dark');
    setVis('layer-base-street', basemap === 'street');

    // Hillshade enriches Satellite, Street & Dark subtly; Topo already carries relief shading
    setVis('layer-hillshade', layers.terrain3D && basemap !== 'topo');
    setVis('layer-overlay-roads', layers.roadsOverlay && basemap === 'satellite');
    setVis('layer-overlay-labels', layers.labelsOverlay && basemap === 'satellite');
    setVis('layer-flood-contours-fill', layers.floodContours);
    setVis('layer-flood-contours-line', layers.floodContours);
    setVis('layer-flood-ref-line', layers.referenceMask);
    setVis('layer-river-glow', layers.riverFlow);
    setVis('layer-river-flow', layers.riverFlow);

    try {
      if (layers.terrain3D) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: terrainExaggeration });
      } else {
        map.setTerrain(null);
      }
    } catch {
      // ignore if unsupported
    }
  }, [mapReady, basemap, layers, terrainExaggeration]);

  // Upsert dynamic raster overlays (depth bathymetry, SAR VV backscatter, reference mask, confusion error map)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !mapData) return;
    const map = mapRef.current;
    const coords = bboxToImageCoords(mapData.bbox);
    const bboxKey = mapData.bbox.join(',');

    const upsertImageLayer = (
      sourceId: string,
      layerId: string,
      url: string,
      opacity: number,
      visible: boolean,
      beforeId: string
    ) => {
      const existing = map.getSource(sourceId) as maplibregl.ImageSource | undefined;
      if (existing) {
        if (bboxKey !== lastBboxRef.current || typeof existing.updateImage === 'function') {
          try {
            existing.updateImage({ url, coordinates: coords });
          } catch {
            // Fallback: replace source
            if (map.getLayer(layerId)) map.removeLayer(layerId);
            map.removeSource(sourceId);
            map.addSource(sourceId, { type: 'image', url, coordinates: coords });
            map.addLayer(
              {
                id: layerId,
                type: 'raster',
                source: sourceId,
                paint: { 'raster-opacity': opacity, 'raster-fade-duration': 200 },
                layout: { visibility: visible ? 'visible' : 'none' },
              },
              map.getLayer(beforeId) ? beforeId : undefined
            );
            return;
          }
        }
        if (map.getLayer(layerId)) {
          map.setPaintProperty(layerId, 'raster-opacity', opacity);
          map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
        }
      } else {
        map.addSource(sourceId, { type: 'image', url, coordinates: coords });
        map.addLayer(
          {
            id: layerId,
            type: 'raster',
            source: sourceId,
            paint: { 'raster-opacity': opacity, 'raster-fade-duration': 200 },
            layout: { visibility: visible ? 'visible' : 'none' },
          },
          map.getLayer(beforeId) ? beforeId : undefined
        );
      }
    };

    upsertImageLayer(
      'src-sar-raster',
      'layer-sar-raster',
      mapData.sar_raster_data_url,
      sarOpacity,
      layers.sarOverlay,
      'layer-flood-contours-fill'
    );
    upsertImageLayer(
      'src-depth-raster',
      'layer-depth-raster',
      mapData.depth_raster_data_url,
      floodOpacity,
      layers.floodDepth,
      'layer-flood-contours-fill'
    );
    upsertImageLayer(
      'src-ref-raster',
      'layer-ref-raster',
      mapData.reference_raster_data_url,
      Math.min(0.75, floodOpacity * 0.85),
      layers.referenceMask,
      'layer-flood-ref-line'
    );
    upsertImageLayer(
      'src-error-raster',
      'layer-error-raster',
      mapData.error_raster_data_url,
      Math.min(0.88, floodOpacity + 0.08),
      layers.errorMap,
      'layer-river-glow'
    );

    lastBboxRef.current = bboxKey;

    const depthSrc = map.getSource('flood-depth-geo') as maplibregl.GeoJSONSource | undefined;
    depthSrc?.setData(mapData.flood_geojson);
    const refSrc = map.getSource('flood-ref-geo') as maplibregl.GeoJSONSource | undefined;
    refSrc?.setData(mapData.reference_geojson);
    const riverSrc = map.getSource('river-geo') as maplibregl.GeoJSONSource | undefined;
    riverSrc?.setData(mapData.river_geojson);
  }, [mapReady, mapData, layers.floodDepth, layers.sarOverlay, layers.referenceMask, layers.errorMap, floodOpacity, sarOpacity]);

  // Render Gauges & Critical Infrastructure markers with crisp popups
  useEffect(() => {
    if (!mapReady || !mapRef.current || !mapData) return;
    const map = mapRef.current;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (layers.gauges) {
      mapData.gauges.forEach((g: GaugeStation) => {
        const overDanger = g.current_level_m >= g.danger_level_m;
        const overWarn = g.current_level_m >= g.warning_level_m;
        const color = overDanger ? '#f43f5e' : overWarn ? '#f59e0b' : '#10b981';

        const el = document.createElement('div');
        el.className = 'jr-marker cursor-pointer group';
        el.style.zIndex = '6';
        el.innerHTML = `
          <div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
            <div style="display:flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;background:rgba(7,13,24,0.92);border:1.5px solid ${color};box-shadow:0 6px 18px rgba(0,0,0,0.68);color:#f8fafc;font-size:10px;font-weight:600;white-space:nowrap;backdrop-filter:blur(8px);">
              <span style="width:7px;height:7px;border-radius:999px;background:${color};${overDanger ? 'box-shadow:0 0 8px ' + color : ''}"></span>
              <span style="font-family:JetBrains Mono,monospace;">${g.current_level_m.toFixed(2)}m</span>
            </div>
            <div style="width:1.5px;height:18px;background:linear-gradient(to bottom, ${color}, rgba(255,255,255,0.25));"></div>
            <div style="width:6px;height:6px;border-radius:999px;background:${color};border:1px solid #fff;"></div>
          </div>
        `;

        const statusTxt = overDanger ? 'ABOVE DANGER' : overWarn ? 'WARNING WATCH' : 'NORMAL';
        const popup = new Popup({ offset: 14, maxWidth: '280px' }).setHTML(`
          <div style="font-family:Inter,sans-serif;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <span style="font-size:10px;font-weight:700;letter-spacing:.06em;color:${color};">${statusTxt}</span>
              <span style="font-size:10px;color:#94a3b8;text-transform:uppercase;">${g.trend}</span>
            </div>
            <div style="font-size:13px;font-weight:600;color:#f8fafc;margin-bottom:8px;">${g.name}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;font-family:JetBrains Mono,monospace;">
              <div style="background:rgba(15,23,42,.8);padding:5px 7px;border-radius:7px;">
                <div style="color:#64748b;font-size:9px;">CURRENT</div>
                <div style="color:#38bdf8;font-weight:600;">${g.current_level_m.toFixed(2)} m</div>
              </div>
              <div style="background:rgba(15,23,42,.8);padding:5px 7px;border-radius:7px;">
                <div style="color:#64748b;font-size:9px;">DISCHARGE</div>
                <div style="color:#e2e8f0;font-weight:600;">${g.discharge_m3s.toLocaleString()} m³/s</div>
              </div>
              <div style="background:rgba(15,23,42,.8);padding:5px 7px;border-radius:7px;">
                <div style="color:#64748b;font-size:9px;">WARNING</div>
                <div style="color:#fbbf24;">${g.warning_level_m.toFixed(2)} m</div>
              </div>
              <div style="background:rgba(15,23,42,.8);padding:5px 7px;border-radius:7px;">
                <div style="color:#64748b;font-size:9px;">DANGER</div>
                <div style="color:#fb7185;">${g.danger_level_m.toFixed(2)} m</div>
              </div>
            </div>
            <div style="margin-top:6px;font-size:9.5px;color:#64748b;">Simulated river gauge Telemetry (Prototype Demo)</div>
          </div>
        `);

        const marker = new Marker({ element: el, anchor: 'bottom' }).setLngLat([g.lon, g.lat]).setPopup(popup).addTo(map);
        markersRef.current.push(marker);
      });
    }

    if (layers.infrastructure) {
      mapData.infrastructure.forEach((inf: InfrastructureAsset) => {
        const color =
          inf.status === 'at_risk' ? '#f43f5e' : inf.status === 'watch' ? '#f59e0b' : '#22c55e';
        const statusLabel =
          inf.status === 'at_risk' ? 'AT RISK' : inf.status === 'watch' ? 'WATCH' : 'SAFE';

        const el = document.createElement('div');
        el.className = 'jr-marker cursor-pointer';
        el.title = `${inf.name} (${statusLabel})`;
        el.innerHTML = `
          <div style="width:26px;height:26px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:rgba(9,16,28,0.92);border:1.5px solid ${color};color:${color};box-shadow:0 4px 14px rgba(0,0,0,0.65);backdrop-filter:blur(6px);">
            <svg viewBox="0 0 24 24" width="14" height="14">${infraIconSvg(inf.asset_type)}</svg>
          </div>
        `;

        const popup = new Popup({ offset: 14, maxWidth: '260px' }).setHTML(`
          <div style="font-family:Inter,sans-serif;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
              <span style="font-size:9.5px;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em;">${inf.asset_type}</span>
              <span style="font-size:9.5px;font-weight:700;color:${color};">${statusLabel}</span>
            </div>
            <div style="font-size:12.5px;font-weight:600;color:#f8fafc;margin-bottom:6px;">${inf.name}</div>
            <div style="display:flex;gap:8px;font-size:10.5px;font-family:JetBrains Mono,monospace;color:#cbd5e1;margin-bottom:6px;">
              <span>Elev: <b>${inf.elevation_m.toFixed(1)}m</b></span>
              <span>Depth: <b style="color:${color};">${inf.estimated_depth_m.toFixed(2)}m</b></span>
            </div>
            <div style="font-size:11px;color:#94a3b8;line-height:1.4;">${inf.notes}</div>
          </div>
        `);

        const marker = new Marker({ element: el }).setLngLat([inf.lon, inf.lat]).setPopup(popup).addTo(map);
        markersRef.current.push(marker);
      });
    }
  }, [mapReady, mapData, layers.gauges, layers.infrastructure]);

  // Render pulsing click-probe target pin
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    probeMarkerRef.current?.remove();
    probeMarkerRef.current = null;
    if (!probe) return;

    const el = document.createElement('div');
    el.className = 'jr-marker relative w-4 h-4 rounded-full bg-sky-400 border-2 border-white shadow-glow probe-pulse';
    probeMarkerRef.current = new Marker({ element: el })
      .setLngLat([probe.lon, probe.lat])
      .addTo(mapRef.current);
  }, [mapReady, probe?.lat, probe?.lon]);

  return (
    <div className="relative w-full h-full map-backdrop-grid">
      <div ref={containerRef} className="w-full h-full cursor-crosshair" />

      {/* Subtle vignette around viewport edges for cinematic geospatial depth */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 58%, rgba(5, 10, 20, 0.42) 100%)',
        }}
      />

      {tileNotice ? (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 glass-chip rounded-full px-3 py-1 text-[10.5px] text-amber-300 border-amber-400/35">
          Some external satellite tiles were slow or unreachable — vector river & flood geometry remain active.
        </div>
      ) : null}

      {/* Floating Probe Popup Card when user clicks anywhere on map */}
      {probe ? (
        <div className="hidden md:block absolute top-20 right-[68px] z-20 w-[268px] glass-panel rounded-2xl p-3.5 text-slate-100">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                Live Coordinate Probe
              </div>
              <div className="font-mono text-[11px] text-slate-300 mt-0.5 tabular-nums">
                {probe.lat.toFixed(4)}°N, {probe.lon.toFixed(4)}°E
              </div>
            </div>
            <button
              onClick={onClearProbe}
              className="text-slate-400 hover:text-white text-sm leading-none px-1"
              aria-label="Close probe"
            >
              ×
            </button>
          </div>

          {probe.loading ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-300">
              <span className="h-3 w-3 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
              Fetching Open-Meteo + XGBoost risk…
            </div>
          ) : probe.error ? (
            <div className="mt-2.5 text-xs text-rose-300">{probe.error}</div>
          ) : probe.prediction && probe.weather ? (
            <div className="mt-2.5 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-slate-900/70 border border-slate-700/60 px-3 py-2">
                <div>
                  <div className="text-[10px] text-slate-400">ML Risk Score</div>
                  <div className="font-display text-xl font-bold text-white tabular-nums leading-tight">
                    {probe.prediction.risk_score.toFixed(1)}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                    probe.prediction.risk_level === 'Critical'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                      : probe.prediction.risk_level === 'High'
                        ? 'bg-orange-500/20 text-orange-300 border-orange-400/40'
                        : probe.prediction.risk_level === 'Moderate'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  }`}
                >
                  {probe.prediction.risk_level}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div className="rounded-lg bg-slate-900/60 px-2 py-1.5">
                  <div className="text-slate-400 text-[9.5px]">24h Rain</div>
                  <div className="font-mono font-semibold text-sky-300">
                    {probe.weather.indices.rainfall_24h_mm.toFixed(1)} mm
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/60 px-2 py-1.5">
                  <div className="text-slate-400 text-[9.5px]">DEM Elevation</div>
                  <div className="font-mono font-semibold text-slate-100">
                    {probe.weather.elevation_m.toFixed(0)} m
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/60 px-2 py-1.5">
                  <div className="text-slate-400 text-[9.5px]">Soil Sat.</div>
                  <div className="font-mono font-semibold text-emerald-300">
                    {probe.weather.indices.soil_saturation_pct.toFixed(0)}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/60 px-2 py-1.5">
                  <div className="text-slate-400 text-[9.5px]">Est. Depth</div>
                  <div className="font-mono font-semibold text-indigo-300">
                    {probe.prediction.estimated_depth_m.toFixed(2)} m
                  </div>
                </div>
              </div>
              <div className="text-[9.5px] text-slate-400 leading-tight">
                {probe.weather.source_label}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
