export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type BasemapId = 'satellite' | 'topo' | 'dark' | 'street';
export type WorkspaceTab = 'overview' | 'weather' | 'satellite' | 'predict' | 'replay';

export interface BasinSummary {
  id: string;
  name: string;
  short_name: string;
  state: string;
  river_name: string;
  center_lat: number;
  center_lon: number;
  default_zoom: number;
  default_pitch: number;
  default_bearing: number;
  bbox: [number, number, number, number];
  elevation_m: number;
  danger_level_m: number;
  warning_level_m: number;
  base_discharge_m3s: number;
  population_est: number;
  area_km2: number;
  river_line: [number, number][];
  description: string;
  featured_event_id: string;
  current_risk_level: RiskLevel;
  current_risk_score: number;
}

export interface InfrastructureAsset {
  id: string;
  name: string;
  asset_type: 'hospital' | 'bridge' | 'shelter' | 'substation' | 'embankment' | 'airport' | 'waterworks';
  lat: number;
  lon: number;
  elevation_m: number;
  criticality: 'high' | 'medium';
  status: 'safe' | 'watch' | 'at_risk';
  estimated_depth_m: number;
  notes: string;
}

export interface GaugeStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  warning_level_m: number;
  danger_level_m: number;
  current_level_m: number;
  discharge_m3s: number;
  trend: 'rising' | 'steady' | 'falling';
}

export interface DailyForecastPoint {
  date: string;
  rainfall_mm: number;
  rainfall_prob_pct: number;
  temp_max_c: number;
  temp_min_c: number;
  wind_max_kmh: number;
  et0_mm: number | null;
  river_discharge_m3s: number | null;
  river_discharge_max_m3s: number | null;
  soil_moisture: number | null;
}

export interface HourlyRainfallPoint {
  time: string;
  rainfall_mm: number;
  precipitation_prob_pct: number;
  humidity_pct: number;
  soil_moisture: number;
  wind_kmh: number;
  temperature_c: number;
}

export interface WeatherResponse {
  basin_id: string | null;
  location_name: string;
  lat: number;
  lon: number;
  elevation_m: number;
  timestamp_utc: string;
  source: 'live' | 'cached' | 'fallback';
  source_label: string;
  glofas_source: 'live' | 'cached' | 'fallback';
  current: {
    temperature_c: number;
    humidity_pct: number;
    precipitation_mm: number;
    wind_kmh: number;
    pressure_hpa: number;
    soil_moisture: number;
    river_discharge_m3s: number;
  };
  indices: {
    rainfall_24h_mm: number;
    rainfall_72h_mm: number;
    rainfall_7d_mm: number;
    max_hourly_mm: number;
    soil_saturation_pct: number;
    runoff_potential_index: number;
    discharge_ratio: number;
  };
  hourly_24h: HourlyRainfallPoint[];
  daily_7d: DailyForecastPoint[];
  rainfall_pattern: string;
  advisory_note: string;
  disclaimer: string;
}

export interface FloodPredictRequest {
  lat: number;
  lon: number;
  basin_id?: string | null;
  rainfall_mm_24h: number;
  antecedent_rain_72h_mm: number;
  elevation_m: number;
  slope_deg: number;
  dist_to_river_km: number;
  river_discharge_m3s: number;
  soil_saturation_pct: number;
  historical_flood_freq: number;
  impervious_surface_pct: number;
  model: 'ensemble' | 'xgboost' | 'random_forest';
}

export interface FeatureContribution {
  feature: string;
  label: string;
  value: number;
  importance: number;
  impact_direction: 'increases_risk' | 'reduces_risk';
}

export interface FloodPredictResponse {
  request_id: string;
  timestamp_utc: string;
  basin_id: string | null;
  lat: number;
  lon: number;
  model_used: string;
  risk_probability: number;
  risk_score: number;
  risk_level: RiskLevel;
  confidence_pct: number;
  estimated_depth_m: number;
  estimated_affected_area_km2: number;
  estimated_exposed_population: number;
  model_comparison: Record<string, number>;
  feature_contributions: FeatureContribution[];
  assessment_summary: string;
  recommended_actions: string[];
  disclaimer: string;
}

export interface SegmentationMetrics {
  iou: number;
  f1_score: number;
  precision: number;
  recall: number;
  accuracy: number;
  false_alarm_rate: number;
  tp_pixels: number;
  fp_pixels: number;
  fn_pixels: number;
  tn_pixels: number;
}

