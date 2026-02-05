"""AGMARKNET scraper for live mandi crop prices.

AGMARKNET (agmarknet.gov.in) is the Govt of India portal for agricultural
marketing. This module scrapes the CommodityWiseDailyReport page to fetch
real mandi prices by state, district, and commodity.

Note: AGMARKNET uses ASP.NET forms with ViewState and cascading dropdowns.
Falls back gracefully on errors (network, parsing, site changes).
"""

import logging
import re
from datetime import date, datetime
from typing import Any, Optional
from urllib.parse import urljoin

import aiohttp
from bs4 import BeautifulSoup

from .config import REQUEST_TIMEOUT
from .models import CropPrice

logger = logging.getLogger(__name__)

BASE_URL = "https://agmarknet.gov.in"
PRICE_URL = f"{BASE_URL}/PriceAndArrivals/CommodityWiseDailyReport.aspx"

# Map our state names to AGMARKNET dropdown values (they use "NCT of Delhi" etc.)
STATE_MAP = {
    "delhi": "NCT of Delhi",
    "andaman and nicobar": "Andaman and Nicobar",
    "andhra pradesh": "Andhra Pradesh",
    "arunachal pradesh": "Arunachal Pradesh",
    "assam": "Assam",
    "bihar": "Bihar",
    "chandigarh": "Chandigarh",
    "chhattisgarh": "Chattisgarh",
    "dadra and nagar haveli": "Dadra and Nagar Haveli",
    "daman and diu": "Daman and Diu",
    "goa": "Goa",
    "gujarat": "Gujarat",
    "haryana": "Haryana",
    "himachal pradesh": "Himachal Pradesh",
    "jammu and kashmir": "Jammu and Kashmir",
    "jharkhand": "Jharkhand",
    "karnataka": "Karnataka",
    "kerala": "Kerala",
    "lakshadweep": "Lakshadweep",
    "madhya pradesh": "Madhya Pradesh",
    "maharashtra": "Maharashtra",
    "manipur": "Manipur",
    "meghalaya": "Meghalaya",
    "mizoram": "Mizoram",
    "nagaland": "Nagaland",
    "odisha": "Odisha",
    "pondicherry": "Pondicherry",
    "punjab": "Punjab",
    "rajasthan": "Rajasthan",
    "sikkim": "Sikkim",
    "tamil nadu": "Tamil Nadu",
    "telangana": "Telangana",
    "tripura": "Tripura",
    "uttar pradesh": "Uttar Pradesh",
    "uttarakhand": "Uttrakhand",  # AGMARKNET typo
    "uttrakhand": "Uttrakhand",
    "west bengal": "West Bengal",
}

# Map our crop names to AGMARKNET commodity names (fuzzy/partial match)
CROP_ALIASES = {
    "bhindi": "Bhindi(Ladies Finger)",
    "ladies finger": "Bhindi(Ladies Finger)",
    "lady finger": "Bhindi(Ladies Finger)",
    "chana": "Bengal Gram(Gram)(Whole)",
    "gram": "Bengal Gram(Gram)(Whole)",
    "moong": "Green Gram (Moong)(Whole)",
    "green gram": "Green Gram (Moong)(Whole)",
    "urad": "Black Gram (Urd Beans)(Whole)",
    "black gram": "Black Gram (Urd Beans)(Whole)",
    "arhar": "Arhar (Tur/Red Gram)(Whole)",
    "tur": "Arhar (Tur/Red Gram)(Whole)",
    "red gram": "Arhar (Tur/Red Gram)(Whole)",
    "masoor": "Lentil (Masur)(Whole)",
    "lentil": "Lentil (Masur)(Whole)",
    "paddy": "Paddy(Dhan)(Common)",
    "dhan": "Paddy(Dhan)(Common)",
    "rice": "Rice",
    "wheat": "Wheat",
    "maize": "Maize",
    "bajra": "Bajra(Pearl Millet/Cumbu)",
    "jowar": "Jowar(Sorghum)",
    "ragi": "Ragi (Finger Millet)",
    "tomato": "Tomato",
    "potato": "Potato",
    "onion": "Onion",
    "brinjal": "Brinjal",
    "cabbage": "Cabbage",
    "cauliflower": "Cauliflower",
    "cucumber": "Cucumbar(Kheera)",
    "kheera": "Cucumbar(Kheera)",
    "okra": "Bhindi(Ladies Finger)",
    "cotton": "Cotton",
    "sugarcane": "Sugarcane",
    "turmeric": "Turmeric",
    "ginger": "Ginger(Dry)",
    "garlic": "Garlic",
    "chilli": "Chili Red",
    "green chilli": "Green Chilli",
    "coriander": "Corriander seed",
    "mustard": "Mustard",
    "groundnut": "Groundnut",
    "soybean": "Soyabean",
    "mango": "Mango",
    "banana": "Banana",
    "papaya": "Papaya",
    "orange": "Orange",
    "apple": "Apple",
    "grapes": "Grapes",
}


