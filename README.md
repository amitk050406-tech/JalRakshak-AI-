# JalRakshak AI — Flood Prediction & 3D Disaster Risk Mapping

> **Prototype Disclaimer:** JalRakshak AI is a research and hackathon demonstration platform. It must **NOT** be presented as an official flood-warning service or used to make evacuation or emergency-response decisions.

An end-to-end AI geospatial platform that combines **live weather & hydrological forecasts (Open-Meteo + Copernicus GloFAS v4)**, **Sentinel-1 SAR flood-extent segmentation (U-Net / DeepLabV3+)**, **ML flood-risk classification (XGBoost + Random Forest)**, and an **interactive 3D satellite Earth dashboard** built with **React + MapLibre GL JS + FastAPI + PostGIS-ready GeoJSON**.

---

## Key Features

- **Ultra-Realistic 3D Satellite & Terrain Map (MapLibre GL JS)**
  - **4 switchable basemaps** (zero API keys required): **Satellite Hybrid** (Esri World Imagery + roads + place labels), **Topo Relief** (OpenTopoMap contours), **Dark Tactical** (CartoDB Dark Matter), and **Street Map** (CartoDB Voyager).
  - **Real 3D DEM terrain elevation** via AWS Open Data Terrarium elevation tiles with live hillshade, adjustable relief exaggeration (`0.8×–2.8×`), oblique pitch/tilt (`2D ↔ 3D`), compass/north reset, and atmospheric horizon fog.
  - **Terrain-draped flood depth bathymetry**, contoured GeoJSON flood polygons, animated river centerline flow, Sentinel-1 VV backscatter overlay, ground-truth reference mask, and **TP / FP / FN confusion error map**.
  - **Interactive critical infrastructure & river gauge markers** (hospitals, bridges, shelters, airports, substations, embankments, waterworks) with exposure status (`SAFE`, `WATCH`, `AT RISK`) and elevation/depth popups.
  - **Click-anywhere live coordinate probe** + **global city search** (Open-Meteo Geocoding) fetching live weather, DEM elevation, and instant XGBoost/Random Forest flood risk scores.
- **Module 1 — Weather & Hydrological Intelligence (`GET /api/v1/weather`)**
  - Live 24h hourly rainfall, 7-day precipitation outlook, soil saturation, runoff potential index, and **Copernicus GloFAS v4 river discharge** ensemble forecasts with SQLite TTL caching and graceful offline fallback.
- **Module 2 — Satellite Intelligence & Segmentation Lab (`POST /api/v1/flood/segment`)**
  - Lee adaptive speckle filtering + multi-scale SAR encoder-decoder segmentation (`U-Net` & `DeepLabV3+` ASPP bridge), plus **custom PNG/JPEG image upload** (`POST /api/v1/flood/segment/upload`).
  - Interactive **drag-slider Swipe Comparator** (`SAR vs Overlay`, `Predicted vs Reference`, `Error Map`) and pixel-level **IoU, F1, Precision, Recall, Pixel Accuracy, and False-Alarm Rate** metrics.
- **Module 3 — ML Flood Risk Prediction (`POST /api/v1/flood/predict`)**
  - Real trained **XGBoost + Random Forest Ensemble (62/38)** using 9 hydrological/topographic features (rainfall, 72h antecedent rain, elevation, slope, river distance, log discharge, soil saturation, historical flood frequency, impervious surface).
  - Interactive scenario sliders that dynamically update the **3D flood extent overlay** on the map, model comparison scores, directional feature driver chart, and assessment checklist.
- **Hackathon Demonstration — Historical Flood Event Replay (`GET /api/v1/flood/history`)**
  - Time-stepped replay across **6 real Indian river basins** aligned to authentic river channels:
    1. **Brahmaputra Valley — Guwahati** (2022 Assam Monsoon Flood Wave)
    2. **Yamuna Floodplain — Delhi NCR** (July 2023 Record Flood)
    3. **Ganga–Gandak Basin — Patna** (Bihar Confluence Surge)
    4. **Periyar Basin — Aluva & Kochi** (August 2018 Kerala Floods)
    5. **Mithi River & Coastal — Mumbai** (Urban Cloudburst & High Tide)
    6. **Mahanadi Delta — Cuttack** (2022 Delta Release Event)
  - Synchronized Play/Pause timeline scrubber animating flood expansion, gauge levels, exposed population, and **predicted vs. reference extent** validation charts.
