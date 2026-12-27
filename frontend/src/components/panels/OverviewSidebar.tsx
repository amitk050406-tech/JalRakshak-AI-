import {
  AlertTriangle,
  Building2,
  Droplets,
  MapPin,
  Users,
  Waves,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import type {
  BasinSummary,
  FloodMapResponse,
  WeatherResponse,
  WorkspaceTab,
} from '../../types/api';
import { KpiCard, RiskBadge, RiskGauge, SourcePill } from '../ui/Primitives';

interface OverviewSidebarProps {
  basin: BasinSummary | null;
  mapData: FloodMapResponse | null;
  weather: WeatherResponse | null;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onFlyToAsset: (lat: number, lon: number) => void;
}

export default function OverviewSidebar({
  basin,
  mapData,
  weather,
  onNavigateTab,
  onFlyToAsset,
}: OverviewSidebarProps) {
  if (!basin) {
    return (
      <div className="p-4 space-y-3 animate-pulse">
        <div className="h-24 rounded-xl bg-slate-800/60" />
        <div className="grid grid-cols-2 gap-2.5">
          <div className="h-20 rounded-xl bg-slate-800/60" />
          <div className="h-20 rounded-xl bg-slate-800/60" />
        </div>
      </div>
    );
  }

  const rainSeries = (weather?.hourly_24h ?? []).slice(0, 18).map((p) => ({
    hr: p.time.slice(11, 16),
    mm: p.rainfall_mm,
  }));

  const atRiskAssets = (mapData?.infrastructure ?? []).filter((a) => a.status !== 'safe');
  const summary = mapData?.summary;

  return (
    <div className="p-4 space-y-4">
      {/* Basin Header & Risk Gauge */}
      <div className="rounded-2xl border border-slate-700/55 bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-sky-950/40 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
              {basin.state} · {basin.river_name}
            </div>
            <h2 className="font-display text-[15px] font-bold text-white leading-snug mt-0.5">
              {basin.name}
            </h2>
          </div>
          <RiskBadge level={basin.current_risk_level} compact />
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          <RiskGauge score={basin.current_risk_score} level={basin.current_risk_level} />
          <div className="flex-1 text-[11px] text-slate-300 leading-relaxed">
            {basin.description}
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-700/50 flex flex-wrap items-center justify-between gap-2">
          {weather ? (
            <SourcePill source={weather.source} label={weather.source_label} />
          ) : (
            <span className="text-[10px] text-slate-400">Syncing telemetry…</span>
          )}
          <span className="text-[10px] font-mono text-slate-400">
            Click map to probe
          </span>
        </div>
      </div>

      {/* Key Exposure KPIs */}
      <div className="grid grid-cols-2 gap-2.5">
        <KpiCard
          label="Flooded Area"
          value={summary ? `${summary.affected_area_km2.toFixed(1)} km²` : '—'}
          sub={summary ? `Max depth ${summary.max_depth_m.toFixed(2)} m` : 'Loading'}
          icon={<Waves className="w-3.5 h-3.5" />}
          accent="text-sky-400"
        />
        <KpiCard
          label="Est. Exposed Pop."
          value={summary ? summary.exposed_population.toLocaleString() : '—'}
          sub={`Basin total ${(basin.population_est / 1000000).toFixed(2)}M`}
          icon={<Users className="w-3.5 h-3.5" />}
          accent="text-amber-400"
        />
        <KpiCard
          label="24h Rainfall"
          value={weather ? `${weather.indices.rainfall_24h_mm.toFixed(1)} mm` : '—'}
          sub={weather ? `Soil sat. ${weather.indices.soil_saturation_pct.toFixed(0)}%` : 'Open-Meteo'}
          icon={<Droplets className="w-3.5 h-3.5" />}
          accent="text-cyan-400"
        />
        <KpiCard
          label="Assets Flagged"
          value={summary ? `${summary.at_risk_assets} / ${summary.total_assets}` : '—'}
          sub={summary ? `${summary.watch_assets} on watch` : 'Critical infra'}
          icon={<Building2 className="w-3.5 h-3.5" />}
          accent={summary && summary.at_risk_assets > 0 ? 'text-rose-400' : 'text-emerald-400'}
        />
      </div>

      {/* Rainfall Sparkline */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[11px] font-semibold text-slate-200">Next 18h Rainfall Forecast</div>
          <button
            onClick={() => onNavigateTab('weather')}
            className="text-[10.5px] font-medium text-sky-400 hover:text-sky-300"
          >
            Full forecast →
          </button>
        </div>
        <div className="h-[88px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rainSeries} margin={{ top: 6, right: 12, bottom: 0, left: 16 }}>
              <defs>
                <linearGradient id="ovRainGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="hr"
                tick={{ fill: '#64748b', fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                interval={4}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(9,16,28,0.95)',
                  border: '1px solid rgba(56,189,248,0.3)',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#f8fafc',
                }}
                formatter={(v: number) => [`${v.toFixed(1)} mm/h`, 'Rain']}
              />
              <Area
                type="monotone"
                dataKey="mm"
                stroke="#38bdf8"
                strokeWidth={2}
                fill="url(#ovRainGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Hackathon Demo CTA */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => onNavigateTab('replay')}
          className="rounded-xl border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 px-3 py-2 text-left transition-colors"
        >
          <div className="text-[11px] font-semibold text-sky-200">Historical Replay</div>
          <div className="text-[9.5px] text-sky-300/80 mt-0.5">Watch flood wave &amp; IoU</div>
        </button>
        <button
          onClick={() => onNavigateTab('satellite')}
          className="rounded-xl border border-emerald-400/30 bg-emerald-500/12 hover:bg-emerald-500/22 px-3 py-2 text-left transition-colors"
        >
          <div className="text-[11px] font-semibold text-emerald-200">SAR Segmentation</div>
          <div className="text-[9.5px] text-emerald-300/80 mt-0.5">U-Net swipe comparator</div>
        </button>
      </div>

      {/* Flagged Critical Infrastructure */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Infrastructure Exposure</span>
          </div>
          <span className="text-[10px] text-slate-400">Click to focus</span>
        </div>

        <div className="space-y-1.5">
          {(atRiskAssets.length > 0 ? atRiskAssets : mapData?.infrastructure ?? []).slice(0, 5).map((asset) => {
            const isRisk = asset.status === 'at_risk';
            const isWatch = asset.status === 'watch';
            return (
              <button
                key={asset.id}
                onClick={() => onFlyToAsset(asset.lat, asset.lon)}
                className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-700/50 bg-slate-900/50 hover:border-sky-400/40 px-2.5 py-2 text-left transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isRisk ? 'text-rose-400' : isWatch ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-medium text-slate-100 truncate">
                      {asset.name}
                    </div>
                    <div className="text-[10px] text-slate-400 capitalize">
                      {asset.asset_type} · {asset.elevation_m.toFixed(1)}m elev
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono font-semibold shrink-0 px-1.5 py-0.5 rounded ${
                    isRisk
                      ? 'bg-rose-500/20 text-rose-300'
                      : isWatch
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {asset.estimated_depth_m > 0.05 ? `${asset.estimated_depth_m.toFixed(1)}m` : 'SAFE'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Model Segmentation Snapshot */}
      {summary ? (
        <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200 mb-2">
            <span>Extent Validation Snapshot</span>
            <span className="font-mono text-[10px] text-slate-400">vs Reference</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            <div className="rounded-lg bg-slate-950/60 py-1.5">
              <div className="text-[9.5px] text-slate-400">IoU</div>
              <div className="text-[13px] font-semibold text-sky-300">{(summary.iou * 100).toFixed(1)}%</div>
            </div>
            <div className="rounded-lg bg-slate-950/60 py-1.5">
              <div className="text-[9.5px] text-slate-400">F1</div>
              <div className="text-[13px] font-semibold text-emerald-300">{(summary.f1_score * 100).toFixed(1)}%</div>
            </div>
            <div className="rounded-lg bg-slate-950/60 py-1.5">
              <div className="text-[9.5px] text-slate-400">FAR</div>
              <div className="text-[13px] font-semibold text-amber-300">{(summary.false_alarm_rate * 100).toFixed(1)}%</div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
