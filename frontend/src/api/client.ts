import type {
  AlertItem,
  BasinSummary,
  FloodMapResponse,
  FloodPredictRequest,
  FloodPredictResponse,
  GeocodeResult,
  HistoricalEventItem,
  ModelMetricsResponse,
  SegmentResponse,
  WeatherResponse,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api/v1';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getRegions: () => requestJson<BasinSummary[]>(`${API_BASE}/regions`),

  getAlerts: () => requestJson<AlertItem[]>(`${API_BASE}/alerts`),

  getModelMetrics: () => requestJson<ModelMetricsResponse>(`${API_BASE}/models/metrics`),

  getWeather: (params: { basin_id?: string; lat?: number; lon?: number }) => {
    const q = new URLSearchParams();
    if (params.basin_id) q.set('basin_id', params.basin_id);
    if (params.lat !== undefined) q.set('lat', String(params.lat));
    if (params.lon !== undefined) q.set('lon', String(params.lon));
    return requestJson<WeatherResponse>(`${API_BASE}/weather?${q.toString()}`);
  },

  getFloodMap: (params: {
    basin_id: string;
    event_id?: string | null;
    layer_mode?: 'current' | 'historical' | 'predicted' | 'reference';
    replay_step?: number | null;
    severity_override?: number | null;
  }) => {
    const q = new URLSearchParams({ basin_id: params.basin_id });
    if (params.event_id) q.set('event_id', params.event_id);
    if (params.layer_mode) q.set('layer_mode', params.layer_mode);
    if (params.replay_step !== null && params.replay_step !== undefined) {
      q.set('replay_step', String(params.replay_step));
    }
    if (params.severity_override !== null && params.severity_override !== undefined) {
      q.set('severity_override', String(params.severity_override));
    }
    return requestJson<FloodMapResponse>(`${API_BASE}/flood/map?${q.toString()}`);
  },

  getHistory: (basin_id?: string) => {
    const q = basin_id ? `?basin_id=${encodeURIComponent(basin_id)}` : '';
    return requestJson<HistoricalEventItem[]>(`${API_BASE}/flood/history${q}`);
  },

  predictRisk: (payload: FloodPredictRequest) =>
    requestJson<FloodPredictResponse>(`${API_BASE}/flood/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  segmentBasin: (payload: {
    basin_id?: string;
    event_id?: string | null;
    severity_factor?: number;
    architecture: 'unet' | 'deeplabv3+';
  }) =>
    requestJson<SegmentResponse>(`${API_BASE}/flood/segment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  segmentUpload: async (file: File, architecture: 'unet' | 'deeplabv3+') => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('architecture', architecture);
    return requestJson<SegmentResponse>(`${API_BASE}/flood/segment/upload`, {
      method: 'POST',
      body: fd,
    });
  },

  geocode: (query: string) =>
    requestJson<GeocodeResult[]>(`${API_BASE}/geocode?q=${encodeURIComponent(query)}`),
};
