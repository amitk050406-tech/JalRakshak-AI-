from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field

from app.config import PROTOTYPE_DISCLAIMER
from app.data.historical_events import get_event, list_events
from app.data.regions import DEFAULT_BASIN_ID, get_basin
from app.data.terrain_synth import generate_basin_fields
from app.ml.unet import segment_sar_multiscale
from app.schemas import (
    FloodMapResponse,
    FloodPredictRequest,
    FloodPredictResponse,
    HistoricalEventItem,
    SegmentResponse,
)
from app.services.geospatial import (
    build_depth_geojson,
    build_mask_geojson,
    build_river_geojson,
    evaluate_infrastructure_exposure,
    render_depth_raster,
    render_error_map_raster,
    render_reference_raster,
    render_sar_raster,
)
from app.services.risk_model import risk_service
from app.services.satellite import (
    compute_segmentation_metrics,
    run_basin_segmentation,
    run_uploaded_segmentation,
)

router = APIRouter(prefix="/api/v1/flood", tags=["Flood Prediction & Mapping"])


class SegmentRequest(BaseModel):
    basin_id: str | None = Field(DEFAULT_BASIN_ID)
    event_id: str | None = None
    severity_factor: float | None = Field(None, ge=0.1, le=1.25)
    architecture: Literal["unet", "deeplabv3+"] = "unet"


@router.post("/predict", response_model=FloodPredictResponse)
def predict_flood_risk(payload: FloodPredictRequest) -> FloodPredictResponse:
    result = risk_service.predict(payload.model_dump())
    return FloodPredictResponse(**result)


@router.post("/segment", response_model=SegmentResponse)
def segment_flood_extent(payload: SegmentRequest) -> SegmentResponse:
    result = run_basin_segmentation(
        basin_id=payload.basin_id,
        event_id=payload.event_id,
        severity_factor=payload.severity_factor,
        architecture=payload.architecture,
        size=256,
    )
    return SegmentResponse(**result)


@router.post("/segment/upload", response_model=SegmentResponse)
async def segment_uploaded_imagery(
    file: UploadFile = File(...),
    architecture: Literal["unet", "deeplabv3+"] = Form("unet"),
) -> SegmentResponse:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image exceeds 10 MB limit.")
    try:
        result = run_uploaded_segmentation(raw, file.filename or "image.png", architecture=architecture)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return SegmentResponse(**result)


