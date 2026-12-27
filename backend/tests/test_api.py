from __future__ import annotations

import io
import os
import sys
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ["ENABLE_LIVE_EXTERNAL_APIS"] = "false"

from app.main import app  # noqa: E402

client = TestClient(app)


def test_health_and_regions() -> None:
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    rr = client.get("/api/v1/regions")
    assert rr.status_code == 200
    regions = rr.json()
    assert len(regions) >= 6
    assert any(b["id"] == "brahmaputra_assam" for b in regions)


def test_weather_endpoint() -> None:
    r = client.get("/api/v1/weather", params={"basin_id": "brahmaputra_assam"})
    assert r.status_code == 200
    data = r.json()
    assert len(data["hourly_24h"]) == 24
    assert len(data["daily_7d"]) == 7
    assert "indices" in data


def test_flood_predict_ensemble_and_monotonicity() -> None:
    low = client.post(
        "/api/v1/flood/predict",
        json={
            "lat": 26.2,
            "lon": 91.7,
            "rainfall_mm_24h": 4.0,
            "antecedent_rain_72h_mm": 10.0,
            "elevation_m": 220.0,
            "slope_deg": 8.0,
            "dist_to_river_km": 12.0,
            "river_discharge_m3s": 600.0,
            "soil_saturation_pct": 25.0,
            "historical_flood_freq": 0.1,
            "impervious_surface_pct": 20.0,
            "model": "ensemble",
        },
    )
    high = client.post(
        "/api/v1/flood/predict",
        json={
            "lat": 26.2,
            "lon": 91.7,
            "rainfall_mm_24h": 190.0,
            "antecedent_rain_72h_mm": 380.0,
            "elevation_m": 18.0,
            "slope_deg": 0.4,
            "dist_to_river_km": 0.3,
            "river_discharge_m3s": 54000.0,
            "soil_saturation_pct": 95.0,
            "historical_flood_freq": 0.9,
            "impervious_surface_pct": 78.0,
            "model": "ensemble",
        },
    )
    assert low.status_code == 200
    assert high.status_code == 200
    assert high.json()["risk_score"] > low.json()["risk_score"] + 40.0
    assert high.json()["risk_level"] in ("High", "Critical")
    assert set(high.json()["model_comparison"].keys()) == {"xgboost", "random_forest", "ensemble"}


def test_flood_segment_basin_and_upload() -> None:
    r = client.post(
        "/api/v1/flood/segment",
        json={"basin_id": "brahmaputra_assam", "event_id": "assam_2022_brahmaputra", "architecture": "unet"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["metrics"]["iou"] > 0.6
    assert data["metrics"]["f1_score"] > 0.7
    assert data["sar_preview_data_url"].startswith("data:image/png;base64,")
    assert data["error_map_data_url"].startswith("data:image/png;base64,")

    # Test uploaded grayscale SAR-like PNG (dark river strip inside bright terrain)
    arr = np.full((128, 128), 165, dtype=np.uint8)
    arr[:, 48:78] = 28
    buf = io.BytesIO()
    Image.fromarray(arr, mode="L").save(buf, format="PNG")
    buf.seek(0)
    up = client.post(
        "/api/v1/flood/segment/upload",
        files={"file": ("sample_sar.png", buf.read(), "image/png")},
        data={"architecture": "deeplabv3+"},
    )
    assert up.status_code == 200
    up_data = up.json()
    assert up_data["source"] == "uploaded"
    assert up_data["water_coverage_pct"] > 10.0


def test_flood_map_geojson_and_history() -> None:
    r = client.get("/api/v1/flood/map", params={"basin_id": "yamuna_delhi", "event_id": "delhi_2023_yamuna", "replay_step": 3})
    assert r.status_code == 200
    m = r.json()
    assert m["flood_geojson"]["type"] == "FeatureCollection"
    assert len(m["flood_geojson"]["features"]) > 0
    assert m["river_geojson"]["type"] == "FeatureCollection"
    assert m["depth_raster_data_url"].startswith("data:image/png;base64,")
    assert len(m["infrastructure"]) > 0
    assert m["summary"]["affected_area_km2"] > 0

    h = client.get("/api/v1/flood/history")
    assert h.status_code == 200
    events = h.json()
    assert len(events) >= 6
    assert len(events[0]["frames"]) >= 4


def test_model_metrics_and_alerts() -> None:
    mm = client.get("/api/v1/models/metrics")
    assert mm.status_code == 200
    assert "risk_models" in mm.json()

    al = client.get("/api/v1/alerts")
    assert al.status_code == 200
    assert len(al.json()) >= 4
    assert all(a["is_demo"] for a in al.json())
