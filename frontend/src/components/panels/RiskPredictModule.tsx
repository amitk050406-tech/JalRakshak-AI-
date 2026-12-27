import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api/client';
import type { BasinSummary, FloodPredictResponse, WeatherResponse } from '../../types/api';
import { RiskBadge, RiskGauge, SliderField } from '../ui/Primitives';

interface RiskPredictModuleProps {
  basin: BasinSummary | null;
  weather: WeatherResponse | null;
  onScenarioApply?: (severityFactor: number) => void;
}

export default function RiskPredictModule({
  basin,
  weather,
  onScenarioApply,
}: RiskPredictModuleProps) {
  const [model, setModel] = useState<'ensemble' | 'xgboost' | 'random_forest'>('ensemble');
  const [rain24, setRain24] = useState(110);
  const [rain72, setRain72] = useState(220);
  const [elev, setElev] = useState(52);
  const [slope, setSlope] = useState(1.4);
  const [distRiver, setDistRiver] = useState(1.2);
  const [discharge, setDischarge] = useState(28000);
  const [soilSat, setSoilSat] = useState(84);
  const [histFreq, setHistFreq] = useState(0.75);
  const [impervious, setImpervious] = useState(44);
  const [result, setResult] = useState<FloodPredictResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Sync defaults from active basin & live weather
  useEffect(() => {
    if (!basin) return;
    setElev(Math.round(weather?.elevation_m ?? basin.elevation_m));
    setDischarge(Math.round(weather?.current.river_discharge_m3s || basin.base_discharge_m3s));
    setRain24(Math.max(12, Math.round(weather?.indices.rainfall_24h_mm || 95)));
    setRain72(Math.max(25, Math.round(weather?.indices.rainfall_72h_mm || 195)));
    setSoilSat(Math.round(weather?.indices.soil_saturation_pct || 78));
    setImpervious(basin.id === 'mithi_mumbai' ? 89 : basin.id === 'yamuna_delhi' ? 78 : 42);
    setSlope(basin.id === 'periyar_kerala' ? 2.6 : basin.id === 'ganga_patna' ? 0.5 : 1.3);
    setHistFreq(basin.id === 'brahmaputra_assam' ? 0.84 : 0.7);
  }, [basin?.id]);

  const runPredict = async () => {
    if (!basin) return;
    setLoading(true);
    try {
      const res = await api.predictRisk({
        lat: basin.center_lat,
        lon: basin.center_lon,
        basin_id: basin.id,
        rainfall_mm_24h: rain24,
        antecedent_rain_72h_mm: rain72,
        elevation_m: elev,
        slope_deg: slope,
        dist_to_river_km: distRiver,
        river_discharge_m3s: discharge,
        soil_saturation_pct: soilSat,
        historical_flood_freq: histFreq,
        impervious_surface_pct: impervious,
        model,
      });
      setResult(res);
      if (onScenarioApply) {
        onScenarioApply(Math.max(0.18, Math.min(1.15, res.risk_probability * 1.1)));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (basin) runPredict();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basin?.id, model]);

  const importanceData = (result?.feature_contributions ?? []).slice(0, 6).map((c) => ({
    name: c.label.split('(')[0].trim(),
    pct: Number((c.importance * 100).toFixed(1)),
    inc: c.impact_direction === 'increases_risk',
  }));

  return (
    <div className="p-4 space-y-4">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
          Module 3 · Flood Risk Prediction
        </div>
        <h2 className="font-display text-[15px] font-bold text-white mt-0.5 flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-sky-400" />
          XGBoost + Random Forest Simulator
        </h2>
      </div>

      {/* Model Switch */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-700/55 bg-slate-900/65 p-1">
        {[
          { id: 'ensemble', label: 'Ensemble' },
          { id: 'xgboost', label: 'XGBoost' },
          { id: 'random_forest', label: 'Random Forest' },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => setModel(m.id as typeof model)}
            className={`rounded-lg py-1.5 text-[10.5px] font-semibold transition-colors ${
              model === m.id
                ? 'bg-sky-500/22 text-sky-200 border border-sky-400/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Prediction Result Card */}
      {result ? (
        <div className="rounded-2xl border border-slate-700/55 bg-gradient-to-br from-slate-900/90 to-indigo-950/35 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <RiskGauge score={result.risk_score} level={result.risk_level} />
            <div className="flex-1 space-y-1.5 text-right">
              <div className="flex justify-end">
                <RiskBadge level={result.risk_level} />
              </div>
              <div className="text-[10.5px] text-slate-300">
                Est. Depth: <span className="font-mono font-semibold text-sky-300">{result.estimated_depth_m.toFixed(2)} m</span>
              </div>
              <div className="text-[10.5px] text-slate-300">
                Est. Area: <span className="font-mono font-semibold text-white">{result.estimated_affected_area_km2.toFixed(1)} km²</span>
              </div>
              <div className="text-[10.5px] text-slate-400">
                Model Conf: <span className="font-mono text-emerald-300">{result.confidence_pct.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed border-t border-slate-700/50 pt-2">
            {result.assessment_summary}
          </p>

          <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10px]">
            <div className="rounded-lg bg-slate-950/60 py-1.5">
              <div className="text-slate-400">XGBoost</div>
              <div className="text-sky-300 font-semibold">{result.model_comparison.xgboost?.toFixed(1)}%</div>
            </div>
            <div className="rounded-lg bg-slate-950/60 py-1.5">
              <div className="text-slate-400">Random F.</div>
              <div className="text-indigo-300 font-semibold">{result.model_comparison.random_forest?.toFixed(1)}%</div>
            </div>
            <div className="rounded-lg bg-slate-950/60 py-1.5 border border-sky-500/30">
              <div className="text-slate-300">Ensemble</div>
              <div className="text-white font-semibold">{result.model_comparison.ensemble?.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Parameter Sliders */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold text-slate-200">Hydrological Scenario Inputs</div>
          <span className="text-[9.5px] text-sky-400">Updates 3D map</span>
        </div>

        <SliderField label="24h Rainfall" value={rain24} min={0} max={350} unit="mm" onChange={setRain24} />
        <SliderField label="72h Antecedent Rain" value={rain72} min={0} max={650} unit="mm" onChange={setRain72} />
        <SliderField label="River Discharge" value={discharge} min={200} max={70000} step={200} unit="m³/s" onChange={setDischarge} />
        <SliderField label="Soil Saturation" value={soilSat} min={5} max={100} unit="%" onChange={setSoilSat} />
        <SliderField label="Elevation" value={elev} min={2} max={400} unit="m" onChange={setElev} />
        <SliderField label="Distance to River" value={distRiver} min={0.1} max={15} step={0.1} unit="km" onChange={setDistRiver} />
        <SliderField label="Terrain Slope" value={slope} min={0.1} max={15} step={0.1} unit="°" onChange={setSlope} />
        <SliderField label="Historical Flood Index" value={histFreq} min={0} max={1} step={0.05} onChange={setHistFreq} />
        <SliderField label="Impervious Surface" value={impervious} min={5} max={98} unit="%" onChange={setImpervious} />

        <button
          onClick={runPredict}
          disabled={loading}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold text-[11.5px] py-2 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {loading ? 'Predicting…' : 'Estimate Flood Risk & Update Map'}
        </button>
      </div>

      {/* Feature Importance Chart */}
      {importanceData.length > 0 ? (
        <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="text-[11px] font-semibold text-slate-200">Key Feature Drivers (%)</div>
            <span className="text-[9.5px] text-slate-400">
              <span className="text-rose-400">●</span> raises · <span className="text-emerald-400">●</span> lowers
            </span>
          </div>
          <div className="h-[155px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={importanceData} layout="vertical" margin={{ top: 0, right: 8, left: 4, bottom: 0 }}>
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fill: '#cbd5e1', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(9,16,28,0.96)',
                    border: '1px solid rgba(56,189,248,0.35)',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: '#f8fafc',
                  }}
                  formatter={(v: number) => [`${v}%`, 'Weight']}
                />
                <Bar dataKey="pct" radius={[0, 4, 4, 0]}>
                  {importanceData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.inc ? '#f43f5e' : '#10b981'} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}

      {/* Recommended Actions */}
      {result && result.recommended_actions.length > 0 ? (
        <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3 space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-200 mb-1">Assessment Checklist</div>
          {result.recommended_actions.map((act, i) => (
            <div key={i} className="flex items-start gap-2 text-[11px] text-slate-300 leading-relaxed">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
              <span>{act}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
