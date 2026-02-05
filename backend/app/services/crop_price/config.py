"""Configuration module for crop price fetcher."""

import os

DEV_MODE: bool = os.getenv("CROP_PRICE_DEV_MODE", "0").lower() in ("1", "true", "yes")
DATA_GOV_API_KEY: str = os.getenv("DATA_GOV_API_KEY", "579b464db66ec23bdd00000118973c2fece54ead404e461ce853f02d").strip()
REQUEST_TIMEOUT: int = int(os.getenv("CROP_PRICE_TIMEOUT", "30"))
MAX_RETRIES: int = int(os.getenv("CROP_PRICE_MAX_RETRIES", "3"))
RETRY_DELAY: int = int(os.getenv("CROP_PRICE_RETRY_DELAY", "2"))
DEFAULT_USE_MOCK_FALLBACK: bool = (
    os.getenv("CROP_PRICE_USE_MOCK_FALLBACK", "1").lower() in ("1", "true", "yes")
)
