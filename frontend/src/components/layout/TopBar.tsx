import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  CloudRain,
  Compass,
  Droplets,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  Satellite,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../api/client';
import type { BasinSummary, GeocodeResult, WorkspaceTab } from '../../types/api';
import { RISK_STYLES } from '../ui/Primitives';

interface TopBarProps {
  basins: BasinSummary[];
  activeBasin: BasinSummary | null;
  activeTab: WorkspaceTab;
  sidebarOpen: boolean;
  alertCount: number;
  onSelectBasin: (basinId: string) => void;
  onTabChange: (tab: WorkspaceTab) => void;
  onToggleSidebar: () => void;
  onOpenAlerts: () => void;
  onOpenMetrics: () => void;
  onSelectGeocode: (place: GeocodeResult) => void;
}

const TABS: { id: WorkspaceTab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'weather', label: 'Weather', icon: CloudRain },
  { id: 'satellite', label: 'Satellite', icon: Satellite },
  { id: 'predict', label: 'Risk ML', icon: Activity },
  { id: 'replay', label: 'Replay', icon: History },
];

export default function TopBar({
  basins,
  activeBasin,
  activeTab,
  sidebarOpen,
  alertCount,
  onSelectBasin,
  onTabChange,
  onToggleSidebar,
  onOpenAlerts,
  onOpenMetrics,
  onSelectGeocode,
}: TopBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.geocode(query.trim());
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="relative z-30 h-[56px] w-full flex items-center justify-between gap-2 px-3 border-b border-slate-700/50 bg-[#08101e]/88 backdrop-blur-xl">
      {/* Left: Brand + Sidebar Toggle + Basin Switcher */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Collapse workspace panel' : 'Expand workspace panel'}
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-700/50 transition-colors shrink-0"
        >
          {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
        </button>

        <div className="flex items-center gap-2 shrink-0 pr-1">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-400 via-cyan-500 to-indigo-600 flex items-center justify-center shadow-glow">
            <Droplets className="w-4 h-4 text-white" />
          </div>
          <div className="leading-none hidden sm:block">
            <div className="font-display font-bold text-[14px] tracking-tight text-white">
              JalRakshak <span className="text-sky-400">AI</span>
            </div>
            <div className="text-[9.5px] text-slate-400 tracking-wide">
              Flood Risk &amp; 3D Earth Intelligence
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-slate-700/70 hidden md:block" />

        {/* Basin Selector */}
        <select
          value={activeBasin?.id ?? ''}
          onChange={(e) => onSelectBasin(e.target.value)}
          aria-label="Select monitored river basin"
          className="max-w-[190px] xl:max-w-[230px] rounded-lg border border-slate-700/60 bg-slate-900/80 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-100 focus:border-sky-400 focus:outline-none hover:border-slate-500 transition-colors truncate cursor-pointer"
        >
          {basins.map((b) => (
            <option key={b.id} value={b.id} className="bg-slate-950 text-slate-100">
              {b.short_name} — {b.current_risk_level}
            </option>
          ))}
        </select>

        {activeBasin ? (
          <span
            className={`hidden xl:inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${RISK_STYLES[activeBasin.current_risk_level].bg} ${RISK_STYLES[activeBasin.current_risk_level].text} ${RISK_STYLES[activeBasin.current_risk_level].border}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${RISK_STYLES[activeBasin.current_risk_level].dot}`} />
            {activeBasin.current_risk_score.toFixed(0)}
          </span>
        ) : null}
      </div>

      {/* Center: Module Tabs */}
      <nav className="hidden lg:flex items-center gap-0.5 rounded-xl border border-slate-700/60 bg-slate-900/65 p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onTabChange(t.id)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-all ${
                active
                  ? 'bg-sky-500/22 text-sky-200 border border-sky-400/40 shadow-glow'
                  : 'text-slate-300 border border-transparent hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Location Search + Metrics + Alerts + Prototype Badge */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div ref={searchBoxRef} className="relative">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-900/80 px-2 py-1">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Fly to city…"
              className="w-24 sm:w-32 bg-transparent text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {searchOpen && (query.trim().length >= 2 || results.length > 0) ? (
            <div className="absolute right-0 mt-1.5 w-64 glass-panel rounded-xl p-1.5 z-50">
              {searching ? (
                <div className="px-2.5 py-2 text-[11px] text-slate-400">Searching places…</div>
              ) : results.length === 0 ? (
                <div className="px-2.5 py-2 text-[11px] text-slate-400">No matching locations.</div>
              ) : (
                results.map((r, idx) => (
                  <button
                    key={`${r.lat}-${r.lon}-${idx}`}
                    onClick={() => {
                      onSelectGeocode(r);
                      setQuery('');
                      setSearchOpen(false);
                    }}
                    className="w-full text-left rounded-lg px-2.5 py-1.5 hover:bg-sky-500/18 transition-colors"
                  >
                    <div className="text-[11.5px] font-medium text-slate-100 truncate">{r.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {[r.admin1, r.country].filter(Boolean).join(', ')}
                      {r.elevation_m !== null ? ` · ${Math.round(r.elevation_m)}m` : ''}
                    </div>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>

        <button
          onClick={onOpenMetrics}
          title="Model Evaluation Metrics (IoU, F1, Precision, Recall, FAR)"
          className="h-8 px-2.5 rounded-lg border border-slate-700/60 bg-slate-900/75 text-slate-200 hover:border-sky-400/50 hover:text-sky-200 flex items-center gap-1.5 text-[11px] font-medium transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Metrics</span>
        </button>

        <button
          onClick={onOpenAlerts}
          title="Demonstration Risk Notifications"
          className="relative h-8 w-8 rounded-lg border border-slate-700/60 bg-slate-900/75 text-slate-200 hover:border-amber-400/50 hover:text-amber-200 flex items-center justify-center transition-colors"
        >
          <Bell className="w-3.5 h-3.5" />
          {alertCount > 0 ? (
            <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white flex items-center justify-center">
              {alertCount}
            </span>
          ) : null}
        </button>

        <div
          title="Prototype research & hackathon demonstration only. Do not use as an official flood-warning service or for evacuation decisions."
          className="hidden md:flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2 py-1 text-[10px] font-semibold text-amber-300 tracking-wide"
        >
          <ShieldAlert className="w-3 h-3 shrink-0" />
          <span>PROTOTYPE</span>
        </div>
      </div>
    </header>
  );
}
