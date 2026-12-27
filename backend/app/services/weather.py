"""Module 1 — Weather & Hydrological Intelligence.

Integrates:
- Open-Meteo Weather Forecast API (free, no key)
- Open-Meteo Flood API backed by Copernicus GloFAS v4 (free, no key)
- Open-Meteo Elevation & Geocoding APIs (free, no key)
With SQLite TTL caching and deterministic hydrological fallback when offline.
"""

from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from app.config import PROTOTYPE_DISCLAIMER, settings
from app.data.regions import find_nearest_basin
from app.db import get_cached_weather, set_cached_weather


def _classify_rainfall_pattern(rain_24h: float, rain_72h: float, max_hourly: float) -> tuple[str, str]:
    if rain_24h >= 115 or max_hourly >= 25:
        return (
            "Extreme Convective Monsoon Surge",
            "Intense precipitation rate exceeds typical urban drainage capacity; monitor river gauges closely.",
        )
    if rain_24h >= 64.5 or rain_72h >= 150:
        return (
            "Heavy Sustained Rainfall Band",
            "Elevated cumulative moisture raises bankfull overflow and surface waterlogging probability.",
        )
    if rain_24h >= 15.5 or rain_72h >= 50:
        return (
            "Moderate Active Monsoon",
            "Manageable inflow under normal channel capacity; check low-lying embankments after sustained showers.",
        )
    return (
        "Light / Pre-Threshold Conditions",
        "Low near-term precipitation forcing; residual flood risk depends mainly on upstream discharge.",
    )


def _build_fallback_weather(lat: float, lon: float, location_name: str, basin_id: str | None) -> dict[str, Any]:
    basin = find_nearest_basin(lat, lon)
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    seed_phase = abs(math.sin(lat * 1.7 + lon * 0.9))
    base_rain = float(basin.get("default_rainfall_24h", 65.0)) / 24.0
    base_q = float(basin.get("base_discharge_m3s", 6000.0))

    hourly_24h = []
    for h in range(24):
        t = now + timedelta(hours=h)
        wave = 0.45 + 0.85 * max(0.0, math.sin((h + 3) * math.pi / 14.0 + seed_phase))
        rain = round(max(0.0, base_rain * wave), 1)
        hourly_24h.append(
            {
                "time": t.strftime("%Y-%m-%dT%H:%M"),
                "rainfall_mm": rain,
                "precipitation_prob_pct": round(min(98.0, 32.0 + rain * 6.5), 0),
                "humidity_pct": round(min(97.0, 74.0 + wave * 18.0), 0),
                "soil_moisture": round(min(0.55, 0.30 + (basin.get("default_soil_sat", 70.0) / 100.0) * 0.22), 3),
                "wind_kmh": round(10.0 + wave * 16.0, 1),
                "temperature_c": round(26.5 + 3.0 * math.sin((h - 8) * math.pi / 12.0), 1),
            }
        )

    daily_7d = []
    for d in range(7):
        day = (now + timedelta(days=d)).strftime("%Y-%m-%d")
        factor = 0.65 + 0.65 * math.exp(-((d - 1.6) ** 2) / 4.5)
        r = round(float(basin.get("default_rainfall_24h", 65.0)) * factor, 1)
        q = round(base_q * (0.95 + 0.48 * factor), 0)
        daily_7d.append(
            {
                "date": day,
                "rainfall_mm": r,
                "rainfall_prob_pct": round(min(96.0, 42.0 + factor * 48.0), 0),
                "temp_max_c": round(31.2 - factor * 3.1, 1),
                "temp_min_c": round(24.1 - factor * 1.4, 1),
                "wind_max_kmh": round(18.0 + factor * 19.0, 1),
                "et0_mm": round(3.8 - factor * 1.3, 1),
                "river_discharge_m3s": q,
                "river_discharge_max_m3s": round(q * 1.24, 0),
                "soil_moisture": round(min(0.52, 0.28 + factor * 0.20), 3),
            }
        )

    rain_24h = sum(x["rainfall_mm"] for x in hourly_24h)
    rain_72h = sum(x["rainfall_mm"] for x in daily_7d[:3])
    max_hourly = max(x["rainfall_mm"] for x in hourly_24h)
    pattern, advisory = _classify_rainfall_pattern(rain_24h, rain_72h, max_hourly)

    return {
        "basin_id": basin_id or basin["id"],
        "location_name": location_name or basin["name"],
        "lat": round(lat, 5),
        "lon": round(lon, 5),
        "elevation_m": float(basin["elevation_m"]),
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "source": "fallback",
        "source_label": "Cached Hydrological Fallback (Open-Meteo unavailable)",
        "glofas_source": "fallback",
        "current": {
            "temperature_c": hourly_24h[0]["temperature_c"],
            "humidity_pct": hourly_24h[0]["humidity_pct"],
            "precipitation_mm": hourly_24h[0]["rainfall_mm"],
            "wind_kmh": hourly_24h[0]["wind_kmh"],
            "pressure_hpa": 1003.4,
            "soil_moisture": hourly_24h[0]["soil_moisture"],
            "river_discharge_m3s": daily_7d[0]["river_discharge_m3s"],
        },
        "indices": {
            "rainfall_24h_mm": round(rain_24h, 1),
            "rainfall_72h_mm": round(rain_72h, 1),
            "rainfall_7d_mm": round(sum(x["rainfall_mm"] for x in daily_7d), 1),
            "max_hourly_mm": round(max_hourly, 1),
            "soil_saturation_pct": round(float(basin.get("default_soil_sat", 74.0)), 1),
            "runoff_potential_index": round(min(100.0, (rain_24h * 0.42) + float(basin.get("default_soil_sat", 74.0)) * 0.45), 1),
            "discharge_ratio": round(daily_7d[0]["river_discharge_m3s"] / max(base_q, 1.0), 2),
        },
        "hourly_24h": hourly_24h,
        "daily_7d": daily_7d,
        "rainfall_pattern": pattern,
        "advisory_note": advisory,
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }


