"""Geospatial vectorization, bathymetric depth PNG rendering & exposure analysis.

Converts numpy flood depth grids into:
1. Smooth contoured GeoJSON MultiPolygon/Polygon FeatureCollections (via skimage marching squares + shapely simplify)
2. High-resolution RGBA raster PNG data URLs draped onto MapLibre 3D terrain
3. Sentinel-1 SAR backscatter grayscale PNG & confusion error-map overlays
4. Critical infrastructure impact & affected-area / population estimates
"""

from __future__ import annotations

import base64
import io
from typing import Any

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from shapely.geometry import Polygon, mapping
from skimage import measure

from app.data.terrain_synth import sample_depth_at_point

DEPTH_BANDS = [
    {"id": "shallow", "label": "Shallow (0.15–0.6m)", "min_m": 0.15, "max_m": 0.60, "color": "#38bdf8", "order": 1},
    {"id": "moderate", "label": "Moderate (0.6–1.5m)", "min_m": 0.60, "max_m": 1.50, "color": "#0284c7", "order": 2},
    {"id": "deep", "label": "Deep (1.5–3.0m)", "min_m": 1.50, "max_m": 3.00, "color": "#1d4ed8", "order": 3},
    {"id": "severe", "label": "Severe (>3.0m)", "min_m": 3.00, "max_m": 8.00, "color": "#312e81", "order": 4},
]


def _encode_png_data_url(rgba: np.ndarray) -> str:
    img = Image.fromarray(rgba, mode="RGBA")
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def render_depth_raster(depth_m: np.ndarray, upscale: int = 2) -> str:
    """Render a realistic bathymetric flood-water RGBA PNG with smooth depth transitions & soft shoreline alpha."""
    d = depth_m.astype(np.float32)
    if upscale > 1:
        h, w = d.shape
        img_d = Image.fromarray(d, mode="F").resize((w * upscale, h * upscale), Image.Resampling.BILINEAR)
        d = np.array(img_d, dtype=np.float32)
        d = gaussian_filter(d, sigma=0.7)

    # Realistic satellite-draped bathymetric floodwater palette (translucent silt-teal -> ocean cerulean -> deep indigo)
    stops = np.array([0.00, 0.10, 0.35, 0.90, 1.90, 3.10, 4.60], dtype=np.float32)
    r_vals = np.array([56, 56, 14, 12, 16, 18, 12], dtype=np.float32)
    g_vals = np.array([189, 176, 148, 114, 82, 54, 34], dtype=np.float32)
    b_vals = np.array([224, 212, 198, 168, 152, 118, 86], dtype=np.float32)
    a_vals = np.array([0, 42, 108, 148, 176, 194, 206], dtype=np.float32)

    r = np.interp(d, stops, r_vals)
    g = np.interp(d, stops, g_vals)
    b = np.interp(d, stops, b_vals)
    a = np.interp(d, stops, a_vals)

    # Subtle natural shoreline sheen (delicate foam/wet edge, no heavy neon rim)
    shore = np.exp(-((d - 0.18) ** 2) / (2.0 * 0.04 ** 2))
    r = np.clip(r + shore * 34.0, 0, 255)
    g = np.clip(g + shore * 38.0, 0, 255)
    b = np.clip(b + shore * 28.0, 0, 255)
    a = np.where(d < 0.08, 0.0, np.clip(a + shore * 16.0, 0, 212))

    rgba = np.stack([r, g, b, a], axis=-1).astype(np.uint8)
    return _encode_png_data_url(rgba)


def render_sar_raster(sar_vv_db: np.ndarray, alpha_boost: float = 0.88) -> str:
    """Render Sentinel-1 VV dB backscatter (-24 dB dark water to -3 dB bright land/urban) as crisp radar PNG."""
    norm = np.clip((sar_vv_db + 23.0) / 20.0, 0.0, 1.0)
    # Slight S-curve contrast stretch matching SNAP/GEE Sentinel-1 visual inspection
    stretched = np.power(norm, 0.92)
    # Cool blue-slate radar tint so water reads effortlessly over terrain
    r = np.clip(stretched * 215.0 + 10.0, 0, 255)
    g = np.clip(stretched * 228.0 + 14.0, 0, 255)
    b = np.clip(stretched * 242.0 + 22.0, 0, 255)
    a = np.full_like(r, int(255 * alpha_boost))
    rgba = np.stack([r, g, b, a], axis=-1).astype(np.uint8)
    return _encode_png_data_url(rgba)


def render_reference_raster(reference_mask: np.ndarray) -> str:
    """Render reference water mask as crisp emerald-teal overlay for comparison."""
    h, w = reference_mask.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[reference_mask] = np.array([16, 185, 129, 175], dtype=np.uint8)
    return _encode_png_data_url(rgba)


