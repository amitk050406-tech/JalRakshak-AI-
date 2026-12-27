from __future__ import annotations

from fastapi import APIRouter, Query

from app.data.regions import get_basin
from app.schemas import GeocodeResult, WeatherResponse
from app.services.weather import fetch_weather, geocode_place

router = APIRouter(prefix="/api/v1", tags=["Weather Intelligence"])


@router.get("/weather", response_model=WeatherResponse)
async def get_weather(
    basin_id: str | None = Query(None, description="Optional preset river basin ID"),
    lat: float | None = Query(None, ge=-90, le=90),
    lon: float | None = Query(None, ge=-180, le=180),
) -> WeatherResponse:
    if lat is None or lon is None:
        basin = get_basin(basin_id)
        lat = basin["center_lat"] if lat is None else lat
        lon = basin["center_lon"] if lon is None else lon
        loc_name = basin["name"]
        resolved_basin = basin["id"]
    else:
        loc_name = None
        resolved_basin = basin_id
        if basin_id:
            b = get_basin(basin_id)
            loc_name = b["name"]
    data = await fetch_weather(lat=lat, lon=lon, basin_id=resolved_basin, location_name=loc_name)
    return WeatherResponse(**data)


@router.get("/geocode", response_model=list[GeocodeResult])
async def search_location(q: str = Query(..., min_length=2, max_length=100)) -> list[GeocodeResult]:
    results = await geocode_place(q)
    return [GeocodeResult(**r) for r in results]
