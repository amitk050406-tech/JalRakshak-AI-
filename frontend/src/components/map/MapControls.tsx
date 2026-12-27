import { useState } from 'react';
import {
  Compass,
  Crosshair,
  Globe,
  Layers,
  Map as MapIcon,
  Minus,
  Moon,
  Mountain,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import type { BasemapId, MapLayerVisibility } from '../../types/api';

interface MapControlsProps {
  basemap: BasemapId;
  onBasemapChange: (b: BasemapId) => void;
  layers: MapLayerVisibility;
  onToggleLayer: (k: keyof MapLayerVisibility) => void;
  floodOpacity: number;
  onFloodOpacityChange: (v: number) => void;
  sarOpacity: number;
  onSarOpacityChange: (v: number) => void;
  terrainExaggeration: number;
  onTerrainExaggerationChange: (v: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetNorth: () => void;
  onFitBasin: () => void;
  onToggle3D: () => void;
}

const BASEMAPS: { id: BasemapId; label: string; icon: typeof Globe; desc: string }[] = [
  { id: 'satellite', label: 'Satellite', icon: Globe, desc: 'Esri Imagery' },
  { id: 'topo', label: 'Topo', icon: Mountain, desc: 'Contours' },
  { id: 'dark', label: 'Dark', icon: Moon, desc: 'Tactical' },
  { id: 'street', label: 'Street', icon: MapIcon, desc: 'Roads' },
];

export default function MapControls({
  basemap,
  onBasemapChange,
  layers,
  onToggleLayer,
  floodOpacity,
  onFloodOpacityChange,
  sarOpacity,
  onSarOpacityChange,
  terrainExaggeration,
  onTerrainExaggerationChange,
  onZoomIn,
  onZoomOut,
  onResetNorth,
  onFitBasin,
  onToggle3D,
}: MapControlsProps) {
  const [layersOpen, setLayersOpen] = useState(false);

  const layerItems: { key: keyof MapLayerVisibility; label: string; color: string }[] = [
    { key: 'floodDepth', label: 'Flood Depth Raster', color: '#0284c7' },
    { key: 'floodContours', label: 'Depth Contour Polygons', color: '#38bdf8' },
    { key: 'sarOverlay', label: 'Sentinel-1 SAR VV Layer', color: '#cbd5e1' },
    { key: 'referenceMask', label: 'Reference Extent Mask', color: '#10b981' },
    { key: 'errorMap', label: 'TP / FP / FN Error Map', color: '#f43f5e' },
    { key: 'riverFlow', label: 'Animated River Flow', color: '#7dd3fc' },
    { key: 'gauges', label: 'River Gauge Stations', color: '#f59e0b' },
    { key: 'infrastructure', label: 'Critical Infrastructure', color: '#a78bfa' },
    { key: 'roadsOverlay', label: 'Satellite Roads Overlay', color: '#94a3b8' },
    { key: 'labelsOverlay', label: 'Satellite Place Labels', color: '#e2e8f0' },
  ];

  return (
    <>
      {/* Top-Right Compact Basemap Switcher Pill */}
      <div className="absolute top-[68px] right-4 z-20 flex flex-col items-end gap-2">
        <div className="glass-panel rounded-xl p-1 flex items-center gap-0.5">
          {BASEMAPS.map((b) => {
            const Icon = b.icon;
            const active = basemap === b.id;
            return (
              <button
                key={b.id}
                onClick={() => onBasemapChange(b.id)}
                title={`${b.label} (${b.desc})`}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                  active
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40 shadow-glow'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{b.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Floating Vertical Control Rail */}
        <div className="relative flex flex-col items-end gap-2">
          <div className="glass-panel rounded-xl p-1 flex flex-col gap-1">
            <button
              onClick={onToggle3D}
              title={layers.terrain3D ? 'Switch to 2D Top-Down' : 'Enable 3D DEM Terrain'}
              className={`h-8 w-8 rounded-lg flex items-center justify-center text-[10.5px] font-bold tracking-tight transition-all ${
                layers.terrain3D
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/45'
                  : 'text-slate-300 hover:bg-slate-800/70'
              }`}
            >
              {layers.terrain3D ? '3D' : '2D'}
            </button>
            <button
              onClick={() => setLayersOpen((o) => !o)}
              title="Map Layers & Opacity"
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-all ${
                layersOpen
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/45'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
            </button>
            <div className="h-px bg-slate-700/60 mx-1" />
            <button
              onClick={onZoomIn}
              title="Zoom in"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800/70 hover:text-white"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={onZoomOut}
              title="Zoom out"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800/70 hover:text-white"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={onResetNorth}
              title="Reset North & Flatten"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800/70 hover:text-white"
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              onClick={onFitBasin}
              title="Recenter on Basin"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800/70 hover:text-white"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>

          {/* Expandable Layer Controls Drawer (anchored left of rail so legend stays clear) */}
          {layersOpen ? (
            <div className="absolute right-12 top-0 glass-panel rounded-2xl p-3.5 w-[256px] text-xs space-y-3 z-30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-semibold text-slate-100">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                  <span>Geospatial Layers</span>
                </div>
                <button
                  onClick={() => setLayersOpen(false)}
                  className="text-slate-400 hover:text-white text-sm leading-none"
                >
                  ×
                </button>
              </div>

              <div className="space-y-1 max-h-[300px] overflow-y-auto slim-scroll pr-1">
                {layerItems.map((item) => {
                  const active = layers[item.key];
                  return (
                    <button
                      key={item.key}
                      onClick={() => onToggleLayer(item.key)}
                      className={`w-full flex items-center justify-between rounded-lg px-2 py-1.5 text-[11px] transition-colors ${
                        active
                          ? 'bg-slate-800/85 text-slate-100 border border-slate-600/50'
                          : 'text-slate-400 border border-transparent hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{
                            backgroundColor: active ? item.color : 'rgba(100,116,139,0.35)',
                          }}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span
                        className={`text-[9.5px] font-mono uppercase ${
                          active ? 'text-sky-300' : 'text-slate-500'
                        }`}
                      >
                        {active ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-700/60 space-y-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px] text-slate-300">
                    <span>Flood Water Opacity</span>
                    <span className="font-mono text-sky-300">{Math.round(floodOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={floodOpacity}
                    onChange={(e) => onFloodOpacityChange(parseFloat(e.target.value))}
                    className="jr-slider w-full"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px] text-slate-300">
                    <span>SAR Layer Opacity</span>
                    <span className="font-mono text-sky-300">{Math.round(sarOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={sarOpacity}
                    onChange={(e) => onSarOpacityChange(parseFloat(e.target.value))}
                    className="jr-slider w-full"
                  />
                </div>
                {layers.terrain3D ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10.5px] text-slate-300">
                      <span>3D Relief Exaggeration</span>
                      <span className="font-mono text-sky-300">{terrainExaggeration.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={2.8}
                      step={0.1}
                      value={terrainExaggeration}
                      onChange={(e) => onTerrainExaggerationChange(parseFloat(e.target.value))}
                      className="jr-slider w-full"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