def render_error_map_raster(pred_mask: np.ndarray, ref_mask: np.ndarray) -> str:
    """Render confusion map: TP = cyan-blue, FP = amber, FN = rose-red, TN = transparent."""
    h, w = pred_mask.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    tp = pred_mask & ref_mask
    fp = pred_mask & (~ref_mask)
    fn = (~pred_mask) & ref_mask
    rgba[tp] = np.array([14, 165, 233, 195], dtype=np.uint8)  # True Positive (sky blue)
    rgba[fp] = np.array([245, 158, 11, 225], dtype=np.uint8)  # False Positive (amber)
    rgba[fn] = np.array([244, 63, 94, 225], dtype=np.uint8)   # False Negative (rose)
    return _encode_png_data_url(rgba)


def vectorize_mask_to_geojson(
    field: np.ndarray,
    bbox: list[float],
    threshold: float,
    properties: dict[str, Any],
    min_points: int = 8,
    simplify_tol: float = 0.0007,
) -> list[dict[str, Any]]:
    """Extract clean simplified GeoJSON Polygon features above `threshold` using marching squares."""
    west, south, east, north = bbox
    h, w = field.shape
    padded = np.pad(field, 1, mode="constant", constant_values=0.0)
    contours = measure.find_contours(padded, level=threshold)
    features: list[dict[str, Any]] = []

    for c in contours:
        if len(c) < min_points:
            continue
        # Remove padding offset and map row/col -> lon/lat
        rows = np.clip(c[:, 0] - 1.0, 0.0, h - 1.0)
        cols = np.clip(c[:, 1] - 1.0, 0.0, w - 1.0)
        lons = west + (cols / (w - 1.0)) * (east - west)
        lats = north - (rows / (h - 1.0)) * (north - south)
        coords = list(zip(lons.tolist(), lats.tolist()))
        if coords[0] != coords[-1]:
            coords.append(coords[0])
        try:
            poly = Polygon(coords)
            if not poly.is_valid:
                poly = poly.buffer(0)
            if poly.is_empty or poly.area < 1.2e-6:
                continue
            simplified = poly.simplify(simplify_tol, preserve_topology=True)
            if simplified.is_empty:
                continue
            # Filter tiny speckles after simplify
            if simplified.geom_type == "Polygon" and simplified.area >= 1.2e-6:
                features.append(
                    {
                        "type": "Feature",
                        "properties": dict(properties),
                        "geometry": mapping(simplified),
                    }
                )
        except Exception:
            continue
    return features


def build_depth_geojson(depth_m: np.ndarray, bbox: list[float], pixel_area_km2: float) -> dict[str, Any]:
    features: list[dict[str, Any]] = []
    smoothed = gaussian_filter(depth_m.astype(np.float32), sigma=1.15)
    for band in DEPTH_BANDS:
        band_feats = vectorize_mask_to_geojson(
            smoothed,
            bbox,
            threshold=band["min_m"],
            properties={
                "depth_band": band["id"],
                "label": band["label"],
                "min_depth_m": band["min_m"],
                "max_depth_m": band["max_m"],
                "color": band["color"],
                "order": band["order"],
                "area_km2": round(float(np.sum((depth_m >= band["min_m"]) & (depth_m < band["max_m"])) * pixel_area_km2), 2),
            },
            simplify_tol=0.0008,
        )
        features.extend(band_feats)
    return {"type": "FeatureCollection", "features": features}


def build_mask_geojson(mask: np.ndarray, bbox: list[float], label: str, color: str) -> dict[str, Any]:
    smoothed = gaussian_filter(mask.astype(np.float32), sigma=0.9)
    feats = vectorize_mask_to_geojson(
        smoothed,
        bbox,
        threshold=0.5,
        properties={"label": label, "color": color},
        simplify_tol=0.0008,
    )
    return {"type": "FeatureCollection", "features": feats}


def build_river_geojson(basin: dict[str, Any]) -> dict[str, Any]:
    features = [
        {
            "type": "Feature",
            "properties": {"kind": "primary", "name": basin["river_name"]},
            "geometry": {"type": "LineString", "coordinates": basin["river_line"]},
        }
    ]
    for i, ch in enumerate(basin.get("secondary_channels", [])):
        features.append(
            {
                "type": "Feature",
                "properties": {"kind": "distributary", "name": f"Distributary {i + 1}"},
                "geometry": {"type": "LineString", "coordinates": ch},
            }
        )
    return {"type": "FeatureCollection", "features": features}


def evaluate_infrastructure_exposure(
    basin: dict[str, Any],
    depth_m: np.ndarray,
) -> list[dict[str, Any]]:
    evaluated = []
    for asset in basin.get("infrastructure", []):
        d = sample_depth_at_point(basin, depth_m, asset["lat"], asset["lon"])
        if d >= 0.45:
            status = "at_risk"
            note = f"Potential inundation (~{d:.2f} m modeled depth). Priority inspection recommended."
        elif d >= 0.12:
            status = "watch"
            note = f"Marginal runoff proximity (~{d:.2f} m edge depth). Verify embankment drainage."
        else:
            status = "safe"
            note = "Outside modeled flood envelope at current severity."
        evaluated.append(
            {
                **asset,
                "status": status,
                "estimated_depth_m": round(d, 2),
                "notes": note,
            }
        )
    return evaluated
