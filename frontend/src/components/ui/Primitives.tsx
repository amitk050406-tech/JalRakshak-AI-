import type { ReactNode } from 'react';
import type { RiskLevel } from '../../types/api';

export const RISK_STYLES: Record<
  RiskLevel,
  { bg: string; text: string; border: string; dot: string; hex: string }
> = {
  Low: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    border: 'border-emerald-400/30',
    dot: 'bg-emerald-400',
    hex: '#10b981',
  },
  Moderate: {
    bg: 'bg-amber-500/15',
    text: 'text-amber-300',
    border: 'border-amber-400/30',
    dot: 'bg-amber-400',
    hex: '#f59e0b',
  },
  High: {
    bg: 'bg-orange-500/15',
    text: 'text-orange-300',
    border: 'border-orange-400/30',
    dot: 'bg-orange-400',
    hex: '#f97316',
  },
  Critical: {
    bg: 'bg-rose-500/18',
    text: 'text-rose-300',
    border: 'border-rose-400/35',
    dot: 'bg-rose-400',
    hex: '#f43f5e',
  },
};

export function RiskBadge({ level, compact = false }: { level: RiskLevel; compact?: boolean }) {
  const s = RISK_STYLES[level] || RISK_STYLES.Moderate;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold uppercase tracking-wider ${s.bg} ${s.text} ${s.border} ${
        compact ? 'px-2 py-0.5 text-[9.5px]' : 'px-2.5 py-1 text-[10.5px]'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${level === 'Critical' ? 'animate-pulse' : ''}`} />
      {level}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  accent = 'text-sky-300',
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-900/55 p-3 hover:border-sky-500/30 transition-colors">
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>{label}</span>
        {icon ? <span className={accent}>{icon}</span> : null}
      </div>
      <div className="mt-1.5 font-display text-lg font-semibold tracking-tight text-slate-50 tabular-nums">
        {value}
      </div>
      {sub ? <div className="mt-0.5 text-[10.5px] text-slate-400 truncate">{sub}</div> : null}
    </div>
  );
}

export function SourcePill({
  source,
  label,
}: {
  source: 'live' | 'cached' | 'fallback' | 'synthetic' | 'uploaded' | string;
  label: string;
}) {
  const isLive = source === 'live';
  const isCached = source === 'cached';
  const cls = isLive
    ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300'
    : isCached
      ? 'border-sky-400/35 bg-sky-500/12 text-sky-300'
      : 'border-amber-400/35 bg-amber-500/12 text-amber-300';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isLive ? 'bg-emerald-400 animate-pulse' : isCached ? 'bg-sky-400' : 'bg-amber-400'
        }`}
      />
      {label}
    </span>
  );
}

export function RiskGauge({ score, level }: { score: number; level: RiskLevel }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 40;
  const c = Math.PI * r;
  const dash = (clamped / 100) * c;
  const color = RISK_STYLES[level]?.hex ?? '#38bdf8';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 110 64" className="w-32 h-[72px] overflow-visible">
        <path
          d="M 15 55 A 40 40 0 0 1 95 55"
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 15 55 A 40 40 0 0 1 95 55"
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: 'stroke-dasharray 0.55s cubic-bezier(0.22,1,0.36,1), stroke 0.3s ease' }}
        />
      </svg>
      <div className="-mt-7 text-center">
        <div className="font-display text-2xl font-bold leading-none text-white tabular-nums">
          {clamped.toFixed(1)}
        </div>
        <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-400">Risk Index</div>
      </div>
    </div>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11.5px]">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono text-[11px] font-semibold text-sky-300 tabular-nums">
          {Number.isInteger(step) ? value.toFixed(0) : value.toFixed(step < 0.1 ? 2 : 1)}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        type="range"
        className="jr-slider w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}
