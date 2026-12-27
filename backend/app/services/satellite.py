"""Module 2 — Satellite Intelligence & Flood Extent Segmentation Service."""

from __future__ import annotations

import base64
import io
import time
import uuid
from datetime import datetime, timezone
from typing import Any

import cv2
import numpy as np
from PIL import Image

from app.config import PROTOTYPE_DISCLAIMER
from app.data.historical_events import get_event
from app.data.regions import get_basin
from app.data.terrain_synth import generate_basin_fields
from app.db import log_segmentation
from app.ml.unet import TORCH_AVAILABLE, segment_sar_multiscale, segment_uploaded_rgb_or_gray
from app.services.geospatial import render_error_map_raster, render_reference_raster, render_sar_raster


def _png_url(arr: np.ndarray, mode: str = "RGB") -> str:
    img = Image.fromarray(arr, mode=mode)
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return f"data:image/png;base64,{base64.b64encode(buf.getvalue()).decode('ascii')}"


def compute_segmentation_metrics(pred: np.ndarray, ref: np.ndarray) -> dict[str, Any]:
    pred_b = pred.astype(bool)
    ref_b = ref.astype(bool)
    tp = int(np.sum(pred_b & ref_b))
    fp = int(np.sum(pred_b & (~ref_b)))
    fn = int(np.sum((~pred_b) & ref_b))
    tn = int(np.sum((~pred_b) & (~ref_b)))

    iou = tp / max(tp + fp + fn, 1)
    precision = tp / max(tp + fp, 1)
    recall = tp / max(tp + fn, 1)
    f1 = (2 * tp) / max(2 * tp + fp + fn, 1)
    acc = (tp + tn) / max(tp + tn + fp + fn, 1)
    far = fp / max(fp + tn, 1)

    return {
        "iou": round(float(iou), 4),
        "f1_score": round(float(f1), 4),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "accuracy": round(float(acc), 4),
        "false_alarm_rate": round(float(far), 4),
        "tp_pixels": tp,
        "fp_pixels": fp,
        "fn_pixels": fn,
        "tn_pixels": tn,
    }


def _render_mask_preview(mask: np.ndarray, rgb_color: tuple[int, int, int]) -> str:
    h, w = mask.shape
    canvas = np.full((h, w, 3), 10, dtype=np.uint8)
    canvas[mask] = np.array(rgb_color, dtype=np.uint8)
    return _png_url(canvas, mode="RGB")


def _render_overlay_preview(base_gray_or_bgr: np.ndarray, pred_mask: np.ndarray) -> str:
    if base_gray_or_bgr.ndim == 2:
        norm = np.clip((base_gray_or_bgr + 23.0) / 20.0 * 255.0, 0, 255).astype(np.uint8)
        rgb = np.stack([norm, norm, norm], axis=-1)
    else:
        rgb = cv2.cvtColor(base_gray_or_bgr, cv2.COLOR_BGR2RGB).copy()

    tint = np.array([14, 165, 233], dtype=np.float32)
    rgb_f = rgb.astype(np.float32)
    rgb_f[pred_mask] = rgb_f[pred_mask] * 0.42 + tint * 0.58

    # Bright cyan edge contour around segmented floodwater
    edges = cv2.Canny((pred_mask.astype(np.uint8) * 255), 100, 200) > 0
    rgb_f[edges] = np.array([125, 249, 255], dtype=np.float32)
    return _png_url(np.clip(rgb_f, 0, 255).astype(np.uint8), mode="RGB")


