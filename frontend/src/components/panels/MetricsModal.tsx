import { BarChart3, CheckCircle2, Database, X } from 'lucide-react';
import type { ModelMetricsResponse } from '../../types/api';

interface MetricsModalProps {
  metrics: ModelMetricsResponse | null;
  onClose: () => void;
}

export default function MetricsModal({ metrics, onClose }: MetricsModalProps) {
  const ens = metrics?.risk_models?.ensemble;
  const seg = metrics?.segmentation_benchmark;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] glass-panel rounded-2xl border border-slate-600/50 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-sky-300">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-white">
                Model Evaluation &amp; Validation Metrics
              </h2>
              <p className="text-[11px] text-slate-400">
                IoU &amp; F1 for satellite segmentation · Precision, Recall, AUC &amp; False-Alarm Rate for ML risk
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-5">
          {/* ML Risk Classification Table */}
          {metrics?.risk_models ? (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Tabular Flood Risk Classifiers (Module 3)
                </h3>
                <span className="text-[10.5px] text-slate-400">
                  Train {metrics.train_samples} · Test {metrics.test_samples}
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-700/60">
                <table className="w-full text-left text-[11.5px] font-mono">
                  <thead className="bg-slate-900/90 text-slate-400 text-[10px] uppercase">
                    <tr>
                      <th className="px-3 py-2 font-sans">Model</th>
                      <th className="px-3 py-2">Acc</th>
                      <th className="px-3 py-2">Precision</th>
                      <th className="px-3 py-2">Recall</th>
                      <th className="px-3 py-2">F1</th>
                      <th className="px-3 py-2">ROC-AUC</th>
                      <th className="px-3 py-2">False Alarm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {Object.entries(metrics.risk_models).map(([name, m]) => (
                      <tr key={name} className={name === 'ensemble' ? 'bg-sky-500/10 text-white' : 'text-slate-200'}>
                        <td className="px-3 py-2 font-sans font-semibold">
                          {name === 'xgboost' ? 'XGBoost' : name === 'random_forest' ? 'Random Forest' : 'Ensemble (62/38)'}
                        </td>
                        <td className="px-3 py-2">{(m.accuracy * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2 text-emerald-300">{(m.precision * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2 text-sky-300">{(m.recall * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2 font-semibold">{(m.f1_score * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2 text-indigo-300">{m.roc_auc.toFixed(3)}</td>
                        <td className="px-3 py-2 text-amber-300">{(m.false_alarm_rate * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {ens?.confusion_matrix ? (
                <div className="grid grid-cols-4 gap-2 text-center font-mono text-[11px]">
                  <div className="rounded-lg bg-emerald-500/12 border border-emerald-500/25 p-2">
                    <div className="text-[9.5px] text-emerald-300">TRUE POS</div>
                    <div className="text-base font-bold text-white">{ens.confusion_matrix.tp}</div>
                  </div>
                  <div className="rounded-lg bg-amber-500/12 border border-amber-500/25 p-2">
                    <div className="text-[9.5px] text-amber-300">FALSE POS</div>
                    <div className="text-base font-bold text-white">{ens.confusion_matrix.fp}</div>
                  </div>
                  <div className="rounded-lg bg-rose-500/12 border border-rose-500/25 p-2">
                    <div className="text-[9.5px] text-rose-300">FALSE NEG</div>
                    <div className="text-base font-bold text-white">{ens.confusion_matrix.fn}</div>
                  </div>
                  <div className="rounded-lg bg-slate-800/70 border border-slate-700/60 p-2">
                    <div className="text-[9.5px] text-slate-300">TRUE NEG</div>
                    <div className="text-base font-bold text-white">{ens.confusion_matrix.tn}</div>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Satellite Segmentation Benchmark */}
          {seg ? (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  SAR Flood Extent Segmentation Benchmark (Module 2)
                </h3>
                <span className="font-mono text-[10.5px] text-emerald-300">
                  Mean IoU {(seg.mean_iou * 100).toFixed(1)}% · Mean F1 {(seg.mean_f1 * 100).toFixed(1)}%
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-700/60">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-slate-900/90 text-slate-400 text-[10px] uppercase">
                    <tr>
                      <th className="px-3 py-2 font-sans">Historical Event</th>
                      <th className="px-3 py-2">IoU</th>
                      <th className="px-3 py-2">F1</th>
                      <th className="px-3 py-2">Precision</th>
                      <th className="px-3 py-2">Recall</th>
                      <th className="px-3 py-2">FAR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {seg.per_event.map((row) => (
                      <tr key={row.event_id} className="text-slate-200">
                        <td className="px-3 py-2 font-sans">{row.title}</td>
                        <td className="px-3 py-2 text-sky-300">{(row.iou * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2 text-emerald-300">{(row.f1_score * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2">{(row.precision * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2">{(row.recall * 100).toFixed(1)}%</td>
                        <td className="px-3 py-2 text-amber-300">{(row.false_alarm_rate * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {/* Provenance & Data Sources */}
          <section className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3.5 space-y-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <Database className="w-3.5 h-3.5 text-sky-400" />
              Data Sources &amp; Evaluation Transparency
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span><b>Weather &amp; Discharge:</b> Live Open-Meteo Forecast API &amp; Copernicus GloFAS v4 Flood API (free public access, with attribution &amp; offline fallback).</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
              <span><b>Basemap &amp; 3D DEM:</b> Esri World Imagery + Labels/Roads, OpenTopoMap, CartoDB, and AWS Open Data Terrarium DEM terrain tiles.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span><b>Benchmark Labels:</b> {metrics?.dataset_note || 'Synthetic Sen1Floods11-format benchmark'} — replace with downloaded Sen1Floods11 GeoTIFFs + trained PyTorch <code className="text-sky-300 font-mono text-[10.5px]">FloodUNet</code> checkpoint for field deployment.</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
