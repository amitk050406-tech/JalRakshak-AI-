"""Embedded geospatial history & prediction store (SQLite fallback when PostGIS DATABASE_URL is unset)."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.config import CACHE_DIR, settings

DB_PATH = CACHE_DIR / "jalrakshak.sqlite3"


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> str:
    """Initialize SQLite store; returns active storage backend label."""
    if settings.database_url.startswith("postgresql"):
        # Production PostGIS DSN configured (schema lives at backend/sql/postgis_schema.sql)
        return "postgis_configured_with_sqlite_cache"

    with _connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS risk_predictions (
                id TEXT PRIMARY KEY,
                basin_id TEXT,
                lat REAL NOT NULL,
                lon REAL NOT NULL,
                model_name TEXT NOT NULL,
                risk_probability REAL NOT NULL,
                risk_score REAL NOT NULL,
                risk_level TEXT NOT NULL,
                features_json TEXT NOT NULL,
                timestamp_utc TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS segmentation_jobs (
                id TEXT PRIMARY KEY,
                basin_id TEXT,
                event_id TEXT,
                architecture TEXT NOT NULL,
                water_coverage_pct REAL NOT NULL,
                predicted_area_km2 REAL NOT NULL,
                iou REAL,
                f1_score REAL,
                source_label TEXT NOT NULL,
                timestamp_utc TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS weather_cache (
                cache_key TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                updated_at_utc TEXT NOT NULL
            );
            """
        )
    return "sqlite_embedded (PostGIS schema ready at backend/sql/postgis_schema.sql)"


def log_prediction(
    request_id: str,
    basin_id: str | None,
    lat: float,
    lon: float,
    model_name: str,
    risk_probability: float,
    risk_score: float,
    risk_level: str,
    features: dict[str, Any],
    timestamp_utc: str,
) -> None:
    try:
        with _connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO risk_predictions
                (id, basin_id, lat, lon, model_name, risk_probability, risk_score, risk_level, features_json, timestamp_utc)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    request_id,
                    basin_id,
                    lat,
                    lon,
                    model_name,
                    risk_probability,
                    risk_score,
                    risk_level,
                    json.dumps(features),
                    timestamp_utc,
                ),
            )
    except Exception:
        pass


def log_segmentation(
    job_id: str,
    basin_id: str | None,
    event_id: str | None,
    architecture: str,
    water_coverage_pct: float,
    predicted_area_km2: float,
    iou: float | None,
    f1_score: float | None,
    source_label: str,
    timestamp_utc: str,
) -> None:
    try:
        with _connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO segmentation_jobs
                (id, basin_id, event_id, architecture, water_coverage_pct, predicted_area_km2, iou, f1_score, source_label, timestamp_utc)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    job_id,
                    basin_id,
                    event_id,
                    architecture,
                    water_coverage_pct,
                    predicted_area_km2,
                    iou,
                    f1_score,
                    source_label,
                    timestamp_utc,
                ),
            )
    except Exception:
        pass


def get_cached_weather(cache_key: str, max_age_seconds: int = 900) -> dict[str, Any] | None:
    try:
        with _connect() as conn:
            row = conn.execute(
                "SELECT payload_json, updated_at_utc FROM weather_cache WHERE cache_key = ?",
                (cache_key,),
            ).fetchone()
            if not row:
                return None
            updated = datetime.fromisoformat(row["updated_at_utc"].replace("Z", "+00:00"))
            age = (datetime.now(timezone.utc) - updated).total_seconds()
            if age <= max_age_seconds:
                return json.loads(row["payload_json"])
    except Exception:
        pass
    return None


def set_cached_weather(cache_key: str, payload: dict[str, Any]) -> None:
    try:
        with _connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO weather_cache (cache_key, payload_json, updated_at_utc) VALUES (?, ?, ?)",
                (cache_key, json.dumps(payload), datetime.now(timezone.utc).isoformat()),
            )
    except Exception:
        pass


def get_recent_counts() -> dict[str, int]:
    try:
        with _connect() as conn:
            preds = conn.execute("SELECT COUNT(*) FROM risk_predictions").fetchone()[0]
            segs = conn.execute("SELECT COUNT(*) FROM segmentation_jobs").fetchone()[0]
            return {"logged_predictions": int(preds), "logged_segmentations": int(segs)}
    except Exception:
        return {"logged_predictions": 0, "logged_segmentations": 0}
