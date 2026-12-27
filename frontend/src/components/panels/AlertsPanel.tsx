import { Bell, ShieldAlert, X } from 'lucide-react';
import type { AlertItem } from '../../types/api';
import { RiskBadge } from '../ui/Primitives';

interface AlertsPanelProps {
  alerts: AlertItem[];
  onClose: () => void;
  onSelectBasin: (basinId: string) => void;
}

export default function AlertsPanel({ alerts, onClose, onSelectBasin }: AlertsPanelProps) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-sm h-full glass-panel border-l border-slate-700/60 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-700/60">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-400" />
            <div>
              <div className="font-display font-bold text-sm text-white">Risk-Level Notifications</div>
              <div className="text-[10px] text-amber-300">Demonstration Feed Only</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-7 w-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mx-4 mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 flex items-start gap-2 text-[10.5px] text-amber-200 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Prototype simulation alerts for hackathon demonstration. Never rely on this tool for
            official flood warnings or evacuation decisions.
          </span>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-4 space-y-2.5">
          {alerts.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                onSelectBasin(a.basin_id);
                onClose();
              }}
              className="w-full text-left rounded-xl border border-slate-700/55 bg-slate-900/65 hover:border-sky-400/45 p-3 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <RiskBadge level={a.severity} compact />
                <span className="font-mono text-[10px] text-sky-300">{a.metric_label}</span>
              </div>
              <div className="text-[12.5px] font-semibold text-white">{a.title}</div>
              <div className="text-[10.5px] text-slate-400">{a.basin_name}</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{a.message}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