@router.get("/map", response_model=FloodMapResponse)
def get_flood_map(
    basin_id: str = Query(DEFAULT_BASIN_ID),
    event_id: str | None = Query(None),
    layer_mode: Literal["current", "historical", "predicted", "reference"] = Query("current"),
    replay_step: int | None = Query(None, ge=0, le=10),
    severity_override: float | None = Query(None, ge=0.1, le=1.25),
) -> FloodMapResponse:
    event = get_event(event_id)
    basin = get_basin(event["basin_id"] if event else basin_id)

    ts = datetime.now(timezone.utc).isoformat()
    replay_label = None
    severity = 0.72
    if basin["current_risk_level"] == "Critical":
        severity = 0.84
    elif basin["current_risk_level"] == "High":
        severity = 0.72
    elif basin["current_risk_level"] == "Moderate":
        severity = 0.50
    else:
        severity = 0.30

    if event:
        frames = event["frames"]
        idx = replay_step if (replay_step is not None and replay_step < len(frames)) else len(frames) - 2
        idx = max(0, min(idx, len(frames) - 1))
        frame = frames[idx]
        severity = float(frame["severity_factor"])
        replay_step = idx
        replay_label = frame["label"]
        ts = frame["timestamp_utc"]

    if severity_override is not None:
        severity = float(severity_override)

    fields = generate_basin_fields(basin, severity_factor=severity, size=224, event_id=event["id"] if event else None)
    depth_m = fields["depth_m"]
    ref_mask = fields["reference_mask"]
    pred_mask, _ = segment_sar_multiscale(fields["sar_vv_db"], fields["sar_vh_db"], architecture="unet")
    seg_metrics = compute_segmentation_metrics(pred_mask, ref_mask)

    px_area = fields["pixel_area_km2"]
    flood_mask = depth_m >= 0.15
    affected_area_km2 = float(np.sum(flood_mask) * px_area)
    pred_area_km2 = float(np.sum(pred_mask) * px_area)
    ref_area_km2 = float(np.sum(ref_mask) * px_area)
    max_depth = float(np.max(depth_m))
    mean_depth = float(np.mean(depth_m[flood_mask])) if np.any(flood_mask) else 0.0

    infra = evaluate_infrastructure_exposure(basin, depth_m)
    at_risk_infra = sum(1 for x in infra if x["status"] == "at_risk")
    watch_infra = sum(1 for x in infra if x["status"] == "watch")
    exposed_pop = int(round((affected_area_km2 / max(basin["area_km2"], 1.0)) * basin["population_est"] * (0.48 + 0.52 * min(1.0, severity))))

    gauges = []
    for g in basin.get("gauges", []):
        delta = (severity - 0.65) * 1.4
        lvl = round(max(g["warning_level_m"] - 1.4, g["current_level_m"] + delta), 2)
        q = round(max(120.0, g["discharge_m3s"] * (0.55 + 0.72 * severity)), 0)
        trend = "rising" if severity >= 0.72 else ("steady" if severity >= 0.45 else "falling")
        gauges.append({**g, "current_level_m": lvl, "discharge_m3s": q, "trend": trend})

    depth_geojson = build_depth_geojson(depth_m, basin["bbox"], px_area)
    ref_geojson = build_mask_geojson(ref_mask, basin["bbox"], "Reference Flood Extent", "#10b981")
    river_geojson = build_river_geojson(basin)

    source_label = (
        f"Historical Replay ({event['title']}) · DEM-aligned model + Synthetic SAR"
        if event
        else "Real-time basin geometry · DEM-aligned modeled inundation (Demo)"
    )

    return FloodMapResponse(
        basin_id=basin["id"],
        event_id=event["id"] if event else None,
        layer_mode=layer_mode,
        timestamp_utc=ts,
        replay_step=replay_step,
        replay_label=replay_label,
        severity_factor=round(severity, 2),
        bbox=basin["bbox"],
        source_label=source_label,
        depth_raster_data_url=render_depth_raster(depth_m, upscale=2),
        sar_raster_data_url=render_sar_raster(fields["sar_vv_db"], alpha_boost=0.86),
        error_raster_data_url=render_error_map_raster(pred_mask, ref_mask),
        reference_raster_data_url=render_reference_raster(ref_mask),
        flood_geojson=depth_geojson,
        reference_geojson=ref_geojson,
        river_geojson=river_geojson,
        gauges=gauges,
        infrastructure=infra,
        summary={
            "affected_area_km2": round(affected_area_km2, 1),
            "predicted_area_km2": round(pred_area_km2, 1),
            "reference_area_km2": round(ref_area_km2, 1),
            "max_depth_m": round(max_depth, 2),
            "mean_depth_m": round(mean_depth, 2),
            "exposed_population": exposed_pop,
            "at_risk_assets": at_risk_infra,
            "watch_assets": watch_infra,
            "total_assets": len(infra),
            "iou": seg_metrics["iou"],
            "f1_score": seg_metrics["f1_score"],
            "precision": seg_metrics["precision"],
            "recall": seg_metrics["recall"],
            "false_alarm_rate": seg_metrics["false_alarm_rate"],
            "tp_pixels": seg_metrics["tp_pixels"],
            "fp_pixels": seg_metrics["fp_pixels"],
            "fn_pixels": seg_metrics["fn_pixels"],
            "tn_pixels": seg_metrics["tn_pixels"],
        },
        disclaimer=PROTOTYPE_DISCLAIMER,
    )


@router.get("/history", response_model=list[HistoricalEventItem])
def get_flood_history(basin_id: str | None = Query(None)) -> list[HistoricalEventItem]:
    events = list_events(basin_id=basin_id)
    return [HistoricalEventItem(**e) for e in events]