export interface SegmentResponse {
  job_id: string;
  timestamp_utc: string;
  basin_id: string | null;
  event_id: string | null;
  architecture: string;
  engine_note: string;
  source: string;
  source_label: string;
  image_width: number;
  image_height: number;
  water_coverage_pct: number;
  predicted_flood_area_km2: number;
  reference_flood_area_km2: number | null;
  mean_confidence: number;
  processing_ms: number;
  sar_preview_data_url: string;
  optical_preview_data_url: string | null;
  predicted_mask_data_url: string;
  reference_mask_data_url: string | null;
  overlay_data_url: string;
  error_map_data_url: string | null;
  metrics: SegmentationMetrics | null;
  bbox: [number, number, number, number] | null;
  disclaimer: string;
}

export interface FloodMapResponse {
  basin_id: string;
  event_id: string | null;
  layer_mode: 'current' | 'historical' | 'predicted' | 'reference';
  timestamp_utc: string;
  replay_step: number | null;
  replay_label: string | null;
  severity_factor: number;
  bbox: [number, number, number, number];
  source_label: string;
  depth_raster_data_url: string;
  sar_raster_data_url: string;
  error_raster_data_url: string;
  reference_raster_data_url: string;
  flood_geojson: GeoJSON.FeatureCollection;
  reference_geojson: GeoJSON.FeatureCollection;
  river_geojson: GeoJSON.FeatureCollection;
  gauges: GaugeStation[];
  infrastructure: InfrastructureAsset[];
  summary: {
    affected_area_km2: number;
    predicted_area_km2: number;
    reference_area_km2: number;
    max_depth_m: number;
    mean_depth_m: number;
    exposed_population: number;
    at_risk_assets: number;
    watch_assets: number;
    total_assets: number;
    iou: number;
    f1_score: number;
    precision: number;
    recall: number;
    false_alarm_rate: number;
    tp_pixels: number;
    fp_pixels: number;
    fn_pixels: number;
    tn_pixels: number;
  };
  disclaimer: string;
}

export interface HistoricalReplayFrame {
  step: number;
  label: string;
  timestamp_utc: string;
  rainfall_mm_hr: number;
  discharge_m3s: number;
  severity_factor: number;
  predicted_area_km2: number;
  reference_area_km2: number;
  iou: number;
  f1_score: number;
  exposed_population: number;
}

export interface HistoricalEventItem {
  id: string;
  basin_id: string;
  basin_name: string;
  river_name: string;
  title: string;
  event_date: string;
  peak_date: string;
  severity: RiskLevel;
  peak_rainfall_mm_24h: number;
  peak_discharge_m3s: number;
  affected_area_km2: number;
  reference_area_km2: number;
  affected_population: number;
  iou_score: number;
  f1_score: number;
  precision: number;
  recall: number;
  false_alarm_rate: number;
  source_label: string;
  summary: string;
  frames: HistoricalReplayFrame[];
}

export interface AlertItem {
  id: string;
  basin_id: string;
  basin_name: string;
  severity: RiskLevel;
  title: string;
  message: string;
  metric_label: string;
  timestamp_utc: string;
  is_demo: boolean;
}

export interface GeocodeResult {
  name: string;
  admin1: string | null;
  country: string | null;
  lat: number;
  lon: number;
  elevation_m: number | null;
}

export interface ModelMetricsResponse {
  trained_at_utc?: string;
  dataset_note?: string;
  train_samples?: number;
  test_samples?: number;
  positive_rate?: number;
  risk_models?: Record<
    string,
    {
      accuracy: number;
      precision: number;
      recall: number;
      f1_score: number;
      roc_auc: number;
      false_alarm_rate: number;
      confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
    }
  >;
  feature_importance?: { feature: string; label: string; importance: number }[];
  segmentation_benchmark?: {
    dataset_note: string;
    mean_iou: number;
    mean_f1: number;
    mean_precision: number;
    mean_recall: number;
    mean_false_alarm_rate: number;
    per_event: {
      event_id: string;
      basin_id: string;
      title: string;
      iou: number;
      f1_score: number;
      precision: number;
      recall: number;
      false_alarm_rate: number;
    }[];
  };
  disclaimer: string;
}

export interface MapLayerVisibility {
  floodDepth: boolean;
  floodContours: boolean;
  sarOverlay: boolean;
  referenceMask: boolean;
  errorMap: boolean;
  riverFlow: boolean;
  gauges: boolean;
  infrastructure: boolean;
  terrain3D: boolean;
  labelsOverlay: boolean;
  roadsOverlay: boolean;
}

export interface ProbeState {
  lat: number;
  lon: number;
  loading: boolean;
  weather: WeatherResponse | null;
  prediction: FloodPredictResponse | null;
  error?: string | null;
}