def run_basin_segmentation(
    basin_id: str | None = None,
    event_id: str | None = None,
    severity_factor: float | None = None,
    architecture: str = "unet",
    size: int = 256,
) -> dict[str, Any]:
    t0 = time.perf_counter()
    event = get_event(event_id)
    basin = get_basin(event["basin_id"] if event else basin_id)
    sev = severity_factor if severity_factor is not None else (0.94 if event else 0.72)

    fields = generate_basin_fields(basin, severity_factor=sev, size=size, event_id=event_id)
    pred_mask, prob_map = segment_sar_multiscale(
        fields["sar_vv_db"], fields["sar_vh_db"], architecture=architecture
    )
    ref_mask = fields["reference_mask"]
    metrics = compute_segmentation_metrics(pred_mask, ref_mask)

    px_area = fields["pixel_area_km2"]
    pred_area = float(np.sum(pred_mask) * px_area)
    ref_area = float(np.sum(ref_mask) * px_area)
    coverage_pct = float(np.mean(pred_mask) * 100.0)
    mean_conf = float(np.mean(np.where(pred_mask, prob_map, 1.0 - prob_map)) * 100.0)
    proc_ms = (time.perf_counter() - t0) * 1000.0

    job_id = f"seg_{uuid.uuid4().hex[:10]}"
    ts = datetime.now(timezone.utc).isoformat()
    arch_label = "DeepLabV3+ (ASPP Context Bridge)" if architecture.lower().startswith("deeplab") else "U-Net (Encoder-Decoder Bridge)"
    engine_note = (
        "PyTorch FloodUNet class loaded; running calibrated CPU SAR bridge (no .pt checkpoint configured)."
        if TORCH_AVAILABLE
        else "Running calibrated Lee-filter + multi-scale OpenCV/SciPy SAR segmentation bridge."
    )
    source_label = "Synthetic Sen1Floods11-format Sentinel-1 VV/VH chip (Demo)"

    log_segmentation(
        job_id,
        basin["id"],
        event["id"] if event else None,
        arch_label,
        round(coverage_pct, 2),
        round(pred_area, 2),
        metrics["iou"],
        metrics["f1_score"],
        source_label,
        ts,
    )

    return {
        "job_id": job_id,
        "timestamp_utc": ts,
        "basin_id": basin["id"],
        "event_id": event["id"] if event else None,
        "architecture": arch_label,
        "engine_note": engine_note,
        "source": "synthetic",
        "source_label": source_label,
        "image_width": size,
        "image_height": size,
        "water_coverage_pct": round(coverage_pct, 2),
        "predicted_flood_area_km2": round(pred_area, 2),
        "reference_flood_area_km2": round(ref_area, 2),
        "mean_confidence": round(mean_conf, 1),
        "processing_ms": round(proc_ms, 1),
        "sar_preview_data_url": render_sar_raster(fields["sar_vv_db"], alpha_boost=1.0),
        "optical_preview_data_url": None,
        "predicted_mask_data_url": _render_mask_preview(pred_mask, (14, 165, 233)),
        "reference_mask_data_url": _render_mask_preview(ref_mask, (16, 185, 129)),
        "overlay_data_url": _render_overlay_preview(fields["sar_vv_db"], pred_mask),
        "error_map_data_url": render_error_map_raster(pred_mask, ref_mask),
        "metrics": metrics,
        "bbox": basin["bbox"],
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }


def run_uploaded_segmentation(
    img_bytes: bytes,
    filename: str,
    architecture: str = "unet",
) -> dict[str, Any]:
    t0 = time.perf_counter()
    res = segment_uploaded_rgb_or_gray(img_bytes, architecture=architecture)
    pred_mask = res["pred_mask"]
    prob_map = res["prob_map"]
    bgr = res["bgr"]
    h, w = pred_mask.shape

    coverage_pct = float(np.mean(pred_mask) * 100.0)
    # Assume typical Sentinel-1 chip footprint (~10m GSD) for area estimation when un-georeferenced
    est_area_km2 = float(np.sum(pred_mask) * 0.0004)
    mean_conf = float(np.mean(np.where(pred_mask, prob_map, 1.0 - prob_map)) * 100.0)
    proc_ms = (time.perf_counter() - t0) * 1000.0

    job_id = f"seg_{uuid.uuid4().hex[:10]}"
    ts = datetime.now(timezone.utc).isoformat()
    arch_label = "DeepLabV3+ (ASPP Context Bridge)" if architecture.lower().startswith("deeplab") else "U-Net (Encoder-Decoder Bridge)"
    kind = "Optical RGB" if res["is_optical"] else "SAR Grayscale"
    source_label = f"Uploaded {kind}: {filename} (un-georeferenced estimate)"

    log_segmentation(job_id, None, None, arch_label, round(coverage_pct, 2), round(est_area_km2, 2), None, None, source_label, ts)

    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    return {
        "job_id": job_id,
        "timestamp_utc": ts,
        "basin_id": None,
        "event_id": None,
        "architecture": arch_label,
        "engine_note": f"Detected {kind} input ({w}x{h}px). Area assumes nominal 20m/px chip resolution without GeoTIFF CRS.",
        "source": "uploaded",
        "source_label": source_label,
        "image_width": w,
        "image_height": h,
        "water_coverage_pct": round(coverage_pct, 2),
        "predicted_flood_area_km2": round(est_area_km2, 2),
        "reference_flood_area_km2": None,
        "mean_confidence": round(mean_conf, 1),
        "processing_ms": round(proc_ms, 1),
        "sar_preview_data_url": _png_url(rgb, mode="RGB"),
        "optical_preview_data_url": _png_url(rgb, mode="RGB") if res["is_optical"] else None,
        "predicted_mask_data_url": _render_mask_preview(pred_mask, (14, 165, 233)),
        "reference_mask_data_url": None,
        "overlay_data_url": _render_overlay_preview(bgr, pred_mask),
        "error_map_data_url": None,
        "metrics": None,
        "bbox": None,
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }
