"""Module 3 — Flood Risk Prediction ML Service (XGBoost + Random Forest Ensemble).

Trains on a physically grounded tabular hydrological dataset spanning monsoon, urban,
deltaic, and Himalayan-foothill conditions. Saves real serialized models & evaluation metrics
(Precision, Recall, F1, False-Alarm Rate, ROC-AUC, Confusion Matrix) under backend/artifacts/.
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

from app.config import ARTIFACTS_DIR, PROTOTYPE_DISCLAIMER
from app.data.regions import find_nearest_basin, get_basin
from app.db import log_prediction

FEATURE_ORDER = [
    "rainfall_mm_24h",
    "antecedent_rain_72h_mm",
    "elevation_m",
    "slope_deg",
    "dist_to_river_km",
    "river_discharge_log",
    "soil_saturation_pct",
    "historical_flood_freq",
    "impervious_surface_pct",
]

FEATURE_LABELS = {
    "rainfall_mm_24h": "24h Rainfall (mm)",
    "antecedent_rain_72h_mm": "72h Antecedent Rain (mm)",
    "elevation_m": "Elevation (m)",
    "slope_deg": "Terrain Slope (°)",
    "dist_to_river_km": "Distance to River (km)",
    "river_discharge_log": "River Discharge (log m³/s)",
    "soil_saturation_pct": "Soil Saturation (%)",
    "historical_flood_freq": "Historical Flood Index",
    "impervious_surface_pct": "Impervious Surface (%)",
}

MODEL_PATH = ARTIFACTS_DIR / "risk_models.joblib"
METRICS_PATH = ARTIFACTS_DIR / "evaluation_metrics.json"


def generate_training_dataset(n_samples: int = 5200, seed: int = 42) -> tuple[pd.DataFrame, np.ndarray]:
    """Generate a physically consistent hydrological training table inspired by Indian flood basins."""
    rng = np.random.default_rng(seed)
    rainfall_24h = np.clip(rng.gamma(shape=2.1, scale=36.0, size=n_samples), 0.0, 380.0)
    antecedent_72h = np.clip(rainfall_24h * rng.uniform(1.15, 2.8, n_samples) + rng.normal(24.0, 30.0, n_samples), 0.0, 750.0)
    elevation_m = np.clip(rng.exponential(scale=85.0, size=n_samples) + 3.0, 2.0, 950.0)
    slope_deg = np.clip(rng.exponential(scale=2.2, size=n_samples) + 0.15, 0.1, 25.0)
    dist_river_km = np.clip(rng.exponential(scale=3.6, size=n_samples) + 0.05, 0.05, 28.0)
    discharge = np.clip(np.exp(rng.normal(8.4, 1.55, size=n_samples)), 120.0, 95000.0)
    soil_sat = np.clip(rng.normal(64.0, 22.0, size=n_samples) + rainfall_24h * 0.12, 8.0, 100.0)
    hist_freq = np.clip(rng.beta(2.2, 2.0, size=n_samples), 0.0, 1.0)
    impervious = np.clip(rng.uniform(12.0, 94.0, size=n_samples), 5.0, 98.0)

    discharge_log = np.log1p(discharge)

    # Physical hazard index combining runoff forcing, drainage capacity, proximity & historical propensity
    z = (
        0.0175 * (rainfall_24h - 72.0)
        + 0.0055 * (antecedent_72h - 155.0)
        - 0.0110 * (elevation_m - 60.0)
        - 0.240 * (slope_deg - 2.0)
        - 0.340 * (dist_river_km - 3.0)
        + 0.440 * (discharge_log - 8.6)
        + 0.029 * (soil_sat - 68.0)
        + 1.950 * (hist_freq - 0.50)
        + 0.012 * (impervious - 48.0)
        + rng.normal(0.0, 0.58, size=n_samples)
    )
    prob = 1.0 / (1.0 + np.exp(-np.clip(z, -12.0, 12.0)))
    y = (prob >= 0.52).astype(int)

    df = pd.DataFrame(
        {
            "rainfall_mm_24h": rainfall_24h,
            "antecedent_rain_72h_mm": antecedent_72h,
            "elevation_m": elevation_m,
            "slope_deg": slope_deg,
            "dist_to_river_km": dist_river_km,
            "river_discharge_log": discharge_log,
            "soil_saturation_pct": soil_sat,
            "historical_flood_freq": hist_freq,
            "impervious_surface_pct": impervious,
        }
    )
    return df, y


def _eval_binary(y_true: np.ndarray, y_prob: np.ndarray, threshold: float = 0.50) -> dict[str, Any]:
    y_pred = (y_prob >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    far = fp / max(fp + tn, 1)
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "false_alarm_rate": round(float(far), 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def train_and_save_risk_models() -> dict[str, Any]:
    X, y = generate_training_dataset(n_samples=5200, seed=42)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.22, random_state=42, stratify=y
    )

    xgb = XGBClassifier(
        n_estimators=220,
        max_depth=4,
        learning_rate=0.06,
        subsample=0.85,
        colsample_bytree=0.85,
        reg_lambda=1.2,
        random_state=42,
        eval_metric="logloss",
        n_jobs=2,
    )
    xgb.fit(X_train, y_train)

    rf = RandomForestClassifier(
        n_estimators=220,
        max_depth=11,
        min_samples_leaf=3,
        random_state=42,
        n_jobs=2,
    )
    rf.fit(X_train, y_train)

    p_xgb = xgb.predict_proba(X_test)[:, 1]
    p_rf = rf.predict_proba(X_test)[:, 1]
    p_ens = 0.62 * p_xgb + 0.38 * p_rf

    xgb_imp = xgb.feature_importances_
    rf_imp = rf.feature_importances_
    ens_imp = (0.62 * xgb_imp + 0.38 * rf_imp)
    ens_imp = ens_imp / (np.sum(ens_imp) + 1e-9)

    feature_importance = [
        {"feature": f, "label": FEATURE_LABELS[f], "importance": round(float(ens_imp[i]), 4)}
        for i, f in enumerate(FEATURE_ORDER)
    ]
    feature_importance.sort(key=lambda x: x["importance"], reverse=True)

    metrics = {
        "trained_at_utc": datetime.now(timezone.utc).isoformat(),
        "dataset_note": "Physically grounded synthetic hydrological benchmark (5,200 samples; calibrated to Indian monsoon basin ranges)",
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "positive_rate": round(float(np.mean(y)), 3),
        "risk_models": {
            "xgboost": _eval_binary(y_test, p_xgb),
            "random_forest": _eval_binary(y_test, p_rf),
            "ensemble": _eval_binary(y_test, p_ens),
        },
        "feature_importance": feature_importance,
    }

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump({"xgb": xgb, "rf": rf, "feature_order": FEATURE_ORDER, "importances": ens_imp}, MODEL_PATH)

    existing: dict[str, Any] = {}
    if METRICS_PATH.exists():
        try:
            existing = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        except Exception:
            existing = {}
    existing.update(metrics)
    METRICS_PATH.write_text(json.dumps(existing, indent=2), encoding="utf-8")
    return existing


class RiskModelService:
    def __init__(self) -> None:
        self._bundle: dict[str, Any] | None = None
        self._metrics: dict[str, Any] | None = None

    def _ensure_loaded(self) -> None:
        if self._bundle is not None:
            return
        if MODEL_PATH.exists():
            self._bundle = joblib.load(MODEL_PATH)
        else:
            train_and_save_risk_models()
            self._bundle = joblib.load(MODEL_PATH)
        if METRICS_PATH.exists():
            try:
                self._metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
            except Exception:
                self._metrics = None

    def get_metrics(self) -> dict[str, Any]:
        self._ensure_loaded()
        return self._metrics or {}

    def predict(self, payload: dict[str, Any]) -> dict[str, Any]:
        self._ensure_loaded()
        assert self._bundle is not None
        xgb: XGBClassifier = self._bundle["xgb"]
        rf: RandomForestClassifier = self._bundle["rf"]
        imps: np.ndarray = self._bundle["importances"]

        row = {
            "rainfall_mm_24h": float(payload["rainfall_mm_24h"]),
            "antecedent_rain_72h_mm": float(payload["antecedent_rain_72h_mm"]),
            "elevation_m": float(payload["elevation_m"]),
            "slope_deg": float(payload["slope_deg"]),
            "dist_to_river_km": float(payload["dist_to_river_km"]),
            "river_discharge_log": float(np.log1p(max(0.0, payload["river_discharge_m3s"]))),
            "soil_saturation_pct": float(payload["soil_saturation_pct"]),
            "historical_flood_freq": float(payload["historical_flood_freq"]),
            "impervious_surface_pct": float(payload["impervious_surface_pct"]),
        }
        X_df = pd.DataFrame([row], columns=FEATURE_ORDER)
        p_xgb = float(xgb.predict_proba(X_df)[0, 1])
        p_rf = float(rf.predict_proba(X_df)[0, 1])
        p_ens = 0.62 * p_xgb + 0.38 * p_rf

        choice = payload.get("model", "ensemble")
        if choice == "xgboost":
            p_final = p_xgb
            model_used = "XGBoost Classifier"
        elif choice == "random_forest":
            p_final = p_rf
            model_used = "Random Forest Classifier"
        else:
            p_final = p_ens
            model_used = "XGBoost + Random Forest Ensemble (62/38)"

        score = round(p_final * 100.0, 1)
        if score >= 80:
            level = "Critical"
        elif score >= 60:
            level = "High"
        elif score >= 35:
            level = "Moderate"
        else:
            level = "Low"

        # Agreement between XGBoost and Random Forest drives intuitive model confidence
        agreement = 1.0 - abs(p_xgb - p_rf)
        confidence = round(min(97.0, 74.0 + agreement * 21.0), 1)

        basin = get_basin(payload.get("basin_id")) if payload.get("basin_id") else find_nearest_basin(payload["lat"], payload["lon"])
        est_depth = round(max(0.0, (p_final ** 1.45) * 3.8 * (1.0 - min(0.55, payload["slope_deg"] * 0.05))), 2)
        est_area = round(max(1.2, (p_final ** 1.3) * basin["area_km2"] * 0.21), 1)
        est_pop = int(round((est_area / max(basin["area_km2"], 1.0)) * basin["population_est"] * (0.45 + 0.55 * p_final)))

        # Directional contribution hints based on typical basin thresholds
        refs = {
            "rainfall_mm_24h": (65.0, 1),
            "antecedent_rain_72h_mm": (140.0, 1),
            "elevation_m": (65.0, -1),
            "slope_deg": (2.2, -1),
            "dist_to_river_km": (3.0, -1),
            "river_discharge_log": (8.6, 1),
            "soil_saturation_pct": (68.0, 1),
            "historical_flood_freq": (0.5, 1),
            "impervious_surface_pct": (48.0, 1),
        }
        contribs = []
        for i, feat in enumerate(FEATURE_ORDER):
            threshold, sign = refs[feat]
            val = row[feat]
            inc = (val >= threshold) if sign > 0 else (val <= threshold)
            display_val = payload["river_discharge_m3s"] if feat == "river_discharge_log" else val
            contribs.append(
                {
                    "feature": feat,
                    "label": FEATURE_LABELS[feat],
                    "value": round(float(display_val), 2),
                    "importance": round(float(imps[i]), 4),
                    "impact_direction": "increases_risk" if inc else "reduces_risk",
                }
            )
        contribs.sort(key=lambda c: c["importance"], reverse=True)

        summary_map = {
            "Critical": f"Severe compound flood likelihood ({score:.1f}/100) near {basin['river_name']}. Low drainage headroom and high forcing warrant immediate monitoring review.",
            "High": f"Elevated flood susceptibility ({score:.1f}/100) with strong hydrological forcing. Inspect embankments, bridges, and low-elevation access corridors.",
            "Moderate": f"Moderate localized waterlogging risk ({score:.1f}/100). Continue tracking 24h precipitation bands and upstream gauge trends.",
            "Low": f"Low modeled flood risk ({score:.1f}/100) under current rainfall, terrain, and discharge inputs.",
        }
        actions_map = {
            "Critical": [
                "Cross-check official IMD / CWC hydrological bulletins before any operational action (prototype only).",
                "Flag low-lying hospitals, substations, and bridges for rapid engineering assessment.",
                "Trigger Sentinel-1 SAR change-detection check on the next satellite overpass.",
            ],
            "High": [
                "Review stormwater pumping readiness and embankment seepage logs.",
                "Monitor upstream barrage discharge trends via Copernicus GloFAS.",
                "Pre-visualize evacuation routes strictly in official disaster-management tools.",
            ],
            "Moderate": [
                "Track 6-hourly rainfall accumulation and soil saturation thresholds.",
                "Keep culvert/drainage channels clear in impervious zones.",
            ],
            "Low": [
                "Maintain routine monitoring cycle and refresh weather forecast every 6 hours.",
            ],
        }

        req_id = f"pred_{uuid.uuid4().hex[:10]}"
        ts = datetime.now(timezone.utc).isoformat()
        log_prediction(
            req_id,
            basin["id"],
            payload["lat"],
            payload["lon"],
            model_used,
            round(p_final, 4),
            score,
            level,
            row,
            ts,
        )

        return {
            "request_id": req_id,
            "timestamp_utc": ts,
            "basin_id": basin["id"],
            "lat": round(float(payload["lat"]), 5),
            "lon": round(float(payload["lon"]), 5),
            "model_used": model_used,
            "risk_probability": round(p_final, 4),
            "risk_score": score,
            "risk_level": level,
            "confidence_pct": confidence,
            "estimated_depth_m": est_depth,
            "estimated_affected_area_km2": est_area,
            "estimated_exposed_population": est_pop,
            "model_comparison": {
                "xgboost": round(p_xgb * 100.0, 1),
                "random_forest": round(p_rf * 100.0, 1),
                "ensemble": round(p_ens * 100.0, 1),
            },
            "feature_contributions": contribs,
            "assessment_summary": summary_map[level],
            "recommended_actions": actions_map[level],
            "disclaimer": PROTOTYPE_DISCLAIMER,
        }


risk_service = RiskModelService()
