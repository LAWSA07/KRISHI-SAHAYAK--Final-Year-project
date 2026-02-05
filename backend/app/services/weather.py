"""Weather utilities using Open-Meteo (no API key required)."""

import logging
from typing import Any, Dict

import httpx

logger = logging.getLogger(__name__)


def get_current_weather(latitude: float, longitude: float) -> Dict[str, Any]:
    """
    Fetch current weather for given coordinates using Open-Meteo.

    Returns a small dict with temperature, humidity, wind speed and rain, or {} on failure.
    Docs: https://open-meteo.com/en/docs
    """
    try:
        params = {
            "latitude": latitude,
            "longitude": longitude,
            "current": "temperature_2m,relative_humidity_2m,rain,wind_speed_10m",
            "timezone": "auto",
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.get("https://api.open-meteo.com/v1/forecast", params=params)
            resp.raise_for_status()
            data = resp.json()
    except Exception as e:
        logger.warning("Open-Meteo request failed: %s", e)
        return {}

    current = data.get("current") or {}
    if not current:
        return {}

    return {
        "time": current.get("time"),
        "temperature_c": current.get("temperature_2m"),
        "humidity_pct": current.get("relative_humidity_2m"),
        "rain_mm": current.get("rain"),
        "wind_speed_10m_ms": current.get("wind_speed_10m"),
    }

