"""Fetch live mandi crop prices. Tries data.gov.in API first, then AGMARKNET, then mock on failure."""

from datetime import date
from typing import List, Optional

from .config import DEFAULT_USE_MOCK_FALLBACK, DEV_MODE
from .models import CropPrice, PriceResponse

try:
    from .datagov_client import fetch_datagov_prices
except ImportError:
    fetch_datagov_prices = None

try:
    from .agmarknet_scraper import fetch_agmarknet_prices
except ImportError:
    fetch_agmarknet_prices = None

try:
    from .mock_data_provider import get_mock_prices
except ImportError:
    get_mock_prices = None


async def get_crop_prices(
    state: str,
    district: Optional[str] = None,
    crop_name: Optional[str] = None,
    price_date: Optional[date] = None,
    use_mock_fallback: bool = True,
    use_mock_only: Optional[bool] = None,
) -> PriceResponse:
    """Fetch crop prices for a location in India. Supports any state, district, and crop (including manual)."""
    if not state or not state.strip():
        return PriceResponse(
            success=False,
            data=[],
            count=0,
            state="",
            district=district,
            crop_name=crop_name,
            message="State is required",
        )

    state = state.strip().title()
    district = district.strip().title() if district and district.strip() else None
    crop_name = crop_name.strip().title() if crop_name and crop_name.strip() else None

    if use_mock_only is None:
        use_mock_only = DEV_MODE

    if use_mock_only or not get_mock_prices:
        if get_mock_prices:
            try:
                prices: List[CropPrice] = get_mock_prices(
                    state, district, crop_name, price_date
                )
                return PriceResponse(
                    success=True,
                    data=prices,
                    count=len(prices),
                    state=state,
                    district=district,
                    crop_name=crop_name,
                    message=f"Fetched {len(prices)} price entries (dev mode) for {state}"
                    + (f", {district}" if district else "")
                    + (f", {crop_name}" if crop_name else ""),
                    source="mock",
                )
            except Exception:
                pass

        return PriceResponse(
            success=False,
            data=[],
            count=0,
            state=state,
            district=district,
            crop_name=crop_name,
            message="Price service unavailable",
        )

    # Try data.gov.in API (official Govt of India mandi data) first
    prices: List[CropPrice] = []
    source: Optional[str] = None
    if fetch_datagov_prices:
        try:
            dt = price_date or date.today()
            prices = await fetch_datagov_prices(state, district, crop_name, dt, limit=100)
            if prices:
                source = "datagov"
        except Exception:
            pass

    # Try AGMARKNET scraping if data.gov.in fails or returns empty
    if not prices and fetch_agmarknet_prices:
        try:
            dt = price_date or date.today()
            prices = await fetch_agmarknet_prices(state, district, crop_name, dt)
            if prices:
                source = "agmarknet"
        except Exception:
            pass

    # Fall back to mock if both data.gov.in and AGMARKNET fail or return empty
    if not prices and use_mock_fallback and get_mock_prices:
        try:
            prices = get_mock_prices(state, district, crop_name, price_date)
            if prices:
                return PriceResponse(
                    success=True,
                    data=prices,
                    count=len(prices),
                    state=state,
                    district=district,
                    crop_name=crop_name,
                    message=f"Fetched {len(prices)} price entries (mock fallback - live data unavailable)",
                    source="mock",
                )
        except Exception:
            pass

    if prices:
        return PriceResponse(
            success=True,
            data=prices,
            count=len(prices),
            state=state,
            district=district,
            crop_name=crop_name,
            message=f"Fetched {len(prices)} price entries for {state}"
            + (f", {district}" if district else "")
            + (f", {crop_name}" if crop_name else ""),
            source=source or "datagov",  # datagov or agmarknet
        )

    return PriceResponse(
        success=False,
        data=[],
        count=0,
        state=state,
        district=district,
        crop_name=crop_name,
        message="No price data found. Try a different state, district, or crop.",
    )
