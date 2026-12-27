-- JalRakshak AI — PostGIS Geospatial Schema
-- Compatible with PostgreSQL 16 + PostGIS 3.4+

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Monitored river basins / geographic regions
CREATE TABLE IF NOT EXISTS basins (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    state           TEXT NOT NULL,
    river_name      TEXT NOT NULL,
    center_lat      DOUBLE PRECISION NOT NULL,
    center_lon      DOUBLE PRECISION NOT NULL,
    bbox            GEOMETRY(Polygon, 4326) NOT NULL,
    river_line      GEOMETRY(LineString, 4326) NOT NULL,
    elevation_m     DOUBLE PRECISION NOT NULL,
    danger_level_m  DOUBLE PRECISION NOT NULL,
    population_est  INTEGER NOT NULL,
    area_km2        DOUBLE PRECISION NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_basins_bbox ON basins USING GIST (bbox);
CREATE INDEX IF NOT EXISTS idx_basins_river ON basins USING GIST (river_line);

-- Historical and replayed flood events
CREATE TABLE IF NOT EXISTS flood_events (
    id                   TEXT PRIMARY KEY,
    basin_id             TEXT NOT NULL REFERENCES basins(id) ON DELETE CASCADE,
    title                TEXT NOT NULL,
    event_date           DATE NOT NULL,
    peak_date            DATE NOT NULL,
    severity             TEXT CHECK (severity IN ('Low', 'Moderate', 'High', 'Critical')),
    peak_rainfall_mm_24h DOUBLE PRECISION,
    peak_discharge_m3s   DOUBLE PRECISION,
    affected_area_km2    DOUBLE PRECISION,
    affected_population  INTEGER,
    iou_score            DOUBLE PRECISION,
    f1_score             DOUBLE PRECISION,
    source_label         TEXT NOT NULL,
    notes                TEXT,
    created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- Vectorized flood extent polygons per event and timestep
CREATE TABLE IF NOT EXISTS flood_extents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id        TEXT REFERENCES flood_events(id) ON DELETE CASCADE,
    basin_id        TEXT NOT NULL REFERENCES basins(id) ON DELETE CASCADE,
    source_type     TEXT NOT NULL CHECK (source_type IN ('predicted', 'reference', 'historical', 'simulation')),
    depth_band      TEXT NOT NULL CHECK (depth_band IN ('shallow', 'moderate', 'deep', 'severe')),
    depth_min_m     DOUBLE PRECISION NOT NULL,
    depth_max_m     DOUBLE PRECISION NOT NULL,
    area_km2        DOUBLE PRECISION NOT NULL,
    timestamp_utc   TIMESTAMPTZ NOT NULL,
    geom            GEOMETRY(MultiPolygon, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_flood_extents_geom ON flood_extents USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_flood_extents_event ON flood_extents (event_id, timestamp_utc);

-- Point-based ML risk predictions
CREATE TABLE IF NOT EXISTS risk_predictions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    basin_id            TEXT REFERENCES basins(id),
    lat                 DOUBLE PRECISION NOT NULL,
    lon                 DOUBLE PRECISION NOT NULL,
    point_geom          GEOMETRY(Point, 4326) NOT NULL,
    model_name          TEXT NOT NULL,
    risk_probability    DOUBLE PRECISION NOT NULL,
    risk_score          DOUBLE PRECISION NOT NULL,
    risk_level          TEXT NOT NULL CHECK (risk_level IN ('Low', 'Moderate', 'High', 'Critical')),
    features_json       JSONB NOT NULL,
    data_timestamp_utc  TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_risk_predictions_geom ON risk_predictions USING GIST (point_geom);

-- Weather & GloFAS hydrological observations cache
CREATE TABLE IF NOT EXISTS weather_observations (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    basin_id            TEXT REFERENCES basins(id),
    lat                 DOUBLE PRECISION NOT NULL,
    lon                 DOUBLE PRECISION NOT NULL,
    observed_at_utc     TIMESTAMPTZ NOT NULL,
    rainfall_mm         DOUBLE PRECISION,
    soil_moisture       DOUBLE PRECISION,
    river_discharge_m3s DOUBLE PRECISION,
    temperature_c       DOUBLE PRECISION,
    source              TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_weather_obs_lookup ON weather_observations (lat, lon, observed_at_utc DESC);
