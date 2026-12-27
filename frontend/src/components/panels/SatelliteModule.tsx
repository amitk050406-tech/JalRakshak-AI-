import { useEffect, useRef, useState } from 'react';
import { Eye, Layers, Play, Satellite, Upload } from 'lucide-react';
import { api } from '../../api/client';
import type { BasinSummary, HistoricalEventItem, SegmentResponse } from '../../types/api';
import SwipeComparator from '../map/SwipeComparator';
import { SourcePill } from '../ui/Primitives';

interface SatelliteModuleProps {
  basin: BasinSummary | null;
  events: HistoricalEventItem[];
  onToggleMapSar: (enable: boolean) => void;
  onToggleMapError: (enable: boolean) => void;
}

export default function SatelliteModule({
  basin,
  events,
  onToggleMapSar,
  onToggleMapError,
}: SatelliteModuleProps) {
  const [arch, setArch] = useState<'unet' | 'deeplabv3+'>('unet');
  const [compareMode, setCompareMode] = useState<'sar_overlay' | 'pred_ref' | 'sar_error'>('sar_overlay');
  const [result, setResult] = useState<SegmentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const basinEvents = events.filter((e) => !basin || e.basin_id === basin.id);

  const runSegmentation = async (eventId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.segmentBasin({
        basin_id: basin?.id,
        event_id: eventId || basin?.featured_event_id || undefined,
        architecture: arch,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Segmentation failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!basin) return;
    setSelectedEventId(basin.featured_event_id);
    runSegmentation(basin.featured_event_id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basin?.id, arch]);

  const handleUpload = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.segmentUpload(file, arch);
      setResult(res);
      setCompareMode('sar_overlay');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload segmentation failed');
    } finally {
      setLoading(false);
    }
  };

  const leftImg = result?.sar_preview_data_url ?? '';
  const rightImg =
    compareMode === 'pred_ref' && result?.reference_mask_data_url
      ? result.reference_mask_data_url
      : compareMode === 'sar_error' && result?.error_map_data_url
        ? result.error_map_data_url
        : result?.overlay_data_url ?? '';

  const leftLabel = compareMode === 'pred_ref' ? 'U-Net Predicted' : 'Sentinel-1 VV';
  const rightLabel =
    compareMode === 'pred_ref'
      ? 'Reference Mask'
      : compareMode === 'sar_error'
        ? 'Error Map (TP/FP/FN)'
        : `${arch === 'unet' ? 'U-Net' : 'DeepLabV3+'} Overlay`;

  return (
    <div className="p-4 space-y-4">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
          Module 2 · Satellite Intelligence
        </div>
        <h2 className="font-display text-[15px] font-bold text-white mt-0.5 flex items-center gap-1.5">
          <Satellite className="w-4 h-4 text-sky-400" />
          Flood Extent Segmentation Lab
        </h2>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3 space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setArch('unet')}
            className={`rounded-lg py-1.5 text-[11px] font-semibold border transition-colors ${
              arch === 'unet'
                ? 'bg-sky-500/22 border-sky-400/50 text-sky-200'
                : 'bg-slate-950/50 border-slate-700/50 text-slate-400 hover:text-white'
            }`}
          >
            U-Net Decoder
          </button>
          <button
            onClick={() => setArch('deeplabv3+')}
            className={`rounded-lg py-1.5 text-[11px] font-semibold border transition-colors ${
              arch === 'deeplabv3+'
                ? 'bg-sky-500/22 border-sky-400/50 text-sky-200'
                : 'bg-slate-950/50 border-slate-700/50 text-slate-400 hover:text-white'
            }`}
          >
            DeepLabV3+ ASPP
          </button>
        </div>

        <select
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="w-full rounded-lg border border-slate-700/60 bg-slate-950/75 px-2.5 py-1.5 text-[11px] text-slate-100 focus:border-sky-400 focus:outline-none"
        >
          {(basinEvents.length > 0 ? basinEvents : events).map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title} ({ev.event_date})
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <button
            onClick={() => runSegmentation(selectedEventId)}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold text-[11.5px] py-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            {loading ? 'Segmenting…' : 'Run Segmentation'}
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            title="Upload custom Sentinel-1 PNG/JPEG image"
            className="flex items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-800/70 hover:border-sky-400/50 px-3 py-1.5 text-[11px] font-medium text-slate-100 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 p-2.5 text-[11px] text-rose-300">
          {error}
        </div>
      ) : null}

      {/* Swipe Comparator */}
      {result ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <SourcePill source={result.source} label={result.source_label} />
            <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap shrink-0">{result.processing_ms.toFixed(0)} ms</span>
          </div>

          <div className="flex gap-1 rounded-lg bg-slate-900/70 border border-slate-700/50 p-1">
            {[
              { id: 'sar_overlay', label: 'SAR vs Overlay', ok: true },
              { id: 'pred_ref', label: 'Pred vs Ref', ok: !!result.reference_mask_data_url },
              { id: 'sar_error', label: 'Error Map', ok: !!result.error_map_data_url },
            ].map((m) => (
              <button
                key={m.id}
                disabled={!m.ok}
                onClick={() => setCompareMode(m.id as typeof compareMode)}
                className={`flex-1 rounded-md py-1 text-[10px] font-medium transition-colors disabled:opacity-35 ${
                  compareMode === m.id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <SwipeComparator
            leftImage={compareMode === 'pred_ref' ? result.predicted_mask_data_url : leftImg}
            rightImage={rightImg}
            leftLabel={leftLabel}
            rightLabel={rightLabel}
          />

          {/* Quick map drape buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleMapSar(true)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-600/60 bg-slate-900/70 hover:border-sky-400/45 py-1.5 text-[10.5px] font-medium text-slate-200"
            >
              <Layers className="w-3.5 h-3.5 text-sky-300" />
              Drape SAR on 3D Map
            </button>
            <button
              onClick={() => onToggleMapError(true)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-600/60 bg-slate-900/70 hover:border-rose-400/45 py-1.5 text-[10.5px] font-medium text-slate-200"
            >
              <Eye className="w-3.5 h-3.5 text-rose-300" />
              Show Error Map
            </button>
          </div>

          {/* Extent summary */}
          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            <div className="rounded-xl border border-slate-700/50 bg-slate-900/60 py-2">
              <div className="text-[9.5px] text-slate-400">WATER %</div>
              <div className="text-[13px] font-semibold text-sky-300">{result.water_coverage_pct.toFixed(1)}%</div>
            </div>
            <div className="rounded-xl border border-slate-700/50 bg-slate-900/60 py-2">
              <div className="text-[9.5px] text-slate-400">AREA</div>
              <div className="text-[13px] font-semibold text-white">{result.predicted_flood_area_km2.toFixed(1)} km²</div>
            </div>
            <div className="rounded-xl border border-slate-700/50 bg-slate-900/60 py-2">
              <div className="text-[9.5px] text-slate-400">CONF</div>
              <div className="text-[13px] font-semibold text-emerald-300">{result.mean_confidence.toFixed(1)}%</div>
            </div>
          </div>

          {/* Validation Metrics vs Reference */}
          {result.metrics ? (
            <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3 space-y-2">
              <div className="text-[11px] font-semibold text-slate-200">
                Reference Mask Evaluation
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                {[
                  ['IoU (Jaccard)', `${(result.metrics.iou * 100).toFixed(1)}%`, 'text-sky-300'],
                  ['F1-Score (Dice)', `${(result.metrics.f1_score * 100).toFixed(1)}%`, 'text-emerald-300'],
                  ['Precision', `${(result.metrics.precision * 100).toFixed(1)}%`, 'text-slate-100'],
                  ['Recall', `${(result.metrics.recall * 100).toFixed(1)}%`, 'text-slate-100'],
                  ['False-Alarm Rate', `${(result.metrics.false_alarm_rate * 100).toFixed(2)}%`, 'text-amber-300'],
                  ['Pixel Accuracy', `${(result.metrics.accuracy * 100).toFixed(1)}%`, 'text-indigo-300'],
                ].map(([label, val, cls]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-slate-400">{label}</span>
                    <span className={`font-mono font-semibold ${cls}`}>{val}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-700/50 text-[10px] text-slate-400 leading-relaxed">
                {result.engine_note}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-2.5 text-[10.5px] text-slate-400">
              {result.engine_note}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