async def fetch_weather(
    lat: float,
    lon: float,
    basin_id: str | None = None,
    location_name: str | None = None,
) -> dict[str, Any]:
    """Fetch live weather (Open-Meteo) + GloFAS river discharge with SQLite caching and fallback."""
    basin = find_nearest_basin(lat, lon)
    resolved_name = location_name or (basin["name"] if basin_id else f"{lat:.3f}°N, {lon:.3f}°E")
    cache_key = f"wx:{round(lat, 2)}:{round(lon, 2)}"

    cached = get_cached_weather(cache_key, max_age_seconds=900)
    if cached:
        cached["source"] = "cached"
        cached["source_label"] = "Open-Meteo + GloFAS (cached <15m)"
        cached["location_name"] = resolved_name
        cached["basin_id"] = basin_id or cached.get("basin_id")
        return cached

    if not settings.enable_live_external_apis:
        return _build_fallback_weather(lat, lon, resolved_name, basin_id)

    timeout = httpx.Timeout(settings.external_api_timeout_seconds)
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            wx_params = {
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,pressure_msl",
                "hourly": "temperature_2m,precipitation,precipitation_probability,relative_humidity_2m,wind_speed_10m,soil_moisture_0_to_7cm",
                "daily": "precipitation_sum,precipitation_probability_max,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,et0_fao_evapotranspiration",
                "forecast_days": 7,
                "timezone": "UTC",
            }
            flood_params = {
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "daily": "river_discharge,river_discharge_max",
                "forecast_days": 7,
            }

            wx_res = await client.get(f"{settings.open_meteo_base_url}/forecast", params=wx_params)
            wx_res.raise_for_status()
            wx = wx_res.json()

            glofas_source = "fallback"
            discharge_map: dict[str, tuple[float | None, float | None]] = {}
            try:
                fl_res = await client.get(f"{settings.open_meteo_flood_base_url}/flood", params=flood_params)
                if fl_res.status_code == 200:
                    fl = fl_res.json().get("daily", {})
                    times = fl.get("time", [])
                    q_vals = fl.get("river_discharge", [])
                    q_max_vals = fl.get("river_discharge_max", [])
                    for i, dt in enumerate(times):
                        qv = q_vals[i] if i < len(q_vals) else None
                        qm = q_max_vals[i] if i < len(q_max_vals) else None
                        discharge_map[dt] = (
                            round(float(qv), 1) if qv is not None else None,
                            round(float(qm), 1) if qm is not None else None,
                        )
                    if any(v[0] is not None for v in discharge_map.values()):
                        glofas_source = "live"
            except Exception:
                glofas_source = "fallback"

        hourly = wx.get("hourly", {})
        h_times = hourly.get("time", [])[:24]
        h_rain = hourly.get("precipitation", [])
        h_prob = hourly.get("precipitation_probability", [])
        h_hum = hourly.get("relative_humidity_2m", [])
        h_sm = hourly.get("soil_moisture_0_to_7cm", [])
        h_wind = hourly.get("wind_speed_10m", [])
        h_temp = hourly.get("temperature_2m", [])

        hourly_24h = []
        for i, t in enumerate(h_times):
            hourly_24h.append(
                {
                    "time": t,
                    "rainfall_mm": round(float(h_rain[i] or 0.0), 2) if i < len(h_rain) else 0.0,
                    "precipitation_prob_pct": round(float(h_prob[i] or 0.0), 0) if i < len(h_prob) else 0.0,
                    "humidity_pct": round(float(h_hum[i] or 0.0), 0) if i < len(h_hum) else 0.0,
                    "soil_moisture": round(float(h_sm[i] or 0.25), 3) if i < len(h_sm) else 0.25,
                    "wind_kmh": round(float(h_wind[i] or 0.0), 1) if i < len(h_wind) else 0.0,
                    "temperature_c": round(float(h_temp[i] or 26.0), 1) if i < len(h_temp) else 26.0,
                }
            )

        daily = wx.get("daily", {})
        d_times = daily.get("time", [])[:7]
        d_rain = daily.get("precipitation_sum", [])
        d_prob = daily.get("precipitation_probability_max", [])
        d_tmax = daily.get("temperature_2m_max", [])
        d_tmin = daily.get("temperature_2m_min", [])
        d_wind = daily.get("wind_speed_10m_max", [])
        d_et0 = daily.get("et0_fao_evapotranspiration", [])

        base_q = float(basin.get("base_discharge_m3s", 5000.0))
        has_positive_glofas = any((v[0] or 0.0) > 1.0 for v in discharge_map.values())
        if not has_positive_glofas:
            glofas_source = "fallback"

        daily_7d = []
        for i, dt in enumerate(d_times):
            qv, qm = discharge_map.get(dt, (None, None))
            sm_slice = [x["soil_moisture"] for x in hourly_24h[:24] if x["soil_moisture"] is not None]
            avg_sm = sum(sm_slice) / len(sm_slice) if sm_slice else 0.26
            use_q = qv if (qv is not None and qv > 1.0) else round(base_q * (0.34 + 0.04 * math.sin(i)), 1)
            use_qm = qm if (qm is not None and qm > 1.0) else round(use_q * 1.24, 1)
            daily_7d.append(
                {
                    "date": dt,
                    "rainfall_mm": round(float(d_rain[i] or 0.0), 1) if i < len(d_rain) else 0.0,
                    "rainfall_prob_pct": round(float(d_prob[i] or 0.0), 0) if i < len(d_prob) else 0.0,
                    "temp_max_c": round(float(d_tmax[i] or 30.0), 1) if i < len(d_tmax) else 30.0,
                    "temp_min_c": round(float(d_tmin[i] or 22.0), 1) if i < len(d_tmin) else 22.0,
                    "wind_max_kmh": round(float(d_wind[i] or 12.0), 1) if i < len(d_wind) else 12.0,
                    "et0_mm": round(float(d_et0[i] or 3.5), 1) if i < len(d_et0) and d_et0[i] is not None else None,
                    "river_discharge_m3s": use_q,
                    "river_discharge_max_m3s": use_qm,
                    "soil_moisture": round(avg_sm, 3),
                }
            )

        cur = wx.get("current", {})
        rain_24h = sum(x["rainfall_mm"] for x in hourly_24h)
        rain_72h = sum(x["rainfall_mm"] for x in daily_7d[:3])
        rain_7d = sum(x["rainfall_mm"] for x in daily_7d)
        max_hourly = max((x["rainfall_mm"] for x in hourly_24h), default=0.0)
        soil_m = hourly_24h[0]["soil_moisture"] if hourly_24h else 0.26
        # Volumetric soil moisture typical field capacity 0..0.55 m³/m³ -> saturation %
        soil_sat_pct = float(min(98.0, max(5.0, (soil_m / 0.56) * 100.0)))
        current_q = daily_7d[0]["river_discharge_m3s"] if daily_7d else round(base_q * 0.34, 1)
        pattern, advisory = _classify_rainfall_pattern(rain_24h, rain_72h, max_hourly)

        payload = {
            "basin_id": basin_id or basin["id"],
            "location_name": resolved_name,
            "lat": round(lat, 5),
            "lon": round(lon, 5),
            "elevation_m": round(float(wx.get("elevation", basin["elevation_m"])), 1),
            "timestamp_utc": datetime.now(timezone.utc).isoformat(),
            "source": "live",
            "source_label": (
                "Open-Meteo Live + Copernicus GloFAS v4"
                if glofas_source == "live"
                else "Open-Meteo Live (hydrology baseline)"
            ),
            "glofas_source": glofas_source,
            "current": {
                "temperature_c": round(float(cur.get("temperature_2m", 26.0)), 1),
                "humidity_pct": round(float(cur.get("relative_humidity_2m", 75.0)), 0),
                "precipitation_mm": round(float(cur.get("precipitation", 0.0)), 2),
                "wind_kmh": round(float(cur.get("wind_speed_10m", 10.0)), 1),
                "pressure_hpa": round(float(cur.get("pressure_msl", 1008.0)), 1),
                "soil_moisture": soil_m,
                "river_discharge_m3s": current_q,
            },
            "indices": {
                "rainfall_24h_mm": round(rain_24h, 1),
                "rainfall_72h_mm": round(rain_72h, 1),
                "rainfall_7d_mm": round(rain_7d, 1),
                "max_hourly_mm": round(max_hourly, 2),
                "soil_saturation_pct": round(soil_sat_pct, 1),
                "runoff_potential_index": round(min(100.0, rain_24h * 0.48 + soil_sat_pct * 0.42), 1),
                "discharge_ratio": round(float(current_q) / max(base_q, 1.0), 2),
            },
            "hourly_24h": hourly_24h,
            "daily_7d": daily_7d,
            "rainfall_pattern": pattern,
            "advisory_note": advisory,
            "disclaimer": PROTOTYPE_DISCLAIMER,
        }
        set_cached_weather(cache_key, payload)
        return payload
    except Exception:
        return _build_fallback_weather(lat, lon, resolved_name, basin_id)


async def geocode_place(query: str) -> list[dict[str, Any]]:
    """Search global/Indian locations using Open-Meteo Geocoding API (no key required)."""
    q = query.strip()
    if len(q) < 2 or not settings.enable_live_external_apis:
        return []
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(6.0)) as client:
            res = await client.get(
                settings.open_meteo_geocoding_url + "/search",
                params={"name": q, "count": 6, "language": "en", "format": "json"},
            )
            res.raise_for_status()
            data = res.json()
            out = []
            for item in data.get("results", []):
                out.append(
                    {
                        "name": item.get("name", q),
                        "admin1": item.get("admin1"),
                        "country": item.get("country"),
                        "lat": float(item["latitude"]),
                        "lon": float(item["longitude"]),
                        "elevation_m": float(item["elevation"]) if item.get("elevation") is not None else None,
                    }
                )
            return out
    except Exception:
        return []