def _map_state(state: str) -> str:
    """Map our state name to AGMARKNET dropdown value."""
    key = state.strip().lower()
    return STATE_MAP.get(key, state.strip().title())


def _map_commodity(crop: str) -> Optional[str]:
    """Map our crop name to AGMARKNET commodity. Returns None if no close match."""
    key = crop.strip().lower()
    if key in CROP_ALIASES:
        return CROP_ALIASES[key]
    # Try exact title case (AGMARKNET uses "Wheat", "Rice", etc.)
    return crop.strip().title()


def _parse_float(s: str) -> float:
    """Parse price string to float, handling commas and empty."""
    if not s or not isinstance(s, str):
        return 0.0
    s = s.replace(",", "").strip()
    try:
        return float(s) if s else 0.0
    except ValueError:
        return 0.0


def _extract_form_hidden(soup: BeautifulSoup) -> dict[str, str]:
    """Extract ASP.NET hidden fields (ViewState, EventValidation, etc.)."""
    data: dict[str, str] = {}
    for inp in soup.find_all("input", type="hidden"):
        name = inp.get("name")
        value = inp.get("value")
        if name and value is not None:
            data[name] = value
    return data


def _find_dropdown_value(soup: BeautifulSoup, select_id: str, text: str) -> Optional[str]:
    """Find <option value> for a select by id/name containing select_id, matching option text."""
    text_lower = text.lower().strip()
    for sel in soup.find_all("select"):
        sid = (sel.get("id") or "").lower()
        sname = (sel.get("name") or "").lower()
        if select_id.lower() not in sid and select_id.lower() not in sname:
            continue
        for opt in sel.find_all("option"):
            opt_text = (opt.get_text(strip=True) or "").lower()
            opt_val = opt.get("value", "").strip()
            if not opt_val or opt_val == "--Select--":
                continue
            if text_lower in opt_text or opt_text in text_lower:
                return opt_val
    return None


