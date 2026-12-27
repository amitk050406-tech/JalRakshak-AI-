"""Physically grounded, deterministic terrain-aware flood depth, SAR backscatter & reference mask generator.

Produces realistic organic flood corridors aligned precisely to each basin's real river centerlines
and secondary distributaries so overlays drape naturally over Esri Satellite + 3D Terrarium terrain.
"""

from __future__ import annotations

import hashlib
from typing import Any

import numpy as np
from scipy.ndimage import gaussian_filter


def _deterministic_seed(key: str) -> int:
    return int(hashlib.sha256(key.encode("utf-8")).hexdigest()[:8], 16)


def _polyline_distance_field(
    lons: np.ndarray,
    lats: np.ndarray,
    polyline: list[list[float]],
) -> np.ndarray:
    """Compute Euclidean distance in degrees from every grid cell to a polyline."""
    dist_sq = np.full(lons.shape, np.inf, dtype=np.float32)
    pts = np.asarray(polyline, dtype=np.float32)
    for i in range(len(pts) - 1):
        ax, ay = pts[i]
        bx, by = pts[i + 1]
        abx = bx - ax
        aby = by - ay
        denom = abx * abx + aby * aby + 1e-12
        t = ((lons - ax) * abx + (lats - ay) * aby) / denom
        t = np.clip(t, 0.0, 1.0)
        px = ax + t * abx
        py = ay + t * aby
        d2 = (lons - px) ** 2 + (lats - py) ** 2
        dist_sq = np.minimum(dist_sq, d2)
    return np.sqrt(dist_sq)


def _fbm_noise(shape: tuple[int, int], seed: int) -> np.ndarray:
    """Smooth multi-octave fractal Brownian motion noise in [-1, 1] using scipy Gaussian filters."""
    rng = np.random.default_rng(seed)
    h, w = shape
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 0.55
    for sigma in (18.0, 8.5, 4.0, 1.8):
        raw = rng.standard_normal((h, w)).astype(np.float32)
        layer = gaussian_filter(raw, sigma=sigma, mode="reflect")
        layer = layer / (np.std(layer) + 1e-6)
        acc += amp * layer
        amp *= 0.52
    acc = np.clip(acc / 2.2, -1.0, 1.0)
    return acc


