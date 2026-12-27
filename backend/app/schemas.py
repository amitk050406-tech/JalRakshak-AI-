from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field

RiskLevel = Literal["Low", "Moderate", "High", "Critical"]
DataSourceKind = Literal["live", "cached", "fallback", "synthetic", "uploaded"]


class InfrastructureAsset(BaseModel):
    id: str
    name: str
    asset_type: Literal["hospital", "bridge", "shelter", "substation", "embankment", "airport", "waterworks"]
    lat: float
    lon: float
    elevation_m: float
    criticality: Literal["high", "medium"] = "high"
    status: Literal["safe", "watch", "at_risk"] = "safe"
    estimated_depth_m: float = 0.0
    notes: str = ""


class GaugeStation(BaseModel):
    id: str
    name: str
    lat: float
    lon: float
    warning_level_m: float
    danger_level_m: float
    current_level_m: float
    discharge_m3s: float
    trend: Literal["rising", "steady", "falling"]


class BasinSummary(BaseModel):
    id: str
    name: str
    short_name: str
    state: str
    river_name: str
    center_lat: float
    center_lon: float
    default_zoom: float
    default_pitch: float
    default_bearing: float
    bbox: list[float] = Field(..., description="[west, south, east, north]")
    elevation_m: float
    danger_level_m: float
    warning_level_m: float
    base_discharge_m3s: float
    population_est: int
    area_km2: float
    river_line: list[list[float]]
    description: str
    featured_event_id: str
    current_risk_level: RiskLevel
    current_risk_score: float


class DailyForecastPoint(BaseModel):
    date: str
    rainfall_mm: float
    rainfall_prob_pct: float
    temp_max_c: float
    temp_min_c: float
    wind_max_kmh: float
    et0_mm: float | None = None
    river_discharge_m3s: float | None = None
    river_discharge_max_m3s: float | None = None
    soil_moisture: float | None = None


class HourlyRainfallPoint(BaseModel):
    time: str
    rainfall_mm: float
    precipitation_prob_pct: float
    humidity_pct: float
    soil_moisture: float
    wind_kmh: float
    temperature_c: float


class WeatherResponse(BaseModel):
    basin_id: str | None = None
    location_name: str
    lat: float
    lon: float
    elevation_m: float
    timestamp_utc: str
    source: DataSourceKind
    source_label: str
    glofas_source: DataSourceKind
    current: dict[str, Any]
    indices: dict[str, float]
    hourly_24h: list[HourlyRainfallPoint]
    daily_7d: list[DailyForecastPoint]
    rainfall_pattern: str
    advisory_note: str
    disclaimer: str


class FloodPredictRequest(BaseModel):
    lat: float = Field(26.185, ge=-90, le=90)
    lon: float = Field(91.745, ge=-180, le=180)
    basin_id: str | None = None
    rainfall_mm_24h: float = Field(92.0, ge=0, le=800)
    antecedent_rain_72h_mm: float = Field(185.0, ge=0, le=1500)
    elevation_m: float = Field(54.0, ge=-50, le=6000)
    slope_deg: float = Field(1.6, ge=0, le=60)
    dist_to_river_km: float = Field(1.4, ge=0, le=100)
    river_discharge_m3s: float = Field(18500.0, ge=0, le=180000)
    soil_saturation_pct: float = Field(82.0, ge=0, le=100)
    historical_flood_freq: float = Field(0.68, ge=0, le=1)
    impervious_surface_pct: float = Field(42.0, ge=0, le=100)
    model: Literal["ensemble", "xgboost", "random_forest"] = "ensemble"


class FeatureContribution(BaseModel):
    feature: str
    label: str
    value: float
    importance: float
    impact_direction: Literal["increases_risk", "reduces_risk"]


class FloodPredictResponse(BaseModel):
    request_id: str
    timestamp_utc: str
    basin_id: str | None = None
    lat: float
    lon: float
    model_used: str
    risk_probability: float
    risk_score: float
    risk_level: RiskLevel
    confidence_pct: float
    estimated_depth_m: float
    estimated_affected_area_km2: float
    estimated_exposed_population: int
    model_comparison: dict[str, float]
    feature_contributions: list[FeatureContribution]
    assessment_summary: str
    recommended_actions: list[str]
    disclaimer: str


class SegmentationMetrics(BaseModel):
    iou: float
    f1_score: float
    precision: float
    recall: float
    accuracy: float
    false_alarm_rate: float
    tp_pixels: int
    fp_pixels: int
    fn_pixels: int
    tn_pixels: int


class SegmentResponse(BaseModel):
    job_id: str
    timestamp_utc: str
    basin_id: str | None = None
    event_id: str | None = None
    architecture: str
    engine_note: str
    source: DataSourceKind
    source_label: str
    image_width: int
    image_height: int
    water_coverage_pct: float
    predicted_flood_area_km2: float
    reference_flood_area_km2: float | None = None
    mean_confidence: float
    processing_ms: float
    sar_preview_data_url: str
    optical_preview_data_url: str | None = None
    predicted_mask_data_url: str
    reference_mask_data_url: str | None = None
    overlay_data_url: str
    error_map_data_url: str | None = None
    metrics: SegmentationMetrics | None = None
    bbox: list[float] | None = None
    disclaimer: str


class FloodMapResponse(BaseModel):
    basin_id: str
    event_id: str | None = None
    layer_mode: Literal["current", "historical", "predicted", "reference"]
    timestamp_utc: str
    replay_step: int | None = None
    replay_label: str | None = None
    severity_factor: float
    bbox: list[float]
    source_label: str
    depth_raster_data_url: str
    sar_raster_data_url: str
    error_raster_data_url: str
    reference_raster_data_url: str
    flood_geojson: dict[str, Any]
    reference_geojson: dict[str, Any]
    river_geojson: dict[str, Any]
    gauges: list[GaugeStation]
    infrastructure: list[InfrastructureAsset]
    summary: dict[str, Any]
    disclaimer: str


class HistoricalReplayFrame(BaseModel):
    step: int
    label: str
    timestamp_utc: str
    rainfall_mm_hr: float
    discharge_m3s: float
    severity_factor: float
    predicted_area_km2: float
    reference_area_km2: float
    iou: float
    f1_score: float
    exposed_population: int


class HistoricalEventItem(BaseModel):
    id: str
    basin_id: str
    basin_name: str
    river_name: str
    title: str
    event_date: str
    peak_date: str
    severity: RiskLevel
    peak_rainfall_mm_24h: float
    peak_discharge_m3s: float
    affected_area_km2: float
    reference_area_km2: float
    affected_population: int
    iou_score: float
    f1_score: float
    precision: float
    recall: float
    false_alarm_rate: float
    source_label: str
    summary: str
    frames: list[HistoricalReplayFrame]


class AlertItem(BaseModel):
    id: str
    basin_id: str
    basin_name: str
    severity: RiskLevel
    title: str
    message: str
    metric_label: str
    timestamp_utc: str
    is_demo: bool = True


class GeocodeResult(BaseModel):
    name: str
    admin1: str | None = None
    country: str | None = None
    lat: float
    lon: float
    elevation_m: float | None = None
