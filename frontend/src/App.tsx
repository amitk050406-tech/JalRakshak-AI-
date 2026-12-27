import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CloudRain,
  Compass,
  History,
  Pause,
  Play,
  RotateCcw,
  Satellite,
  ShieldAlert,
} from 'lucide-react';
import { api } from './api/client';
import TopBar from './components/layout/TopBar';
import FloodMap from './components/map/FloodMap';
import MapControls from './components/map/MapControls';
import MapHUD from './components/map/MapHUD';
import AlertsPanel from './components/panels/AlertsPanel';
import HistoryReplayModule from './components/panels/HistoryReplayModule';
import MetricsModal from './components/panels/MetricsModal';
import OverviewSidebar from './components/panels/OverviewSidebar';
import RiskPredictModule from './components/panels/RiskPredictModule';
import SatelliteModule from './components/panels/SatelliteModule';
import WeatherModule from './components/panels/WeatherModule';
import type {
  AlertItem,
  BasemapId,
  BasinSummary,
  FloodMapResponse,
  GeocodeResult,
  HistoricalEventItem,
  MapLayerVisibility,
  ModelMetricsResponse,
  ProbeState,
  WeatherResponse,
  WorkspaceTab,
} from './types/api';

const DEFAULT_LAYERS: MapLayerVisibility = {
  floodDepth: true,
  floodContours: true,
  sarOverlay: false,
  referenceMask: false,
  errorMap: false,
  riverFlow: true,
  gauges: true,
  infrastructure: true,
  terrain3D: true,
  labelsOverlay: true,
  roadsOverlay: true,
};