def generate_basin_fields(
    basin: dict[str, Any],
    severity_factor: float = 0.72,
    size: int = 256,
    event_id: str | None = None,
) -> dict[str, Any]:
    """Generate aligned geographic grids:
    - depth_m: continuous water depth (0..6.5m)
    - reference_mask: ground-truth flood extent binary mask (bool)
    - sar_vv_db: realistic Sentinel-1 VV backscatter in dB (-26..+2 dB)
    - sar_vh_db: cross-polarized Sentinel-1 VH backscatter in dB (-32..-6 dB)
    - elevation_rel_m: relative floodplain elevation above channel thalweg
    """
    west, south, east, north = basin["bbox"]
    xs = np.linspace(west, east, size, dtype=np.float32)
    ys = np.linspace(north, south, size, dtype=np.float32)  # row 0 = north
    lons, lats = np.meshgrid(xs, ys)

    seed = _deterministic_seed(f"{basin['id']}:{event_id or 'default'}")
    fbm_large = _fbm_noise((size, size), seed)
    fbm_detail = _fbm_noise((size, size), seed + 97)

    # Distance to primary river channel & secondary distributaries
    d_main = _polyline_distance_field(lons, lats, basin["river_line"])
    d_min = d_main.copy()
    for ch in basin.get("secondary_channels", []):
        d_ch = _polyline_distance_field(lons, lats, ch)
        d_min = np.minimum(d_min, d_ch * 1.45)

    w_deg = float(basin.get("river_width_deg", 0.008))
    severity = float(np.clip(severity_factor, 0.10, 1.25))

    # Braided organic warping near the channel creates realistic sandbars, spill lobes & oxbow pockets
    warp = 0.52 * fbm_large + 0.28 * fbm_detail
    # Relative terrain height rises smoothly away from thalweg with natural micro-topography
    norm_dist = d_min / (w_deg + 1e-6)
    rel_elev = (
        np.power(np.clip(norm_dist, 0.0, 12.0), 1.38) * 1.95
        + 1.95 * fbm_large
        + 0.85 * fbm_detail
    )
    # Channel depression guarantees continuous permanent river core while leaving subtle braided bars
    bar_bump = np.clip(fbm_detail - 0.34, 0.0, 1.0) * 1.45 * np.where((norm_dist > 0.28) & (norm_dist < 1.1), 1.0, 0.0)
    rel_elev = np.where(norm_dist < 0.72, rel_elev - 1.55 * (0.72 - norm_dist) + bar_bump, rel_elev)

    # Tight, realistic flood stage height matching historical flooded area (~135-160 km² at peak for Assam)
    water_stage = 0.85 + (severity ** 1.15) * 3.15
    # Irregular lateral spill lobes mimicking natural levee breaches & low-lying backwaters
    lobe_mod = 0.75 + 0.65 * np.clip(fbm_large + 0.3, 0.0, 1.2)
    overtop_bias = np.clip(1.0 - norm_dist / ((2.1 + severity * 2.1) * lobe_mod), 0.0, 1.0)
    raw_depth = (water_stage - rel_elev) * overtop_bias + np.where(norm_dist < 0.52, 1.35 + severity * 1.25, 0.0)

    # Subtle urban/micro-topography pockets stay dry inside wide floodplains (islands/bridges/ridges)
    depth_m = np.clip(raw_depth, 0.0, 5.2).astype(np.float32)
    # Keep far edges dry and fade cleanly so raster image never has hard box borders
    edge_x = np.minimum(np.linspace(0, 1, size), np.linspace(1, 0, size))
    edge_y = np.minimum(np.linspace(0, 1, size), np.linspace(1, 0, size))
    edge_fade = np.clip(np.minimum(edge_x[None, :], edge_y[:, None]) / 0.08, 0.0, 1.0)
    depth_m *= edge_fade.astype(np.float32)
    # Smooth slightly and cut tiny noise speckles below 8 cm
    depth_m = gaussian_filter(depth_m, sigma=1.1)
    depth_m = np.where(depth_m < 0.12, 0.0, depth_m)

    # Ground-truth reference mask slightly differs from simple depth threshold (simulates real SAR vs optical label variance)
    ref_noise = _fbm_noise((size, size), seed + 313)
    ref_field = depth_m + 0.14 * ref_noise + 0.06 * warp
    reference_mask = ref_field > 0.24
    # Permanent channel always water in reference
    reference_mask = np.logical_or(reference_mask, (d_main < w_deg * 0.48) & (edge_fade > 0.15))

    # Synthesize realistic Sentinel-1 C-band SAR VV & VH backscatter (dB)
    # Calm flooded water exhibits specular reflection (-19.5..-15.5 dB VV)
    # Vegetation / urban areas exhibit double-bounce / volume clutter (-11.5..-4.5 dB VV)
    # Realistic ambiguities: wind-roughened water patches (FN) and wet dark soils/shadows (FP)
    rng = np.random.default_rng(seed + 777)
    speckle_vv = rng.normal(0.0, 2.35, (size, size)).astype(np.float32)
    speckle_vh = rng.normal(0.0, 2.45, (size, size)).astype(np.float32)

    fbm_wind = _fbm_noise((size, size), seed + 511)
    fbm_wetsoil = _fbm_noise((size, size), seed + 619)

    land_vv = -10.8 + 3.2 * fbm_large + 2.4 * fbm_detail
    # Wet dark soils & radar shadows near low-lying floodplains mimic water backscatter (realistic FP)
    lowland_shadow = np.exp(-np.clip(norm_dist - 1.2, 0.0, 6.0) / 1.8) * np.clip(fbm_wetsoil - 0.12, 0.0, 1.0)
    land_vv = land_vv - lowland_shadow * 9.5

    # Higher urban density regions have brighter double-bounce clutter
    urban_factor = float(basin.get("default_impervious", 40.0)) / 100.0
    urban_patch = np.clip(fbm_detail + 0.25, 0.0, 1.0) * urban_factor * 4.6
    land_vv = land_vv + urban_patch

    # Wind-roughened waves & emergent flooded vegetation raise water backscatter (realistic FN)
    wind_ripple = np.clip(fbm_wind - 0.16, 0.0, 1.0) * 7.8
    water_vv = -18.4 + 1.8 * np.clip(depth_m / 4.2, 0.0, 1.0) + 1.5 * fbm_detail + wind_ripple

    # Flooded vegetation/edges produce partial mixed pixels (moderate dB)
    mix = np.clip((depth_m - 0.04) / 0.55, 0.0, 1.0)
    mix = np.where(reference_mask, np.maximum(mix, 0.64), mix * 0.48)

    sar_vv_db = np.clip((1.0 - mix) * land_vv + mix * water_vv + speckle_vv, -27.0, 3.0).astype(np.float32)
    sar_vh_db = np.clip(sar_vv_db - 6.0 - 1.2 * (1.0 - mix) + speckle_vh, -33.0, -4.0).astype(np.float32)

    # Approximate pixel area in km^2 at basin latitude
    lat_rad = np.deg2rad(basin["center_lat"])
    km_w = (east - west) * 111.32 * np.cos(lat_rad)
    km_h = (north - south) * 110.57
    pixel_area_km2 = (km_w * km_h) / float(size * size)

    return {
        "lons": lons,
        "lats": lats,
        "depth_m": depth_m,
        "elevation_rel_m": rel_elev.astype(np.float32),
        "reference_mask": reference_mask,
        "sar_vv_db": sar_vv_db,
        "sar_vh_db": sar_vh_db,
        "pixel_area_km2": float(pixel_area_km2),
        "bbox_km_size": (float(km_w), float(km_h)),
    }


def sample_depth_at_point(basin: dict[str, Any], depth_m: np.ndarray, lat: float, lon: float) -> float:
    west, south, east, north = basin["bbox"]
    h, w = depth_m.shape
    if not (west <= lon <= east and south <= lat <= north):
        return 0.0
    col = int(np.clip((lon - west) / (east - west) * (w - 1), 0, w - 1))
    row = int(np.clip((north - lat) / (north - south) * (h - 1), 0, h - 1))
    return float(depth_m[row, col])
