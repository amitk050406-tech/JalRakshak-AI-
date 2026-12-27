from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import PROTOTYPE_DISCLAIMER, settings
from app.db import init_db
from app.routers import flood, meta, weather
from app.services.risk_model import risk_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.storage_backend = init_db()
    # Warm ML models at startup so first /predict is instant
    risk_service._ensure_loaded()
    yield


app = FastAPI(
    title="JalRakshak AI API",
    description=(
        "Flood Prediction, Satellite Extent Segmentation & Interactive Disaster Risk Mapping API.\n\n"
        f"**Disclaimer:** {PROTOTYPE_DISCLAIMER}"
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(meta.router)
app.include_router(weather.router)
app.include_router(flood.router)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "JalRakshak AI — Flood Prediction & Disaster Risk Mapping",
        "docs": "/docs",
        "health": "/api/v1/health",
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }
