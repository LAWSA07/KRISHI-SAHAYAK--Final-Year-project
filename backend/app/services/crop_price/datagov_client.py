"""data.gov.in API client for live mandi crop prices.

Uses the official Government of India API:
https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070

Returns Current Daily Price of Various Commodities from Various Markets (Mandi).
"""

import logging
from datetime import date, datetime
from typing import List, Optional

import httpx

from .config import DATA_GOV_API_KEY, REQUEST_TIMEOUT
from .models import CropPrice

logger = logging.getLogger(__name__)

DATA_GOV_BASE = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"


def _parse_arrival_date(s: str) -> Optional[date]:
    """Parse arrival_date from API format (dd/mm/yyyy) to date."""
    if not s:
        return None
    try:
        return datetime.strptime(s.strip(), "%d/%m/%Y").date()
    except ValueError:
        return None


async def fetch_datagov_prices(
    state: str,
    district: Optional[str] = None,
    crop_name: Optional[str] = None,
    price_date: Optional[date] = None,
    api_key: Optional[str] = None,
    limit: int = 100,
) -> List[CropPrice]:
    """
    Fetch mandi prices from data.gov.in API.

    Returns list of CropPrice. Empty list on failure.
    """
    state = (state or "").strip()
    if not state:
        return []

    params: dict = {
        "api-key": (api_key or DATA_GOV_API_KEY).strip(),
        "format": "json",
        "limit": min(max(limit, 1), 1000),
        "offset": 0,
    }

    # Apply filters - data.gov.in uses filters[field]=value (or filters[field.keyword] for some APIs)
    params["filters[state]"] = state
    if district and district.strip():
        params["filters[district]"] = district.strip()
    if crop_name and crop_name.strip():
        params["filters[commodity]"] = crop_name.strip()

    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            resp = await client.get(DATA_GOV_BASE, params=params)
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPError as e:
        logger.warning("data.gov.in API HTTP error: %s", e)
        return []
    except Exception as e:
        logger.warning("data.gov.in API error: %s", e)
        return []

    records = data.get("records") or []
    if not records:
        return []

    # Optionally filter by price_date if provided
    target_date = price_date or date.today()
    result: List[CropPrice] = []

    for rec in records:
        arrival_str = rec.get("arrival_date")
        rec_date = _parse_arrival_date(arrival_str) if isinstance(arrival_str, str) else None

        # If we have a date filter and record date doesn't match, skip (optional - API may not support date filter)
        if rec_date and price_date and rec_date != price_date:
            continue

        try:
            modal = float(rec.get("modal_price", 0))
            min_p = float(rec.get("min_price", modal * 0.95))
            max_p = float(rec.get("max_price", modal * 1.05))
            if modal <= 0:
                continue
        except (TypeError, ValueError):
            continue

        commodity = (rec.get("commodity") or "").strip() or "Unknown"
        market = (rec.get("market") or "").strip() or "Mandi"
        rec_state = (rec.get("state") or "").strip() or state
        rec_district = (rec.get("district") or "").strip() or ""

        result.append(
            CropPrice(
                crop_name=commodity,
                min_price=min_p,
                max_price=max_p,
                modal_price=modal,
                market_name=market,
                district=rec_district,
                state=rec_state,
                price_date=rec_date or target_date,
            )
        )

    if result:
        logger.info("data.gov.in: fetched %d price entries for %s", len(result), state)
    return result