def _extract_price_table(soup: BeautifulSoup) -> list[dict[str, Any]]:
    """Extract price rows from the AGMARKNET result GridView/table."""
    rows: list[dict[str, Any]] = []

    # AGMARKNET typically uses a GridView - look for table with price columns
    tables = soup.find_all("table", class_=re.compile(r"Grid|grid|table", re.I))
    if not tables:
        tables = soup.find_all("table")

    for table in tables:
        thead = table.find("thead") or table.find("tr")
        if not thead:
            continue
        headers = [th.get_text(strip=True).lower() for th in thead.find_all(["th", "td"])]
        if not headers:
            continue
        # Look for min/max/modal/commodity/market/state columns
        has_price = any(
            h and ("min" in h or "max" in h or "modal" in h or "price" in h)
            for h in headers
        )
        if not has_price:
            continue

        tbody = table.find("tbody") or table
        for tr in tbody.find_all("tr")[1:]:  # skip header
            cells = tr.find_all(["td", "th"])
            if len(cells) < 4:
                continue
            cell_texts = [c.get_text(strip=True) for c in cells]
            row_dict = dict(zip(headers[: len(cell_texts)], cell_texts))

            # Try to extract min, max, modal, commodity, market, state, district
            min_p = max_p = modal_p = 0.0
            for k, v in row_dict.items():
                if not k or not v:
                    continue
                val = _parse_float(v)
                if val <= 0:
                    continue
                if "min" in k:
                    min_p = val
                elif "max" in k:
                    max_p = val
                elif "modal" in k or "mod" in k:
                    modal_p = val
                elif not min_p and not max_p and not modal_p:
                    if any(x in k for x in ("min", "max", "modal")):
                        if "min" in k:
                            min_p = val
                        elif "max" in k:
                            max_p = val
                        else:
                            modal_p = val

            # Sometimes min/max/modal are in fixed columns
            if not min_p and not max_p and not modal_p and len(cell_texts) >= 6:
                nums = [_parse_float(c) for c in cell_texts if _parse_float(c) > 0]
                if len(nums) >= 3:
                    min_p, max_p, modal_p = sorted(nums)[0], sorted(nums)[-1], nums[len(nums) // 2]
                elif len(nums) >= 1:
                    modal_p = nums[0]
                    min_p = modal_p * 0.9
                    max_p = modal_p * 1.1

            if modal_p <= 0 and max_p > 0:
                modal_p = (min_p + max_p) / 2 if min_p else max_p
            if modal_p <= 0 and min_p > 0:
                modal_p = min_p

            if modal_p <= 0:
                continue

            commodity = (
                row_dict.get("commodity")
                or row_dict.get("commodity/variety")
                or row_dict.get("variety")
                or ""
            )
            market = row_dict.get("market") or row_dict.get("market name") or ""
            state = row_dict.get("state") or ""
            district = row_dict.get("district") or ""
            if not commodity and len(cell_texts) > 0:
                commodity = cell_texts[0]
            if not market and len(cell_texts) > 1:
                market = cell_texts[1]

            rows.append(
                {
                    "crop_name": commodity or "Unknown",
                    "min_price": min_p or modal_p * 0.95,
                    "max_price": max_p or modal_p * 1.05,
                    "modal_price": modal_p,
                    "market_name": market or "Mandi",
                    "district": district,
                    "state": state,
                }
            )

    return rows


async def fetch_agmarknet_prices(
    state: str,
    district: Optional[str],
    crop_name: Optional[str],
    price_date: date,
) -> list[CropPrice]:
    """
    Fetch crop prices from AGMARKNET.

    Returns list of CropPrice. Empty list on failure (caller should fall back to mock).
    """
    ag_state = _map_state(state)
    commodity = _map_commodity(crop_name) if crop_name else None
    date_str = price_date.strftime("%d/%m/%Y")

    timeout = aiohttp.ClientTimeout(total=REQUEST_TIMEOUT)
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    try:
        async with aiohttp.ClientSession(timeout=timeout, headers=headers) as session:
            # Step 1: GET the page to obtain ViewState and dropdown options
            async with session.get(PRICE_URL) as resp:
                if resp.status != 200:
                    logger.warning(f"AGMARKNET GET failed: {resp.status}")
                    return []
                html = await resp.text()

            soup = BeautifulSoup(html, "html.parser")
            form = soup.find("form", id="form1") or soup.find("form")
            if not form:
                logger.warning("AGMARKNET: No form found")
                return []

            action = form.get("action", "")
            post_url = urljoin(PRICE_URL, action) if action else PRICE_URL

            form_data = _extract_form_hidden(soup)

            # Find control IDs (AGMARKNET uses ctl00$cphBody$...)
            def _find_control(suffix: str) -> Optional[str]:
                for inp in soup.find_all(["input", "select"]):
                    name = inp.get("name") or ""
                    if suffix in name:
                        return name
                return None

            ddl_commodity = _find_control("ddlCommodity") or _find_control("Commodity")
            ddl_state = _find_control("ddlState") or _find_control("State")
            ddl_district = _find_control("ddlDistrict") or _find_control("District")
            ddl_market = _find_control("ddlMarket") or _find_control("Market")
            txt_date_from = _find_control("txtDateFrom") or _find_control("DateFrom")
            txt_date_to = _find_control("txtDateTo") or _find_control("DateTo")
            txt_date = _find_control("txtDate") or _find_control("Date")

            ctrl_prefix = "ctl00$cphBody$"
            state_key = ddl_state or f"{ctrl_prefix}ddlState"
            comm_key = ddl_commodity or f"{ctrl_prefix}ddlCommodity"
            dist_key = ddl_district or f"{ctrl_prefix}ddlDistrict"
            mkt_key = ddl_market or f"{ctrl_prefix}ddlMarket"

            state_val = _find_dropdown_value(soup, "ddlState", ag_state) or ag_state
            form_data[state_key] = state_val

            if commodity:
                comm_val = _find_dropdown_value(soup, "ddlCommodity", commodity) or commodity
                form_data[comm_key] = comm_val
            else:
                form_data[comm_key] = "Wheat"

            form_data[dist_key] = district if district else "--Select--"
            form_data[mkt_key] = "--Select--"

            # AGMARKNET requires Date From and Date To (same day for daily report)
            if txt_date_from:
                form_data[txt_date_from] = date_str
            else:
                form_data[f"{ctrl_prefix}txtDateFrom"] = date_str
            if txt_date_to:
                form_data[txt_date_to] = date_str
            else:
                form_data[f"{ctrl_prefix}txtDateTo"] = date_str

            # Step 2: POST the form
            async with session.post(post_url, data=form_data) as resp:
                if resp.status != 200:
                    logger.warning(f"AGMARKNET POST failed: {resp.status}")
                    return []
                html = await resp.text()

            soup2 = BeautifulSoup(html, "html.parser")
            rows = _extract_price_table(soup2)

            if not rows:
                # Try alternate table structure - AGMARKNET may use different layout
                for table in soup2.find_all("table"):
                    for tr in table.find_all("tr"):
                        tds = tr.find_all("td")
                        if len(tds) < 5:
                            continue
                        texts = [t.get_text(strip=True) for t in tds]
                        nums = [_parse_float(t) for t in texts if _parse_float(t) > 100]
                        if len(nums) >= 1:
                            modal = nums[0]
                            rows.append(
                                {
                                    "crop_name": texts[0] if texts else "Commodity",
                                    "min_price": modal * 0.95,
                                    "max_price": modal * 1.05,
                                    "modal_price": modal,
                                    "market_name": texts[1] if len(texts) > 1 else "Mandi",
                                    "district": district or "",
                                    "state": ag_state,
                                }
                            )

            # Convert to CropPrice models
            result: list[CropPrice] = []
            for r in rows:
                try:
                    result.append(
                        CropPrice(
                            crop_name=r["crop_name"],
                            min_price=r["min_price"],
                            max_price=r["max_price"],
                            modal_price=r["modal_price"],
                            market_name=r["market_name"],
                            district=r["district"] or state,
                            state=r["state"] or ag_state,
                            price_date=price_date,
                        )
                    )
                except Exception as e:
                    logger.debug(f"Skip row: {e}")

            if result:
                logger.info(f"AGMARKNET: fetched {len(result)} price entries")
            return result

    except aiohttp.ClientError as e:
        logger.warning(f"AGMARKNET network error: {e}")
        return []
    except Exception as e:
        logger.warning(f"AGMARKNET scrape error: {e}", exc_info=True)
        return []
