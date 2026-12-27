import { CloudRain, Droplets, Gauge, Thermometer, Waves, Wind } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { WeatherResponse } from '../../types/api';
import { KpiCard, SourcePill } from '../ui/Primitives';

interface WeatherModuleProps {
  weather: WeatherResponse | null;
  loading: boolean;
  onRefresh: () => void;
}

export default function WeatherModule({ weather, loading, onRefresh }: WeatherModuleProps) {
  if (loading || !weather) {
    return (
      <div className="p-4 space-y-3">
        <div className="text-xs text-slate-400">Fetching Open-Meteo &amp; Copernicus GloFAS forecast…</div>
        <div className="h-28 rounded-xl bg-slate-800/50 animate-pulse" />
        <div className="h-44 rounded-xl bg-slate-800/50 animate-pulse" />
      </div>
    );
  }

  const dailyChart = weather.daily_7d.map((d) => ({
    day: new Date(d.date + 'T00:00:00Z').toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    }),
    rain: d.rainfall_mm,
    discharge: Math.round(d.river_discharge_m3s ?? 0),
    dischargeMax: Math.round(d.river_discharge_max_m3s ?? 0),
    prob: d.rainfall_prob_pct,
  }));

  const hourlyChart = weather.hourly_24h.map((h) => ({
    hr: h.time.slice(11, 16),
    rain: h.rainfall_mm,
    soil: Math.round(h.soil_moisture * 100),
  }));

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
            Module 1 · Weather Intelligence
          </div>
          <h2 className="font-display text-[15px] font-bold text-white mt-0.5">
            {weather.location_name}
          </h2>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <SourcePill source={weather.source} label={weather.source_label} />
            <SourcePill
              source={weather.glofas_source}
              label={weather.glofas_source === 'live' ? 'GloFAS v4 Live' : 'GloFAS Baseline'}
            />
          </div>
        </div>
        <button
          onClick={onRefresh}
          className="rounded-lg border border-slate-700/60 bg-slate-900/80 px-2.5 py-1 text-[10.5px] font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-200 shrink-0"
        >
          Refresh
        </button>
      </div>

      {/* Pattern Summary */}
      <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3">
        <div className="text-[11px] font-semibold text-sky-200">{weather.rainfall_pattern}</div>
        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{weather.advisory_note}</p>
      </div>

      {/* Current Conditions Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <KpiCard
          label="Temp / Humidity"
          value={`${weather.current.temperature_c.toFixed(1)}°C`}
          sub={`RH ${weather.current.humidity_pct}% · ${weather.current.pressure_hpa} hPa`}
          icon={<Thermometer className="w-3.5 h-3.5" />}
          accent="text-amber-400"
        />
        <KpiCard
          label="24h / 72h Rain"
          value={`${weather.indices.rainfall_24h_mm.toFixed(1)} mm`}
          sub={`72h cum. ${weather.indices.rainfall_72h_mm.toFixed(1)} mm`}
          icon={<CloudRain className="w-3.5 h-3.5" />}
          accent="text-sky-400"
        />
        <KpiCard
          label="Soil Saturation"
          value={`${weather.indices.soil_saturation_pct.toFixed(0)}%`}
          sub={`Runoff idx ${weather.indices.runoff_potential_index.toFixed(0)}/100`}
          icon={<Droplets className="w-3.5 h-3.5" />}
          accent="text-emerald-400"
        />
        <KpiCard
          label="GloFAS Discharge"
          value={`${Math.round(weather.current.river_discharge_m3s).toLocaleString()} m³/s`}
          sub={`Ratio ${weather.indices.discharge_ratio.toFixed(2)}× base`}
          icon={<Waves className="w-3.5 h-3.5" />}
          accent="text-indigo-400"
        />
      </div>

      {/* 7-Day Rainfall Bars */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[11px] font-semibold text-slate-200">7-Day Rainfall Outlook (mm)</div>
          <span className="font-mono text-[10px] text-sky-300">
            Σ {weather.indices.rainfall_7d_mm.toFixed(1)} mm
          </span>
        </div>
        <div className="h-[140px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyChart} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 9.5 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(9,16,28,0.96)',
                  border: '1px solid rgba(56,189,248,0.35)',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#f8fafc',
                }}
              />
              <Bar dataKey="rain" name="Rainfall (mm)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* GloFAS River Discharge Forecast */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[11px] font-semibold text-slate-200">Copernicus GloFAS Discharge (m³/s)</div>
          <Gauge className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <div className="h-[135px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyChart} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="glofasGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#818cf8" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#818cf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(9,16,28,0.96)',
                  border: '1px solid rgba(129,140,248,0.35)',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#f8fafc',
                }}
              />
              <Area type="monotone" dataKey="dischargeMax" name="Ensemble Max" stroke="#6366f1" strokeDasharray="4 3" fill="none" strokeWidth={1.5} />
              <Area type="monotone" dataKey="discharge" name="Median Discharge" stroke="#818cf8" fill="url(#glofasGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Hourly Soil & Rain */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
        <div className="flex items-center justify-between mb-2 text-[11px] font-semibold text-slate-200">
          <span>24h Hourly Precipitation Profile</span>
          <span className="flex items-center gap-1 text-[10px] font-normal text-slate-400">
            <Wind className="w-3 h-3" /> {weather.current.wind_kmh} km/h
          </span>
        </div>
        <div className="h-[115px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={hourlyChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <XAxis dataKey="hr" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} interval={5} />
              <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(9,16,28,0.96)',
                  border: '1px solid rgba(34,211,238,0.35)',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#f8fafc',
                }}
              />
              <Area type="monotone" dataKey="rain" name="mm/h" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.22} strokeWidth={1.8} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="text-[9.5px] text-slate-500 leading-relaxed">
        Weather &amp; river discharge data courtesy of Open-Meteo API and Copernicus GloFAS (non-commercial research attribution).
      </div>
    </div>
  );
}
