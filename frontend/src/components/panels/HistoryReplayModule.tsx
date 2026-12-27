import { Eye, History, Pause, Play, RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HistoricalEventItem } from '../../types/api';
import { RiskBadge } from '../ui/Primitives';

interface HistoryReplayModuleProps {
  events: HistoricalEventItem[];
  activeEvent: HistoricalEventItem | null;
  replayStep: number;
  isPlaying: boolean;
  onSelectEvent: (ev: HistoricalEventItem) => void;
  onStepChange: (step: number) => void;
  onTogglePlay: () => void;
  onResetReplay: () => void;
  onShowComparisonLayers: (showRef: boolean, showError: boolean) => void;
}

export default function HistoryReplayModule({
  events,
  activeEvent,
  replayStep,
  isPlaying,
  onSelectEvent,
  onStepChange,
  onTogglePlay,
  onResetReplay,
  onShowComparisonLayers,
}: HistoryReplayModuleProps) {
  const frame = activeEvent?.frames[Math.min(replayStep, (activeEvent.frames.length || 1) - 1)];

  const chartData = (activeEvent?.frames ?? []).map((f) => ({
    step: `T${f.step}`,
    label: f.label.split('(')[0].trim(),
    predicted: f.predicted_area_km2,
    reference: f.reference_area_km2,
    iou: Math.round(f.iou * 100),
  }));

  return (
    <div className="p-4 space-y-4">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
          Hackathon Demo · Historical Replay
        </div>
        <h2 className="font-display text-[15px] font-bold text-white mt-0.5 flex items-center gap-1.5">
          <History className="w-4 h-4 text-sky-400" />
          Event Wave &amp; Validation Replay
        </h2>
      </div>

      {/* Event Picker */}
      <div className="space-y-1.5">
        {events.map((ev) => {
          const active = activeEvent?.id === ev.id;
          return (
            <button
              key={ev.id}
              onClick={() => onSelectEvent(ev)}
              className={`w-full rounded-xl border p-2.5 text-left transition-all ${
                active
                  ? 'border-sky-400/55 bg-sky-500/14 shadow-glow'
                  : 'border-slate-700/50 bg-slate-900/50 hover:border-slate-500/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-white truncate">{ev.title}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {ev.river_name} · Peak {ev.peak_date}
                  </div>
                </div>
                <RiskBadge level={ev.severity} compact />
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-300">
                <span>{ev.affected_area_km2.toFixed(1)} km²</span>
                <span>IoU {(ev.iou_score * 100).toFixed(1)}%</span>
                <span>F1 {(ev.f1_score * 100).toFixed(1)}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {activeEvent && frame ? (
        <div className="space-y-3">
          {/* Active Frame Controls */}
          <div className="rounded-xl border border-slate-700/55 bg-slate-900/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-sky-400 font-semibold">
                  Step {frame.step + 1} / {activeEvent.frames.length}
                </div>
                <div className="text-[12px] font-semibold text-white truncate">{frame.label}</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={onResetReplay}
                  title="Reset Replay"
                  className="h-8 w-8 rounded-lg border border-slate-700/60 bg-slate-950/70 text-slate-300 hover:text-white flex items-center justify-center"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onTogglePlay}
                  className="h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11px] flex items-center gap-1"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={activeEvent.frames.length - 1}
              step={1}
              value={replayStep}
              onChange={(e) => onStepChange(parseInt(e.target.value, 10))}
              className="jr-slider w-full"
            />

            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                <div className="text-slate-400 text-[9px]">PRED vs REF AREA</div>
                <div className="text-sky-300 font-semibold">
                  {frame.predicted_area_km2} / {frame.reference_area_km2} km²
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                <div className="text-slate-400 text-[9px]">DISCHARGE</div>
                <div className="text-white font-semibold">{frame.discharge_m3s.toLocaleString()} m³/s</div>
              </div>
              <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                <div className="text-slate-400 text-[9px]">IoU / F1</div>
                <div className="text-emerald-300 font-semibold">
                  {(frame.iou * 100).toFixed(1)}% / {(frame.f1_score * 100).toFixed(1)}%
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                <div className="text-slate-400 text-[9px]">EST. EXPOSED</div>
                <div className="text-amber-300 font-semibold">{frame.exposed_population.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* Toggle Reference & Error Layers directly on 3D Map */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onShowComparisonLayers(true, false)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/22 py-1.5 text-[10.5px] font-medium text-emerald-200"
            >
              <Eye className="w-3.5 h-3.5" />
              Compare w/ Ref
            </button>
            <button
              onClick={() => onShowComparisonLayers(false, true)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/12 hover:bg-rose-500/22 py-1.5 text-[10.5px] font-medium text-rose-200"
            >
              <Eye className="w-3.5 h-3.5" />
              Error Map Layer
            </button>
          </div>

          {/* Predicted vs Reference Extent Timeline Chart */}
          <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200 mb-2">
              <span>Predicted vs Reference Area (km²)</span>
              <span className="text-[9.5px] text-slate-400 font-normal">
                <span className="text-sky-400">■</span> Pred · <span className="text-emerald-400">■</span> Ref
              </span>
            </div>
            <div className="h-[135px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="step" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey="reference" name="Reference (km²)" stroke="#10b981" fill="#10b981" fillOpacity={0.14} strokeWidth={2} strokeDasharray="4 2" />
                  <Area type="monotone" dataKey="predicted" name="Predicted (km²)" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.22} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <p className="text-[10.5px] text-slate-400 leading-relaxed">{activeEvent.summary}</p>
        </div>
      ) : null}
    </div>
  );
}
