from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter

from app.config import PROTOTYPE_DISCLAIMER
from app.data.regions import list_basins
from app.db import get_recent_counts
from app.schemas import AlertItem, BasinSummary
from app.services.risk_model import risk_service

router = APIRouter(prefix="/api/v1", tags=["Platform Metadata"])


@router.get("/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "JalRakshak AI Backend",
        "version": "1.0.0",
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "storage": get_recent_counts(),
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }


@router.get("/regions", response_model=list[BasinSummary])
def get_regions() -> list[BasinSummary]:
    fields = set(BasinSummary.model_fields.keys())
    return [BasinSummary(**{k: v for k, v in b.items() if k in fields}) for b in list_basins()]


@router.get("/models/metrics")
def get_model_metrics() -> dict[str, Any]:
    return {
        **risk_service.get_metrics(),
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }


@router.get("/alerts", response_model=list[AlertItem])
def get_demo_alerts() -> list[AlertItem]:
    now = datetime.now(timezone.utc).isoformat()
    return [
        AlertItem(
            id="alt_1",
            basin_id="ganga_patna",
            basin_name="Ganga–Gandak Basin — Patna",
            severity="Critical",
            title="Gandhi Ghat Gauge Above Danger Mark",
            message="Simulated alert: modeled water level exceeds 48.60 m threshold (+0.44 m) with steady Gandak inflow.",
            metric_label="49.04 m / 43,800 m³/s",
            timestamp_utc=now,
        ),
        AlertItem(
            id="alt_2",
            basin_id="brahmaputra_assam",
            basin_name="Brahmaputra Valley — Guwahati",
            severity="High",
            title="Braided Channel Bankline Spill Watch",
            message="Simulated alert: D.C. Court gauge rising; North Guwahati ferry terminal & Fancy Bazar perimeter on watch.",
            metric_label="50.12 m / 38,900 m³/s",
            timestamp_utc=now,
        ),
        AlertItem(
            id="alt_3",
            basin_id="periyar_kerala",
            basin_name="Periyar Basin — Aluva & Kochi",
            severity="High",
            title="Elevated Runoff & Tidal Lock Index",
            message="Simulated alert: high soil saturation (92%) combined with intense Western Ghats rainfall forcing.",
            metric_label="148 mm/24h · Sat 92%",
            timestamp_utc=now,
        ),
        AlertItem(
            id="alt_4",
            basin_id="yamuna_delhi",
            basin_name="Yamuna Floodplain — Delhi NCR",
            severity="High",
            title="Barrage Discharge Advisory Simulation",
            message="Simulated alert: Old Railway Bridge discharge ratio elevated; review low-lying embankment access.",
            metric_label="206.40 m / 8,920 m³/s",
            timestamp_utc=now,
        ),
        AlertItem(
            id="alt_5",
            basin_id="mithi_mumbai",
            basin_name="Mithi River & Coastal — Mumbai",
            severity="Moderate",
            title="Urban Impervious Drainage Stress",
            message="Simulated alert: localized waterlogging potential near Kurla/BKC corridor during peak rainfall window.",
            metric_label="135 mm/24h · 89% imp.",
            timestamp_utc=now,
        ),
        AlertItem(
            id="alt_6",
            basin_id="mahanadi_odisha",
            basin_name="Mahanadi Delta — Cuttack",
            severity="Moderate",
            title="Naraj Barrage Outflow Monitoring",
            message="Simulated alert: steady flow through Naraj & Jobra regulators; downstream delta remains below danger crest.",
            metric_label="25.68 m / 21,400 m³/s",
            timestamp_utc=now,
        ),
    ]