export default function App() {
  const [basins, setBasins] = useState<BasinSummary[]>([]);
  const [activeBasinId, setActiveBasinId] = useState<string>('brahmaputra_assam');
  const [events, setEvents] = useState<HistoricalEventItem[]>([]);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [replayStep, setReplayStep] = useState<number>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [basemap, setBasemap] = useState<BasemapId>('satellite');
  const [layers, setLayers] = useState<MapLayerVisibility>(DEFAULT_LAYERS);
  const [floodOpacity, setFloodOpacity] = useState<number>(0.76);
  const [sarOpacity, setSarOpacity] = useState<number>(0.78);
  const [terrainExaggeration, setTerrainExaggeration] = useState<number>(1.5);

  const [mapData, setMapData] = useState<FloodMapResponse | null>(null);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);
  const [alertsOpen, setAlertsOpen] = useState<boolean>(false);
  const [metricsOpen, setMetricsOpen] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [severityOverride, setSeverityOverride] = useState<number | null>(null);
  const [probe, setProbe] = useState<ProbeState | null>(null);

  const [cameraTarget, setCameraTarget] = useState<{
    lat: number;
    lon: number;
    zoom: number;
    pitch: number;
    bearing: number;
    nonce: number;
  } | null>(null);

  const [telemetry, setTelemetry] = useState({
    lat: 26.182,
    lon: 91.72,
    elevM: 55 as number | null,
    zoom: 11.4,
    pitch: 46,
    bearing: -18,
  });

  const mapActionsRef = useRef<{
    zoomIn: () => void;
    zoomOut: () => void;
    resetNorth: () => void;
    fitBasin: () => void;
    togglePitch: (is3D: boolean) => void;
  } | null>(null);

  const activeBasin = useMemo(
    () => basins.find((b) => b.id === activeBasinId) ?? basins[0] ?? null,
    [basins, activeBasinId]
  );

  const activeEvent = useMemo(
    () =>
      events.find((e) => e.id === activeEventId) ??
      events.find((e) => e.basin_id === activeBasinId) ??
      events[0] ??
      null,
    [events, activeEventId, activeBasinId]
  );

  // Initial metadata boot
  useEffect(() => {
    Promise.all([api.getRegions(), api.getHistory(), api.getAlerts(), api.getModelMetrics()])
      .then(([reg, hist, al, met]) => {
        setBasins(reg);
        setEvents(hist);
        setAlerts(al);
        setMetrics(met);
        if (reg.length > 0) {
          setActiveBasinId(reg[0].id);
          setActiveEventId(reg[0].featured_event_id);
        }
        setApiError(null);
      })
      .catch((err) => {
        setApiError(err instanceof Error ? err.message : 'Unable to reach JalRakshak AI backend API.');
      });
  }, []);

  // Load weather for active basin
  const loadWeather = useCallback(async (basinId: string) => {
    setWeatherLoading(true);
    try {
      const wx = await api.getWeather({ basin_id: basinId });
      setWeather(wx);
    } catch {
      // Keep prior state quietly
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeBasinId) {
      loadWeather(activeBasinId);
    }
  }, [activeBasinId, loadWeather]);

  // Load flood map raster + GeoJSON overlays
  useEffect(() => {
    if (!activeBasinId) return;
    const useEvent = activeTab === 'replay' ? activeEvent?.id : null;
    api
      .getFloodMap({
        basin_id: activeBasinId,
        event_id: useEvent,
        layer_mode: activeTab === 'replay' ? 'historical' : 'current',
        replay_step: useEvent ? replayStep : null,
        severity_override: activeTab === 'predict' ? severityOverride : null,
      })
      .then((data) => setMapData(data))
      .catch(() => {
        // Non-blocking
      });
  }, [activeBasinId, activeEvent?.id, activeTab, replayStep, severityOverride]);

  // Playback timer for Historical Flood Replay
  useEffect(() => {
    if (!isPlaying || !activeEvent) return;
    const maxStep = Math.max(0, activeEvent.frames.length - 1);
    const id = window.setInterval(() => {
      setReplayStep((prev) => (prev >= maxStep ? 0 : prev + 1));
    }, 1800);
    return () => window.clearInterval(id);
  }, [isPlaying, activeEvent]);

  const handleSelectBasin = useCallback(
    (basinId: string) => {
      const target = basins.find((b) => b.id === basinId);
      setActiveBasinId(basinId);
      setSeverityOverride(null);
      setIsPlaying(false);
      setProbe(null);
      if (target) {
        setActiveEventId(target.featured_event_id);
        const ev = events.find((e) => e.id === target.featured_event_id);
        setReplayStep(ev ? Math.max(0, ev.frames.length - 2) : 0);
        setCameraTarget({
          lat: target.center_lat,
          lon: target.center_lon,
          zoom: target.default_zoom,
          pitch: layers.terrain3D ? target.default_pitch : 0,
          bearing: target.default_bearing,
          nonce: Date.now(),
        });
      }
    },
    [basins, events, layers.terrain3D]
  );

  const handleSelectEvent = useCallback(
    (ev: HistoricalEventItem) => {
      setActiveEventId(ev.id);
      setActiveBasinId(ev.basin_id);
      setReplayStep(0);
      setIsPlaying(false);
      const b = basins.find((x) => x.id === ev.basin_id);
      if (b) {
        setCameraTarget({
          lat: b.center_lat,
          lon: b.center_lon,
          zoom: b.default_zoom,
          pitch: layers.terrain3D ? b.default_pitch : 0,
          bearing: b.default_bearing,
          nonce: Date.now(),
        });
      }
    },
    [basins, layers.terrain3D]
  );

  const handleToggleLayer = useCallback((k: keyof MapLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [k]: !prev[k] }));
  }, []);

  const handleToggle3D = useCallback(() => {
    setLayers((prev) => {
      const next3D = !prev.terrain3D;
      mapActionsRef.current?.togglePitch(next3D);
      return { ...prev, terrain3D: next3D };
    });
  }, []);

  const handleMapClickProbe = useCallback(
    async (lat: number, lon: number, elevM: number | null) => {
      setProbe({ lat, lon, loading: true, weather: null, prediction: null, error: null });
      try {
        const wx = await api.getWeather({ lat, lon });
        const elev = elevM ?? wx.elevation_m;
        const pred = await api.predictRisk({
          lat,
          lon,
          basin_id: activeBasinId,
          rainfall_mm_24h: wx.indices.rainfall_24h_mm,
          antecedent_rain_72h_mm: wx.indices.rainfall_72h_mm,
          elevation_m: Math.max(2, elev),
          slope_deg: elev > 180 ? 4.8 : 1.4,
          dist_to_river_km: 1.8,
          river_discharge_m3s: wx.current.river_discharge_m3s || 5000,
          soil_saturation_pct: wx.indices.soil_saturation_pct,
          historical_flood_freq: elev < 80 ? 0.65 : 0.25,
          impervious_surface_pct: 48,
          model: 'ensemble',
        });
        setProbe({ lat, lon, loading: false, weather: wx, prediction: pred, error: null });
      } catch (e) {
        setProbe({
          lat,
          lon,
          loading: false,
          weather: null,
          prediction: null,
          error: e instanceof Error ? e.message : 'Probe request failed.',
        });
      }
    },
    [activeBasinId]
  );

  const handleSelectGeocode = useCallback(
    (place: GeocodeResult) => {
      setCameraTarget({
        lat: place.lat,
        lon: place.lon,
        zoom: 12.0,
        pitch: layers.terrain3D ? 42 : 0,
        bearing: 0,
        nonce: Date.now(),
      });
      handleMapClickProbe(place.lat, place.lon, place.elevation_m);
    },
    [layers.terrain3D, handleMapClickProbe]
  );

  const replayBarVisible = activeTab === 'replay' && !!activeEvent;
  const activeFrame =
    activeEvent?.frames[Math.min(replayStep, Math.max(0, (activeEvent.frames.length || 1) - 1))];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070d18] overflow-hidden relative">
      {/* Compact Header */}
      <TopBar
        basins={basins}
        activeBasin={activeBasin}
        activeTab={activeTab}
        sidebarOpen={sidebarOpen}
        alertCount={alerts.filter((a) => a.severity === 'Critical' || a.severity === 'High').length}
        onSelectBasin={handleSelectBasin}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSidebarOpen(true);
          if (tab !== 'replay') setIsPlaying(false);
        }}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        onOpenAlerts={() => setAlertsOpen(true)}
        onOpenMetrics={() => setMetricsOpen(true)}
        onSelectGeocode={handleSelectGeocode}
      />

      {/* Full-Bleed Map Hero Canvas + Floating Frosted Workspace */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        <FloodMap
          basin={activeBasin}
          mapData={mapData}
          basemap={basemap}
          layers={layers}
          floodOpacity={floodOpacity}
          sarOpacity={sarOpacity}
          terrainExaggeration={terrainExaggeration}
          probe={probe}
          cameraTarget={cameraTarget}
          onMapClickProbe={handleMapClickProbe}
          onTelemetryChange={setTelemetry}
          onClearProbe={() => setProbe(null)}
          onRegisterMapActions={(actions) => {
            mapActionsRef.current = actions;
          }}
        />

        {apiError ? (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 glass-panel border-rose-400/40 rounded-full px-4 py-1.5 text-[11px] text-rose-200 flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>{apiError}</span>
          </div>
        ) : null}

        {/* Left Collapsible Glass Workspace Sidebar */}
        <aside
          className={`absolute top-3 bottom-3 left-3 z-20 w-[calc(100vw-24px)] max-w-[396px] glass-panel rounded-2xl flex flex-col overflow-hidden transition-all duration-300 ${
            sidebarOpen
              ? 'translate-x-0 opacity-100'
              : '-translate-x-[calc(100%+24px)] opacity-0 pointer-events-none'
          }`}
        >
          {/* Mobile/Compact Module Tabs inside Sidebar */}
          <div className="lg:hidden flex items-center gap-1 p-2 border-b border-slate-700/60 overflow-x-auto slim-scroll">
            {[
              { id: 'overview', label: 'Overview', icon: Compass },
              { id: 'weather', label: 'Weather', icon: CloudRain },
              { id: 'satellite', label: 'Satellite', icon: Satellite },
              { id: 'predict', label: 'Risk ML', icon: Activity },
              { id: 'replay', label: 'Replay', icon: History },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as WorkspaceTab)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 ${
                    activeTab === t.id
                      ? 'bg-sky-500/22 text-sky-200 border border-sky-400/40'
                      : 'text-slate-400 border border-transparent'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto slim-scroll">
            {activeTab === 'overview' ? (
              <OverviewSidebar
                basin={activeBasin}
                mapData={mapData}
                weather={weather}
                onNavigateTab={(t) => setActiveTab(t)}
                onFlyToAsset={(lat, lon) =>
                  setCameraTarget({
                    lat,
                    lon,
                    zoom: 13.8,
                    pitch: layers.terrain3D ? 50 : 0,
                    bearing: activeBasin?.default_bearing ?? 0,
                    nonce: Date.now(),
                  })
                }
              />
            ) : activeTab === 'weather' ? (
              <WeatherModule
                weather={weather}
                loading={weatherLoading}
                onRefresh={() => activeBasinId && loadWeather(activeBasinId)}
              />
            ) : activeTab === 'satellite' ? (
              <SatelliteModule
                basin={activeBasin}
                events={events}
                onToggleMapSar={(enable) =>
                  setLayers((prev) => ({
                    ...prev,
                    sarOverlay: enable,
                    errorMap: false,
                    floodDepth: !enable,
                  }))
                }
                onToggleMapError={(enable) =>
                  setLayers((prev) => ({
                    ...prev,
                    errorMap: enable,
                    sarOverlay: false,
                  }))
                }
              />
            ) : activeTab === 'predict' ? (
              <RiskPredictModule
                basin={activeBasin}
                weather={weather}
                onScenarioApply={(sev) => setSeverityOverride(sev)}
              />
            ) : (
              <HistoryReplayModule
                events={events}
                activeEvent={activeEvent}
                replayStep={replayStep}
                isPlaying={isPlaying}
                onSelectEvent={handleSelectEvent}
                onStepChange={setReplayStep}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                onResetReplay={() => {
                  setIsPlaying(false);
                  setReplayStep(0);
                }}
                onShowComparisonLayers={(showRef, showError) =>
                  setLayers((prev) => ({
                    ...prev,
                    referenceMask: showRef,
                    errorMap: showError,
                    floodDepth: !showError,
                  }))
                }
              />
            )}
          </div>

          {/* Slim Prototype Disclaimer Footer */}
          <div className="px-3.5 py-2 border-t border-slate-700/50 bg-slate-950/65 text-[9.5px] text-slate-400 flex items-center gap-1.5 leading-tight">
            <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
            <span>Prototype demo only — not an official flood-warning or evacuation service.</span>
          </div>
        </aside>

        {/* Right Map Controls (Basemap Switcher + 3D/2D + Layers) */}
        <MapControls
          basemap={basemap}
          onBasemapChange={setBasemap}
          layers={layers}
          onToggleLayer={handleToggleLayer}
          floodOpacity={floodOpacity}
          onFloodOpacityChange={setFloodOpacity}
          sarOpacity={sarOpacity}
          onSarOpacityChange={setSarOpacity}
          terrainExaggeration={terrainExaggeration}
          onTerrainExaggerationChange={setTerrainExaggeration}
          onZoomIn={() => mapActionsRef.current?.zoomIn()}
          onZoomOut={() => mapActionsRef.current?.zoomOut()}
          onResetNorth={() => mapActionsRef.current?.resetNorth()}
          onFitBasin={() => mapActionsRef.current?.fitBasin()}
          onToggle3D={handleToggle3D}
        />

        {/* Map Telemetry HUD + Contextual Legend */}
        <MapHUD
          telemetry={telemetry}
          timestampUtc={mapData?.timestamp_utc}
          layers={layers}
          sidebarOpen={sidebarOpen}
          replayBarVisible={replayBarVisible}
        />

        {/* Bottom Floating Replay Timeline Scrubber (Active in Replay Mode) */}
        {replayBarVisible && activeEvent && activeFrame ? (
          <div
            className={`hidden md:flex items-center gap-3 absolute bottom-7 right-4 z-20 glass-panel rounded-2xl px-4 py-2.5 transition-all duration-300 ${
              sidebarOpen ? 'left-[428px]' : 'left-4'
            }`}
          >
            <button
              onClick={() => {
                setIsPlaying(false);
                setReplayStep(0);
              }}
              className="h-8 w-8 rounded-lg border border-slate-700/60 bg-slate-900/80 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
              title="Restart replay"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className="h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11px] flex items-center gap-1 shrink-0"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-white truncate">{activeFrame.label}</span>
                <span className="font-mono text-[10px] text-sky-300 shrink-0 ml-2">
                  Pred {activeFrame.predicted_area_km2} km² · Ref {activeFrame.reference_area_km2} km² · IoU {(activeFrame.iou * 100).toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={activeEvent.frames.length - 1}
                step={1}
                value={replayStep}
                onChange={(e) => setReplayStep(parseInt(e.target.value, 10))}
                className="jr-slider w-full"
              />
            </div>
          </div>
        ) : null}
      </main>

      {alertsOpen ? (
        <AlertsPanel
          alerts={alerts}
          onClose={() => setAlertsOpen(false)}
          onSelectBasin={(bid) => {
            handleSelectBasin(bid);
            setActiveTab('overview');
          }}
        />
      ) : null}

      {metricsOpen ? (
        <MetricsModal metrics={metrics} onClose={() => setMetricsOpen(false)} />
      ) : null}
    </div>
  );
}