- **Demonstration Risk-Level Notifications (`GET /api/v1/alerts`)** & **Model Evaluation Dashboard (`GET /api/v1/models/metrics`)**.

---

## Architecture

```mermaid
flowchart LR
    subgraph Sources["External Open Data & Datasets"]
        OM["Open-Meteo Weather & Geocoding API"]
        GF["Copernicus GloFAS v4 Flood API"]
        S1["Sen1Floods11-Format SAR / User Uploads"]
        DEM["AWS Terrarium DEM + Esri Satellite Tiles"]
    end

    subgraph Backend["FastAPI Backend (Python)"]
        W["Module 1: weather.py"]
        S["Module 2: satellite.py + unet.py"]
        R["Module 3: risk_model.py (XGBoost + RF)"]
        G["geospatial.py (Contours + Depth PNG + GeoJSON)"]
        DB[("SQLite Cache / PostGIS Schema")]
    end

    subgraph Frontend["React + TypeScript + MapLibre GL JS"]
        MAP["3D Realistic FloodMap + Layers + Swipe Comparator"]
        UI["Overview · Weather · Satellite Lab · Risk ML · Replay"]
    end

    OM --> W
    GF --> W
    S1 --> S
    W --> R
    S --> G
    R --> G
    G --> DB
    W --> UI
    S --> UI
    R --> UI
    G --> MAP
    DEM --> MAP
```

---

## API Reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Service health & storage diagnostics |
| `GET` | `/api/v1/regions` | Monitored Indian river basins, river geometry & baseline risk |
| `GET` | `/api/v1/weather` | Live Open-Meteo + Copernicus GloFAS forecast (`basin_id` or `lat`/`lon`) |
| `GET` | `/api/v1/geocode` | Free location search via Open-Meteo Geocoding API |
| `POST` | `/api/v1/flood/predict` | XGBoost / Random Forest flood-risk probability, depth & exposure estimate |
| `POST` | `/api/v1/flood/segment` | SAR flood extent segmentation (basin/event) + IoU/F1 metrics |
| `POST` | `/api/v1/flood/segment/upload` | Upload custom PNG/JPEG satellite image for water segmentation |
| `GET` | `/api/v1/flood/map` | Bathymetric depth raster PNG, SAR/error rasters, GeoJSON contours, gauges & infrastructure |
| `GET` | `/api/v1/flood/history` | Historical flood events with time-stepped replay frames |
| `GET` | `/api/v1/models/metrics` | Evaluation metrics (IoU, F1, Precision, Recall, ROC-AUC, False-Alarm Rate) |
| `GET` | `/api/v1/alerts` | Demonstration risk-level notification feed |

Interactive OpenAPI docs are served at `http://localhost:8000/docs`.

---

## Quick Start (Local Development)

### 1. Backend (FastAPI + ML Pipeline)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt

# Train XGBoost + Random Forest models & run segmentation benchmark
python -m app.ml.train_pipeline

# Run backend API tests
pytest -v

# Start API server
uvicorn app.main:app --reload --port 8000
```

> **Optional GPU / Production GIS Stack:** `backend/sql/postgis_schema.sql` provides the complete PostgreSQL 16 + PostGIS schema, and `backend/app/ml/unet.py` includes the full 4-level PyTorch `FloodUNet` architecture ready to load checkpoints trained on **Sen1Floods11** GeoTIFFs.

### 2. Frontend (React + Vite + MapLibre GL JS)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** (Vite proxies `/api` requests directly to `http://127.0.0.1:8000`).

### 3. Docker Compose (with PostGIS)

```bash
docker compose up --build
```

Services: Frontend at `http://localhost:3000`, FastAPI at `http://localhost:8000`, PostGIS at `localhost:5432`.

---

## Data Sources & Attribution

- **Weather & Geocoding:** [Open-Meteo API](https://open-meteo.com/) (free non-commercial usage with attribution).
- **Hydrological River Discharge:** [Copernicus GloFAS v4](https://www.globalfloodawarenesssystem.org/) via Open-Meteo Flood API.
- **Basemaps & 3D Elevation:** Esri World Imagery / Transportation / Reference Labels, OpenTopoMap, CARTO, OpenStreetMap contributors, and AWS Open Data Terrain Tiles (Terrarium DEM).
- **Satellite Segmentation Labels:** Reference replay chips use deterministic **synthetic Sen1Floods11-format** Sentinel-1 VV/VH scenes aligned to real river corridors for offline-ready hackathon demonstration.

---

## License

MIT License — see [LICENSE](LICENSE).
