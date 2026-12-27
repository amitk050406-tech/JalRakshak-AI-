import { Clock, Compass, Mountain } from 'lucide-react';
import type { MapLayerVisibility } from '../../types/api';

interface MapHUDProps {
  telemetry: {
    lat: number;
    lon: number;
    elevM: number | null;
    zoom: number;
    pitch: number;
    bearing: number;
  };
  timestampUtc?: string;
  layers: MapLayerVisibility;
  sidebarOpen: boolean;
  replayBarVisible: boolean;
}

export default function MapHUD({
  telemetry,
  timestampUtc,
  layers,
  sidebarOpen,
  replayBarVisible,
}: MapHUDProps) {
  const formattedTs = timestampUtc
    ? new Date(timestampUtc).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : 'Live';

  return (
    <>
      {/* Dynamic Legend Floating Bottom-Right (above MapLibre attribution) */}
      <div
        className={`hidden sm:flex flex-col gap-2 absolute right-4 z-10 transition-all duration-300 ${
          replayBarVisible ? 'bottom-[116px]' : 'bottom-10'
        }`}
      >
        {layers.errorMap ? (
          <div className="glass-panel rounded-xl px-3 py-2 text-[10px]">
            <div className="font-semibold text-slate-200 mb-1.5">SAR vs Reference Error Map</div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> TP
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> FP
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> FN
              </span>
            </div>
          </div>
        ) : null}

        {layers.sarOverlay ? (
          <div className="glass-panel rounded-xl px-3 py-2 text-[10px] w-[196px]">
            <div className="flex justify-between font-semibold text-slate-200 mb-1">
              <span>Sentinel-1 VV (dB)</span>
              <span className="font-mono text-slate-400">Water Dark</span>
            </div>
            <div
              className="h-2 rounded-full w-full"
              style={{
                background: 'linear-gradient(90deg, #0b1929 0%, #334155 45%, #cbd5e1 100%)',
              }}
            />
            <div className="flex justify-between font-mono text-[9.5px] text-slate-400 mt-0.5">
              <span>-23 dB</span>
              <span>-13 dB</span>
              <span>-3 dB</span>
            </div>
          </div>
        ) : null}

        {layers.floodDepth || layers.floodContours ? (
          <div className="glass-panel rounded-xl px-3 py-2 text-[10px] w-[210px]">
            <div className="flex justify-between font-semibold text-slate-200 mb-1">
              <span>Modeled Water Depth</span>
              <span className="font-mono text-sky-300">m</span>
            </div>
            <div
              className="h-2 rounded-full w-full"
              style={{
                background:
                  'linear-gradient(90deg, rgba(125,211,252,0.7) 0%, #38bdf8 25%, #0284c7 52%, #1d4ed8 78%, #1e1b4b 100%)',
              }}
            />
            <div className="flex justify-between font-mono text-[9.5px] text-slate-300 mt-0.5">
              <span>0.15</span>
              <span>0.8</span>
              <span>1.8</span>
              <span>3.0+</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Live Telemetry Bar Bottom-Left / Offset past Sidebar */}
      <div
        className={`hidden lg:flex items-center gap-3 absolute z-10 glass-panel rounded-full px-3.5 py-1.5 text-[10.5px] font-mono text-slate-200 transition-all duration-300 ${
          sidebarOpen ? 'left-[428px]' : 'left-4'
        } ${replayBarVisible ? 'bottom-[116px]' : 'bottom-4'}`}
      >
        <span className="tabular-nums">
          <span className="text-slate-400 mr-1">LAT</span>
          {telemetry.lat.toFixed(4)}°
        </span>
        <span className="text-slate-600">|</span>
        <span className="tabular-nums">
          <span className="text-slate-400 mr-1">LON</span>
          {telemetry.lon.toFixed(4)}°
        </span>
        <span className="text-slate-600">|</span>
        <span className="flex items-center gap-1 tabular-nums text-sky-300">
          <Mountain className="w-3 h-3" />
          {telemetry.elevM !== null ? `${telemetry.elevM}m` : '—'}
        </span>
        <span className="text-slate-600">|</span>
        <span className="flex items-center gap-1 tabular-nums text-slate-300">
          <Compass className="w-3 h-3" />
          Z{telemetry.zoom.toFixed(1)} · P{Math.round(telemetry.pitch)}°
        </span>
        <span className="text-slate-600">|</span>
        <span className="flex items-center gap-1 text-slate-300 whitespace-nowrap">
          <Clock className="w-3 h-3 text-emerald-400" />
          {formattedTs}
        </span>
      </div>
    </>
  );
}
