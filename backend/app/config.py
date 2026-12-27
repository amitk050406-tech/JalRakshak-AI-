from __future__ import annotations

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"
CACHE_DIR = BACKEND_DIR / "app_cache"

PROTOTYPE_DISCLAIMER = (
    "Prototype research & hackathon demonstration only. Do NOT use as an official "
    "flood-warning service or for evacuation and emergency-response decisions."
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"
    database_url: str = ""
    enable_live_external_apis: bool = True
    open_meteo_base_url: str = "https://api.open-meteo.com/v1"
    open_meteo_flood_base_url: str = "https://flood-api.open-meteo.com/v1"
    open_meteo_geocoding_url: str = "https://geocoding-api.open-meteo.com/v1"
    external_api_timeout_seconds: float = 8.0
    unet_weights_path: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
CACHE_DIR.mkdir(parents=True, exist_ok=True)
